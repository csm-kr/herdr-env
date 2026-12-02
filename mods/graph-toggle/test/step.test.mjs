// Ctrl+Shift+H로 git 그래프(git-graph 모드)를 지금 터미널 옆에 열고 닫는 규칙 테스트. 실행: node --test test/
import { test } from "node:test";
import assert from "node:assert/strict";
import { graphStep, quarterPx, modPane, reportedWidth } from "../kind.js";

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

// 그래프는 화면 반이 아니라 4분의 1. 잠깐 연 측정 창(나눈 오른쪽 반)의 너비를 재서, 그래프를 연 뒤 경계를 그 반만큼 오른쪽으로 민다.
test("측정 창 너비의 반만큼 경계를 밀어 그래프를 4분의 1로 만든다(앱 확대 배율을 뺀다)", () => {
  assert.equal(quarterPx(800, 1), 400);
  assert.equal(quarterPx(880, 1.1), 400);
  assert.equal(quarterPx(801, 1), 401);
});

test("너비를 모르면 경계를 옮기지 않는다", () => {
  assert.equal(quarterPx(0, 1), 0);
  assert.equal(quarterPx(undefined, 1), 0);
  assert.equal(quarterPx(800, undefined), 400);
});

test("이 탭에서 주어진 모드의 창을 찾는다(다른 탭 것은 아니다)", () => {
  const panes = [{ pane: 5, tab: "b", terminal: null, mod: "git-graph", cwd: null }, term(1, "a", "/home/me/proj"),
    { pane: 7, tab: "a", terminal: null, mod: "git-graph", cwd: null }];
  assert.equal(modPane(panes, "a", "git-graph"), 7);
  assert.equal(modPane(panes, "a", "graph-toggle"), null);
});

// 측정 창은 잰 너비를 shared에 { token, width }로 남기고, 런처는 자기가 연 측정 창(같은 token)의 값만 쓴다.
test("런처는 자기 측정 창이 남긴 너비만 읽는다(예전 값이나 다른 token은 무시)", () => {
  assert.equal(reportedWidth({ token: "k1", width: 640 }, "k1"), 640);
  assert.equal(reportedWidth({ token: "k0", width: 640 }, "k1"), 0);
  assert.equal(reportedWidth(null, "k1"), 0);
  assert.equal(reportedWidth({ token: "k1", width: 0 }, "k1"), 0);
});
