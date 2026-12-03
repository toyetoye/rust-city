param(
    [Parameter(Mandatory = $true)]
    [string]$Branch
)

git merge-tree --write-tree main $Branch *> $null
if ($LASTEXITCODE -eq 0) {
    Write-Host "CLEAN: $Branch merges cleanly into main." -ForegroundColor Green
} else {
    Write-Host "CONFLICT DETECTED between main and $Branch. Rebase or resolve before merging." -ForegroundColor Red
    exit 1
}
