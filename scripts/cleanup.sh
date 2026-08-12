#!/usr/bin/env bash
# Bash cleanup script to prepare repository for public publishing.
# Moves Fabric crypto materials out of the repo, untracks sensitive files, and commits the cleanup.
# Run this from the repository root.

BACKUP_DIR="${HOME:-/tmp}/fabric-orgs-backup"
DRY_RUN=false

while [[ "$#" -gt 0 ]]; do
  case $1 in
    --dry-run) DRY_RUN=true; shift ;;
    --backup) BACKUP_DIR="$2"; shift 2 ;;
    *) shift ;;
  esac
done

if [ ! -d .git ]; then
  echo "This does not appear to be a git repository root. Run from the repo root."
  exit 1
fi

mkdir -p "$BACKUP_DIR"
ORG_PATH="fabric-samples/test-network/organizations"
if [ -d "$ORG_PATH" ]; then
  echo "Moving $ORG_PATH -> $BACKUP_DIR/organizations"
  if [ "$DRY_RUN" = false ]; then
    mv "$ORG_PATH" "$BACKUP_DIR/organizations"
  fi
else
  echo "$ORG_PATH not found, skipping move."
fi

echo "Preparing git to untrack local artifacts and sensitive files..."
UNTRACK=(
  "fabric-samples/test-network"
  "fabric-samples/test-network/organizations"
  "newman-report.json"
  "reherasal.md"
  "LEVELS.md"
  "node_modules"
)

for p in "${UNTRACK[@]}"; do
  echo "> git rm --cached -r --ignore-unmatch $p"
  if [ "$DRY_RUN" = false ]; then
    git rm --cached -r --ignore-unmatch "$p" || true
  fi
done

echo "> git add .gitignore README.md CLEANUP.md"
if [ "$DRY_RUN" = false ]; then
  git add .gitignore README.md CLEANUP.md
  git commit -m "chore: remove local artifacts and sensitive crypto before publish"
fi

echo "Cleanup complete. Review 'git status' and verify sensitive files are not tracked before pushing."
echo "To fully purge secrets from history, read BFG or git-filter-repo docs and back up your repo first."
