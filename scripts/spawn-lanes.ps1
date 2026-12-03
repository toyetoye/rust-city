param(
    [Parameter(Mandatory = $true)]
    [string]$Task
)

$ErrorActionPreference = "Stop"
$BaseDir = (Get-Location).Path
$WtRoot = Join-Path $BaseDir ".worktrees"
New-Item -ItemType Directory -Force -Path $WtRoot | Out-Null

$ClaudeDir = Join-Path $WtRoot "claude-$Task"
$CodexDir  = Join-Path $WtRoot "codex-$Task"

git worktree add -b "claude/$Task" $ClaudeDir main
git worktree add -b "codex/$Task"  $CodexDir  main

foreach ($dir in @($ClaudeDir, $CodexDir)) {
    $envSrc = Join-Path $BaseDir ".env"
    if (Test-Path $envSrc) {
        Copy-Item $envSrc (Join-Path $dir ".env")
    }
    if (Test-Path (Join-Path $dir "package-lock.json")) {
        Push-Location $dir
        npm ci
        Pop-Location
    }
}

Write-Host ""
Write-Host "Worktrees ready:"
Write-Host "  Claude lane (port 5173): cd $ClaudeDir ; claude"
Write-Host "  Codex lane  (port 5174): cd $CodexDir ; codex"
