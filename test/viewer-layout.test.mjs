import test from "node:test";
import assert from "node:assert/strict";
import { ensureViewerLayout } from "../viewer-layout.mjs";

test("Herdr 기본 레이아웃은 공식 복제 명령으로 한 번만 개인 레이아웃으로 만든다", () => {
  for (const name of ["main", "win98", "terminals"]) {
    let layout = name;
    const calls = [];
    const cli = args => {
      if (args[0] === "status") return JSON.stringify({ layout });
      calls.push(args);
      layout = name + "-copy";
    };
    ensureViewerLayout(cli);
    ensureViewerLayout(cli);
    assert.deepEqual(calls, [["do", "layout.clone", "--name", name]]);
  }
});

test("기존 개인 레이아웃과 다른 링크 처리기는 그대로 둔다", () => {
  ensureViewerLayout(args => {
    assert.deepEqual(args, ["status"]);
    return JSON.stringify({ layout: "main-viewer" });
  });
});
