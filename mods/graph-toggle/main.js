// git 그래프 열고 닫기: Ctrl+Shift+H(keys.json의 mod.open:graph-toggle)로 불린다.
// 지금 탭에 git 그래프(git-graph 모드, github.com/rabeeh-ta/herdr-git-graph)가 있으면 닫고,
// 없으면 터미널 오른쪽에 그 터미널 폴더의 그래프를 화면 4분의 1 너비로 연다. 1×1 보이지 않는 창으로 떠서 할 일만 하고 바로 닫힌다.
// 키에는 고정된 명령만 걸 수 있어, 터미널 폴더를 넘기고 다시 누르면 닫는 일을 이 모드가 한다.
// Herdr는 창을 반으로만 나누고 경계는 픽셀로만 옮길 수 있어, 먼저 이 모드를 측정 창(props.probe)으로 오른쪽 반에 열어 너비를 잰다.
// 측정 창은 너비를 알면 스스로 닫고, 같은 자리에 그래프를 연 뒤 경계를 그 너비의 반만큼 오른쪽으로 민다.
import { View, div } from "gpui-kit";
import { props, closeOverlay, focused, panes, spaces, run, notify, settings } from "herdr";
import { graphStep, quarterPx, modPane, GRAPH } from "./kind.js";

const SELF = "graph-toggle";
const fail = e => notify({ title: "git 그래프를 열지 못했습니다", body: `${e?.message ?? e}\ngit-graph 모드가 설치돼 있는지 확인하세요(install.ps1 / install.sh).`, level: "error" });

export default class GraphToggle extends View {
  init(_props, cx) {
    if (props()?.probe) return; // 측정 창: render의 on_size_change에서 한다.
    const f = focused();
    const space = spaces().find(s => s.id === f?.space) ?? spaces().find(s => s.active) ?? null;
    const step = graphStep({ focused: f, panes: panes(), machine: space?.machine ?? null });
    cx.spawn(async () => {
      try {
        if (step.action === "close") run("pane.close", { pane: step.pane });
        else if (step.action === "open") run("pane.split", { direction: "right", pane: step.pane, mod: SELF, props: { probe: { pane: step.pane, tab: f.tab, graph: step.props } } });
      } catch (e) { fail(e); } finally { closeOverlay(props()?.overlay); }
    });
  }

  // 측정 창: 처음 너비를 알면 한 번만 한다.
  measured(width) {
    if (this.done || !(width > 0)) return;
    this.done = true;
    const { pane, tab, graph } = props()?.probe ?? {};
    if (!pane) return;
    try {
      const me = modPane(panes(), tab, SELF);
      if (me) run("pane.close", { pane: me });
      run("pane.split", { direction: "right", pane, mod: GRAPH, props: graph });
      const g = modPane(panes(), tab, GRAPH), px = quarterPx(width, settings()?.zoom);
      if (g && px) run("pane.resize", { direction: "right", pane: g, px });
    } catch (e) { fail(e); }
  }

  render() {
    if (!props()?.probe) return div();
    return div().size_full().on_size_change(size => this.measured(size.width));
  }
}
