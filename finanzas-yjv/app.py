from copy import deepcopy
import base64, hashlib, io, json, os, re, secrets, sqlite3, subprocess, time
from pathlib import Path
from datetime import date
from flask import Flask, request, g, abort, redirect
from werkzeug.middleware.proxy_fix import ProxyFix
from werkzeug.security import generate_password_hash, check_password_hash
from PIL import Image, ImageOps
import banking

app = Flask(__name__)
if os.getenv("TRUST_PROXY") == "1":
    app.wsgi_app = ProxyFix(app.wsgi_app, x_for=1, x_proto=0)
app.config["MAX_CONTENT_LENGTH"] = 55 * 1024**2
folder = Path(os.getenv("DATA_DIR", Path.home() / ".nexo"))
folder.mkdir(mode=0o700, parents=True, exist_ok=True)
os.umask(0o077)
secure = os.getenv("LOCAL_HTTP") != "1"
cookie = "__Host-nexo" if secure else "nexo"
Image.MAX_IMAGE_PIXELS = 20000000


def db():
    if "con" not in g:
        g.con = sqlite3.connect(folder / "ledger.db", timeout=15)
        g.con.row_factory = sqlite3.Row
        g.con.execute("pragma foreign_keys=on")
        g.con.execute("pragma secure_delete=on")
    return g.con


@app.teardown_appcontext
def close(error):
    if "con" in g:
        g.con.close()


with app.app_context():
    db().executescript("""
 CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY AUTOINCREMENT,name TEXT UNIQUE,password TEXT);
 CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,user INTEGER REFERENCES users ON DELETE CASCADE,expires INTEGER,state TEXT);
 CREATE TABLE IF NOT EXISTS books(user INTEGER REFERENCES users ON DELETE CASCADE,scope TEXT,rev INTEGER,data TEXT,links TEXT,PRIMARY KEY(user,scope));
 CREATE TABLE IF NOT EXISTS files(user INTEGER REFERENCES users ON DELETE CASCADE,scope TEXT,id TEXT PRIMARY KEY,mime TEXT,body BLOB);
 CREATE TABLE IF NOT EXISTS attempts(key TEXT,ts INTEGER);
 """)


def digest(value):
    return hashlib.sha256(value.encode()).hexdigest()


@app.before_request
def auth():
    if not request.path.startswith("/api/"):
        return
    if request.method != "GET" and request.headers.get("X-Nexo") != "1":
        abort(403)
    g.token = digest(request.cookies.get(cookie, ""))
    g.user = (
        db()
        .execute(
            "select users.* from users join sessions on users.id=sessions.user where token=? and expires>?",
            (g.token, time.time()),
        )
        .fetchone()
    )
    if not g.user and os.getenv("NEXO_INVITE") and request.path == "/api/scan":
        abort(401)
    if not g.user and request.path not in [
        "/api/me",
        "/api/login",
        "/api/register",
        "/api/scan",
    ]:
        abort(401)
    if g.user:
        g.uid = g.user["id"]
    g.scope = request.args.get("scope", "personal")
    if g.scope not in ["personal", "yjv"]:
        abort(400)


@app.after_request
def headers(response):
    response.headers.update(
        {
            "Cache-Control": "private, no-store",
            "Content-Security-Policy": "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; object-src 'none'; base-uri 'none'; frame-ancestors 'self'",
            "Referrer-Policy": "no-referrer",
            "X-Content-Type-Options": "nosniff",
            "X-Robots-Tag": "noindex",
        }
    )
    return response


@app.get("/")
def index():
    return app.send_static_file("index.html")


@app.get("/privacidad")
@app.get("/condiciones")
def legal():
    return app.send_static_file(request.path[1:] + ".html")


@app.get("/api/me")
def me():
    return dict(
        name=g.user["name"] if g.user else "",
        configured=banking.ready(),
        private=bool(os.getenv("NEXO_INVITE")),
    )


def limit(key, n):
    now = time.time()
    with db():
        db().execute("delete from attempts where ts<?", (now - 600,))
        if (
            db()
            .execute("select count(*) from attempts where key=?", (key,))
            .fetchone()[0]
            >= n
        ):
            abort(429)
        db().execute("insert into attempts values(?,?)", (key, now))


@app.post("/api/login")
@app.post("/api/register")
def login():
    invite = os.getenv("NEXO_INVITE")
    if invite and request.path.endswith("register"):
        supplied = str(request.json.get("invite", "")).strip()
        if not secrets.compare_digest(digest(invite), digest(supplied)):
            abort(403)
        if db().execute("SELECT 1 FROM users").fetchone():
            abort(409)
    name = request.json["name"].strip().lower()
    password = request.json["password"]
    if banking.pan.search(name):
        abort(400)
    if not re.fullmatch(r"[\w.@+-]{3,80}", name) or not 10 <= len(password) <= 200:
        abort(400)
    limit("auth:" + request.remote_addr, 50)
    limit("user:" + digest(name), 10)
    with db():
        if request.path.endswith("register"):
            try:
                db().execute(
                    "insert into users(name,password) values(?,?)",
                    (name, generate_password_hash(password, method="scrypt")),
                )
            except sqlite3.IntegrityError:
                abort(409)
        user = db().execute("select * from users where name=?", (name,)).fetchone()
        if not user or not check_password_hash(user["password"], password):
            abort(401)
        token = secrets.token_urlsafe(40)
        db().execute(
            "delete from sessions where expires<? or token=?", (time.time(), g.token)
        )
        db().execute(
            "insert into sessions values(?,?,?,null)",
            (digest(token), user["id"], time.time() + 604800),
        )
    r = app.json.response(ok=True)
    r.set_cookie(
        cookie, token, secure=secure, httponly=True, samesite="Lax", max_age=604800
    )
    return r


@app.post("/api/logout")
@app.post("/api/delete")
def logout():
    with db():
        if request.path.endswith("delete"):
            limit("delete:" + str(g.uid), 8)
            if not check_password_hash(g.user["password"], request.json["password"]):
                abort(401)
            db().execute("delete from users where id=?", (g.uid,))
        db().execute("delete from sessions where token=?", (g.token,))
    r = app.json.response(ok=True)
    r.delete_cookie(cookie, secure=secure)
    return r


def book(user, scope):
    row = (
        db()
        .execute("select * from books where user=? and scope=?", (user, scope))
        .fetchone()
    )
    if row:
        return row["rev"], json.loads(row["data"]), json.loads(row["links"])
    return (
        0,
        dict(accounts=[], moves=[], projects=[], clients=[], categories=[], budgets=[]),
        {},
    )


def save(user, scope, rev, data, links):
    with db():
        db().execute(
            "insert or ignore into books values(?,?,0,'{}','{}')", (user, scope)
        )
        if (
            not db()
            .execute(
                "update books set rev=rev+1,data=?,links=? where user=? and scope=? and rev=?",
                (json.dumps(data), json.dumps(links), user, scope, rev),
            )
            .rowcount
        ):
            abort(409)


def unpack(value):
    header, encoded = value.split(",", 1)
    mime = header.split(";")[0][5:]
    require(mime in ["image/jpeg", "image/png", "application/pdf"])
    body = base64.b64decode(encoded, validate=True)
    require(len(body) <= 5000000)
    return mime, body


def require(test):
    if not test:
        abort(400)


def validate(data):
    def money(x):
        return type(x) == int and abs(x) < 10**12

    def label(x):
        require(
            isinstance(x, str)
            and 0 < len(x.strip()) <= 150
            and not banking.pan.search(x)
        )

    for category in data["categories"]:
        label(category)
    for key in ["accounts", "moves", "projects", "clients", "budgets"]:
        require(len({x["id"] for x in data[key]}) == len(data[key]))
        for x in data[key]:
            require(re.fullmatch("[0-9a-f-]{32,36}", x["id"]))
            if key != "budgets":
                label(x["name"])
    accounts = {a["id"]: a for a in data["accounts"]}
    for a in accounts.values():
        require(
            money(a["opening"]) and a["type"] in ("cash", "bank", "credit", "debit")
        )
        if a["type"] == "debit":
            require(accounts[a["bank"]]["type"] == "bank")
        else:
            require(not a.get("bank"))
    require(sum(a["type"] == "cash" for a in accounts.values()) <= 1)
    for m in data["moves"]:
        label(m["category"])
        require(m["account"] in accounts and money(m["amount"]) and m["amount"] >= 0)
        date.fromisoformat(m["date"])
        require(m["kind"] in ("expense", "income", "transfer", "adjust"))
        if m["kind"] == "transfer":
            require(
                m["to"] in accounts
                and accounts[m["to"]].get("bank", m["to"])
                != accounts[m["account"]].get("bank", m["account"])
            )
    for p in data["projects"]:
        require(money(p["price"]))
    for b in data["budgets"]:
        label(b["category"])
        require(money(b["amount"]) and b["amount"] > 0)


@app.route("/api/book", methods=["GET", "POST"])
def ledger():
    rev, data, links = book(g.uid, g.scope)
    if request.method == "POST":
        if request.json["rev"] != rev or request.json.get("owner") != g.user["name"]:
            abort(409)
        old = {m["file"] for m in data["moves"] if m.get("file")}
        previous_banks = {
            a["id"]: a["bank"] for a in data["accounts"] if a["type"] == "debit"
        }
        used = {m.get(side) for m in data["moves"] for side in ("account", "to")}
        data = request.json["data"]
        with db():
            try:
                for m in data["moves"]:
                    if m.get("upload"):
                        mime, body = unpack(m.pop("upload"))
                        m["file"] = secrets.token_hex(20)
                        db().execute(
                            "insert into files values(?,?,?,?,?)",
                            (g.uid, g.scope, m["file"], mime, body),
                        )
                    elif m.get("file"):
                        old.remove(m["file"])
                validate(data)
                for a in data["accounts"]:
                    if a["id"] in previous_banks and a["id"] in used:
                        require(a.get("bank") == previous_banks[a["id"]])
            except (AssertionError, KeyError, ValueError, TypeError):
                abort(400)
            db().executemany(
                "delete from files where user=? and id=?", [(g.uid, f) for f in old]
            )
            save(g.uid, g.scope, rev, data, links)
            rev += 1
    return dict(
        owner=g.user["name"],
        rev=rev,
        data=data,
        connected=bool(links),
        sync=[
            dict(name=v["name"], last=v.get("last"), error=v.get("error"))
            for v in links.values()
        ],
    )


@app.get("/api/file/<fid>")
def file(fid):
    row = (
        db()
        .execute("select * from files where user=? and id=?", (g.uid, fid))
        .fetchone()
    )
    if not row:
        abort(404)
    return (
        row["body"],
        200,
        {
            "Content-Type": row["mime"],
            "Content-Disposition": "attachment; filename=ticket."
            + row["mime"].split("/")[1],
        },
    )


@app.get("/api/export")
def export():
    # Keep both ledgers and receipt blobs in one SQLite snapshot.
    db().execute("BEGIN")
    result = {scope: book(g.uid, scope)[1] for scope in ["personal", "yjv"]}
    result["files"] = {
        r["id"]: "data:" + r["mime"] + ";base64," + base64.b64encode(r["body"]).decode()
        for r in db().execute("select * from files where user=?", (g.uid,))
    }
    db().commit()
    payload = json.dumps(result, ensure_ascii=False).encode()
    if "offset" in request.args:
        offset = request.args.get("offset", type=int)
        require(offset is not None and 0 <= offset < len(payload))
        version = hashlib.sha256(payload).hexdigest()
        if offset and request.args.get("version") != version:
            abort(409)
        return (
            payload[offset : offset + 2_000_000],
            200,
            {
                "Content-Type": "application/octet-stream",
                "X-Export-Version": version,
                "X-Export-Length": str(len(payload)),
            },
        )
    return (
        payload,
        200,
        {
            "Content-Disposition": "attachment; filename=nexo.json",
            "Content-Type": "application/json",
        },
    )


@app.post("/api/scan")
def scan():
    limit("scan:ip:" + request.remote_addr, 30)
    if g.user:
        limit("scan:user:" + str(g.uid), 30)
    try:
        mime, body = unpack(request.json["image"])
        img = ImageOps.exif_transpose(
            Image.open(io.BytesIO(body), formats=["JPEG", "PNG"])
        ).convert("L")
        img.thumbnail((2000, 2600))
        buf = io.BytesIO()
        img.save(buf, format="PNG")
        text = subprocess.run(
            ["tesseract", "stdin", "stdout", "-l", "spa", "--psm", "6"],
            input=buf.getvalue(),
            capture_output=True,
            timeout=18,
            check=True,
        ).stdout.decode()
    except Exception:
        abort(422)
    lines = text.strip().splitlines()

    def amounts(t):
        return re.findall(r"\d+(?:[.]\d{3})*[,\.]\d{2}\b", t)

    values = amounts(
        " ".join(x for x in lines if re.search(r"\b(total|importe|pagar)\b", x, re.I))
    ) or amounts(text)
    return dict(
        name=banking.clean(lines[0]) if lines else "",
        amount=(
            values[-1].replace(".", "")
            if values and "," in values[-1]
            else values[-1] if values else ""
        ),
    )


def sync(user, scope):
    rev, data, links = book(user, scope)
    for aid, link in links.items():
        draft = deepcopy(data)
        updated = deepcopy(link)
        try:
            account = next(a for a in draft["accounts"] if a["id"] == aid)
            banking.refresh(draft, account, updated)
            data = draft
            links[aid] = updated
        except Exception:
            link["error"] = True
    save(user, scope, rev, data, links)


@app.post("/api/bank/<action>")
def bank(action):
    if not banking.ready():
        abort(503)
    try:
        if action == "list":
            return dict(
                names=[
                    i["name"]
                    for i in banking.api(
                        "GET", "/aspsps", params={"country": "ES", "service": "AIS"}
                    )["aspsps"]
                ]
            )
        if action == "connect":
            name = request.json["name"]
            nonce = secrets.token_urlsafe(32)
            url = banking.start(name, nonce, g.scope)
            with db():
                db().execute(
                    "update sessions set state=? where token=?",
                    (json.dumps([nonce, name, g.scope, time.time()]), g.token),
                )
            return dict(url=url, syncToken=digest(nonce))
        if action == "sync":
            sync(g.uid, g.scope)
        elif action == "disconnect":
            rev, data, links = book(g.uid, g.scope)
            for sid in {v["session"] for v in links.values()}:
                banking.api("DELETE", "/sessions/" + sid)
            for a in data["accounts"]:
                if a["id"] in links:
                    a["seen"] = links[a["id"]]["seen"]
            save(g.uid, g.scope, rev, data, {})
        else:
            abort(404)
    except (banking.requests.RequestException, KeyError, ValueError):
        abort(502)
    return dict(ok=True)


@app.get("/api/callback")
def callback():
    with db():
        raw = (
            db()
            .execute("select state from sessions where token=?", (g.token,))
            .fetchone()[0]
        )
        if not raw:
            abort(403)
        nonce, name, scope, ts = json.loads(raw)
        if (
            not secrets.compare_digest(nonce, request.args.get("state", ""))
            or time.time() - ts > 900
        ):
            abort(403)
        if (
            not db()
            .execute(
                "update sessions set state=null where token=? and state=?",
                (g.token, raw),
            )
            .rowcount
        ):
            abort(403)
    try:
        rev, data, links = book(g.uid, scope)
        sid = banking.connect(data, links, name, request.args["code"])
        try:
            save(g.uid, scope, rev, data, links)
        except Exception:
            banking.api("DELETE", "/sessions/" + sid)
            raise
        if app.config.get("DEFER_BANK_SYNC"):
            g.pending_session = sid
            return redirect("/?bank=" + scope + "#sync=" + digest(nonce))
        sync(g.uid, scope)
        return redirect("/?bank=" + scope)
    except Exception:
        return redirect("/?bank=error")
