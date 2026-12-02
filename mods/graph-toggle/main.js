// git 그래프 열고 닫기: Ctrl+Shift+H(keys.json의 mod.open:graph-toggle)로 불린다.
// 지금 탭에 git 그래프(git-graph 모드, github.com/rabeeh-ta/herdr-git-graph)가 있으면 닫고,
// 없으면 터미널 오른쪽에 그 터미널 폴더의 그래프를 연다. 1×1 보이지 않는 창으로 떠서 할 일만 하고 바로 닫힌다.
// 키에는 고정된 명령만 걸 수 있어, 터미널 폴더를 넘기고 다시 누르면 닫는 일을 이 모드가 한다.
import { View, div } from "gpui-kit";
import { props, closeOverlay, focused, panes, spaces, run, notify } from "herdr";
import { graphStep, GRAPH } from "./kind.js";

export default class GraphToggle extends View {
  init(_props, cx) {
    const f = focused();
    const space = spaces().find(s => s.id === f?.space) ?? spaces().find(s => s.active) ?? null;
    const step = graphStep({ focused: f, panes: panes(), machine: space?.machine ?? null });
    cx.spawn(async () => {
      try {
        if (step.action === "close") run("pane.close", { pane: step.pane });
        else if (step.action === "open") run("pane.split", { direction: "right", pane: step.pane, mod: GRAPH, props: step.props });
      } catch (e) {
        notify({ title: "git 그래프를 열지 못했습니다", body: `${e?.message ?? e}\ngit-graph 모드가 설치돼 있는지 확인하세요(install.ps1 / install.sh).`, level: "error" });
      } finally { closeOverlay(props().overlay); }
    });
  }

  render() { return div(); }
}
