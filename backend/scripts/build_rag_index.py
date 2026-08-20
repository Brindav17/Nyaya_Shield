"""One-time (or re-run-on-content-change) script that embeds the RAG corpus
and writes backend/rag/index.json.

Uses local sentence-transformers embeddings (see rag/local_embeddings.py)
— no API key needed, no cost, no quota to run out of. The only thing that
still needs an API key (GROQ_API_KEY or OPENAI_API_KEY) is the final
answer-generation step at request time (services/rag_service.py).

This is NOT run automatically at app startup — the corpus is static
curated content, so there's no reason to pay the (one-time, local, ~seconds)
embedding cost on every boot. Run this manually whenever rag/corpus.py
changes:

    cd backend
    python -m scripts.build_rag_index
"""
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app.config import LOCAL_EMBEDDING_MODEL
from rag.corpus import build_corpus
from rag.local_embeddings import embed_texts


def main():
    docs = build_corpus()
    print(f"Embedding {len(docs)} documents locally with {LOCAL_EMBEDDING_MODEL}...")
    print("(First run downloads the model, ~80MB — subsequent runs are fast.)")

    texts = [d.text for d in docs]
    embeddings = embed_texts(texts)

    index = []
    for doc, embedding in zip(docs, embeddings):
        index.append({
            "id": doc.id,
            "title": doc.title,
            "text": doc.text,
            "source_url": doc.source_url,
            "source_label": doc.source_label,
            "category": doc.category,
            "embedding": embedding,
        })

    out_path = Path(__file__).resolve().parent.parent / "rag" / "index.json"
    out_path.write_text(json.dumps({"model": LOCAL_EMBEDDING_MODEL, "documents": index}), encoding="utf-8")
    print(f"Wrote {len(index)} embedded documents to {out_path}")


if __name__ == "__main__":
    main()
