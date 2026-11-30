import assert from "node:assert/strict";
import test from "node:test";
import * as viewer from "../kind.js";

const remotePath = "/home/me/project/out/example.mp4";
const machine = "192.0.2.10";
const url = `herdrview://${machine}${remotePath}#t=4`;

test("복사한 herdrview 주소에서 머신과 파일, 재생 위치를 읽는다", () => {
  const expected = { machine, path: remotePath, t: 4 };
  assert.deepEqual(viewer.parseClipboardLink(url), expected);
  assert.deepEqual(viewer.parseClipboardLink(`영어 영상 [${remotePath}](${url})`), expected);
});

test("공백과 한글이 든 Windows 파일 링크를 경로로 읽는다", () => {
  assert.deepEqual(viewer.parseClipboardLink("herdrview:///C:/Clips/%ED%95%9C%EA%B8%80%20test.mp4"), {
    machine: null, path: "C:/Clips/한글 test.mp4", t: 0,
  });
});

test("일반 경로와 외부 URL은 기존 경로 해석기로 넘긴다", () => {
  assert.equal(viewer.parseClipboardLink(remotePath), null);
  assert.equal(viewer.parseClipboardLink(`https://${machine}${remotePath}`), null);
});
