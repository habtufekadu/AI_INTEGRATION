"""
db.py — all SQLite helpers live here.
Nothing in here knows about AI or HTTP — it's pure database code.
That separation is the point: DB logic stays simple and testable.
"""

import sqlite3
from pathlib import Path

# chat.db sits next to this file, inside server/.
# Path(__file__) = the absolute path of db.py itself,
# .parent = the server/ folder, so this works regardless of where
# you launch python from.
DB_PATH = Path(__file__).parent / "chat.db"


def get_conn():
    """
    Open a fresh connection to chat.db.

    Why a new connection per call instead of a global one:
      - SQLite connections aren't thread-safe by default.
      - FastAPI runs request handlers on worker threads.
      - Opening/closing per request is cheap for SQLite (it's a file).
      - For higher traffic you'd use a connection pool — later.
    """
    conn = sqlite3.connect(DB_PATH)
    # row_factory = sqlite3.Row makes rows behave like dicts,
    # so you can write row["content"] instead of row[2].
    # Huge readability win for learners.
    conn.row_factory = sqlite3.Row
    # SQLite does NOT enforce foreign keys unless you turn this on.
    # Without it, deleting a note would leave orphaned messages.
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


def init_db():
    """
    Create tables if they don't exist.
    Safe to call every startup — CREATE TABLE IF NOT EXISTS is idempotent.
    """
    conn = get_conn()
    conn.executescript("""
        -- One row per note. content is the grounding text.
        CREATE TABLE IF NOT EXISTS notes (
            id          INTEGER PRIMARY KEY AUTOINCREMENT,
            title       TEXT NOT NULL,
            content     TEXT NOT NULL,
            created_at  TEXT DEFAULT CURRENT_TIMESTAMP
        );

        -- One row per chat turn (user or assistant).
        -- note_id links each message to the note it belongs to.
        -- ON DELETE CASCADE: deleting a note auto-deletes its messages.
        -- provider records which AI answered ("Google" / "Groq" / "none")
        --   — NULL for user messages.
        CREATE TABLE IF NOT EXISTS messages (
            id          INTEGER PRIMARY KEY AUTOINCREMENT,
            note_id     INTEGER NOT NULL REFERENCES notes(id) ON DELETE CASCADE,
            role        TEXT NOT NULL,          -- "user" or "assistant"
            content     TEXT NOT NULL,
            provider    TEXT,                   -- "Google" | "Groq" | "none" | NULL
            created_at  TEXT DEFAULT CURRENT_TIMESTAMP
        );

        -- Index on note_id so loading a note's history is fast.
        CREATE INDEX IF NOT EXISTS idx_messages_note
            ON messages(note_id);
    """)
    conn.commit()
    conn.close()