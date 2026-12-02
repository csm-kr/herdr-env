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
