#!/usr/bin/env python
"""Database restore script for TikTok Scam Shield."""
import os
import sys
import json
import shutil
import sqlite3
from pathlib import Path

BACKUP_DIR = Path(__file__).parent.parent / "backups"


def get_db_path() -> Path:
    db_url = os.getenv("DATABASE_URL", "sqlite+aiosqlite:///./data/scam_shield.db")
    if db_url.startswith("sqlite"):
        path = db_url.split("///")[-1]
        return Path(path).resolve()
    raise ValueError(f"Unsupported database URL for restore: {db_url}")


def restore_sqlite(backup_path: Path, db_path: Path):
    if not backup_path.exists():
        print(f"Error: Backup file not found: {backup_path}", file=sys.stderr)
        sys.exit(1)

    db_path.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(str(backup_path), str(db_path))
    print(f"Database restored from: {backup_path}")


def restore_json(backup_path: Path, db_path: Path):
    if not backup_path.exists():
        print(f"Error: Backup file not found: {backup_path}", file=sys.stderr)
        sys.exit(1)

    with open(backup_path, "r") as f:
        data = json.load(f)

    if db_path.exists():
        db_path.unlink()

    conn = sqlite3.connect(str(db_path))
    cursor = conn.cursor()

    for table_name, rows in data.items():
        if not rows:
            continue

        columns = list(rows[0].keys())
        placeholders = ", ".join(["?"] * len(columns))
        col_names = ", ".join(columns)
        create_cols = []

        for row in rows:
            for col, val in row.items():
                col_type = "TEXT"
                if isinstance(val, int):
                    col_type = "INTEGER"
                elif isinstance(val, float):
                    col_type = "REAL"
                create_cols.append((col, col_type))

        seen = set()
        unique_cols = []
        for col, ctype in create_cols:
            if col not in seen:
                seen.add(col)
                unique_cols.append((col, ctype))

        col_defs = ", ".join(f'"{col}" {ctype}' for col, ctype in unique_cols)
        cursor.execute(f'CREATE TABLE IF NOT EXISTS "{table_name}" ({col_defs})')

        for row in rows:
            values = [row.get(col) for col in columns]
            cursor.execute(
                f'INSERT OR REPLACE INTO "{table_name}" ({col_names}) VALUES ({placeholders})',
                values,
            )

    conn.commit()
    conn.close()
    print(f"Database restored from JSON: {backup_path}")


def main():
    if len(sys.argv) < 2:
        print("Usage: python restore_db.py <backup_file>", file=sys.stderr)
        sys.exit(1)

    backup_file = sys.argv[1]
    backup_path = Path(backup_file)

    if not backup_path.is_absolute():
        backup_path = BACKUP_DIR / backup_path

    if not backup_path.exists():
        print(f"Error: Backup file not found: {backup_path}", file=sys.stderr)
        sys.exit(1)

    db_path = get_db_path()

    if backup_path.suffix == ".json":
        restore_json(backup_path, db_path)
    else:
        restore_sqlite(backup_path, db_path)


if __name__ == "__main__":
    main()
