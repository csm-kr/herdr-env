# herdr-env 설치 (Windows). 여러 번 돌려도 된다.
#   powershell -ExecutionPolicy Bypass -File install.ps1            # 복사 + 등록 + 빠진 도구 알려 주기
#   powershell -ExecutionPolicy Bypass -File install.ps1 -Install   # 빠진 도구까지 winget/npm으로 설치
# 하는 일
#   1. mods\file-viewer, mods\path-picker, mods\graph-toggle, mods\image-paste를 ~\.config\herdr-app\mods 로 복사한다(같은 파일은 덮어쓴다).
#   2. keys.ps1로 내 단축키(Ctrl+Shift+↑↓ 스페이스 전환, ←→ 탭 전환, Q 스페이스 닫기, G·Y·H 모드, Ctrl+V 그림 붙여넣기, L 빼기)를 맞춘다.
#   3. file-viewer\install.ps1을 돌린다: herdrview: 링크 등록, 단축키 Ctrl+Shift+G·Y, 도구 확인.
#   4. git 그래프 모드(github.com/rabeeh-ta/herdr-git-graph)를 검토한 판(태그)으로 받아 mods\git-graph에 넣는다. Ctrl+Shift+H로 연다.
#   5. skills\herdr-shortcuts를 ~\.claude\skills 로 복사한다.
param([switch]$Install)
$ErrorActionPreference = 'Stop'

$mods = Join-Path $env:USERPROFILE '.config\herdr-app\mods'
if (-not (Test-Path -LiteralPath $mods)) { throw "Herdr 설정 폴더가 없습니다($mods). Herdr를 한 번 실행한 뒤 다시 돌리세요." }
foreach ($m in 'file-viewer', 'path-picker', 'graph-toggle', 'image-paste') {
  Copy-Item -Recurse -Force -LiteralPath (Join-Path $PSScriptRoot "mods\$m") -Destination $mods
  Write-Host "모드 복사: $m → $mods\$m"
}

& (Join-Path $PSScriptRoot 'keys.ps1')
& (Join-Path $mods 'file-viewer\install.ps1') -Install:$Install
if (Get-Command node -ErrorAction SilentlyContinue) {
  node (Join-Path $PSScriptRoot 'viewer-layout.mjs')
} else { Write-Warning 'Node 설치 뒤 Herdr를 열고 node viewer-layout.mjs 를 실행하세요.' }

# git 그래프: 남이 만든 모드라 이 저장소에 복사해 두지 않고, 코드를 읽어 본 판(태그)을 받는다. 올릴 때는 새 판을 읽어 본 뒤 태그를 바꾼다.
$graphTag = 'v0.3.3'
if (Get-Command git -ErrorAction SilentlyContinue) {
  $tmp = Join-Path ([IO.Path]::GetTempPath()) "herdr-git-graph-$graphTag"
  if (Test-Path -LiteralPath $tmp) { Remove-Item -Recurse -Force -LiteralPath $tmp }
  git -c advice.detachedHead=false clone --quiet --depth 1 --branch $graphTag https://github.com/rabeeh-ta/herdr-git-graph.git $tmp
  if ($LASTEXITCODE -eq 0) {
    $dest = Join-Path $mods 'git-graph'
    if (Test-Path -LiteralPath $dest) { Remove-Item -Recurse -Force -LiteralPath $dest }
    Copy-Item -Recurse -Force -LiteralPath (Join-Path $tmp 'mods\git-graph') -Destination $mods
    Remove-Item -Recurse -Force -LiteralPath $tmp
    Write-Host "모드 받기: git-graph $graphTag → $dest"
  } else { Write-Warning 'git 그래프 모드를 받지 못했습니다(인터넷 연결 확인). Ctrl+Shift+H는 받은 뒤에 됩니다.' }
} else { Write-Warning 'git이 없어 git 그래프 모드를 받지 못했습니다. git을 설치하고 새 창에서 다시 돌리세요.' }

$skills = Join-Path $env:USERPROFILE '.claude\skills'
New-Item -ItemType Directory -Force -Path $skills | Out-Null
Copy-Item -Recurse -Force -LiteralPath (Join-Path $PSScriptRoot 'skills\herdr-shortcuts') -Destination $skills
Write-Host "스킬 복사: herdr-shortcuts → $skills\herdr-shortcuts"
Write-Host '끝. Herdr는 모드와 단축키를 1초 안에 다시 읽습니다. Claude Code는 새 세션부터 스킬을 씁니다.'
