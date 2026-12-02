// Ctrl+V(keys.json terminal 섹션의 mod.open:image-paste)로 불린다. 보이지 않는 작은 창으로 떠서 할 일만 하고 닫힌다.
// 클립보드에 글자가 없고 이 PC의 Claude Code 터미널이면 Claude Code가 그림을 읽는 Alt+V를 그 터미널에 보내고(hc keys),
// 그 밖에는 Herdr의 원래 Ctrl+V(terminal.paste_image)를 그대로 부른다.
import { View, div } from "gpui-kit";
import { props, closeOverlay, focused, panes, spaces, run, hc, notify } from "herdr";
import { pasteStep } from "./kind.js";

export default class ImagePaste extends View {
  init(_props, cx) {
    const f = focused();
    const space = spaces().find(s => s.id === f?.space) ?? null;
    let text;
    try { text = cx.read_from_clipboard(); } catch {}
    const app = panes().find(p => p.terminal && p.terminal === f?.terminal)?.app ?? null;
    const step = pasteStep({ text, terminal: f?.terminal ?? null, app, machine: space?.machine ?? null });
    cx.spawn(async () => {
      try {
        if (step.action === "alt-v") {
          const r = await hc(["keys", step.terminal, "alt+v"]);
          if (r?.code !== 0) throw new Error((r?.stderr || "").trim() || "hc keys가 실패했습니다");
        } else run("terminal.paste_image");
      } catch (e) {
        notify({ title: "붙여넣지 못했습니다", body: `${e?.message ?? e}`, level: "error" });
      } finally { closeOverlay(props()?.overlay); }
    });
  }

  render() { return div(); }
}
