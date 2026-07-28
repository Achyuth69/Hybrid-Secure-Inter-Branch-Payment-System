# Hybrid Secure Inter-Branch Payment System

A full-stack, production-grade banking security demo that simulates cryptographically-secured inter-branch financial transactions using AES-256 encryption, RSA key exchange, digital signatures, blockchain logging, JWT authentication, and fraud detection.

---

## Stack

| Layer | Technology |
|---|---|
| Monorepo | pnpm workspaces |
| Node.js | 24 |
| API | Express 5 + TypeScript |
| Database | PostgreSQL 16 + Drizzle ORM |
| Validation | Zod v4 + drizzle-zod |
| Frontend | React 19 + Vite + Tailwind CSS + shadcn/ui |
| State | TanStack React Query |
| Routing | Wouter |
| Build | esbuild (API), Vite (frontend) |

---

## Security Features

- **AES-256-CBC** — encrypts transaction payloads before storage
- **RSA-2048** — server key pair for digital signatures and public key exchange
- **SHA-256 Digital Signatures** — every transaction signed to detect tampering
- **JWT Authentication** — 7-day tokens
- **bcrypt** — password hashing, 12 rounds
- **Replay attack protection** — UUID nonces + timestamp windows
- **Blockchain logging** — SHA-256 hash-chained block ledger
- **Fraud detection** — high-value threshold ($5,000) + velocity checks

---

## Deploying with Docker (recommended)

This is the fastest path to a running production instance.

### Prerequisites

- [Docker](https://docs.docker.com/get-docker/) and [Docker Compose](https://docs.docker.com/compose/install/) installed
- `openssl` available (for generating secrets)

### Step 1 — Create your `.env` file

```bash
cp .env.example .env
```

Then open `.env` and set:

```dotenv
POSTGRES_PASSWORD=a_strong_database_password
SESSION_SECRET=<output of: openssl rand -hex 64>
APP_PORT=3000
```

`SESSION_SECRET` is the only value that is strictly required to be changed. Use `openssl rand -hex 64` to generate it.

### Step 2 — Build and start

```bash
docker compose up --build -d
```

This will:
1. Build the React frontend (Vite)
2. Compile the Express API (esbuild)
3. Start PostgreSQL
4. Run Drizzle schema migrations
5. Start the app behind nginx on port 3000 (or whatever `APP_PORT` you set)

### Step 3 — Open the app

Navigate to `http://localhost:3000` (or the port you set).

Log in with the seeded demo accounts:

| Username | Password | Branch | Balance |
|---|---|---|---|
| alice | password123 | North Branch | $15,000 |
| bob | password123 | South Branch | $8,500 |
| carol | password123 | East Branch | $22,000 |

### Stopping

```bash
docker compose down          # stop containers, keep database volume
docker compose down -v       # stop and delete the database volume
```

### Rebuilding after code changes

```bash
docker compose up --build -d
```

---

## Deploying to a VPS / cloud VM

The Docker setup works on any machine that runs Linux + Docker.

```bash
# 1. Copy your project files to the server (example using scp)
scp -r . user@your-server:/opt/banking-app

# 2. SSH in
ssh user@your-server
cd /opt/banking-app

# 3. Set up your .env
cp .env.example .env
nano .env   # fill in POSTGRES_PASSWORD and SESSION_SECRET

# 4. Build and start
docker compose up --build -d

# 5. (Optional) Expose via a reverse proxy like Caddy or nginx on the host
#    pointing to http://localhost:3000
```

---

## Deploying: Render (backend) + Vercel (frontend)

This is the recommended free-tier split. Backend runs on Render, frontend on Vercel.

### Step 1 — Deploy the backend on Render

**Option A — Render Blueprint (one-click):**

1. Push this repo to GitHub.
2. Go to [render.com](https://render.com) → New → Blueprint.
3. Connect your repo — Render will detect `render.yaml` and create:
   - A **PostgreSQL** database (`banking-db`)
   - A **Web Service** (`banking-api`) with `SESSION_SECRET` auto-generated
4. After the first deploy finishes, go to the `banking-api` service → Environment.
5. Copy the service URL (e.g. `https://banking-api.onrender.com`). You'll need it in Step 2.
6. Come back and set `CORS_ORIGIN` to your Vercel URL (fill this in after Step 2).

**Option B — Manual setup:**

1. Create a new **PostgreSQL** database on Render. Copy the "Internal Database URL".
2. Create a new **Web Service** → connect your repo.
   - Build command: `npm install -g pnpm@10 --ignore-scripts && pnpm install && pnpm --filter @workspace/api-server run build`
   - Start command: `node --enable-source-maps artifacts/api-server/dist/index.mjs`
3. Set these environment variables:
   | Key | Value |
   |---|---|
   | `NODE_ENV` | `production` |
   | `PORT` | `10000` |
   | `DATABASE_URL` | from your Render Postgres (Internal URL) |
   | `SESSION_SECRET` | generate with `openssl rand -hex 64` |
   | `CORS_ORIGIN` | your Vercel URL — set this after Step 2 |

The `GET /api/healthz` endpoint is set as the health check. Wait for it to go green.

---

### Step 2 — Deploy the frontend on Vercel

1. Go to [vercel.com](https://vercel.com) → Add New Project → import your GitHub repo.
2. Vercel will detect `vercel.json` automatically. No framework preset needed.
3. Add this environment variable:
   | Key | Value |
   |---|---|
   | `VITE_API_URL` | your Render service URL, e.g. `https://banking-api.onrender.com` |
4. Deploy.
5. Copy your Vercel deployment URL (e.g. `https://your-app.vercel.app`).

---

### Step 3 — Wire CORS

Go back to Render → `banking-api` service → Environment → set:

```
CORS_ORIGIN = https://your-app.vercel.app
```

Render redeploys automatically. Your frontend and backend are now connected.

---

## Architecture

```
artifacts/
  payment-system/    # React + Vite frontend (served as static files by nginx)
  api-server/        # Express 5 backend (compiled to single .mjs bundle)
lib/
  db/                # Drizzle ORM schema (users, transactions, blockchain_blocks)
  api-spec/          # OpenAPI spec — source of truth
  api-zod/           # Generated Zod schemas
  api-client-react/  # Generated TanStack Query hooks
nginx.conf           # Proxies /api/* to Node on :8080, serves static frontend on /
Dockerfile           # Multi-stage build
docker-compose.yml   # Local + self-hosted deployment
```

## API Endpoints

All endpoints are prefixed with `/api`.

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | /auth/register | — | Register user |
| POST | /auth/login | — | Login, receive JWT |
| GET | /auth/me | ✓ | Get current user |
| GET | /auth/users | ✓ | List users for sending |
| POST | /send-money | ✓ | Send money (AES+RSA+signature) |
| GET | /transactions | ✓ | Transaction history |
| GET | /transactions/summary | ✓ | Dashboard stats |
| GET | /blockchain | ✓ | Full blockchain ledger |
| GET | /blockchain/validate | ✓ | Chain integrity check |
| GET | /security/keys | ✓ | RSA public key info |
| POST | /security/simulate-attack | ✓ | MITM/replay/tampering simulation |
| GET | /security/fraud-alerts | ✓ | Flagged transactions |
| GET | /healthz | — | Health check |

---

## Local Development (without Docker)

You need: Node.js 24, pnpm 10, and a PostgreSQL 16 instance.

```bash
# Install pnpm if you don't have it
npm install -g pnpm@10

# Install dependencies
pnpm install

# Set up environment
cp .env.example .env
# Edit .env: set DATABASE_URL to your local postgres instance
# SESSION_SECRET can stay as the dev default locally

# Push the database schema
pnpm --filter @workspace/db run push

# Start the API server (port 8080)
pnpm --filter @workspace/api-server run dev

# In another terminal, start the frontend (port 21998)
pnpm --filter @workspace/payment-system run dev
```

Open `http://localhost:21998`.

### Other useful commands

```bash
pnpm run typecheck                          # typecheck entire monorepo
pnpm run build                              # full build (typecheck + all packages)
pnpm --filter @workspace/api-spec run codegen  # regenerate Zod schemas + React Query hooks
```
