# 기본값에서 바꾼 단축키

herdr-app 0.1.15, Windows, 2026-11-12 기준. `ctrl-v` 한 줄만 `terminal` 섹션이고 나머지는 모두 `keys.json`의 `global` 섹션이다.

| 키 | 동작 | 기본값 대비 |
|---|---|---|
| `ctrl-shift-up` | `space.prev` | 추가. 위(이전) 스페이스로 전환 |
| `ctrl-shift-down` | `space.next` | 추가. 아래(다음) 스페이스로 전환 |
| `ctrl-shift-q` | `space.close` | 추가. 현재 스페이스 닫기 (확인 창이 뜬다) |
| `ctrl-shift-l` | 없음 | 삭제. 기본값은 `layout.switch`(레이아웃 전환) |
| `ctrl-shift-g` | `mod.open:file-viewer` | 추가. 미리보기 탭 열기/돌아가기 (이 저장소의 `mods/file-viewer` 필요) |
| `ctrl-shift-y` | `mod.open:path-picker` | 추가. 터미널 화면의 경로 골라 열기 (`mods/path-picker` 필요) |
| `ctrl-shift-h` | `mod.open:graph-toggle` | 추가. 터미널 옆에 git 그래프 열기 / 닫기 (`mods/graph-toggle`, `mods/git-graph` 필요) |
| `alt-up` / `alt-down` | `pane.go:up` / `pane.go:down` | 바꿈. 기본값은 `agent.prev` / `agent.next`(에이전트 전환) |
| `alt-shift-←↑→↓` | `pane.swap:<방향>` | 추가. pane 자리 바꾸기 |
| `alt-h` `j` `k` `l` | 없음 | 삭제. 기본값은 `pane.go:<방향>` |
| `alt-shift-h` `j` `k` `l` | 없음 | 삭제. 기본값은 `pane.swap:<방향>` |
| `ctrl-shift-left` / `ctrl-shift-right` | `tab.prev` / `tab.next` | 추가. 이전 / 다음 탭으로 전환 |
| `alt-[` / `alt-]` | 없음 | 삭제. 기본값은 `tab.prev` / `tab.next` |
| `ctrl-v` (`terminal`) | `mod.open:image-paste` | 바꿈. 기본값은 `terminal.paste_image`. 그림을 Claude Code에 붙인다 (`mods/image-paste` 필요) |

기본값의 `ctrl-shift-pageup` / `ctrl-shift-pagedown`(`space.prev` / `space.next`)은 그대로 둔다. 탭 전환의 다른 기본 키(`ctrl-tab` / `ctrl-shift-tab`, `ctrl-pagedown` / `ctrl-pageup`)도 그대로 둔다.

## Ctrl+V는 그림 붙여넣기 모드로

Windows의 Herdr는 이 PC 터미널에서 Ctrl+V로 클립보드 글자만 붙인다. `image-paste`는 클립보드에 글자가 없고 이 PC의 Claude Code 창이면 Alt+V를 보내 그림으로 붙이고, 그 밖에는 원래 동작(`terminal.paste_image`)을 그대로 부른다. 다른 머신(SSH) 터미널에서는 원래대로 그림이 그 머신에 파일로 올라가고 경로가 붙는다. `keys.ps1`은 `ctrl-v`가 기본값일 때만 바꾸고, 사용자가 다른 동작에 묶었으면 둔다.

## Ctrl+Shift+화살표

`↑/↓`는 스페이스, `←/→`는 탭이다. `Ctrl+Shift+←/→`는 Herdr가 가로채므로 터미널 안 프로그램에는 가지 않는다.

## pane 키는 화살표로

pane 이동은 `Alt+화살표`, 자리 바꾸기는 `Alt+Shift+화살표`로 통일했다. vim 식 HJKL은 헷갈려서 뺐다. `Alt+←/→`(`pane.go:left/right`)는 기본값 그대로다. 그 대신 에이전트 전환(`agent.next`/`agent.prev`)에는 키가 없다.

## 닫기 키 세 개

닫는 범위가 작은 것부터 큰 것 순서로 `X` → `W` → `Q`다. 이 짝은 바꾸지 않는다.

| 키 | 동작 | 닫는 것 | 출처 |
|---|---|---|---|
| `ctrl-shift-x` | `pane.close` | 창(pane) 하나 | 기본값 |
| `ctrl-shift-w` | `tab.close` | 탭 하나 | 기본값 |
| `ctrl-shift-q` | `space.close` | 스페이스 전체 | 추가 |

## 반영하는 법

Windows에서는 저장소 루트의 `keys.ps1`이 아래 일을 대신 한다(`install.ps1`이 부른다). 이 표를 바꾸면 `keys.ps1`의 목록도 같이 바꾼다.

1. 대상 PC의 `keys.json`을 읽고, 위 키가 이미 다른 동작에 묶여 있는지 본다. 묶여 있으면 사용자에게 묻는다.
2. 삭제·바꿈 줄을 먼저 빼고(`ctrl-shift-l`, `alt-up`/`alt-down`의 에이전트 전환, `alt-hjkl`, `alt-shift-hjkl`, `alt-[`·`alt-]`의 탭 전환) 추가 줄을 넣는다. 모드 키 두 개는 그 모드를 `~/.config/herdr-app/mods/`에 넣은 PC에서만 넣는다(`mods/file-viewer/install.ps1`이 대신 넣어 준다).
3. `keys.error`가 없고 `herdr-app status`의 `errors`가 비어 있는지 확인한다.

설정을 더 바꾸고 저장소에도 남겨 달라는 요청을 받으면 이 표를 고쳐 커밋한다.
