# ==============================================================================
# EduPredict — Student Grade Prediction System
# All-in-One Bootstrap & Runner (PowerShell Script)
# ==============================================================================

[CmdletBinding()]
param(
    [switch]$CheckOnly,
    [switch]$SetupOnly
)

$argsList = @()
if ($CheckOnly) { $argsList += "--check-only" }
if ($SetupOnly) { $argsList += "--setup-only" }

Write-Host "Invoking EduPredict launcher..." -ForegroundColor Cyan
python run.py $argsList
