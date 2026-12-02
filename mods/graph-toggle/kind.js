// graph-toggle의 순수 로직. 화면과 명령 실행은 main.js에 둔다.

export const GRAPH = "git-graph";

// Ctrl+Shift+H: 지금 탭에 git 그래프가 있으면 닫고, 없으면 터미널 오른쪽에 연다.
// focused: { pane, tab }, panes: [{ pane, tab, terminal, mod, cwd }], machine: 지금 스페이스의 머신(이 PC면 null).
// 그래프는 props.folder가 있으면 그 폴더에 머문다(그래프를 눌러도 안 바뀐다). 다른 머신의 폴더는 이 PC 경로로 읽히므로 넘기지 않는다.
export function graphStep({ focused, panes, machine }) {
  if (!focused?.tab) return { action: "none" };
  const inTab = panes.filter(p => p.tab === focused.tab);
  const open = inTab.find(p => p.mod === GRAPH);
  if (open) return { action: "close", pane: open.pane };
  const here = inTab.find(p => p.pane === focused.pane);
  const term = here?.terminal ? here : inTab.find(p => p.terminal);
  const remote = Boolean(machine) || Boolean(term?.terminal?.includes("/"));
  const folder = !remote && term?.cwd ? term.cwd : null;
  return { action: "open", pane: term?.pane ?? focused.pane, props: folder ? { folder } : {} };
}

// 그래프를 4분의 1로: 나눈 오른쪽 반(측정 창)의 너비가 width(창 좌표, 앱 확대 배율이 곱해진 값)면
// 같은 자리에 연 그래프의 왼쪽 경계를 그 반만큼 오른쪽으로 민다. 너비를 모르면 0(안 민다).
export function quarterPx(width, zoom) {
  if (!(width > 0)) return 0;
  return Math.round(width / (zoom > 0 ? zoom : 1) / 2);
}

// 이 탭(tab)에서 mod 모드가 든 창의 id. 없으면 null.
export function modPane(panes, tab, mod) {
  return panes.find(p => p.tab === tab && p.mod === mod)?.pane ?? null;
}

// 측정 창이 shared에 남긴 { token, width } 중 이번 런처(token)의 너비. 없으면 0.
export function reportedWidth(report, token) {
  return report?.token === token && report.width > 0 ? report.width : 0;
}
