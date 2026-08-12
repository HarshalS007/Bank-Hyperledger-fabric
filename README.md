# Bank Asset Fabric Demo

Reviewer note: This repository contains the demo source code (chaincode and REST API). For security, Fabric crypto materials are intentionally excluded — please clone Hyperledger Fabric samples separately and follow the steps in this README to run the test-network locally. If you need help reproducing the demo, I can provide step-by-step assistance.

Short, friendly guide to the repository and how to run the three demo levels locally.

This repo contains a small Hyperledger Fabric sample used for an internship project:

- `fabric-samples/test-network` — Fabric test network helpers (from Fabric samples).
- `bank-asset-chaincode` — JavaScript chaincode implementing simple financial asset accounts.
- `bank-api` — Node.js Express REST API that talks to the chaincode via the Fabric Gateway.

If you plan to publish this repository on GitHub, please follow the "Prepare for publishing" section below — it explains how to avoid leaking private keys and other sensitive files.

## What the project demonstrates

- Level 1: Start a local Fabric test network (peers, orderer, CA).
- Level 2: Deploy and interact with the `bankasset` chaincode (create/read/update/delete and history).
- Level 3: Run the `bank-api` REST service and observe chaincode events (SSE demo UI at `/events.html`).

## Quick run (local demo)

1. Start Fabric test network (PowerShell on Windows):

```powershell
cd fabric-samples\test-network
.\network.sh up createChannel -ca
```

2. Deploy chaincode:

```powershell
.\network.sh deployCC -ccn bankasset -ccp ..\..\bank-asset-chaincode -ccl javascript
```

3. Start API (either locally or with Docker Compose):

Local Node:
```powershell
cd bank-api
npm install
npm start
# Open http://localhost:3000/events.html
```

With Docker Compose:
```powershell
cd bank-api
docker-compose up --build -d
```

4. (Optional) Run automated smoke tests:

```powershell
npx newman run "bank-api/postman_collection.json" --env-var "baseUrl=http://localhost:3000" --reporters cli,json --reporter-json-export "newman-report.json"
```

## Prepare for publishing (important)

Before pushing this repo to a public GitHub repository:

1. **Remove private crypto material** (very important):
   - The Fabric `test-network` generates real private keys and certificates under `fabric-samples/test-network/organizations` (for example `users/*/msp/keystore/priv_sk`). Do NOT publish those files.
   - Recommended action: move the `organizations` directory out of the repo (store it locally or in a private location), or remove the following paths from the Git index (see commands below) and keep them in your local machine only.

2. **Ignore large or generated files**: add `node_modules/`, `newman-report.json`, editor settings and other local artifacts to `.gitignore` (file included in this repo).

3. **Clean tracked sensitive files from Git history (if needed)**
   - If you've already committed keys or sensitive files, you should remove them from the index before pushing. Example commands to run locally:

```powershell
# add .gitignore (already done), then remove tracked copies and commit
git rm --cached -r fabric-samples/test-network/organizations
git rm --cached newman-report.json
git rm --cached -r node_modules
git rm --cached reherasal.md
git commit -m "cleanup: remove local artifacts and sensitive crypto material before publish"

# Optional: rewrite history to completely purge sensitive files (use with care)
# Install BFG or use git-filter-repo, see: https://rtyley.github.io/bfg-repo-cleaner/
```

4. **Verify before push**

```powershell
git status
git ls-files | Select-String -Pattern "priv_sk|keystore|msp|newman-report.json|node_modules|reherasal.md"
# Inspect any hits and remove them before push
```

5. **Push** (only after you verify no private keys are tracked):

```powershell
git remote add origin git@github.com:yourusername/yourrepo.git
git push -u origin main
```

## Files that are safe to publish

- `bank-asset-chaincode/` (chaincode source)
- `bank-api/` (API source, public Postman collection, UI)
- `LEVELS.md`, `README_INTERVIEW.md` (documentation)
- `.gitignore`, `package.json` and project metadata

## Files you should not publish

- Private keys and generated certs under `fabric-samples/test-network/organizations/*`
- `node_modules/`
- Local test artifacts such as `newman-report.json`
- Editor settings you don't want to share (keep `.vscode/` local or ignore)

If you'd like, I can prepare a minimal `fabric-setup.sh` script that will fetch necessary Fabric sample code or regenerate crypto materials on-demand so the repository itself does not contain secrets. Tell me if you want that.

---
If you want, I can now:
- Remove `newman-report.json` and add cleanup steps to a script (I will not push).
- Create a small `CLEANUP.md` with exact commands tailored for this repo.

Which of those should I do next?
