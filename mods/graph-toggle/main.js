// git 그래프 열고 닫기: Ctrl+Shift+H(keys.json의 mod.open:graph-toggle)로 불린다.
// 지금 탭에 git 그래프(git-graph 모드, github.com/rabeeh-ta/herdr-git-graph)가 있으면 닫고,
// 없으면 터미널 오른쪽에 그 터미널 폴더의 그래프를 터미널 너비의 4분의 1로 연다. 보이지 않는 창(런처)으로 떠서 할 일만 하고 닫힌다.
// 키에는 고정된 명령만 걸 수 있어, 터미널 폴더를 넘기고 다시 누르면 닫는 일을 이 모드가 한다.
// Herdr는 창을 반으로만 나누고 경계는 픽셀로만 옮길 수 있어, 런처가 이 모드를 측정 창(props.probe)으로 오른쪽 반에 열어
// 너비를 받은 뒤(shared), 측정 창을 닫고 같은 자리에 그래프를 열고, 그래프 창이 생기면 경계를 그 너비의 반만큼 오른쪽으로 민다.
import { View, div } from "gpui-kit";
import { props, closeOverlay, focused, panes, spaces, run, notify, settings, shared, setShared } from "herdr";
import { graphStep, quarterPx, modPane, reportedWidth, GRAPH } from "./kind.js";

const SELF = "graph-toggle";
const WIDTH = "graph-toggle.width";
const fail = e => notify({ title: "git 그래프를 열지 못했습니다", body: `${e?.message ?? e}\ngit-graph 모드가 설치돼 있는지 확인하세요(install.ps1 / install.sh).`, level: "error" });

export default class GraphToggle extends View {
  init(_props, cx) {
    if (props()?.probe) return; // 측정 창: render의 on_size_change에서 너비를 남긴다.
    const f = focused();
    const space = spaces().find(s => s.id === f?.space) ?? spaces().find(s => s.active) ?? null;
    const step = graphStep({ focused: f, panes: panes(), machine: space?.machine ?? null });
    const done = () => { this.task?.cancel(); closeOverlay(props()?.overlay); };
    if (step.action !== "open") {
      cx.spawn(async () => { try { if (step.action === "close") run("pane.close", { pane: step.pane }); } catch (e) { fail(e); } finally { done(); } });
      return;
    }
    const token = `${Date.now()}-${Math.random()}`, tab = f.tab, start = Date.now();
    const closeProbe = () => { const me = modPane(panes(), tab, SELF); if (me) run("pane.close", { pane: me }); };
    let phase = "split", width = 0, px = 0;
    // 30ms마다 한 단계씩: 측정 창 열기 → 너비 받기 → 측정 창 닫고 그래프 열기 → 그래프 창이 생기면 한 틈 뒤 경계 옮기기. 3초 넘으면 그만둔다.
    this.task = cx.timer.every(30, () => {
      try {
        if (Date.now() - start > 3000) { if (phase === "measure") closeProbe(); return done(); }
        if (phase === "split") {
          run("pane.split", { direction: "right", pane: step.pane, mod: SELF, props: { probe: token } });
          phase = "measure";
        } else if (phase === "measure") {
          width = reportedWidth(shared(WIDTH), token);
          if (!width) return;
          closeProbe();
          run("pane.split", { direction: "right", pane: step.pane, mod: GRAPH, props: step.props });
          phase = "graph";
        } else if (phase === "graph") {
          if (!modPane(panes(), tab, GRAPH)) return;
          px = quarterPx(width, settings()?.zoom);
          phase = "resize"; // 그래프 창이 그려질 틈을 한 번 준다.
        } else {
          const g = modPane(panes(), tab, GRAPH);
          if (g && px) run("pane.resize", { direction: "right", pane: g, px });
          done();
        }
      } catch (e) { fail(e); done(); }
    });
  }

  render() {
    const token = props()?.probe;
    if (!token) return div();
    return div().size_full().on_size_change(size => {
      if (size.width > 0 && !this.sent) { this.sent = true; setShared(WIDTH, { token, width: size.width }); }
    });
  }
}
