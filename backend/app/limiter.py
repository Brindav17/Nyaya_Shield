"""Shared slowapi rate limiter, imported by both main.py (to register the
exception handler) and individual routers (to decorate endpoints)."""
from slowapi import Limiter
from slowapi.util import get_remote_address

limiter = Limiter(key_func=get_remote_address)
