[CmdletBinding()]
param(
    [Parameter(Mandatory)][string]$MonoRoot,
    [Parameter(Mandatory)][string]$Source,
    [Parameter(Mandatory)][string]$Output
)
$ErrorActionPreference = 'Stop'
$mono = (Resolve-Path -LiteralPath $MonoRoot).ProviderPath
$sourcePath = (Resolve-Path -LiteralPath $Source).ProviderPath
$outputPath = $ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($Output)
$manifest = Join-Path $mono 'src-tauri/Cargo.toml'
if (-not (Test-Path -LiteralPath $manifest -PathType Leaf)) { throw "Mono Cargo.toml was not found." }
if (-not (Test-Path -LiteralPath (Join-Path $sourcePath 'manifest.json') -PathType Leaf)) { throw "No plugin manifest in the source directory." }
& cargo run --locked --manifest-path $manifest --example plugin_pack -- $sourcePath $outputPath
exit $LASTEXITCODE
