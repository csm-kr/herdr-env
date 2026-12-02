// Ctrl+V: 이 PC 터미널에 그림을 붙일 때 Claude Code가 읽는 Alt+V를 대신 보내는 규칙 테스트. 실행: node --test test/*.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { pasteStep } from "../kind.js";

test("클립보드에 글자가 없고 이 PC의 Claude Code 터미널이면 Alt+V를 보낸다", () => {
  assert.deepEqual(pasteStep({ text: undefined, terminal: "t7", app: "claude-code", machine: null }), { action: "alt-v", terminal: "t7" });
  assert.deepEqual(pasteStep({ text: "", terminal: "t7", app: "claude-code", machine: null }), { action: "alt-v", terminal: "t7" });
});

test("클립보드에 글자가 있으면 Herdr의 Ctrl+V(글자 붙여넣기)에 맡긴다", () => {
  assert.deepEqual(pasteStep({ text: "hello", terminal: "t7", app: "claude-code", machine: null }), { action: "herdr" });
});

test("다른 머신 터미널이면 Herdr의 Ctrl+V(그림을 그 머신에 파일로 올린다)에 맡긴다", () => {
  assert.deepEqual(pasteStep({ text: undefined, terminal: "192.168.0.10/t7", app: "claude-code", machine: null }), { action: "herdr" });
  assert.deepEqual(pasteStep({ text: undefined, terminal: "t7", app: "claude-code", machine: "192.168.0.10" }), { action: "herdr" });
});

test("포커스된 터미널이 없으면 Herdr에 맡긴다", () => {
  assert.deepEqual(pasteStep({ text: undefined, terminal: null, app: null, machine: null }), { action: "herdr" });
});

test("Claude Code가 아닌 프로그램(codex, 셸, vim)에는 Alt+V를 보내지 않고 Herdr에 맡긴다", () => {
  for (const app of ["codex", null, undefined])
    assert.deepEqual(pasteStep({ text: undefined, terminal: "t7", app, machine: null }), { action: "herdr" }, String(app));
});
