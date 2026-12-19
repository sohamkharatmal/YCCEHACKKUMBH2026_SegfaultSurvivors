"""SQLite persistence layer for PathoPredict users, sessions, and ML analyses."""
from __future__ import annotations

import json
import sqlite3
import uuid
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from .config import DB_PATH


def _connect() -> sqlite3.Connection:
    conn = sqlite3.connect(str(DB_PATH))
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


def init_db() -> None:
    with _connect() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS users (
                id TEXT PRIMARY KEY,
                full_name TEXT NOT NULL,
                email TEXT NOT NULL UNIQUE COLLATE NOCASE,
                password_hash TEXT NOT NULL,
                affiliation TEXT NOT NULL DEFAULT '',
                role TEXT NOT NULL DEFAULT 'Computational Researcher',
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS sessions (
                token TEXT PRIMARY KEY,
                user_id TEXT NOT NULL,
                created_at TEXT NOT NULL,
                expires_at TEXT NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS analyses (
                id TEXT PRIMARY KEY,
                created_at TEXT NOT NULL,
                file_name TEXT NOT NULL,
                pathogen TEXT,
                record_count INTEGER NOT NULL,
                top_threat_probability REAL,
                top_threat_prediction TEXT,
                top_organ TEXT,
                embedding_mode TEXT,
                payload_json TEXT NOT NULL
            )
            """
        )
        conn.commit()


# -------------------- User & Auth CRUD --------------------
def create_user(full_name: str, email: str, password_hash: str, role: str = "Computational Researcher") -> Dict[str, Any]:
    now = datetime.now(timezone.utc).isoformat()
    user_id = str(uuid.uuid4())
    clean_email = email.strip().lower()
    clean_name = full_name.strip()
    with _connect() as conn:
        conn.execute(
            """
            INSERT INTO users (id, full_name, email, password_hash, affiliation, role, created_at, updated_at)
            VALUES (?, ?, ?, ?, '', ?, ?, ?)
            """,
            (user_id, clean_name, clean_email, password_hash, role, now, now),
        )
        conn.commit()
        row = conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
    return dict(row)


def get_user_by_email(email: str) -> Optional[Dict[str, Any]]:
    clean_email = email.strip().lower()
    with _connect() as conn:
        row = conn.execute("SELECT * FROM users WHERE lower(email) = ?", (clean_email,)).fetchone()
    return dict(row) if row else None


def get_user_by_id(user_id: str) -> Optional[Dict[str, Any]]:
    with _connect() as conn:
        row = conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
    return dict(row) if row else None


def update_user_profile(user_id: str, full_name: str, affiliation: str = "", role: str = "Computational Researcher") -> Optional[Dict[str, Any]]:
    now = datetime.now(timezone.utc).isoformat()
    with _connect() as conn:
        conn.execute(
            """
            UPDATE users
            SET full_name = ?, affiliation = ?, role = ?, updated_at = ?
            WHERE id = ?
            """,
            (full_name.strip(), affiliation.strip(), role.strip() or "Computational Researcher", now, user_id),
        )
        conn.commit()
        row = conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
    return dict(row) if row else None


def update_user_password(user_id: str, new_password_hash: str) -> None:
    now = datetime.now(timezone.utc).isoformat()
    with _connect() as conn:
        conn.execute(
            "UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?",
            (new_password_hash, now, user_id),
        )
        conn.commit()


def create_session(token: str, user_id: str, expires_at: str) -> None:
    now = datetime.now(timezone.utc).isoformat()
    with _connect() as conn:
        # Opportunistically clean expired sessions
        conn.execute("DELETE FROM sessions WHERE expires_at <= ?", (now,))
        conn.execute(
            "INSERT INTO sessions (token, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)",
            (token, user_id, now, expires_at),
        )
        conn.commit()


def get_session_user(token: str) -> Optional[Dict[str, Any]]:
    now = datetime.now(timezone.utc).isoformat()
    with _connect() as conn:
        row = conn.execute(
            """
            SELECT u.* FROM sessions s
            JOIN users u ON u.id = s.user_id
            WHERE s.token = ? AND s.expires_at > ?
            """,
            (token, now),
        ).fetchone()
    return dict(row) if row else None


def delete_session(token: str) -> None:
    with _connect() as conn:
        conn.execute("DELETE FROM sessions WHERE token = ?", (token,))
        conn.commit()


def count_users() -> int:
    with _connect() as conn:
        row = conn.execute("SELECT COUNT(*) AS cnt FROM users").fetchone()
    return int(row["cnt"]) if row else 0


# -------------------- Analysis History CRUD --------------------
def save_analysis(
    analysis_id: str,
    file_name: str,
    pathogen: str,
    record_count: int,
    top_threat_probability: Optional[float],
    top_threat_prediction: Optional[str],
    top_organ: Optional[str],
    embedding_mode: str,
    payload: Dict[str, Any],
) -> None:
    created_at = datetime.now(timezone.utc).isoformat()
    with _connect() as conn:
        conn.execute(
            """
            INSERT OR REPLACE INTO analyses
            (id, created_at, file_name, pathogen, record_count,
             top_threat_probability, top_threat_prediction, top_organ,
             embedding_mode, payload_json)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                analysis_id,
                created_at,
                file_name,
                pathogen,
                record_count,
                top_threat_probability,
                top_threat_prediction,
                top_organ,
                embedding_mode,
                json.dumps(payload),
            ),
        )
        conn.commit()


def list_analyses(limit: int = 25) -> List[Dict[str, Any]]:
    with _connect() as conn:
        rows = conn.execute(
            """
            SELECT id, created_at, file_name, pathogen, record_count,
                   top_threat_probability, top_threat_prediction, top_organ,
                   embedding_mode
            FROM analyses
            ORDER BY created_at DESC
            LIMIT ?
            """,
            (limit,),
        ).fetchall()
    return [dict(r) for r in rows]


def get_analysis(analysis_id: str) -> Optional[Dict[str, Any]]:
    with _connect() as conn:
        row = conn.execute(
            "SELECT * FROM analyses WHERE id = ?",
            (analysis_id,),
        ).fetchone()
    if not row:
        return None
    data = dict(row)
    data["payload"] = json.loads(data.pop("payload_json"))
    return data


def delete_analysis(analysis_id: str) -> bool:
    with _connect() as conn:
        cur = conn.execute("DELETE FROM analyses WHERE id = ?", (analysis_id,))
        conn.commit()
    return cur.rowcount > 0
