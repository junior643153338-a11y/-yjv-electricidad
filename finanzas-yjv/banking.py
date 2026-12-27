"""Enable Banking AIS. Only persist pseudonymous references and EUR ledger fields."""

import os, re, time, hashlib, uuid
from datetime import datetime, timezone, timedelta
from decimal import Decimal
from collections import Counter
from pathlib import Path
import requests, jwt

pan = re.compile(r"(?<!\d)(?:\d[ -]?){12,18}\d(?!\d)")


def clean(value):
    return pan.sub("[oculto]", value)[:100]


def ready():
    return bool(
        os.getenv("EB_APP_ID")
        and (
            os.getenv("EB_KEY")
            or (os.getenv("EB_KEY_FILE") and Path(os.environ["EB_KEY_FILE"]).is_file())
        )
        and os.getenv("EB_REDIRECT", "").startswith("https://")
    )


def api(method, path, **kwargs):
    now = int(time.time())
    token = jwt.encode(
        {
            "iss": "enablebanking.com",
            "aud": "api.enablebanking.com",
            "iat": now,
            "exp": now + 600,
        },
        os.getenv("EB_KEY") or Path(os.environ["EB_KEY_FILE"]).read_bytes(),
        algorithm="RS256",
        headers={"kid": os.environ["EB_APP_ID"]},
    )
    r = requests.request(
        method,
        "https://api.enablebanking.com" + path,
        headers={"Authorization": "Bearer " + token},
        timeout=25,
        **kwargs,
    )
    if method == "DELETE" and r.status_code in (200, 204, 404):
        return
    r.raise_for_status()
    return r.json()


def start(name, state, scope):
    until = datetime.now(timezone.utc) + timedelta(days=89)
    return api(
        "POST",
        "/auth",
        json=dict(
            access=dict(valid_until=until.strftime("%Y-%m-%dT%H:%M:%SZ")),
            aspsp=dict(country="ES", name=name),
            state=state,
            redirect_url=os.environ["EB_REDIRECT"],
            psu_type="business" if scope == "yjv" else "personal",
            language="es",
        ),
    )["url"]


def key(value):
    return hashlib.sha256(value.encode()).hexdigest()


def uid():
    return uuid.uuid4().hex


def cents(money):
    if money["currency"] != "EUR":
        raise ValueError()
    return int(Decimal(money["amount"]) * 100)


def connect(data, links, name, code):
    session = api("POST", "/sessions", json={"code": code})
    sid = session["session_id"]
    try:
        add_accounts(data, links, name, session)
        if not any(link["session"] == sid for link in links.values()):
            raise ValueError("No EUR account")
    except Exception:
        api("DELETE", "/sessions/" + sid)
        raise
    return sid


def add_accounts(data, links, name, session):
    for item in session["accounts"]:
        if item.get("currency") != "EUR":
            continue
        identity = key(item["identification_hash"])
        account = next(
            (a for a in data["accounts"] if a.get("identity") == identity), None
        )
        if not account:
            account = dict(
                id=uid(),
                identity=identity,
                name=clean(name) + " · " + str(len(data["accounts"]) + 1),
                opening=0,
                type="credit" if item.get("cash_account_type") == "CARD" else "bank",
            )
            data["accounts"].append(account)
        links[account["id"]] = dict(
            name=clean(name),
            session=session["session_id"],
            remote=item["uid"],
            seen=links.get(account["id"], {}).get("seen", account.pop("seen", [])),
        )


def classify(text):
    for pattern, label in [
        ("mercadona|lidl|carrefour|supermerc|aldi", "Alimentación"),
        ("repsol|metro|uber|cepsa|renfe", "Transporte"),
        ("leroy|bricomart|obramat", "Materiales"),
        ("alquiler|hipoteca|iberdrola", "Vivienda"),
        ("netflix|spotify|cine", "Ocio"),
        ("restaurante|cafe|bar ", "Restauración"),
    ]:
        if re.search(pattern, text, re.I):
            return label
    return "Otros"


def match_manual(
    moves, account_ids, day, amount, income, kind, name, transfer_types, account_types
):
    for m in moves:
        if m["date"] != day or m["amount"] != amount:
            continue
        transfer = m["kind"] == "transfer"
        side = "to" if income and transfer else "account"
        if m.get(side) not in account_ids or m.get("matched_" + side):
            continue
        if transfer:
            other = m["account"] if income else m["to"]
            if (
                account_types.get(other) not in transfer_types
                and m.get("name", "").casefold() != name.casefold()
            ):
                continue
        elif (
            m.get("imported")
            or m["kind"] != kind
            or m["name"].casefold() != name.casefold()
        ):
            continue
        m["matched_" + side] = True
        return True
    return False


def cash_transfer(data, account, movement, income):
    cash = next((a for a in data["accounts"] if a["type"] == "cash"), None)
    if not cash:
        cash = dict(
            id=uid(), type="cash", name="Efectivo", opening=0, checkOpening=True
        )
        data["accounts"].append(cash)
    movement.update(
        kind="transfer",
        category="Transferencia",
        method="Cajero",
        account=cash["id"] if income else account["id"],
        to=account["id"] if income else cash["id"],
    )
    movement["matched_to" if income else "matched_account"] = True


def reconcile(data, account, link, rows):
    seen = set(link["seen"])
    counts = Counter()
    total = 0
    account_ids = {account["id"]} | {
        a["id"] for a in data["accounts"] if a.get("bank") == account["id"]
    }
    account_types = {a["id"]: a["type"] for a in data["accounts"]}
    for row in rows:
        if row["status"] != "BOOK":
            continue
        amount = abs(cents(row["transaction_amount"]))
        income = row["credit_debit_indicator"] == "CRDT"
        day = (
            row.get("booking_date") or row.get("value_date") or row["transaction_date"]
        )
        merchant = (row.get("debtor" if income else "creditor") or {}).get("name")
        note = " ".join(row.get("remittance_information") or [])
        name = clean(merchant or note or "Movimiento bancario")
        ref = row.get("entry_reference") or row.get("transaction_id")
        if not ref:
            signature = f"{day}:{income}:{amount}:{name}:{note}"
            counts[signature] += 1
            ref = signature + ":" + str(counts[signature])
        fingerprint = key(str(ref))
        if fingerprint in seen:
            continue
        seen.add(fingerprint)
        total += amount if income else -amount
        kind = "income" if income else "expense"
        text = name + " " + note
        if re.search(
            r"liquidaci[oó]n.*tarjeta|pago.*tarjeta de cr[eé]dito|credit card payment",
            text,
            re.I,
        ):
            kind = "adjust"
        code = row.get("bank_transaction_code") or {}
        description = code.get("description") or ""
        cash_pattern = (
            r"ingreso (?:de )?efectivo|depósito (?:de )?efectivo|cash deposit"
            if income
            else r"retirada (?:de )?(?:efectivo|cajero)|reintegro (?:en )?cajero|cash withdrawal|atm withdrawal"
        )
        is_cash = re.search(
            cash_pattern, text + " " + description, re.I
        ) and not re.search(r"comisi[oó]n|fee", text, re.I)
        transfer_types = set()
        if is_cash or name.casefold() == "cajero":
            transfer_types.add("cash")
        elif kind == "adjust":
            transfer_types.update(["bank", "debit"] if income else ["credit"])
        elif re.search(
            r"\b(transferencia|traspaso|transfer)\b", text + " " + description, re.I
        ):
            transfer_types.update(["bank", "debit"])
        if match_manual(
            data["moves"],
            account_ids,
            day,
            amount,
            income,
            kind,
            name,
            transfer_types,
            account_types,
        ):
            continue
        card = (
            account["type"] == "credit"
            or row.get("merchant_category_code")
            or code.get("sub_code") in ["POSD", "POSP", "CDPT"]
            or re.search("tarjeta|card|tpv", text + " " + description, re.I)
        )
        category = "Otros ingresos" if income else classify(text)
        movement = dict(
            id=uid(),
            date=day,
            name=name,
            amount=amount,
            kind=kind,
            negative=not income,
            account=account["id"],
            category="Liquidación" if kind == "adjust" else category,
            imported=True,
            method="Tarjeta" if card else "Banco",
        )
        if is_cash:
            cash_transfer(data, account, movement, income)
        data["moves"].append(movement)
    link["seen"] = sorted(seen)
    return total


def refresh(data, account, link):
    path = "/accounts/" + link["remote"]
    since = (datetime.now(timezone.utc) - timedelta(days=90)).date().isoformat()
    params = {"date_from": since, "transaction_status": "BOOK"}
    rows = []
    while True:
        page = api("GET", path + "/transactions", params=params)
        rows.extend(page["transactions"])
        if not page.get("continuation_key"):
            break
        params["continuation_key"] = page["continuation_key"]
    opening = None
    if not account.get("initialized"):
        try:
            balances = api("GET", path + "/balances")["balances"]
        except requests.HTTPError:
            balances = []
        booked = next(
            (
                b
                for typ in ["ITBD", "CLBD", "ITAV", "CLAV"]
                for b in balances
                if b["balance_type"] == typ
            ),
            None,
        )
        if booked:
            opening = cents(booked["balance_amount"])
    net = reconcile(data, account, link, rows)
    if opening is not None:
        account["opening"] = opening - net
    if not account.get("initialized"):
        account["checkOpening"] = opening is None
    account["initialized"] = True
    link.update(last=datetime.now(timezone.utc).isoformat(), error=False)
