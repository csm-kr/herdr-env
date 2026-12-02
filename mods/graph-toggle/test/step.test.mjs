// Ctrl+Shift+H로 git 그래프(git-graph 모드)를 지금 터미널 옆에 열고 닫는 규칙 테스트. 실행: node --test test/
import { test } from "node:test";
import assert from "node:assert/strict";
import { graphStep } from "../kind.js";

const term = (pane, tab, cwd, terminal = `t${pane}`) => ({ pane, tab, terminal, mod: null, cwd });

test("지금 탭에 그래프가 없으면 포커스된 터미널 오른쪽에 그 터미널 폴더로 연다", () => {
  const panes = [term(1, "a", "C:\\Users\\me\\proj"), term(2, "b", "C:\\Users\\me\\other")];
  assert.deepEqual(graphStep({ focused: { pane: 1, tab: "a" }, panes, machine: null }),
    { action: "open", pane: 1, props: { folder: "C:\\Users\\me\\proj" } });
});

test("지금 탭에 그래프가 있으면 그 그래프를 닫는다(포커스가 그래프에 있어도)", () => {
  const panes = [term(1, "a", "/home/me/proj"), { pane: 5, tab: "a", terminal: null, mod: "git-graph", cwd: null }];
  assert.deepEqual(graphStep({ focused: { pane: 1, tab: "a" }, panes, machine: null }), { action: "close", pane: 5 });
  assert.deepEqual(graphStep({ focused: { pane: 5, tab: "a" }, panes, machine: null }), { action: "close", pane: 5 });
});

test("다른 탭의 그래프는 건드리지 않고 이 탭에 새로 연다", () => {
  const panes = [term(1, "a", "/home/me/proj"), { pane: 5, tab: "b", terminal: null, mod: "git-graph", cwd: null }];
  assert.deepEqual(graphStep({ focused: { pane: 1, tab: "a" }, panes, machine: null }),
    { action: "open", pane: 1, props: { folder: "/home/me/proj" } });
});

test("포커스가 터미널이 아니면(미리보기 등) 이 탭의 첫 터미널을 쓴다", () => {
  const panes = [{ pane: 3, tab: "a", terminal: null, mod: "file-viewer", cwd: null }, term(4, "a", "/home/me/proj")];
  assert.deepEqual(graphStep({ focused: { pane: 3, tab: "a" }, panes, machine: null }),
    { action: "open", pane: 4, props: { folder: "/home/me/proj" } });
});

test("다른 머신의 터미널이면 폴더를 정하지 않는다(그래프가 포커스된 터미널을 따라간다)", () => {
  const panes = [term(1, "a", "/home/me/proj", "192.168.0.10/t7")];
  assert.deepEqual(graphStep({ focused: { pane: 1, tab: "a" }, panes, machine: null }), { action: "open", pane: 1, props: {} });
  const local = [term(1, "a", "/home/me/proj")];
  assert.deepEqual(graphStep({ focused: { pane: 1, tab: "a" }, panes: local, machine: "192.168.0.10" }), { action: "open", pane: 1, props: {} });
});

test("폴더를 모르거나 이 탭에 터미널이 없으면 폴더 없이 포커스된 창 옆에 연다", () => {
  assert.deepEqual(graphStep({ focused: { pane: 1, tab: "a" }, panes: [term(1, "a", "")], machine: null }), { action: "open", pane: 1, props: {} });
  const only = [{ pane: 3, tab: "a", terminal: null, mod: "file-viewer", cwd: null }];
  assert.deepEqual(graphStep({ focused: { pane: 3, tab: "a" }, panes: only, machine: null }), { action: "open", pane: 3, props: {} });
});

test("포커스가 없으면 아무것도 안 한다", () => {
  assert.deepEqual(graphStep({ focused: null, panes: [], machine: null }), { action: "none" });
});
