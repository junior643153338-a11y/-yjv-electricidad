import time
import sqlite3
import sys
from datetime import date
import app


def backup():
    root = app.folder / "backups"
    root.mkdir(exist_ok=True)
    path = root / (date.today().isoformat() + ".db")
    if not path.exists():
        tmp = path.with_suffix(".tmp")
        with sqlite3.connect(tmp) as dest:
            app.db().backup(dest)
        tmp.replace(path)
    for old in root.glob("*.db"):
        if time.time() - old.stat().st_mtime >= 7 * 86400:
            old.unlink()


def run():
    with app.app.app_context():
        backup()
        if app.banking.ready():
            for user, scope in (
                app.db()
                .execute("select user,scope from books where links!='{}'")
                .fetchall()
            ):
                try:
                    app.sync(user, scope)
                except Exception:
                    print("Sincronización pendiente", flush=True)


if __name__ == "__main__":
    while True:
        run()
        if "--loop" not in sys.argv:
            break
        time.sleep(6 * 3600)
