<#
PowerShell cleanup script to prepare repository for public publishing.
It moves Fabric crypto materials out of the repo, untracks sensitive files, and commits the cleanup.
Run this from the repository root.
#>

param(
    [string]$BackupDir = "$env:USERPROFILE\fabric-orgs-backup",
    [switch]$DryRun
)

function Run-Command($cmd) {
    Write-Host "-> $cmd"
    if (-not $DryRun) {
        iex $cmd
    }
}

if (-not (Test-Path .git)) {
    Write-Error "This does not appear to be a git repository root. Run from the repo root."
    exit 1
}

# Ensure backup directory exists
if (-not (Test-Path $BackupDir)) {
    New-Item -ItemType Directory -Path $BackupDir | Out-Null
}

# Move organizations dir if present
$orgPath = "fabric-samples\test-network\organizations"
if (Test-Path $orgPath) {
    $dest = Join-Path $BackupDir "organizations"
    Write-Host "Moving $orgPath -> $dest"
    if (-not $DryRun) { Move-Item -Path $orgPath -Destination $dest -Force }
} else {
    Write-Host "$orgPath not found, skipping move."
}

Write-Host "Preparing git to untrack local artifacts and sensitive files..."

# Untrack paths (ignore failures)
$untrack = @(
    'fabric-samples/test-network',
    'fabric-samples/test-network/organizations',
    'newman-report.json',
    'reherasal.md',
    'LEVELS.md',
    'node_modules'
)

foreach ($p in $untrack) {
    $cmd = "git rm --cached -r --ignore-unmatch $p"
    Run-Command $cmd
}

# Ensure .gitignore is staged
Run-Command "git add .gitignore README.md CLEANUP.md"

Run-Command "git commit -m \"chore: remove local artifacts and sensitive crypto before publish\""

Write-Host "Cleanup complete. Review the git status, then push when ready."
Write-Host "If you previously committed secrets and need to purge them from history, consider using 'git filter-repo' or the BFG Repo-Cleaner. Back up your repo before rewriting history."
