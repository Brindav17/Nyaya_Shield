"""Local, free text embeddings via sentence-transformers.

No API key, no network call, no quota — runs entirely on this machine.
The model (~80MB) downloads once on first use and is cached by
sentence-transformers/huggingface_hub in the usual local cache directory.

Kept as a thin wrapper (not called directly by services/rag_service.py's
callers) so the model — the only expensive-to-load part — is loaded once
and reused, and so tests can monkeypatch `embed_texts`/`embed_query`
without needing the actual model downloaded.
"""
from functools import lru_cache
from typing import List

from app.config import LOCAL_EMBEDDING_MODEL


@lru_cache(maxsize=1)
def _model():
    from sentence_transformers import SentenceTransformer
    return SentenceTransformer(LOCAL_EMBEDDING_MODEL)


def embed_texts(texts: List[str]) -> List[List[float]]:
    return _model().encode(texts, convert_to_numpy=True, normalize_embeddings=False).tolist()


def embed_query(text: str) -> List[float]:
    return embed_texts([text])[0]
