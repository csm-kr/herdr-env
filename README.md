# herdr-env

[Herdr 앱](https://herdr.dev)을 쓰는 데 필요한 내 환경을 한곳에 모았습니다. 새 PC에 옮길 때 이 저장소 하나만 받으면 됩니다.

```
herdr-env/
├── skills/
│   └── herdr-shortcuts/     # Claude Code 스킬: 단축키 보기·바꾸기·검증, 내 단축키 목록(Windows·macOS)
└── mods/
    ├── file-viewer/         # 미리보기 탭: 왼쪽 폴더 트리 + 오른쪽 미리보기 (Ctrl+Shift+G)
    ├── path-picker/         # 경로 열기: 터미널 화면의 경로를 골라 미리보기로 연다 (Ctrl+Shift+Y)
    ├── graph-toggle/        # git 그래프 열고 닫기: 터미널 옆에 그 저장소의 커밋 그래프 (Ctrl+Shift+H)
    └── image-paste/         # Windows: Claude Code에 그림을 Ctrl+V로 붙여넣기
```

## Claude Code로 세팅하기 (권장)

1. [Herdr](https://herdr.dev)와 [Claude Code](https://claude.com/claude-code)를 설치하고, Herdr를 한 번 실행해 둡니다(설정 폴더가 생깁니다).
2. 아무 폴더에서 Claude Code를 열고 아래 문장을 그대로 붙여 넣습니다.

   > https://github.com/csm-kr/herdr-env 를 받아서 저장소의 CLAUDE.md 순서대로 Herdr 환경을 설치해줘.

3. Claude Code가 저장소를 받고, **그 PC의 운영체제를 스스로 알아내** 맞는 설치 스크립트를 돌립니다(Windows는 `install.ps1 -Install`, Mac은 `install.sh --install`). 모드·내 단축키·스킬·도구를 설치한 뒤 제대로 됐는지 확인합니다. winget 설치 중에 권한 확인 창이 뜨면 허용합니다.
4. 끝나면 Herdr 터미널에서 **Ctrl+Shift+G**(미리보기 탭), **Ctrl+Shift+Y**(경로 열기), **Ctrl+Shift+H**(git 그래프)를 눌러 봅니다. 단축키 스킬은 Claude Code를 새로 열면 잡힙니다.

업데이트도 같은 방법으로 합니다: "herdr-env를 최신으로 받아서 다시 설치해줘".

Windows와 Mac 모두 **같은 문장**을 쓰면 됩니다. Mac에서는 `install.sh`가 이렇게 합니다.
- 모드 세 개(미리보기, 경로 열기, git 그래프 열고 닫기)와 단축키 스킬을 설치하고, git 그래프 모드를 GitHub에서 받습니다.
- [Mac용 단축키 목록](skills/herdr-shortcuts/references/csm-kr-preset-mac.md)대로 `keys.json`을 맞춥니다. Ctrl+Shift·Option 키 20개를 넣고 Cmd+Shift+L·W를 뺍니다. pane 이동은 Option+화살표라서 터미널의 Option+←/→ 단어 이동을 빼고, 단어 이동은 Option+B/F로 합니다.
- `option_as_alt`를 켭니다.
- 빠진 도구(ffmpeg, mpv, node, mermaid-cli, Poppler)를 brew·npm으로 설치합니다.

Mac에서 아직 안 되는 것은 두 가지입니다. 영상은 장면 자리에 붙지 않고 보통 mpv 창으로 뜨고, `herdrview://` 링크는 등록하지 않습니다.

Claude Code가 하는 순서는 [CLAUDE.md](CLAUDE.md)에 적어 두었습니다.

## file-viewer

Herdr 안에서 VS Code를 열지 않고 파일을 바로 보는 미리보기 탭입니다. 이 PC의 파일과 `hc machine`으로 연결한 다른 머신(ssh)의 파일을 모두 엽니다.

터미널에 보이는 이미지 경로를 Windows에서 **Ctrl+클릭**, Mac에서 **Cmd+클릭**하면 이 탭에서 엽니다. Codex 오른쪽에 잘못된 경로로 `File not found`가 떴다면 그 상태에서 **Ctrl+Shift+G**를 누릅니다.

`sm-init`으로 설치할 때도 Herdr를 열어 두세요. 기본 레이아웃을 사용 중이면 설치 과정에서 Herdr가 개인 복사본을 만들어 전환합니다. 기존 개인 레이아웃은 그대로 씁니다. 앱을 닫고 설치했다면 앱을 연 뒤 `node ~/herdr-env/viewer-layout.mjs`를 실행합니다.

- 그림(확대·축소, 움직이는 GIF·WebP), 영상(장면 자리에 붙는 mpv 창), 소리(재생 막대), 마크다운, Mermaid, HTML(Chrome·Edge로 그린 실제 모습), CSV 표, PDF(쪽 그림·확대·글 찾기), 코드 편집·저장
- Ctrl+F 찾기, 로그 따라가기, git 변경(diff), 경로 복사, 프로젝트 루트 오가기, 트리 너비 끌기
- 미리보기 상단과 트리 우클릭에서 파일의 위치를 Finder, Windows 탐색기, Linux 파일 관리자로 열기. Windows에 연결한 WSL 경로는 탐색기에서 직접 열고, SSH 머신은 설정한 네트워크 공유가 있으면 그 위치를 열고, 없으면 다운로드한 복사본을 엽니다.
- 트리 우클릭: 새 파일·새 폴더 만들기, 삭제(이 PC는 휴지통으로), 다운로드 폴더로 받기(다른 머신은 scp), 다운로드 폴더 열기, 경로 복사, 기본 앱으로 열기
- `herdrview://` 링크를 Ctrl+클릭하면 그 파일을 그 시각으로 엽니다(Windows).

자세한 내용은 [mods/file-viewer/README.md](mods/file-viewer/README.md)를 봅니다.

## path-picker

터미널 화면에서 절대·상대 경로를 모두 찾아 목록으로 보여 주고, 고르면 file-viewer로 엽니다. 어떤 에이전트(Claude Code, Codex 등)가 찍은 경로든 됩니다. 화면 폭에서 꺾여 두 줄이 된 경로도 이어 붙입니다.

## git 그래프 (graph-toggle)

Ctrl+Shift+H를 누르면 지금 터미널 오른쪽에 그 터미널 저장소의 커밋 그래프가 터미널 너비의 4분의 1로 열리고, 다시 누르면 닫힙니다. VS Code의 Git Graph처럼 브랜치마다 색 줄기로 그립니다.

- 그래프는 [rabeeh-ta/herdr-git-graph](https://github.com/rabeeh-ta/herdr-git-graph)(MIT)의 `git-graph` 모드입니다. 남이 만든 모드라 이 저장소에 복사해 두지 않고, 설치 스크립트가 코드를 읽어 본 판(태그 `v0.3.3`)을 받아 `mods/git-graph`에 넣습니다. 새 판으로 올릴 때는 코드를 읽어 본 뒤 `install.ps1`·`install.sh`의 태그를 바꿉니다.
- `graph-toggle`은 그 그래프를 키 하나로 열고 닫는 작은 모드입니다. Herdr는 창을 반으로만 나누므로, 먼저 오른쪽 반에 빈 측정 창을 잠깐 열어 너비를 잰 뒤 그 자리에 그래프를 열고 경계를 오른쪽으로 밀어 4분의 1로 맞춥니다. 터미널 폴더를 그래프에 넘겨, 그래프를 눌러도 다른 폴더로 바뀌지 않습니다. 다른 머신의 터미널이면 폴더를 넘기지 않고 그래프가 포커스된 터미널을 따라갑니다.
- 커밋을 누르면 바뀐 파일과 diff가 보이고, 커밋·체크아웃·fetch가 생기면 저절로 다시 그립니다. 브랜치 이름 더블클릭은 체크아웃, 우클릭은 git 작업 메뉴입니다(저장소를 바꾸는 작업은 먼저 확인 창이 뜹니다).
- 원작자는 macOS에서만 시험했습니다. Windows에서는 한 저장소 그래프는 되고, 폴더 안 여러 저장소 목록(Manygit)은 `find`가 달라 안 됩니다.
- 하루 한 번 GitHub에 새 판이 있는지 묻습니다(내 정보는 보내지 않음). 끄려면 그래프의 업데이트 창에서 Stop checking을 누릅니다.

## Ctrl+V 그림 붙여넣기 (image-paste, Windows)

Windows의 Herdr는 이 PC 터미널에서 Ctrl+V로 클립보드 글자만 붙이고, Claude Code는 그림을 Alt+V로 직접 읽습니다. `image-paste`는 Ctrl+V를 받아 클립보드에 글자가 없고 포커스된 창이 이 PC의 Claude Code면 그 터미널에 Alt+V를 보내(`hc keys`) `[Image #N]`으로 붙입니다. 그 밖에는(글자, codex·셸, 다른 머신 터미널) Herdr의 원래 Ctrl+V(`terminal.paste_image`)를 그대로 부릅니다. 다른 머신(SSH) 터미널에서는 원래대로 그림이 그 머신에 파일로 올라가고 그 경로(`…/herdr-paste-….png`)가 붙습니다. 메시지를 보내면 그 머신의 Claude Code가 파일을 열어 봅니다. `keys.ps1`이 `terminal` 섹션의 `ctrl-v`가 기본값(`terminal.paste_image`)일 때만 이 모드로 바꿉니다. macOS는 Ctrl+V가 프로그램으로 바로 가 Claude Code가 그림을 읽으므로 쓰지 않습니다.

## 단축키 (Windows)

내 설정을 넣은 뒤의 단축키입니다. **★**는 기본값에서 바꾸거나 더한 키입니다. 전체 목록은 Herdr에서 Ctrl+Shift+/로 볼 수 있습니다. Mac은 [Mac용 단축키 목록](skills/herdr-shortcuts/references/csm-kr-preset-mac.md)을 봅니다.

| 묶음 | 키 | 동작 |
|---|---|---|
| 스페이스 | Alt+1 ~ Alt+9 | N번째 스페이스 |
| | Ctrl+Shift+↑ / ↓ ★ | 이전 / 다음 스페이스 (Ctrl+Shift+PageUp / PageDown도 됨) |
| | Ctrl+Shift+N | 새 스페이스 |
| | Ctrl+Shift+Q ★ | 스페이스 닫기 (확인 창이 뜸) |
| | Shift+F2 | 스페이스 이름 바꾸기 |
| 탭 | Ctrl+1 ~ Ctrl+9 | N번째 탭 |
| | Ctrl+Shift+← / → ★ | 이전 / 다음 탭 (Ctrl+Shift+Tab / Ctrl+Tab, Ctrl+PageUp / PageDown도 됨) |
| | Ctrl+Shift+T / Ctrl+Shift+W | 새 탭 / 탭 닫기 |
| | F2 | 탭 이름 바꾸기 |
| pane | Alt+← / → / ↑ / ↓ ★ | 그쪽 pane으로 이동 |
| | Alt+Shift+← / → / ↑ / ↓ ★ | 그쪽 pane과 자리 바꾸기 |
| | Ctrl+Shift+O / Ctrl+Shift+E | 오른쪽 / 아래로 나누기 |
| | Ctrl+Shift+Z | pane 확대 토글 |
| | Ctrl+Shift+X | pane 닫기 |
| 모드 | Ctrl+Shift+G ★ | 미리보기 탭(file-viewer) 열기 / 돌아가며 닫기 |
| | Ctrl+Shift+Y ★ | 터미널 화면의 경로 골라 열기(path-picker) |
| | Ctrl+Shift+H ★ | 터미널 옆에 git 그래프 열기 / 닫기(graph-toggle) |
| | Ctrl+Shift+K | 모드 고르기 |
| 터미널 | Ctrl+Shift+C, Ctrl+Insert | 복사 |
| | Ctrl+Shift+V, Shift+Insert | 붙여넣기 (Ctrl+V는 그림 붙여넣기) |
| | Ctrl+V ★ | 글자 붙여넣기. 그림만 복사돼 있으면 Claude Code에 그림으로 붙인다(image-paste) |
| | Ctrl+Shift+F | 터미널 안 검색 |
| | Ctrl+← / → , Ctrl+Backspace | 단어 단위 이동 / 지우기 |
| 앱·화면 | Ctrl+Shift+P | 명령 팔레트 |
| | Ctrl+, | 설정 |
| | Ctrl+Shift+B | 사이드바 접기 |
| | Ctrl+= / Ctrl+- / Ctrl+0 | 확대 / 축소 / 원래 크기 |
| | Ctrl+Shift+/ | 단축키 목록 |
| | Ctrl+Alt+Shift+Esc | 비상 탈출: 기본 화면으로 (바꿀 수 없음) |

- 닫는 키는 범위가 작은 것부터 **X**(pane) → **W**(탭) → **Q**(스페이스) 순서입니다.
- 기본값에서 뺀 키: Ctrl+Shift+L(레이아웃 전환), Alt+↑/↓의 에이전트 전환, Alt+H/J/K/L(pane 이동), Alt+Shift+H/J/K/L(자리 바꾸기), Alt+[ / ](탭 전환). pane 키는 헷갈리지 않게 화살표로만 씁니다.
- Ctrl+Shift+화살표는 ↑/↓가 스페이스, ←/→가 탭입니다. Ctrl+Shift+←/→는 Herdr가 받으므로 터미널 안 프로그램에는 가지 않습니다.

## 직접 설치 (Windows)

Herdr를 한 번 실행해 둔 뒤, PowerShell에서:

```powershell
git clone https://github.com/csm-kr/herdr-env.git
cd herdr-env
powershell -ExecutionPolicy Bypass -File install.ps1 -Install
```

`install.ps1`이 모드 네 개(Ctrl+V 그림 붙여넣기 포함)를 `~\.config\herdr-app\mods`로 복사하고 git 그래프 모드를 받아 넣으며, 스킬을 `~\.claude\skills`로 복사하고 `mods\file-viewer\install.ps1`(링크 등록·단축키·도구)을 돌립니다. 여러 번 돌려도 되고, 업데이트할 때는 `git pull` 뒤 다시 돌리면 됩니다.

- `install.ps1`은 ffmpeg·ffprobe·ffplay(`Gyan.FFmpeg`), mpv(`shinchiro.mpv`), Poppler(PDF), node, git, ssh, mermaid-cli를 확인하고 `-Install`이면 winget·npm으로 설치합니다.
- 단축키는 `keys.ps1`이 맞춥니다. Ctrl+Shift+↑/↓(스페이스 전환), Ctrl+Shift+Q(스페이스 닫기), Ctrl+Shift+G·Y·H(모드), Alt+↑/↓(pane 이동), Alt+Shift+화살표(pane 자리 바꾸기), Ctrl+Shift+←/→(탭 전환)를 넣고 Ctrl+Shift+L(레이아웃 전환), Alt(+Shift)+H/J/K/L, Alt+[ / ]를 뺍니다. 자세한 건 위 [단축키](#단축키-windows) 표를 봅니다. `keys.json`을 통째로 덮지 않고 그 줄만 고치며, 다른 동작에 이미 쓰이는 키는 그대로 두고 알려 줍니다.
- Herdr 설정(`settings.json`)과 레이아웃은 기본값을 쓰므로 저장소에 넣지 않았습니다.
- 다른 머신의 영상·그림은 ffmpeg·mpv가 sftp로 읽습니다. 그래서 `~/.ssh` 기본 키로 비밀번호 없이 접속돼야 합니다.
- `gpui-kit.d.ts`(모드 API 설명)는 Herdr가 모드 폴더에 만들어 주므로 저장소에 넣지 않았습니다.

## 직접 설치 (macOS)

Herdr를 한 번 실행해 둔 뒤, 터미널에서:

```bash
git clone https://github.com/csm-kr/herdr-env.git
cd herdr-env
./install.sh --install
```

`install.sh`가 모드 세 개를 `~/.config/herdr-app/mods`로 복사하고 git 그래프 모드를 받아 넣으며, 스킬을 `~/.claude/skills`로 복사하고 `keys-mac.mjs`로 단축키와 `option_as_alt`를 맞춥니다. 여러 번 돌려도 되고, 업데이트할 때는 `git pull` 뒤 다시 돌리면 됩니다.

- 도구는 ffmpeg·ffprobe·ffplay(`brew install ffmpeg`), mpv, Poppler, node, mermaid-cli를 확인하고 `--install`이면 brew·npm으로 설치합니다. git·ssh·scp가 없으면 `xcode-select --install`을 안내만 합니다.
- HTML·Mermaid·움직이는 그림은 그 Mac의 Chrome·Edge·Chromium으로 그립니다.
- 다운로드 폴더로 처음 받을 때 macOS가 Herdr에 다운로드 폴더 접근을 허용할지 물을 수 있습니다.

## 속도

프로그램 하나 띄우는 데 몇 초씩 걸리는 PC(보안 프로그램이 있는 회사 PC 등)에서도 미리보기가 바로 뜨도록, 홈 안의 파일은 프로그램을 띄우지 않고 읽고 크기·시각·git 표시는 뒤에서 채웁니다. 프로그램 하나에 3초가 걸리는 PC라면 이렇게 됩니다.

| 동작 | 전 | 후 |
|---|---:|---:|
| 폴더 목록이 처음 보일 때까지 | 약 9초 | 바로 |
| 하위 폴더 5개 펼치기 | 약 15초 | 바로 |
| Ctrl+Shift+G 프로젝트 루트 찾기 | 약 3초 | 바로 |
| 경로 열기(Ctrl+Shift+Y) 기록까지 | 약 6초 | 약 3초 |

움직이는 GIF는 처음 열 때 Chrome 대신 ffmpeg로 프레임을 풀어, 움직이기 시작할 때까지 걸리는 시간이 이 PC에서 10~13초에서 1.0~1.7초로 줄었습니다(780×780, 45~68장 GIF. 뽑은 프레임은 Chrome으로 푼 것과 픽셀까지 같습니다). 움직이는 WebP는 ffmpeg가 풀지 못해 Chrome을 쓰되, 프레임 변환을 한꺼번에 돌리고 PNG 대신 WebP로 옮기고 Chrome 닫기를 기다리지 않게 해서 15~24초에서 3.5~6초로 줄였습니다(780×780, 65장). 2MB가 넘어 첫 장면을 못 만들던 움직이는 WebP도 이제 프레임을 풀어 보여 줍니다.

측정 방법과 이 PC에서 잰 값은 [bench/RESULTS.md](bench/RESULTS.md)에 있습니다(`node bench/speed.mjs`로 다시 잴 수 있습니다).

## 개발

```bash
cd mods/file-viewer && node --test test/*.mjs   # 순수 로직(kind.js) 테스트
herdr-app check .                              # 모드 검사
node --test test/*.mjs                         # 저장소 맨 위에서: keys-mac.mjs·keys.ps1 테스트
```

확인한 환경: herdr-app 0.1.15, Windows 11과 macOS(Apple Silicon).
