# 打包「可搬到另一台電腦」的完整專案（不含 node_modules）
# 在 app 目錄執行：
#   powershell -ExecutionPolicy Bypass -File scripts\pack-for-transfer.ps1

$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent $PSScriptRoot
if (-not (Test-Path (Join-Path $Root 'package.json'))) {
  $Root = Get-Location
}
Set-Location $Root

$stamp = Get-Date -Format 'yyyyMMdd-HHmm'
$outZip = Join-Path (Split-Path $Root -Parent) "oyster-camp-src-$stamp.zip"

Write-Host "Project: $Root"
Write-Host "Output:  $outZip"

# 可選：清掉本機暫存垃圾
$junk = @(
  '.tmp-kenney-food',
  'public\_wing-shots',
  'dist',
  'node_modules'
)
foreach ($j in $junk) {
  $p = Join-Path $Root $j
  if (Test-Path $p) { Write-Host "Note: will EXCLUDE $j from zip (not deleted from disk)" }
}

# 使用 tar（Win10+ 內建）排除大資料夾
# 在專案父目錄打包，zip 內第一層為 app 內容
$parent = Split-Path $Root -Parent
$leaf = Split-Path $Root -Leaf

if (Test-Path $outZip) { Remove-Item $outZip -Force }

Push-Location $parent
try {
  # tar.gz 通常比 zip 小；若你堅持 zip 可改 -a
  $outTar = $outZip -replace '\.zip$', '.tar.gz'
  tar -czf $outTar `
    --exclude="$leaf/node_modules" `
    --exclude="$leaf/dist" `
    --exclude="$leaf/.tmp-kenney-food" `
    --exclude="$leaf/public/_wing-shots" `
    --exclude="$leaf/.git" `
    $leaf
  Write-Host "Created: $outTar"
  Write-Host ("Size MB: {0:N1}" -f ((Get-Item $outTar).Length / 1MB))
  Write-Host ""
  Write-Host "另一台電腦："
  Write-Host "  1. 解壓"
  Write-Host "  2. cd 到專案根（有 package.json）"
  Write-Host "  3. npm install --registry https://registry.npmjs.org/"
  Write-Host "  4. npm run dev   → http://localhost:3001"
}
finally {
  Pop-Location
}
