// 새로고침 버튼 테스트. 실행: node --test test/reload.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { reloadFile } from "../kind.js";

test("reloadFile: 열린 파일이 지금 트리 폴더 것이고 고친 게 없으면 파일도 다시 읽는다", () => {
  assert.equal(reloadFile({ file: "a.md", dirty: false, fileRoot: "/home/me/p", root: "/home/me/p" }), true);
});

test("reloadFile: 저장 안 한 편집이 있으면 파일은 다시 읽지 않는다(편집을 버리지 않는다)", () => {
  assert.equal(reloadFile({ file: "a.md", dirty: true, fileRoot: "/home/me/p", root: "/home/me/p" }), false);
});

test("reloadFile: 트리를 다른 폴더로 옮긴 뒤면 파일은 다시 읽지 않는다(경로 기준이 달라진다)", () => {
  assert.equal(reloadFile({ file: "a.md", dirty: false, fileRoot: "/home/me/p", root: "/home/me/q" }), false);
});

test("reloadFile: 열린 파일이 없으면 다시 읽을 파일도 없다", () => {
  assert.equal(reloadFile({ file: null, dirty: false, fileRoot: null, root: "/home/me/p" }), false);
});
