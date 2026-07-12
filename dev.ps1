$ErrorActionPreference = 'Stop'

$runtimeRoot = Join-Path $env:USERPROFILE '.cache\codex-runtimes\codex-primary-runtime\dependencies'
$nodeDirectory = Join-Path $runtimeRoot 'node\bin'
$pnpmDirectory = Join-Path $runtimeRoot 'bin\fallback'
$pnpm = Join-Path $pnpmDirectory 'pnpm.cmd'

if (-not (Test-Path -LiteralPath $pnpm)) {
    throw "Bundled pnpm was not found at $pnpm. Install Node.js 22 and pnpm 10, then run pnpm dev."
}

$env:PATH = "$nodeDirectory;$pnpmDirectory;$env:PATH"
Set-Location -LiteralPath $PSScriptRoot
& $pnpm dev
exit $LASTEXITCODE
