import os, tempfile, secrets, unittest, uuid, sqlite3
from unittest.mock import patch
from pathlib import Path

sandbox = tempfile.TemporaryDirectory()
os.environ["DATA_DIR"] = sandbox.name
import app, banking, maintenance


def row(ref="abc", amount="50.00", merchant="Mercadona"):
    return dict(
        entry_reference=ref,
        booking_date="2026-08-21",
        status="BOOK",
        credit_debit_indicator="DBIT",
        transaction_amount=dict(amount=amount, currency="EUR"),
        creditor=dict(name=merchant),
    )


class Imports(unittest.TestCase):
    def setUp(self):
        self.link = {"seen": [], "remote": "test"}
        self.account = dict(id="a", type="bank")
        self.data = dict(moves=[], accounts=[self.account])

    def apply(self, rows):
        return banking.reconcile(self.data, self.account, self.link, rows)

    def test_repeated_pages(self):
        self.assertEqual(self.apply([row(), row(), row("second")]), -10000)
        self.assertEqual(self.apply([row("second"), row()]), 0)
        self.assertEqual(len(self.data["moves"]), 2)
        self.assertEqual(self.data["moves"][0]["category"], "Alimentación")

    def test_without_id(self):
        rows = [row(None), row(None), dict(row(), status="PDNG")]
        self.apply(rows)
        self.apply(rows)
        self.assertEqual(len(self.data["moves"]), 2)

    def test_debit_and_transfer_matches(self):
        self.data["accounts"].append(dict(id="debit", bank="a", type="debit"))
        self.data["accounts"].append(dict(id="cash", type="cash"))
        self.data["moves"] = [
            dict(
                account="debit",
                kind="expense",
                amount=5000,
                date="2026-08-21",
                name="Mercadona",
            ),
            dict(
                account="a", kind="transfer", amount=10000, to="cash", date="2026-08-21"
            ),
        ]
        self.apply([row(), row("atm", "100.00", "Cajero")])
        self.assertEqual(len(self.data["moves"]), 2)

    def test_purchase_before_same_amount_transfer(self):
        self.data["accounts"].append(dict(id="cash", type="cash"))
        self.data["moves"].append(
            dict(
                name="Cajero",
                kind="transfer",
                account="a",
                to="cash",
                amount=5000,
                date="2026-08-21",
            )
        )
        self.apply([row(), row("atm", merchant="Retirada de efectivo")])
        self.assertEqual(
            [m["name"] for m in self.data["moves"]], ["Cajero", "Mercadona"]
        )

    def test_atm(self):
        self.apply(
            [
                row(merchant="Retirada de efectivo"),
                dict(
                    row("second"),
                    debtor={"name": "Ingreso de efectivo"},
                    credit_debit_indicator="CRDT",
                ),
            ]
        )
        out, deposit = self.data["moves"]
        self.assertEqual(out["kind"], "transfer")
        self.assertEqual(out["to"], deposit["account"])
        self.assertEqual(deposit["to"], "a")

    def test_credit_refund(self):
        self.account["type"] = "credit"
        self.data["moves"].append(
            dict(
                name="Mercadona",
                kind="income",
                account="a",
                amount=5000,
                date="2026-08-21",
            )
        )
        refund = dict(
            row(), credit_debit_indicator="CRDT", debtor={"name": "Mercadona"}
        )
        self.apply([refund])
        self.assertEqual(len(self.data["moves"]), 1)

    def test_settlement(self):
        self.apply([row(merchant="Liquidación tarjeta")])
        self.assertEqual(self.data["moves"][0]["kind"], "adjust")

    def test_balance_pages_and_reconnect(self):
        with patch.object(
            banking,
            "api",
            side_effect=[
                {"transactions": [row()], "continuation_key": "next"},
                {"transactions": [row()]},
                {
                    "balances": [
                        dict(
                            balance_type="CLBD",
                            balance_amount=dict(amount="1950.00", currency="EUR"),
                        )
                    ]
                },
            ],
        ):
            banking.refresh(self.data, self.account, self.link)
        self.assertEqual(self.account["opening"], 200000)
        self.account.update(identity=banking.key("test"), seen=self.link["seen"])
        new = {}
        with patch.object(
            banking,
            "api",
            return_value=dict(
                session_id="test",
                accounts=[dict(currency="EUR", identification_hash="test", uid="new")],
            ),
        ):
            banking.connect(self.data, new, "Banco", "code")
        self.link = new["a"]
        self.assertEqual(self.apply([row()]), 0)


class Privacy(unittest.TestCase):
    def setUp(self):
        self.client = app.app.test_client()
        self.headers = {"X-Nexo": "1"}
        self.creds = dict(
            name="user" + secrets.token_hex(4), password=secrets.token_urlsafe(20)
        )
        self.assertEqual(self.post("register", self.creds).status_code, 200)

    def post(self, path, data):
        return self.client.post("/api/" + path, json=data, headers=self.headers)

    def test_scan_quotas(self):
        with patch.object(app, "limit") as check:
            self.post("scan", {})
            keys = [call.args[0] for call in check.call_args_list]
            self.assertIn("scan:ip:127.0.0.1", keys)
            self.assertTrue(any(k.startswith("scan:user:") for k in keys))

    def test_session(self):
        self.post("logout", {})
        self.assertEqual(self.client.get("/api/book").status_code, 401)
        self.assertEqual(self.post("login", self.creds).status_code, 200)
        self.assertEqual(
            self.client.post("/api/delete", json=self.creds).status_code, 403
        )
        self.assertEqual(self.post("delete", self.creds).status_code, 200)
        self.assertEqual(self.post("login", self.creds).status_code, 401)

    def test_storage_and_isolation(self):
        data = self.client.get("/api/book").json
        aid = uuid.uuid4().hex
        data["data"]["accounts"].append(
            dict(name="Banco", type="bank", id=aid, opening=200000)
        )
        data["data"]["moves"].append(
            dict(
                account=aid,
                name="Factura",
                id=uuid.uuid4().hex,
                amount=5000,
                date="2026-12-01",
                kind="expense",
                category="Otros",
                upload="data:application/pdf;base64,JVBERg==",
            )
        )
        r = self.post("book", data)
        self.assertEqual(r.status_code, 200)
        self.assertEqual(self.post("book", data).status_code, 409)
        fid = r.json["data"]["moves"][0]["file"]
        self.assertEqual(self.client.get("/api/file/" + fid).data, b"%PDF")
        self.assertEqual(
            self.client.get("/api/book?scope=yjv").json["data"]["accounts"], []
        )
        self.assertIn(fid, self.client.get("/api/export").json["files"])
        with app.app.app_context():
            maintenance.backup()
        with sqlite3.connect(next(Path(sandbox.name).glob("backups/*.db"))) as con:
            self.assertEqual(con.execute("pragma integrity_check").fetchone()[0], "ok")
        self.post("logout", {})
        self.post("register", dict(self.creds, name="other"))
        self.assertEqual(self.client.get("/api/file/" + fid).status_code, 404)
        self.assertEqual(self.client.get("/api/book").json["data"]["moves"], [])
