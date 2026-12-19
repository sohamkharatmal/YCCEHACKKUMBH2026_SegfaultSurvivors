"""SQLite persistence layer for PathoPredict analyses and model predictions."""
import json
import sqlite3
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional
from .config import DB_PATH


def _connect() -> sqlite3.Connection:
    conn = sqlite3.connect(str(DB_PATH))
    conn.row_factory = sqlite3.Row
    return conn


def init_db() -> None:
    with _connect() as conn:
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
