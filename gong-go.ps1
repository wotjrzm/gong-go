param(
  [Parameter(Mandatory = $true)]
  [ValidateSet("fetch", "test", "undo")]
  [string]$Command
)

$targets = @{
  fetch = "src/cmd-fetch.mjs"
  test  = "test/run.mjs"
  undo  = "src/cmd-undo.mjs"
}

$root = $PSScriptRoot -replace "\\", "/"
$url = "file:///$root/$($targets[$Command])"
ego-browser nodejs -e "await import('$url')"
exit $LASTEXITCODE
