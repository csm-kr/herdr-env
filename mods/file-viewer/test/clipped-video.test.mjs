import assert from "node:assert/strict";
import test from "node:test";
import * as viewer from "../kind.js";

const path = "/home/me/project/out/example.mp";
const correctPath = `${path}4`;
const preferred = "192.0.2.10";
const alternate = "192.0.2.11";
const machines = [preferred, alternate];
const candidate = { path, t: 77 };
const trimmed = { path: correctPath, t: 77 };

const existing = paths => async (candidates, machine) => candidates.find(item => paths[machine]?.includes(item.path)) ?? null;

test("확장자의 끝이 한 글자 잘린 복사본에서 실제 MP4를 찾는다", async () => {
  const result = await viewer.locateOpenCandidate([candidate], machines, existing({ [preferred]: [correctPath] }));
  assert.deepEqual(result, { c: trimmed, on: preferred });
});

test("다른 머신에 정확한 경로가 있으면 수정한 경로보다 먼저 사용한다", async () => {
  const result = await viewer.locateOpenCandidate([candidate], machines, existing({ [preferred]: [correctPath], [alternate]: [path] }));
  assert.deepEqual(result, { c: candidate, on: alternate });
});

test("후보를 하나로 좁히지 못하거나 파일이 없으면 원래 경로를 유지한다", async () => {
  const second = { path: "/home/me/project/out/another.mo", t: 0 };
  const result = await viewer.locateOpenCandidate([candidate, second], machines, existing({
    [preferred]: [correctPath, `${second.path}v`],
  }));
  assert.deepEqual(result, { c: candidate, on: preferred });
  assert.deepEqual(
    await viewer.locateOpenCandidate([candidate], machines, existing({})),
    { c: candidate, on: preferred },
  );
  const incomplete = { path: "/home/me/project/out/no-suffix.m", t: 0 };
  assert.deepEqual(
    await viewer.locateOpenCandidate([incomplete], machines, existing({ [preferred]: ["/home/me/project/out/no-suffix.mov"] })),
    { c: incomplete, on: preferred },
  );
});
