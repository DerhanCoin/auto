#!/usr/bin/env python
"""Database backup script for TikTok Scam Shield."""
import os
import sys
import json
import shutil
import sqlite3
from datetime import datetime
from pathlib import Path

BACKUP_DIR = Path(__file__).parent.parent / "backups"


def get_db_path() -> Path:
    db_url = os.getenv("DATABASE_URL", "sqlite+aiosqlite:///./data/scam_shield.db")
    if db_url.startswith("sqlite"):
        path = db_url.split("///")[-1]
        return Path(path).resolve()
    raise ValueError(f"Unsupported database URL for backup: {db_url}")


def ensure_backup_dir() -> Path:
    BACKUP_DIR.mkdir(parents=True, exist_ok=True)
    return BACKUP_DIR


def backup_sqlite(db_path: Path, backup_dir: Path) -> str:
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    backup_filename = f"scam_shield_{timestamp}.db"
    backup_path = backup_dir / backup_filename
    shutil.copy2(str(db_path), str(backup_path))
    print(f"Backup created: {backup_path}")
    return str(backup_path)


def export_json(db_path: Path, backup_dir: Path) -> str:
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    backup_filename = f"scam_shield_{timestamp}.json"
    backup_path = backup_dir / backup_filename

    conn = sqlite3.connect(str(db_path))
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()

    cursor.execute("SELECT name FROM sqlite_master WHERE type='table'")
    tables = [row[0] for row in cursor.fetchall()]

    data = {}
    for table in tables:
        cursor.execute(f"SELECT * FROM {table}")
        rows = [dict(row) for row in cursor.fetchall()]
        data[table] = rows

    conn.close()

    with open(backup_path, "w") as f:
        json.dump(data, f, indent=2, default=str)

    print(f"JSON export created: {backup_path}")
    return str(backup_path)


def main():
    db_path = get_db_path()
    backup_dir = ensure_backup_dir()

    if not db_path.exists():
        print(f"Error: Database not found at {db_path}", file=sys.stderr)
        sys.exit(1)

    mode = sys.argv[1] if len(sys.argv) > 1 else "sqlite"

    if mode == "json":
        export_json(db_path, backup_dir)
    elif mode == "sqlite":
        backup_sqlite(db_path, backup_dir)
    else:
        print(f"Unknown mode: {mode}. Use 'sqlite' or 'json'", file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()
