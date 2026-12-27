"""Invoke the same Flask endpoints in a single-request process."""

import base64
import json
import os
import sys

import app


def main():
    event = json.load(sys.stdin)
    app.app.config["DEFER_BANK_SYNC"] = True
    if event.get("revoke"):
        app.banking.api("DELETE", "/sessions/" + event["revoke"])
        return {"status": 204}
    if event.get("maintenance"):
        if app.banking.ready():
            with app.app.app_context():
                rows = (
                    app.db()
                    .execute("SELECT user, scope FROM books WHERE links!='{}'")
                    .fetchall()
                )
                for user, scope in rows:
                    app.sync(user, scope)
        return {"status": 204}

    with app.app.test_client(use_cookies=False) as client:
        response = client.open(
            path=event["path"],
            base_url=os.environ["URL"],
            method=event["method"],
            headers=event["headers"],
            data=base64.b64decode(event["body"]),
            environ_overrides={"REMOTE_ADDR": event["ip"]},
        )
        if event["path"].split("?")[0] == "/api/me" and response.is_json:
            response.set_data(json.dumps(dict(response.json, uploadMB=3)))
        return {
            "pendingSession": getattr(app.g, "pending_session", None),
            "status": response.status_code,
            "headers": dict(response.headers),
            "body": base64.b64encode(response.data).decode(),
        }


if __name__ == "__main__":
    json.dump(main(), sys.stdout)
