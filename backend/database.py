import json
import sqlite3
from pathlib import Path
from typing import Any

DB_PATH = Path(__file__).resolve().parent / "journal.sqlite3"

def connect() -> sqlite3.Connection:
    db = sqlite3.connect(DB_PATH)
    db.row_factory = sqlite3.Row
    return db

def initialize() -> None:
    with connect() as db:
        db.executescript("""
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT NOT NULL UNIQUE COLLATE NOCASE,
            full_name TEXT NOT NULL,
            password_hash TEXT NOT NULL,
            password_salt TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS entries (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            payload TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS watchlist (
            user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            kinopoisk_id INTEGER NOT NULL,
            payload TEXT NOT NULL,
            PRIMARY KEY (user_id, kinopoisk_id)
        );
        CREATE TABLE IF NOT EXISTS favorites (
            user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            kinopoisk_id INTEGER NOT NULL,
            PRIMARY KEY (user_id, kinopoisk_id)
        );
        CREATE TABLE IF NOT EXISTS user_profiles (
            user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
            bio TEXT NOT NULL DEFAULT '',
            avatar_url TEXT,
            cover_url TEXT
        );
        CREATE TABLE IF NOT EXISTS follows (
            follower_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            followed_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            PRIMARY KEY (follower_id, followed_id)
        );
        CREATE TABLE IF NOT EXISTS profile_covers (
            user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
            image BLOB NOT NULL,
            media_type TEXT NOT NULL,
            revision INTEGER NOT NULL
        );
        CREATE TABLE IF NOT EXISTS profile_cover_settings (
            user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
            position_x REAL NOT NULL DEFAULT 50,
            position_y REAL NOT NULL DEFAULT 50,
            zoom REAL NOT NULL DEFAULT 1
        );
        CREATE TABLE IF NOT EXISTS profile_avatars (
            user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
            image BLOB NOT NULL,
            source BLOB NOT NULL,
            source_type TEXT NOT NULL,
            crop_x REAL NOT NULL,
            crop_y REAL NOT NULL,
            zoom REAL NOT NULL,
            rotation REAL NOT NULL,
            revision INTEGER NOT NULL
        );
        CREATE INDEX IF NOT EXISTS follows_followed ON follows(followed_id);
        """)

def encode(value: Any) -> str:
    return json.dumps(value, ensure_ascii=False, default=str)

def decode(value: str) -> dict[str, Any]:
    return json.loads(value)