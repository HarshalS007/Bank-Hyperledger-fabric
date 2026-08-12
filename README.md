# Bank Asset Ledger — Hyperledger Fabric Demo

A permissioned blockchain demo that models **financial asset accounts** on Hyperledger Fabric, exposed through a **Node.js REST API**.

| Component | Location | Description |
|-----------|----------|-------------|
| Chaincode | `bank-asset-chaincode/` | JavaScript smart contract (CRUD + transaction history) |
| REST API | `bank-api/` | Express + Fabric Gateway |
| Live events UI | `bank-api/public/events.html` | Server-sent events when ledger state changes |

> **Note for reviewers:** This repository contains **application source code only**. The Fabric test network, binaries, and crypto material are **not included** — install them locally using the steps below (standard Fabric practice; avoids publishing private keys).

---

## What this demonstrates

- **Level 1 — Network:** Local Fabric test network (2 orgs, 1 Raft orderer) on channel `channel1`
- **Level 2 — Chaincode:** Asset lifecycle on the ledger (`InitLedger`, create/read/update/delete, history)
- **Level 3 — Application:** REST API that submits and evaluates chaincode transactions, plus a simple events dashboard

### Asset data model

Each account is keyed by `DEALERID`:

| Field | Description |
|-------|-------------|
| `DEALERID` | Primary key |
| `MSISDN` | Mobile number |
| `MPIN` | PIN |
| `BALANCE` | Account balance |
| `STATUS` | e.g. `ACTIVE` / `INACTIVE` |
| `TRANSAMOUNT` | Last transaction amount |
| `TRANSTYPE` | e.g. `INITIAL`, `CREDIT`, `DEBIT` |
| `REMARKS` | Free-text note |

---

## Prerequisites

| Tool | Purpose |
|------|---------|
| [Docker Desktop](https://www.docker.com/products/docker-desktop/) | Fabric peers, orderer, chaincode containers |
| [Node.js 18+](https://nodejs.org/) | REST API and chaincode runtime |
| Git Bash (Windows) or WSL | Run `network.sh` scripts |
| ~8 GB RAM | Fabric containers |

---

## Reviewer setup (Windows)

### Step 1 — Clone and install Fabric locally

```bash
git clone https://github.com/HarshalS007/Bank-Hyperledger-fabric.git
cd Bank-Hyperledger-fabric

chmod +x install-fabric.sh
./install-fabric.sh docker binary samples
```

This creates `fabric-samples/` **inside the project folder** (gitignored). Expected layout:

```
YOUR_REPO/
├── bank-api/
├── bank-asset-chaincode/
└── fabric-samples/
    └── test-network/
```

### Step 2 — Start network and create channel

Run in **Git Bash** from `fabric-samples/test-network`:

```bash
cd fabric-samples/test-network
export MSYS_NO_PATHCONV=1
./network.sh up createChannel -c channel1
```

> Use **Git Bash**, not PowerShell, for Fabric scripts on Windows.  
> Channel name must be `channel1` (matches API configuration).

### Step 3 — Deploy chaincode

```bash
export MSYS_NO_PATHCONV=1
./network.sh deployCC -c channel1 -ccn bankasset -ccp ../../bank-asset-chaincode -ccl javascript
```

Allow 2–5 minutes for the chaincode Docker image to build.

### Step 4 — Start the REST API

In **PowerShell**:

```powershell
cd bank-api
npm install
npm start
```

### Step 5 — Verify

| Check | URL / command |
|-------|----------------|
| Health | http://localhost:3000/health |
| Events UI | http://localhost:3000/events.html |
| Init ledger | `Invoke-RestMethod -Method Post http://localhost:3000/api/assets/init` |
| List assets | `Invoke-RestMethod http://localhost:3000/api/assets` |

Optional smoke tests (from repo root, API running):

```powershell
npx newman run bank-api/postman_collection.json --env-var "baseUrl=http://localhost:3000" --reporters cli
```

### Stop the network

```bash
cd fabric-samples/test-network
./network.sh down
```

When cleaning generated crypto only (keep `organizations/cryptogen/` templates):

```bash
rm -rf organizations/peerOrganizations organizations/ordererOrganizations channel-artifacts system-genesis-block log.txt
```

---

## API endpoints

| Method | Path | Chaincode function | Type |
|--------|------|-------------------|------|
| `GET` | `/health` | — | Health check |
| `POST` | `/api/assets/init` | `InitLedger` | Write |
| `GET` | `/api/assets` | `GetAllAssets` | Read |
| `GET` | `/api/assets/:dealerId` | `ReadAsset` | Read |
| `POST` | `/api/assets` | `CreateAsset` | Write |
| `PUT` | `/api/assets/:dealerId` | `UpdateAsset` | Write |
| `DELETE` | `/api/assets/:dealerId` | `DeleteAsset` | Write |
| `GET` | `/api/assets/:dealerId/history` | `GetAssetHistory` | Read |
| `GET` | `/events/stream` | — | SSE ledger events |

Example create request:

```json
{
  "DEALERID": "DLR1001",
  "MSISDN": "9876543210",
  "MPIN": "1234",
  "BALANCE": 5000,
  "STATUS": "ACTIVE",
  "TRANSAMOUNT": 0,
  "TRANSTYPE": "INITIAL",
  "REMARKS": "demo"
}
```

---

## Project structure

```
.
├── bank-asset-chaincode/     # Fabric chaincode (JavaScript)
│   ├── index.js
│   └── lib/assetTransfer.js
├── bank-api/                 # REST API
│   ├── src/app.js            # Express routes
│   ├── src/fabricGateway.js  # Fabric Gateway connection
│   ├── public/events.html    # Live events UI
│   └── postman_collection.json
├── scripts/
│   ├── smoke-tests.ps1
│   └── smoke-tests.sh
├── install-fabric.sh         # Bootstrap Fabric binaries + samples
└── README.md
```

---

## Architecture

```
 Client (Browser / Postman)
         │
         ▼
   bank-api (Express :3000)
         │  Fabric Gateway (gRPC + TLS)
         ▼
   peer0.org1 / peer0.org2
         │  endorse & commit
         ▼
   bankasset chaincode
         │
         ▼
   Ledger (world state + immutable history)
```

---

## Troubleshooting (Windows)

| Problem | Fix |
|---------|-----|
| `configtxgen` / `peer` path errors | Run from **Git Bash**; set `export MSYS_NO_PATHCONV=1` |
| `crypto-config-org1.yaml` not found | Do not delete `organizations/cryptogen/` — restore with `git checkout test-network/organizations` inside `fabric-samples` |
| API returns 500 | Confirm Docker containers are up; redeploy chaincode on `channel1` |
| Channel name mismatch | Network and API must both use `channel1` |

---

## License

Internship / educational demo project. Chaincode and API source are provided for review purposes.
