// Herdr는 개인 레이아웃에만 새 모드의 링크 처리기를 자동 등록한다.
// 기본 레이아웃은 Herdr가 설정과 함께 복제하고 그 복사본으로 전환하게 한다.
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

export function ensureViewerLayout(cli) {
  const { layout } = JSON.parse(cli(["status"]));
  if (["main", "terminals", "win98"].includes(layout)) {
    cli(["do", "layout.clone", "--name", layout]);
    console.log("이미지 링크를 위해 Herdr 기본 레이아웃을 개인 레이아웃으로 복제했습니다.");
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    ensureViewerLayout(args => execFileSync("herdr-app", args, { encoding: "utf8", timeout: 10000 }));
  } catch (e) {
    console.warn("이미지 링크 설정을 확인하지 못했습니다. Herdr를 연 뒤 node viewer-layout.mjs 를 다시 실행하세요.", e.message);
  }
}
