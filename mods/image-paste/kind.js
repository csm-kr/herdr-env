// image-paste의 순수 로직. 화면과 명령 실행은 main.js에 둔다.

// Ctrl+V: Windows에서 Herdr는 이 PC 터미널에 클립보드 글자만 붙인다. Claude Code는 그림을 Alt+V로 직접 읽으므로,
// 글자가 없고(그림만 있고) 이 PC의 Claude Code 터미널이면 Alt+V를 보낸다(다른 프로그램에선 Alt+V가 엉뚱한 키라 보내지 않는다). 그 밖에는 Herdr의 Ctrl+V(terminal.paste_image)에 맡긴다:
// 글자는 붙이고, 다른 머신 터미널에는 그림을 그 머신에 파일로 올려 경로를 붙인다.
// text: 클립보드 글자(없으면 undefined), terminal: 포커스된 터미널("t7", 다른 머신은 "machine/t7"),
// app: 그 터미널의 프로그램(panes()의 app, Claude Code는 "claude-code"), machine: 스페이스의 머신(이 PC면 null).
export function pasteStep({ text, terminal, app, machine }) {
  if (text || !terminal || app !== "claude-code" || machine || terminal.includes("/")) return { action: "herdr" };
  return { action: "alt-v", terminal };
}
