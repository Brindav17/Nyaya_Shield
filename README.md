# Nyaya Shield

A women's safety complaint-assistance chatbot: chat about a situation, get
category-specific guidance, generate a structured complaint draft, and
attach hashed evidence — all as a drafting aid, not a legal filing.

## What this app does

- Trilingual (English / Hindi / Kannada) chat that classifies what a user
  is describing into one of eight situations (dowry, domestic violence,
  cyber crime, stalking, workplace harassment, blackmail, sexual assault,
  general) and gives immediate steps, evidence to collect, and where to go.
- Generates a structured complaint draft from that conversation — via Groq
  or OpenAI if configured (Groq preferred, it's free), falling back to a
  deterministic template generator otherwise (and the response always says
  which one was used).
- Answers specific legal questions ("what does the POSH Act say about my
  situation") via retrieval-augmented generation over a real document
  corpus, grounded in the conversation so far — falling back to static,
  pre-written guidance (the same content used before RAG existed) if
  retrieval/generation is unavailable for any reason. See "RAG legal Q&A"
  below.
- Lets a user upload evidence files, computes a SHA-256 hash of each one
  (both in the browser instantly, and again server-side as the source of
  truth), and links that evidence to a generated complaint.
- Basic email/password accounts with JWT access + refresh tokens.

## What this app does NOT do

- It is **not** an official FIR filing system and does **not** submit
  anything to police, courts, or government portals on a user's behalf.
  Every generated complaint carries an explicit disclaimer to this effect.
- It is **not** a substitute for legal advice. Users are pointed to real
  resources (NALSA, NCW, Cyber Crime portal, Women Helpline) for that.
- The keyword/TF-IDF classifier is a **triage aid**, not a certified legal
  classification — confidence scores are shown so this stays visible.

## Architecture

```mermaid
flowchart LR
    UI["React Chat UI\n(frontend/)"] -->|"/api/chat"| API["FastAPI backend\n(backend/)"]
    UI -->|"/api/generate-complaint"| API
    UI -->|"/api/upload-evidence"| API
    UI -->|"/api/legal-qa"| API
    UI -->|"/api/auth/*"| API

    API --> Classifier["Classification module\nbackend/logic/classifier.py"]
    API --> SQLite[("SQLite\nusers, via SQLAlchemy")]
    API --> Mongo[("MongoDB\nchat_sessions, complaints,\nevidence_files")]
    API --> Disk[("Local disk\nbackend/storage/evidence/\n(non-public, SHA-256 hashed)")]
    API -->|"1st: if GROQ_API_KEY set"| Groq["Groq API\n(chat, free tier)"]
    Groq -.->|"unset/failed"| OpenAI["2nd: OpenAI API\n(chat)"]
    OpenAI -.->|"unset/failed"| Template["3rd: Template generator\n(always available)"]

    API -->|"legal-qa: retrieve"| LocalEmbed["sentence-transformers\n(local, free, no key)"]
    LocalEmbed --> RagIndex[("rag/index.json\nprecomputed embeddings of\nrag/corpus.py's documents")]
    RagIndex -->|"top-k match"| Groq
    Groq -.->|"unset/failed"| OpenAI
    OpenAI -.->|"RAG unavailable/failed/\nno good match"| StaticQA["Static classifier answer\n(logic/classifier.py + rag/legal_sections.py)"]
```

Why a hybrid database: the backend already had working SQLAlchemy/SQLite
auth (bcrypt + JWT) and MongoDB complaint storage before this build-out.
Rather than rewrite working auth code, chat sessions, complaints, and
evidence metadata were added to MongoDB (matching the existing pattern)
while user accounts stayed in SQLite.

## Repository layout

```
backend/
  app/            FastAPI app, config, rate limiter
  db/             SQLAlchemy (postgres.py — despite the name, SQLite by
                   default) and MongoDB (mongo.py) connections
  logic/          classifier.py — the classification module (see below)
  models/         Pydantic request/response schemas + the SQLAlchemy User model
  routes/         auth, user, complaint (legacy manual-form), chat,
                   evidence, generate_complaint (chat-driven)
  services/       ai_service (OpenAI+template complaint generation),
                   auth_service (JWT), hash_service (bcrypt passwords),
                   file_hash_service (SHA-256 for evidence), pdf_service
  tests/          pytest suite (mongomock + a throwaway SQLite file —
                   never touches your dev database)
frontend/
  src/pages/      Login/Register, Dashboard (chat), Complaint, Evidence, Profile
  src/context/    AuthContext — in-memory JWT storage
  src/api.js      Shared axios instance + typed API helpers
WOmenn_SHELTER (1).ipynb   Original RAG prototype notebook (not used at
                            runtime — see "Classification module" below)
```

## Classification module

`backend/logic/classifier.py` is the single place that decides what
category a message belongs to. It consolidates two things that existed
separately before this build:

1. The keyword-matching logic that was hand-written client-side in
   `frontend/src/pages/Dashboardpage.jsx` (`classify()` / `RESPONSE_CONTENT`)
   — the most complete version of this logic in the project.
2. The structured knowledge base prototyped in `WOmenn_SHELTER (1).ipynb`
   (laws/steps/urgency per situation) — the notebook itself is a FAISS +
   Gemini RAG experiment that was never wired into the app; only its data
   is reused.

`classify(text) -> (category, confidence)` is the only function callers
depend on, so swapping the matcher for something smarter later (TF-IDF,
embeddings, a trained model) only means editing this one file. As a
bonus/optional demo of that upgrade path, a small pure-Python TF-IDF +
cosine-similarity classifier is included and can be turned on with
`CLASSIFIER_MODE=tfidf` in `backend/.env` (default is `keyword`).

## RAG legal Q&A

`POST /api/legal-qa` answers specific legal questions ("what does the POSH
Act say about my situation") using retrieval-augmented generation:

1. **Corpus** (`backend/rag/corpus.py`) — documents built from this app's
   own curated guidance (`logic/classifier.py`, `rag/legal_sections.py`,
   already reviewed and cited) plus text pulled directly from official
   government pages (NALSA, NCW, SHe-Box, cybercrime.gov.in) that were
   live-fetched while building this feature. Nothing in the corpus is
   invented statute text — where exact detail wasn't verifiable, the
   document says so explicitly.
2. **Index** (`backend/rag/index.json`) — precomputed **local** embeddings
   of the corpus via `sentence-transformers` (`all-MiniLM-L6-v2`) — no API
   key, no cost, no quota. Built once via `python -m scripts.build_rag_index`
   (already generated in this repo — 25 documents). Not rebuilt
   automatically — only re-run it when `rag/corpus.py` changes.
3. **At request time** (`backend/services/rag_service.py`) — the question
   is embedded locally, the most similar corpus documents are retrieved
   (no API call for this step), and an LLM is asked to answer using *only*
   those documents plus the user's recent conversation (for "according to
   my situation" framing), citing which document backs each claim. The
   generation step tries **Groq first** (`GROQ_API_KEY` —
   [console.groq.com](https://console.groq.com), free tier, no credit
   card), then OpenAI, since Groq has no cost.

**Fallback, by design, not as an afterthought:** if neither `GROQ_API_KEY`
nor `OPENAI_API_KEY` is set, either call fails, or nothing retrieved is
similar enough to the question, `/api/legal-qa` automatically falls back
to the same static classifier-based answer that existed before RAG was
added (`logic/classifier.py` + `rag/legal_sections.py`) — the response's
`mode` field (`"rag"` or `"fallback"`) and `provider` field
(`"groq"`/`"openai"`/`null`) tell you which path answered. This mirrors
the same fallback pattern used for complaint generation
(`generated_by: "groq" | "openai" | "template"`). Retrieval itself always
works (it's local and already built); as shipped in this repo, no
`GROQ_API_KEY` is set yet and the configured `OPENAI_API_KEY` has no
usable quota, so the final answer-generation step currently always falls
back — the RAG code is complete and tested (mocked provider calls), and
retrieval is verifiably working (see `backend/rag/index.json`), but needs
a working Groq or OpenAI key to generate real synthesized answers. See
"Manual steps" below.

## Setup

### Backend

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate            # Windows
# source .venv/bin/activate       # macOS/Linux

pip install -r requirements-dev.txt   # includes pytest/httpx/mongomock
# or: pip install -r requirements.txt   # runtime only
# (pulls in sentence-transformers/torch for local RAG embeddings — a
# multi-hundred-MB install; this is the only slow step)

cp env.example .env    # then fill in SECRET_KEY / GROQ_API_KEY / MONGO_URI
```

You need MongoDB reachable at `MONGO_URI` (local install, or an Atlas free
tier connection string) — used for chat sessions, complaints, and evidence
metadata. User accounts use SQLite (`DATABASE_URL`, defaults to
`sqlite:///./test.db`) and need no separate setup — the table is created
automatically on first run.

```bash
uvicorn app.main:app --reload --port 8000
```

Then check `http://localhost:8000/api/health`.

Run tests (uses mongomock + a throwaway SQLite file, never your dev data):

```bash
pytest
```

### Frontend

```bash
cd frontend
npm install
cp .env.example .env.local   # VITE_API_BASE defaults to http://localhost:8000
npm run dev
```

Open the printed local URL (Vite default `http://localhost:5173`).

## Manual steps you still need to do

1. If the Gemini key that used to be hardcoded in `WOmenn_SHELTER (1).ipynb`
   was ever a real, live key, revoke/rotate it on Google's side — the
   notebook now reads `GEMINI_API_KEY` from `backend/.env` instead
   (`env.example` has the placeholder), but changing the code doesn't
   revoke an old key that may already have been in circulation. See
   `SECURITY.md`.
2. Make sure MongoDB is actually running (`mongod` locally, or an Atlas
   cluster) — `/api/health` reports `"mongo": true/false`.
3. `backend/storage/evidence/` is created automatically on first upload;
   it's gitignored and must never be served as static files.
4. To activate real AI-generated complaints and real RAG answers: get a
   free Groq API key at [console.groq.com](https://console.groq.com) (no
   credit card) and set `GROQ_API_KEY` in `backend/.env`. Restart the
   backend — no index rebuild needed, retrieval already works locally.
   Everything works without it too (template/static fallback) — the
   `OPENAI_API_KEY` currently in `backend/.env` has no usable quota
   (`insufficient_quota` when tested), so Groq is the path to actually
   turning this on for free.
5. `backend/rag/index.json` is already built (25 documents, local
   embeddings, no key needed) — only re-run
   `cd backend && python -m scripts.build_rag_index` if you change
   `backend/rag/corpus.py`.
