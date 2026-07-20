# Secure-Distributed-Banking-System-with-Multi-Layer-Cryptographic-Protection

A production-aligned, full-stack payment platform demonstrating a multi-layer cryptographic security architecture. Combines AES-256-CBC symmetric encryption, RSA-2048 digital signatures, SHA-256 proof-of-work blockchain logging, nonce-based replay attack prevention, and real-time heuristic fraud detection — all in a single deployable application.

Built as a reference implementation for the cryptographic security patterns taught in Cryptography and Network Security curricula, with a live attack simulation module to demonstrate each defensive mechanism.

---

## Security Architecture Overview

```
Every transaction passes through a 5-layer security pipeline:

  [1] JWT Auth         →  Verifies the operator is who they claim to be
  [2] Fraud Engine     →  Flags high-value or high-velocity transactions before settlement
  [3] AES-256-CBC      →  Encrypts the payload at rest with a per-transaction key + IV
  [4] RSA-2048 Sign    →  Binds the transaction content to a cryptographic identity
  [5] Blockchain Log   →  Records an immutable, hash-linked entry in the ledger
```

No single layer is sufficient alone. An attacker who bypasses authentication still faces encrypted storage. A database-level breach yields only ciphertext. A blockchain record modified after the fact invalidates every subsequent block hash.

---

## Features

### Cryptographic Pipeline
- **AES-256-CBC encryption** — every transaction payload is encrypted at rest using a freshly generated 256-bit key and 128-bit initialization vector, unique per transaction
- **RSA-2048 digital signatures** — each transaction is signed with the server's RSA private key; any post-creation modification to the payload fails signature verification
- **SHA-256 hash chaining** — blockchain blocks link to their predecessor via SHA-256, making the entire chain's integrity verifiable by recomputation
- **Proof-of-work mining** — each block requires a hash beginning with a specific prefix, imposing a computational cost on block creation

### Identity and Access
- **Bcrypt password hashing** (cost factor 12) — protects stored credentials against offline dictionary attacks
- **JWT session management** — stateless, signed tokens transmitted via HTTP-only cookies
- **Role-based access** — branch-scoped user accounts with admin capabilities

### Transaction Safety
- **Nonce + timestamp replay prevention** — each transaction carries a UUID nonce; the server maintains a consumed-nonce registry and rejects duplicate or expired submissions
- **Pre-settlement fraud scoring** — transactions are evaluated against threshold rules (amount > $5,000) and velocity rules (> 3 transactions per 60 seconds) before being committed
- **Atomic commit** — the transaction record, blockchain block, and balance update are committed together; a failure at any stage rolls back the entire operation

### Blockchain Ledger
- **Genesis block initialization** — the chain is seeded on first startup with a cryptographically defined genesis block
- **Real-time chain validation** — the `/api/blockchain/validate` endpoint recomputes all block hashes and verifies the `previousHash` links; any discrepancy is reported with the exact block index
- **Block explorer UI** — each block's index, timestamp, previous hash, current hash, and raw data payload are inspectable from the frontend

### Attack Simulation Module
The system includes a live attack simulation engine with three modes:

| Simulation | Method | Detection |
|---|---|---|
| Man-in-the-Middle | Modifies recipient in a captured payload | RSA signature mismatch |
| Replay Attack | Resubmits a consumed nonce | Nonce registry rejection |
| Blockchain Tampering | Mutates a historical block's data | SHA-256 hash chain divergence |

All simulations run against live system state and return a structured execution trace showing each step of the attack and its outcome.

---

## System Architecture

```
artifacts/
├── api-server/          Node.js + Express 5 + TypeScript
│   └── src/
│       ├── routes/
│       │   ├── auth.ts          Register, login, JWT issuance
│       │   ├── payments.ts      Core send-money endpoint
│       │   ├── transactions.ts  Transaction history and summary
│       │   ├── blockchain.ts    Chain view and validation
│       │   └── security.ts      Public keys, fraud alerts, attack sim
│       └── lib/
│           ├── crypto.ts        AES encrypt/decrypt, RSA sign/verify
│           ├── blockchain.ts    Block creation, mining, chain validation
│           └── fraud.ts         Threshold and velocity fraud rules
│
├── payment-system/      React 19 + TypeScript + Vite
│   └── src/
│       ├── pages/
│       │   ├── dashboard.tsx    Balance, stats, blockchain status
│       │   ├── send.tsx         Transfer form + cryptographic display
│       │   ├── transactions.tsx Full ledger with detail view
│       │   ├── blockchain.tsx   Block explorer
│       │   └── security.tsx     Fraud alerts + attack simulator
│       └── components/
│
lib/
├── api-spec/            OpenAPI specification (source of truth)
├── api-zod/             Zod request/response schemas (generated)
├── api-client-react/    TanStack Query hooks (generated)
└── db/                  Drizzle ORM schema and migrations
```

The project is a pnpm monorepo. The API client and Zod schemas are generated from the OpenAPI specification, ensuring that the frontend, backend, and schema are always in sync.

---

## API Reference

### Authentication

```
POST   /api/auth/register          Create a new user account
POST   /api/auth/login             Authenticate and receive a JWT cookie
GET    /api/auth/me                Get the current authenticated user
GET    /api/auth/users             List all registered users (for recipient selection)
```

### Payments

```
POST   /api/send-money             Initiate a transfer
  Body: { recipientId, amount, memo }
  Response: { transaction, encryptedPayload, signature, blockIndex }
```

### Transactions

```
GET    /api/transactions           Full transaction history (authenticated)
GET    /api/transactions/summary   Aggregated stats: total sent/received, fraud count
```

### Blockchain

```
GET    /api/blockchain             Full chain with all blocks
GET    /api/blockchain/validate    Recompute and verify entire chain integrity
  Response: { valid: boolean, invalidBlocks?: number[] }
```

### Security

```
GET    /api/security/keys          Server public key information
GET    /api/security/fraud-alerts  Flagged transactions
POST   /api/security/simulate-attack
  Body: { attackType: 'mitm' | 'replay' | 'tampering', transactionId? }
  Response: { detected: boolean, executionTrace: string[], outcome: string }
```

---

## Database Schema

```sql
-- User accounts
users (
  id              UUID PRIMARY KEY,
  username        TEXT UNIQUE NOT NULL,
  password_hash   TEXT NOT NULL,           -- bcrypt, cost 12
  branch          TEXT NOT NULL,
  role            TEXT NOT NULL DEFAULT 'officer',
  balance         NUMERIC(12,2) NOT NULL DEFAULT 10000.00,
  created_at      TIMESTAMP DEFAULT NOW()
)

-- Encrypted transaction ledger
transactions (
  id              UUID PRIMARY KEY,
  transaction_id  TEXT UNIQUE NOT NULL,    -- UUID v4 nonce
  sender_id       UUID REFERENCES users,
  recipient_id    UUID REFERENCES users,
  amount          NUMERIC(12,2) NOT NULL,
  memo            TEXT,
  encrypted_data  TEXT NOT NULL,           -- AES-256-CBC ciphertext (hex)
  signature       TEXT NOT NULL,           -- RSA-2048 signature (hex)
  nonce           TEXT UNIQUE NOT NULL,    -- Replay prevention
  timestamp       BIGINT NOT NULL,         -- Unix ms, for timestamp validation
  fraud_flag      BOOLEAN DEFAULT FALSE,
  block_index     INTEGER,
  created_at      TIMESTAMP DEFAULT NOW()
)

-- Blockchain
blockchain_blocks (
  id              SERIAL PRIMARY KEY,
  index           INTEGER UNIQUE NOT NULL,
  timestamp       BIGINT NOT NULL,
  data            JSONB NOT NULL,
  previous_hash   TEXT NOT NULL,
  hash            TEXT NOT NULL,           -- SHA-256 of index+ts+data+prevHash+nonce
  nonce           INTEGER NOT NULL         -- Proof-of-work nonce
)
```

---

## Cryptographic Details

### AES-256-CBC Encryption

```typescript
// Per-transaction key and IV generation
const key = crypto.randomBytes(32);   // 256 bits
const iv  = crypto.randomBytes(16);   // 128 bits

const cipher = crypto.createCipheriv('aes-256-cbc', key, iv);
let encrypted = cipher.update(JSON.stringify(payload), 'utf8', 'hex');
encrypted += cipher.final('hex');

// Stored: iv (hex) + ':' + encrypted (hex)
```

The AES key is embedded in the encrypted record for demonstration purposes. In a production deployment, keys would be managed by an HSM or KMS service, with the key reference stored rather than the key material.

### RSA-2048 Digital Signature

```typescript
// Server key pair generated at startup and persisted
const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', {
  modulusLength: 2048,
});

// Signing
const sign = crypto.createSign('SHA256');
sign.update(JSON.stringify(transactionPayload));
const signature = sign.sign(privateKey, 'hex');

// Verification
const verify = crypto.createVerify('SHA256');
verify.update(JSON.stringify(transactionPayload));
const valid = verify.verify(publicKey, signature, 'hex');
```

### Blockchain Hash Computation

```typescript
function computeHash(index, timestamp, data, previousHash, nonce): string {
  const content = `${index}${timestamp}${JSON.stringify(data)}${previousHash}${nonce}`;
  return crypto.createHash('sha256').update(content).digest('hex');
}

function mine(block): Block {
  let nonce = 0;
  let hash = '';
  while (!hash.startsWith('0')) {   // difficulty = 1 leading zero
    hash = computeHash(block.index, block.timestamp, block.data, block.previousHash, nonce);
    nonce++;
  }
  return { ...block, hash, nonce };
}
```

---

## Getting Started

### Prerequisites

- Node.js 20+
- pnpm 9+
- PostgreSQL 15+

### Environment Variables

```bash
# Database
DATABASE_URL=postgresql://user:password@localhost:5432/payment_system

# JWT
JWT_SECRET=your-256-bit-secret-here

# Server
PORT=8080
NODE_ENV=development
```

### Installation

```bash
# Install all workspace dependencies
pnpm install

# Push database schema
pnpm --filter @workspace/db run push

# Generate API client from OpenAPI spec
pnpm --filter @workspace/api-spec run codegen
```

### Running

```bash
# Start the API server (development, with watch)
pnpm --filter @workspace/api-server run dev

# Start the frontend (development, with HMR)
pnpm --filter @workspace/payment-system run dev
```

### Building for Production

```bash
# Build all packages
pnpm run build

# The API server bundles to artifacts/api-server/dist/index.mjs
# The frontend builds to artifacts/payment-system/dist/
```

---

## Fraud Detection Logic

```
Pre-settlement evaluation order:

  1. Amount validation     →  amount <= 0           →  reject (HTTP 400)
  2. Threshold rule        →  amount > 5000.00      →  fraud_flag = true, proceed
  3. Velocity rule         →  tx_count(user, 60s) > 3  →  fraud_flag = true, proceed

Flagged transactions are committed to the ledger and blockchain but are
visible to security officers in the fraud-alerts endpoint and dashboard.
```

---

## Security Hardening Notes

**What this system demonstrates:**
- Defense in depth via layered cryptographic controls
- Non-repudiation through per-transaction digital signatures
- Tamper evidence through blockchain hash chaining
- Replay resistance through nonce management

**What a production deployment would additionally require:**
- HSM-backed RSA key storage (FIPS 140-2 Level 3)
- Per-operator key pairs with certificate authority
- mTLS between all internal services
- Rate limiting and DDoS protection at the edge
- Formal penetration testing and security audit
- Compliance mapping to PCI-DSS, ISO 27001, and applicable central bank regulations

---

## Project Structure (Monorepo)

```
workspace/
├── artifacts/
│   ├── api-server/          Backend API
│   └── payment-system/      React frontend
├── lib/
│   ├── api-spec/            OpenAPI 3.1 specification
│   ├── api-zod/             Generated Zod schemas
│   ├── api-client-react/    Generated TanStack Query client
│   └── db/                  Drizzle schema + migrations
├── scripts/                 Workspace utility scripts
├── pnpm-workspace.yaml      Monorepo config, overrides, security patches
├── REPORT.md                Full academic project report
└── README.md                This file
```

---

## Academic Context

This system was developed as a project for a Cryptography and Network Security course. The full academic report (including literature review, security analysis, comparison with existing systems, and references) is available in [REPORT.md](./REPORT.md).

The implementation deliberately exposes cryptographic internals — encrypted payloads, digital signatures, block hashes — through the UI to make the security mechanisms observable and verifiable, supporting both demonstration and viva examination.


---

## Future Roadmap

1. **Post-Quantum Cryptography** — NIST FIPS 203 (ML-KEM/Kyber) + FIPS 204 (ML-DSA/Dilithium)
2. **Zero-Knowledge Proofs** — zk-SNARKs for privacy-preserving balance verification
3. **Hardware HSM** — AWS CloudHSM / YubiHSM integration
4. **ML Fraud Detection** — Isolation Forest / LSTM on transaction graphs
5. **Multi-Party Computation** — Threshold signatures
6. **CBDC Integration** — Central Bank Digital Currency support
7. **Biometric Auth** — FIDO2 / WebAuthn

---

## References

1. Bellare, M., & Rogaway, P. (1994). Optimal asymmetric encryption. *Proceedings of Advances in Cryptology – EUROCRYPT '94*, 92–111.

2. Bhattacharyya, S., Jha, S., Tharakunnel, K., & Westland, J. C. (2011). Data mining for credit card fraud: A comparative study. *Decision Support Systems*, 50(3), 602–613.

3. Crosby, M., Pattanayak, P., Verma, S., & Kalyanaraman, V. (2016). Blockchain technology: Beyond bitcoin. *Applied Innovation*, 2(6–10), 71.

4. Daemen, J., & Rijmen, V. (2002). *The Design of Rijndael: AES – The Advanced Encryption Standard*. Springer.

5. Karimi, N., & Bhattacharjee, A. (2016). The anatomy of the Bangladesh Bank cyber heist. *Journal of Financial Crime*, 23(4), 1027–1037.

6. Katz, J., & Lindell, Y. (2007). *Introduction to Modern Cryptography*. Chapman & Hall/CRC.

7. Kaufman, C., Perlman, R., & Speciner, M. (2002). *Network Security: Private Communication in a Public World* (2nd ed.). Prentice Hall.

8. Levi, M., Doig, A., Gundur, R., Wall, D., & Williams, M. (2017). Cybercrime and cyberfraud. *The Oxford Handbook of the Criminology of Financial Crime*. Oxford University Press.

9. Menezes, A. J., van Oorschot, P. C., & Vanstone, S. A. (1996). *Handbook of Applied Cryptography*. CRC Press.

10. Mollin, R. A. (2007). *An Introduction to Cryptography* (2nd ed.). CRC Press.

11. Nakamoto, S. (2008). Bitcoin: A peer-to-peer electronic cash system. *White Paper*. https://bitcoin.org/bitcoin.pdf

12. Paar, C., & Pelzl, J. (2010). *Understanding Cryptography: A Textbook for Students and Practitioners*. Springer.

13. Peters, G. W., & Panayi, E. (2016). Understanding modern banking ledgers through blockchain technologies: Future of settlement is here. *Banking Beyond Banks and Money*, 239–278. Springer.

14. Provos, N., & Mazieres, D. (1999). A future-adaptable password scheme. *Proceedings of USENIX Annual Technical Conference*, 81–91.

15. Rivest, R. L., Shamir, A., & Adleman, L. (1978). A method for obtaining digital signatures and public-key cryptosystems. *Communications of the ACM*, 21(2), 120–126.

16. Schneier, B. (1996). *Applied Cryptography* (2nd ed.). Wiley.

17. Stallings, W. (2017). *Cryptography and Network Security: Principles and Practice* (7th ed.). Pearson.

18. Stinson, D. R. (2006). *Cryptography: Theory and Practice* (3rd ed.). CRC Press.

19. Swan, M. (2015). *Blockchain: Blueprint for a New Economy*. O'Reilly Media.

20. SWIFT. (2023). *SWIFT Annual Report 2023*. Society for Worldwide Interbank Financial Telecommunication.

21. Tapscott, D., & Tapscott, A. (2016). *Blockchain Revolution: How the Technology Behind Bitcoin Is Changing Money, Business, and the World*. Portfolio/Penguin.

22. West, J., & Bhattacharya, M. (2016). Intelligent financial fraud detection: A comprehensive review. *Computers & Security*, 57, 47–66.

23. Zheng, Z., Xie, S., Dai, H., Chen, X., & Wang, H. (2017). An overview of blockchain technology: Architecture, consensus, and future trends. *Proceedings of the 2017 IEEE International Congress on Big Data*, 557–564.

---

*This report was prepared as part of a Cryptography and Network Security course project. All implementation artifacts are available in the accompanying source repository.*
