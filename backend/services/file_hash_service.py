"""SHA-256 file hashing for evidence integrity.

Distinct from services/hash_service.py, which is bcrypt *password* hashing
for user auth — a different concern (one-way password verification vs a
content fingerprint). This module streams the file in chunks so large
uploads never need to be fully loaded into memory twice.
"""
import hashlib
from pathlib import Path
from typing import Union

_CHUNK_SIZE = 65536


def sha256_bytes(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def sha256_file(path: Union[str, Path]) -> str:
    digest = hashlib.sha256()
    with open(path, "rb") as f:
        while chunk := f.read(_CHUNK_SIZE):
            digest.update(chunk)
    return digest.hexdigest()


def sha256_stream(fileobj) -> str:
    """Hash a file-like object (e.g. an UploadFile.file) from its current position."""
    digest = hashlib.sha256()
    while chunk := fileobj.read(_CHUNK_SIZE):
        digest.update(chunk)
    return digest.hexdigest()
