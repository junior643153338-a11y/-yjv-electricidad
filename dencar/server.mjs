// Node 24. Keep DENCAR_DB outside the public directory.
// Approve a verified pending owner once with: node server.mjs approve <registration-id>
import { DatabaseSync } from "node:sqlite";
import { createServer } from "node:http";
import { createReadStream, mkdirSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, extname } from "node:path";
import { scrypt, randomBytes, timingSafeEqual, createHash } from "node:crypto";
import { promisify } from "node:util";
import { apply, visible, empty, roles, check } from "./operations.js";
process.umask(0o077);
const file = process.env.DENCAR_DB || homedir() + "/.dencar/app.sqlite";
mkdirSync(dirname(file), { recursive: true });
const sql = new DatabaseSync(file);
sql.exec(
  "PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000; CREATE TABLE IF NOT EXISTS data(id INTEGER PRIMARY KEY,body TEXT); CREATE TABLE IF NOT EXISTS auth(id TEXT PRIMARY KEY,salt TEXT,hash TEXT); CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,id TEXT,expiry INTEGER); CREATE TABLE IF NOT EXISTS pending(id TEXT PRIMARY KEY,login TEXT,salt TEXT,hash TEXT)",
);
const load = () =>
  JSON.parse(
    sql.prepare("SELECT body FROM data WHERE id=1").get()?.body || "null",
  ) || empty();
function transaction(fn) {
  sql.exec("BEGIN IMMEDIATE");
  try {
    const db = load();
    const result = fn(db);
    db.version++;
    sql
      .prepare("INSERT OR REPLACE INTO data VALUES(1,?)")
      .run(JSON.stringify(db));
    sql.exec("COMMIT");
    return result;
  } catch (e) {
    sql.exec("ROLLBACK");
    throw e;
  }
}
if (process.argv[2] === "approve") {
  transaction((db) => {
    const row = sql
      .prepare("SELECT * FROM pending WHERE id=?")
      .get(process.argv[3]);
    check(row && !db.accounts.length);
    db.accounts.push({
      id: row.id,
      login: row.login,
      name: "Propietario",
      role: roles[0],
      active: true,
    });
    sql
      .prepare("INSERT INTO auth VALUES(?,?,?)")
      .run(row.id, row.salt, row.hash);
    sql.exec("DELETE FROM pending");
  });
  process.exit(0);
}
const digest = (v) => createHash("sha256").update(v).digest("hex");
async function password(value, salt = randomBytes(16).toString("hex")) {
  check(
    typeof value === "string" && value.length >= 12 && value.length <= 160,
    "La clave debe tener de 12 a 160 caracteres.",
  );
  const hash = await promisify(scrypt)(value, salt, 64, {
    N: 32768,
    r: 8,
    p: 3,
    maxmem: 67108864,
  });
  return { salt, hash: hash.toString("hex") };
}
const limits = new Map();
function limit(name, max) {
  const minute = Math.floor(Date.now() / 60000);
  const current = limits.get(name);
  const count = current?.minute === minute ? current.count + 1 : 1;
  limits.set(name, { minute, count });
  check(count <= max, "Demasiados intentos. Esperá un minuto.");
}
const cookie = "dc_session";
const cookieOptions =
  "; Path=/; HttpOnly; SameSite=Lax" +
  (process.env.LOCAL_TEST ? "" : "; Secure");
async function api(req, res) {
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Cache-Control", "no-store");
  check(
    req.method === "POST" &&
      req.headers["content-type"] === "application/json" &&
      req.headers["x-dencar"] === "1",
  );
  let raw = "";
  req.setEncoding("utf8");
  for await (const chunk of req) {
    raw += chunk;
    check(raw.length <= 16000);
  }
  const { action, data = {}, version } = JSON.parse(raw);
  const session = digest(
    (req.headers.cookie || "").match(/(?:^|; *)dc_session=([^;]+)/)?.[1] || "",
  );
  const now = Date.now();
  sql.prepare("DELETE FROM sessions WHERE expiry<=?").run(now);
  const account = sql
    .prepare("SELECT id FROM sessions WHERE token=?")
    .get(session)?.id;
  const user = load().accounts.find((a) => a.id === account && a.active);
  if (action === "lead") {
    limit("lead", 12);
    transaction((db) => apply(db, null, action, data));
    return {};
  }
  if (action === "logout") {
    sql.prepare("DELETE FROM sessions WHERE token=?").run(session);
    res.setHeader("Set-Cookie", cookie + "=; Max-Age=0" + cookieOptions);
    return {};
  }
  if (action === "register" || action === "login") {
    limit("login", 20);
    const login = String(data.login).trim().toLowerCase();
    if (action === "register") {
      check(/^[a-z0-9._@-]{3,80}$/.test(login), "Usuario no válido");
      const row = await password(data.password);
      check(!load().accounts.length, "Ya existe un propietario");
      const request = crypto.randomUUID();
      sql
        .prepare("INSERT INTO pending VALUES(?,?,?,?)")
        .run(request, login, row.salt, row.hash);
      return { request };
    }
    const target = load().accounts.find((a) => a.login === login && a.active);
    const stored =
      target && sql.prepare("SELECT * FROM auth WHERE id=?").get(target.id);
    const test = await password(data.password, stored?.salt);
    check(
      stored &&
        timingSafeEqual(Buffer.from(test.hash), Buffer.from(stored.hash)) &&
        load().accounts.some((a) => a.id === target.id && a.active),
      "Acceso no válido",
    );
    const token = randomBytes(32).toString("hex");
    sql
      .prepare("INSERT INTO sessions VALUES(?,?,?)")
      .run(digest(token), target.id, now + 43200000);
    res.setHeader(
      "Set-Cookie",
      cookie + "=" + token + "; Max-Age=43200" + cookieOptions,
    );
    return {};
  }
  if (!user) {
    if (action === "read") return { setup: !load().accounts.length };
    res.statusCode = 401;
    throw Error("Sesión caducada. Volvé a ingresar.");
  }
  if (action !== "read") {
    if (action === "account") check(user.role === roles[0]);
    const credentials =
      action === "account" ? await password(data.password) : null;
    transaction((db) => {
      check(
        db.version === version,
        "Hubo cambios. Actualizá el panel antes de guardar.",
      );
      apply(db, user, action, data);
      if (credentials)
        sql
          .prepare("INSERT INTO auth VALUES(?,?,?)")
          .run(db.accounts.at(-1).id, credentials.salt, credentials.hash);
      if (action === "toggle")
        sql.prepare("DELETE FROM sessions WHERE id=?").run(data.id);
    });
  }
  return { user, db: visible(load(), user) };
}
const types = {
  ".html": "text/html",
  ".css": "text/css",
  ".js": "text/javascript",
  ".png": "image/png",
  ".webp": "image/webp",
  ".mp4": "video/mp4",
  ".webmanifest": "application/manifest+json",
  ".woff2": "font/woff2",
};
createServer(async (req, res) => {
  try {
    const path = new URL(req.url, "http://localhost").pathname;
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader(
      "Content-Security-Policy",
      "default-src 'self'; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; form-action 'self'",
    );
    if (path === "/api") {
      res.end(JSON.stringify(await api(req, res)));
      return;
    }
    if (path === "/mode.js") {
      res.setHeader("Content-Type", "text/javascript");
      res.end("export const demo=false");
      return;
    }
    const name = path === "/" ? "index.html" : path.slice(1);
    const mime = types[extname(name)];
    if (!mime || !/^(media\/)?[a-z0-9-]+\.[a-z0-9]+$/.test(name)) {
      res.writeHead(404).end();
      return;
    }
    const source = new URL(name, import.meta.url);
    const size = statSync(source).size;
    res.setHeader("Content-Type", mime);
    res.setHeader("Accept-Ranges", "bytes");
    let start = 0,
      end = size - 1;
    const range = req.headers.range?.match(/^bytes=(\d+)-(\d*)$/);
    if (range) {
      start = +range[1];
      if (range[2]) end = Math.min(end, +range[2]);
      if (start > end) {
        res.writeHead(416).end();
        return;
      }
      res.statusCode = 206;
      res.setHeader("Content-Range", "bytes " + start + "-" + end + "/" + size);
    }
    res.setHeader("Content-Length", end - start + 1);
    createReadStream(source, { start, end }).pipe(res);
  } catch (e) {
    if (!res.headersSent) {
      res.statusCode = res.statusCode === 401 ? 401 : 400;
      res.end(
        JSON.stringify({
          error:
            e.constructor === Error && !e.code
              ? e.message
              : "Solicitud incorrecta",
        }),
      );
    } else res.end();
  }
}).listen(Number(process.env.PORT || 8189), "0.0.0.0");
