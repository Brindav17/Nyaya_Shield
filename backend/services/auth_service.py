import jwt
from datetime import datetime, timedelta
from app.config import SECRET_KEY

ACCESS_TOKEN_MINUTES = 60 * 24  # 24h — matches the original single-token lifetime
REFRESH_TOKEN_DAYS = 7


def _create_token(data: dict, expires_delta: timedelta, token_type: str) -> str:
    payload = data.copy()
    payload["exp"] = datetime.utcnow() + expires_delta
    payload["type"] = token_type
    return jwt.encode(payload, SECRET_KEY, algorithm="HS256")


def create_token(data: dict) -> str:
    """Kept for backward compatibility — same as create_access_token."""
    return create_access_token(data)


def create_access_token(data: dict) -> str:
    return _create_token(data, timedelta(minutes=ACCESS_TOKEN_MINUTES), "access")


def create_refresh_token(data: dict) -> str:
    return _create_token(data, timedelta(days=REFRESH_TOKEN_DAYS), "refresh")


def verify_token(token: str, expected_type: str = None) -> dict:
    payload = jwt.decode(token, SECRET_KEY, algorithms=["HS256"])
    if expected_type and payload.get("type") != expected_type:
        raise jwt.InvalidTokenError("Unexpected token type")
    return payload
