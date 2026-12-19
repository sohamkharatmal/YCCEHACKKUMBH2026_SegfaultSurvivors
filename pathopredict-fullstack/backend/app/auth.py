"""Secure password hashing and session token helpers (stdlib-only, zero extra deps)."""
from __future__ import annotations

import hashlib
import hmac
import secrets
from datetime import datetime, timedelta, timezone

PBKDF2_ITERATIONS = 200_000


def hash_password(password: str) -> str:
    """Hash a password with PBKDF2-HMAC-SHA256 and a random 16-byte salt."""
    salt = secrets.token_hex(16)
    digest = hashlib.pbkdf2_hmac(
        "sha256",
        password.encode("utf-8"),
        salt.encode("utf-8"),
        PBKDF2_ITERATIONS,
    ).hex()
    return f"pbkdf2_sha256${PBKDF2_ITERATIONS}${salt}${digest}"


def verify_password(password: str, stored_hash: str) -> bool:
    """Verify a plaintext password against a stored PBKDF2-HMAC-SHA256 hash."""
    try:
        scheme, iter_str, salt, expected_hex = stored_hash.split("$", 3)
        if scheme != "pbkdf2_sha256":
            return False
        iterations = int(iter_str)
    except ValueError:
        return False

    actual_hex = hashlib.pbkdf2_hmac(
        "sha256",
        password.encode("utf-8"),
        salt.encode("utf-8"),
        iterations,
    ).hex()
    return hmac.compare_digest(actual_hex, expected_hex)


def generate_session_token() -> str:
    """Generate a cryptographically strong opaque session token."""
    return secrets.token_urlsafe(32)


def compute_expiry(remember_me: bool = True) -> str:
    """Compute ISO-8601 UTC expiration timestamp for a session token."""
    hours = 24 * 7 if remember_me else 24
    return (datetime.now(timezone.utc) + timedelta(hours=hours)).isoformat()


def format_public_user(row: dict) -> dict:
    """Shape a SQLite user row into the structure expected by the React frontend."""
    return {
        "id": row["id"],
        "email": row["email"],
        "created_at": row["created_at"],
        "updated_at": row["updated_at"],
        "user_metadata": {
            "full_name": row["full_name"],
            "affiliation": row.get("affiliation") or "",
            "role": row.get("role") or "Computational Researcher",
        },
    }
