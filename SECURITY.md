# Security & data-handling notes

This is a hackathon build in a sensitive domain (women's safety complaints).
These are the concrete decisions made, for judges and for future reference.

## Secrets

- `SECRET_KEY`, `OPENAI_API_KEY`, and `MONGO_URI` are read from environment
  variables via `python-dotenv` (`backend/app/config.py`) and are never
  logged, printed, or included in HTTP error responses anywhere in the
  codebase. When the OpenAI call fails, only the exception **type name** is
  logged (`services/ai_service.py`) — never the exception message, which
  could in principle echo request details.
- `backend/.env` holds the real `OPENAI_API_KEY` and `GEMINI_API_KEY`
  values, is gitignored, and should never be committed.
- `WOmenn_SHELTER (1).ipynb` no longer hardcodes a Gemini key — it now
  loads `GEMINI_API_KEY` from `backend/.env` via `python-dotenv`. If the
  key that used to be hardcoded there was ever live, revoke/rotate it on
  Google's side; the code fix doesn't undo a key that already existed in
  a file.

## Logging

- All new backend logging uses Python's `logging` module at `INFO` level,
  and every log line carries only metadata: ids, hashes, categories,
  timestamps. Nothing logs full chat messages, full complaint text, or raw
  evidence file bytes (see `routes/chat.py`, `routes/evidence.py`,
  `routes/generate_complaint.py`).

## File uploads (`POST /api/upload-evidence`)

- Extension allowlist + declared-MIME-type allowlist (images, PDF, audio by
  default — configurable via `ALLOWED_EVIDENCE_EXTENSIONS` in `.env`).
  This is an allowlist, not a blocklist, so executables/scripts are
  rejected by construction rather than by trying to enumerate bad types.
- Size-limited (`MAX_UPLOAD_MB`, default 10MB), enforced while streaming
  to disk — the upload is aborted and the partial file deleted the moment
  it crosses the limit, rather than buffering the whole file in memory
  first.
- Stored under `backend/storage/evidence/<random>/<random><ext>` — a
  non-guessable path, outside `frontend/public` or any other directory
  FastAPI serves as static content. This directory is gitignored.
- SHA-256 is computed server-side from the same bytes that get written to
  disk (`services/file_hash_service.py`), so the hash returned to the
  client is the actual integrity fingerprint of the stored file, not a
  client-reported value.

## RAG legal Q&A data flow

Retrieval (embedding the question, finding matching corpus documents) runs
entirely locally via `sentence-transformers` — nothing leaves the machine
for that step, no third party involved, no API key needed.

Only the final answer-generation step sends data out: `POST /api/legal-qa`
sends the user's question, plus their last few chat messages (used as
"situation" context for a personalized answer), to Groq's or OpenAI's API
(Groq preferred when `GROQ_API_KEY` is set) — same trust boundary as
complaint generation, which already sends conversation content to
whichever provider is configured. The corpus itself
(`backend/rag/corpus.py`) is static, non-sensitive curated/public content;
only the live query + situation text is user data in transit. Retrieved
source URLs are always real, verified government/India Code links
(`backend/logic/classifier.py` `LAW_SOURCES`, `backend/rag/corpus.py`) —
never generated or guessed by the LLM. If neither provider is configured
or the call fails, `/api/legal-qa` falls back to a purely local, static
answer that sends nothing to any third party.

## Auth

- Passwords are hashed with bcrypt (`services/hash_service.py`) — never
  stored or logged in plaintext.
- JWTs are short-lived access tokens (24h) plus longer-lived refresh
  tokens (7d), both HS256-signed with `SECRET_KEY`
  (`services/auth_service.py`). Access tokens are checked for `type:
  "access"` so a leaked refresh token can't be used directly as an API
  credential.
- The frontend keeps the JWT in React state only (`src/context/AuthContext.jsx`)
  — never `localStorage`/`sessionStorage` — so a page refresh logs the user
  out. This is a deliberate tradeoff: it limits the blast radius of an XSS
  or a shared/borrowed device leaving a token behind.

## Ownership checks

- `GET /api/complaints/{id}` and the legacy `/api/complaint/*` endpoints
  check the requesting user's JWT against the complaint's stored
  `user_id`, not just whatever `session_id`/`complaint_id` was supplied in
  the URL. A complaint created anonymously (`user_id: null`) has no owner
  to check against and stays fetchable without a token, matching the
  schema's explicit support for anonymous sessions.

## Rate limiting

- `POST /api/chat` and `POST /api/upload-evidence` are rate-limited via
  `slowapi` (in-memory, per-IP — `RATE_LIMIT_CHAT` / `RATE_LIMIT_UPLOAD` in
  `.env`, default 20/min and 10/min). This is a basic anti-abuse measure
  appropriate for a hackathon deployment, not a production DDoS defense.

## CORS

- Restricted to explicit origins (`CORS_ORIGINS` in `.env`, defaulting to
  the Vite dev server) rather than `*`. The previous `main.py` had
  `allow_origins=["*"]` with `allow_credentials=True` — a combination most
  browsers reject anyway, and one that would have been unsafe if it did
  work — so this was fixed as part of wiring the app together.

## What's explicitly out of scope here

- No WAF, no dependency-vulnerability scanning pipeline, no encryption at
  rest for MongoDB/SQLite (assume the host disk/DB itself is trusted).
  These are reasonable next steps for a real deployment, not implemented
  in this hackathon build.
