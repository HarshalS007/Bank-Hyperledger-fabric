Cleanup and publish checklist

This file contains exact commands and guidance to prepare this repository for public publishing on GitHub.

1) Backup Fabric organizations (private keys/certs)

PowerShell:
```powershell
# move organization crypto material to a local backup folder
mv fabric-samples\test-network\organizations C:\your\private\backup\fabric-orgs-backup
```

Bash:
```bash
mv fabric-samples/test-network/organizations ~/private/fabric-orgs-backup
```

2) Untrack sensitive and local files

Run one of the provided scripts from the repository root:

PowerShell (recommended on Windows):
```powershell
# dry-run first to preview
powershell -ExecutionPolicy Bypass -File scripts\cleanup.ps1 -DryRun
# when ready (no -DryRun):
powershell -ExecutionPolicy Bypass -File scripts\cleanup.ps1
```

Bash (Linux/macOS/Git Bash):
```bash
# dry-run first
bash scripts/cleanup.sh --dry-run
# when ready:
bash scripts/cleanup.sh
```

What the scripts do:
- Move `fabric-samples/test-network/organizations` to `~/fabric-orgs-backup` (or a path you pick).
- Run `git rm --cached` for tracked sensitive/local artifacts (`node_modules`, `newman-report.json`, `LEVELS.md`, `reherasal.md`, etc.).
- Stage `.gitignore`, `README.md`, `CLEANUP.md` and commit a cleanup commit.

3) Verify nothing sensitive is tracked

PowerShell:
```powershell
git ls-files | Select-String -Pattern "priv_sk|keystore|msp|newman-report.json|node_modules|reherasal.md|LEVELS.md"
```

Bash:
```bash
git ls-files | grep -E 'priv_sk|keystore|msp|newman-report.json|node_modules|reherasal.md|LEVELS.md' || true
```

4) (Optional) Purge secrets from history

If secrets were committed in earlier commits, use a history rewrite tool such as `git filter-repo` or BFG Repo-Cleaner. This step is irreversible for pushed history — read the tool docs and back up the repo first.

5) Push to GitHub

```bash
# add remote if not set
git remote add origin git@github.com:yourusername/yourrepo.git
# push
git push -u origin main
```

Reviewer instructions (how they can run the demo without secrets in the repo)

- The repo intentionally excludes Fabric-generated crypto materials. Reviewers should:
  1. Clone this repository.
  2. Clone or download Hyperledger Fabric samples separately (https://github.com/hyperledger/fabric-samples) and copy `test-network` into `fabric-samples` or run the Fabric network setup instructions.
  3. Generate crypto materials / certificates using the Fabric tools (cryptogen or Fabric CA) as described in the Fabric samples README.
  4. Run the network and deploy chaincode following the commands in `README.md` and `LEVELS.md`.

Notes

- `LEVELS.md` and `reherasal.md` (personal notes) are excluded from the public repo and kept locally per project owner's preference.

