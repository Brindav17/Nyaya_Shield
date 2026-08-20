# Deploying Nyaya Shield

Three services, all with real free tiers: **MongoDB Atlas** (database),
**Render** (backend), **Vercel** (frontend). The config files for Render
(`render.yaml`) and Vercel (`frontend/vercel.json`) are already in this
repo — you just need to connect your accounts to them. Everything below
that says "you" is a step I can't do for you (it needs your browser/account).

## Known tradeoffs, accepted going in

- **SQLite user accounts reset on redeploy/restart.** Render's free tier
  disk is ephemeral. Registered accounts can disappear if the container
  restarts (idle timeout, redeploy, host maintenance). Fine for a demo
  link, not for a real user base — flagged so it's not a surprise later.
- **Evidence files (`backend/storage/evidence/`) have the same fate** —
  ephemeral disk, same as SQLite. Uploaded files won't survive a restart.
- **RAG (`sentence-transformers`/`torch`) is memory-heavy.** Render's free
  tier is 512MB RAM. The model only loads into memory on the *first*
  `/api/legal-qa` request (lazy-loaded — see `backend/rag/local_embeddings.py`),
  so the rest of the app boots and runs fine regardless; but that first
  RAG request risks an out-of-memory crash on the free tier. If you hit
  this, either upgrade the Render plan or tell me and we can revisit —
  not a blocker for getting the rest of the app live.

## 1. MongoDB Atlas (database)

1. Sign up at [mongodb.com/cloud/atlas](https://www.mongodb.com/cloud/atlas) (free, no credit card for the M0 tier).
2. Create a free **M0** cluster (any region — Mumbai if offered, for latency).
3. **Database Access** → add a database user (username + password — save these).
4. **Network Access** → add IP address → **Allow Access From Anywhere** (`0.0.0.0/0`). Render doesn't have a static IP on the free tier, so this is required.
5. **Connect** → **Drivers** → copy the connection string. It looks like:
   `mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority`
   Fill in your actual username/password. Keep the `?retryWrites=...` part but don't add a database name into the path — the app selects the database via a separate `MONGO_DB=nyaya_shield` setting.

Save this connection string — you'll paste it into Render as `MONGO_URI`.

## 2. Push the code to GitHub

This repo already has a remote (`origin` → `github.com/Brindav17/Nyaya_Shield_Pvt`, branch `main`). Once you confirm, I'll commit everything and push to that branch — **I will not push without you explicitly telling me to**, since it's a shared repo.

## 3. Backend → Render

1. Sign up at [render.com](https://render.com) (free, GitHub login is easiest).
2. **New** → **Blueprint** → connect your GitHub account → select this repo. Render will read `render.yaml` from the repo root and propose a `nyaya-shield-backend` web service.
3. Before clicking deploy, fill in the env vars marked "sync: false" (Render will prompt for these — they're not stored in the repo):
   - `MONGO_URI` — the Atlas connection string from step 1
   - `OPENAI_API_KEY` — optional, leave blank if you don't want OpenAI as a fallback provider
   - `GROQ_API_KEY` — your Groq key (recommended — this is what actually powers real AI generation)
   - `GEMINI_API_KEY` — optional, only used by the notebook, not the running app; fine to leave blank
   - `CORS_ORIGINS` — leave as `http://localhost:5173` for now, you'll update this in step 5
4. Deploy. First build installs `sentence-transformers`/`torch` — expect the build to take a few minutes.
5. Once live, note the backend URL Render gives you, e.g. `https://nyaya-shield-backend.onrender.com`. Verify it: open `<that-url>/api/health` in a browser — should show `{"status":"ok","mongo":true}`. If `mongo` is `false`, double check the Atlas connection string and network access allowlist.

## 4. Frontend → Vercel

1. Sign up at [vercel.com](https://vercel.com) (free, GitHub login is easiest).
2. **Add New** → **Project** → import this repo.
3. When configuring the project: set **Root Directory** to `frontend`. Vercel should auto-detect the Vite framework from `frontend/vercel.json`.
4. Add an environment variable: `VITE_API_BASE` = your Render backend URL from step 3 (e.g. `https://nyaya-shield-backend.onrender.com` — **no trailing slash, no `/api`**, that's added automatically by the app).
5. Deploy. Note the live URL Vercel gives you, e.g. `https://nyaya-shield.vercel.app`.

## 5. Connect them: update CORS on Render

1. Back in the Render dashboard → your backend service → **Environment**.
2. Set `CORS_ORIGINS` to your Vercel URL from step 4 (comma-separated if you have more than one, e.g. a production + preview URL).
3. Save — Render redeploys automatically.

## 6. Verify the live app

1. Open your Vercel URL. Register an account, send a chat message, try generating a complaint, try a legal question, try uploading a file.
2. If something 404s or a CORS error shows in the browser console, double-check `VITE_API_BASE` (Vercel) and `CORS_ORIGINS` (Render) match exactly (protocol + host, no trailing slash mismatch).
3. `backend/rag/index.json` (the RAG corpus embeddings) is already built and committed — it deploys automatically with the backend code, no extra step needed.

## Redeploying after future code changes

Both Render and Vercel auto-redeploy on every push to `main` once connected — just `git push` and both update within a few minutes.
