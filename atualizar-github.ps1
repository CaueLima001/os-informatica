# Atualiza a copia limpa do projeto (os-informatica-github) e separa so o que mudou
# na pasta os-informatica-alteracoes, pronta para arrastar no GitHub.
$ErrorActionPreference = 'Stop'
$src   = $PSScriptRoot
$pai   = Split-Path $src -Parent
$copia = Join-Path $pai 'os-informatica-github'
$alt   = Join-Path $pai 'os-informatica-alteracoes'
$marca = Join-Path $copia '.ultima-copia'

$desde = [datetime]::MinValue
if (Test-Path $marca) { $desde = [datetime]::Parse((Get-Content $marca -Raw).Trim()) }
$agora = Get-Date

if (Test-Path $alt) { Remove-Item $alt -Recurse -Force }
New-Item -ItemType Directory -Path $copia, $alt -Force | Out-Null

$ignorar = '\\node_modules\\|\\\.git\\|\.log$|\\\.env$|acesso-teste'
$arquivos = Get-ChildItem $src -Recurse -File -Force | Where-Object { $_.FullName -notmatch $ignorar }

$mudou = @()
foreach ($f in $arquivos) {
  $rel = $f.FullName.Substring($src.Length + 1)
  foreach ($destBase in @($copia) + $(if ($f.LastWriteTime -gt $desde) { $alt } else { @() })) {
    $dest = Join-Path $destBase $rel
    New-Item -ItemType Directory -Path (Split-Path $dest -Parent) -Force | Out-Null
    Copy-Item $f.FullName $dest -Force
  }
  if ($f.LastWriteTime -gt $desde) { $mudou += $rel }
}

$agora.ToString('o') | Set-Content $marca

Write-Host ''
if ($mudou.Count -eq 0) {
  Write-Host 'Nada mudou desde a ultima vez. Nao precisa atualizar o GitHub.'
} else {
  Write-Host "$($mudou.Count) arquivo(s) alterado(s):"
  $mudou | ForEach-Object { Write-Host "  - $_" }
  Write-Host ''
  Write-Host 'Abrindo a pasta os-informatica-alteracoes...'
  Write-Host 'No GitHub: Add file > Upload files, arraste TUDO dessa pasta e clique em Commit changes.'
  Start-Process explorer.exe $alt
}
