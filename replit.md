# Hybrid Secure Inter-Branch Payment System

## Overview

A full-stack production-grade banking security demonstration system that simulates cryptographically-secured inter-branch financial transactions using AES encryption, RSA key exchange, digital signatures, blockchain logging, JWT authentication, and fraud detection.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **Frontend**: React + Vite + Tailwind CSS + shadcn/ui
- **Routing**: Wouter
- **State**: TanStack React Query

## Security Features

- **AES-256-CBC** — encrypts transaction payloads before storage
- **RSA-2048** — server key pair for digital signatures + public key exchange
- **SHA-256 Digital Signatures** — every transaction signed to detect tampering
- **JWT Authentication** — 7-day tokens, stored in localStorage
- **bcrypt password hashing** — 12 rounds
- **Replay attack protection** — UUID nonces + timestamp windows
- **Blockchain logging** — custom SHA-256 hash-chained block ledger
- **Fraud detection** — high-value threshold ($5000) + velocity checks

## Architecture

```
artifacts/
  payment-system/     # React + Vite frontend (previewPath: /)
    src/
      pages/          # login, register, dashboard, send, transactions, blockchain, security
      hooks/          # use-auth.tsx (JWT context)
      components/     # layout/main-layout, shadcn UI
  api-server/         # Express backend (previewPath: /api)
    src/
      routes/         # auth, payments, transactions, blockchain, security
      lib/            # crypto.ts, blockchain.ts, fraud.ts, jwt.ts, seed.ts
      middlewares/    # auth.ts (JWT guard)
lib/
  api-spec/           # OpenAPI spec (source of truth)
  api-client-react/   # Generated React Query hooks
  api-zod/            # Generated Zod schemas
  db/                 # Drizzle ORM schema (users, transactions, blockchain_blocks)
```

## API Endpoints

- `POST /api/auth/register` — register user
- `POST /api/auth/login` — login, receive JWT
- `GET /api/auth/me` — get current user (protected)
- `GET /api/auth/users` — list users for sending (protected)
- `POST /api/send-money` — send money with AES+RSA+signature (protected)
- `GET /api/transactions` — transaction history (protected)
- `GET /api/transactions/summary` — dashboard stats (protected)
- `GET /api/blockchain` — full blockchain ledger (protected)
- `GET /api/blockchain/validate` — chain integrity check (protected)
- `GET /api/security/keys` — RSA public key info (protected)
- `POST /api/security/simulate-attack` — MITM/replay/tampering simulation (protected)
- `GET /api/security/fraud-alerts` — flagged transactions (protected)

## Demo Credentials

- **alice** / password123 — North Branch ($15,000 balance)
- **bob** / password123 — South Branch ($8,500 balance)
- **carol** / password123 — East Branch ($22,000 balance)

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally
- `pnpm --filter @workspace/payment-system run dev` — run frontend locally
