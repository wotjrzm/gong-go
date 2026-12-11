# Copies skill/ to the global Claude Code skills folder (overwrites on re-run).
# Keep this file ASCII-only: Windows PowerShell 5.1 reads BOM-less UTF-8 as ANSI.
$src = Join-Path (Split-Path $PSScriptRoot -Parent) "skill"
$dest = Join-Path $HOME ".claude\skills\gong-go"
New-Item -ItemType Directory -Force $dest | Out-Null
Copy-Item -Path (Join-Path $src "*") -Destination $dest -Recurse -Force
Write-Output "Installed: $dest"
Get-ChildItem -Recurse $dest | Select-Object -ExpandProperty FullName
