// 움직이는 GIF·WebP 테스트. 실행: node --test test/anim.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { frameAt, nextFrameIn, isAnimatable, animByFfmpeg, animFfmpegArgs, animDurations, animFrameFiles, animLayers } from "../kind.js";

test("frameAt: 프레임별 간격(ms)을 따라 지난 시간에 맞는 프레임, 끝나면 처음부터", () => {
  const d = [100, 200, 100]; // 합 400
  assert.equal(frameAt(d, 0), 0);
  assert.equal(frameAt(d, 99), 0);
  assert.equal(frameAt(d, 100), 1);
  assert.equal(frameAt(d, 299), 1);
  assert.equal(frameAt(d, 300), 2);
  assert.equal(frameAt(d, 400), 0);
  assert.equal(frameAt(d, 1350), 1);
});

test("frameAt: 간격이 0이거나 없으면 100ms로 본다(브라우저와 같은 처리)", () => {
  assert.equal(frameAt([0, 0], 150), 1);
  assert.equal(frameAt([], 500), 0);
});

// 50ms마다 확인하면 67ms 간격 그림이 50·100ms로 들쭉날쭉 넘어가 끊겨 보인다. 다음 프레임까지 남은 시간만큼만 기다린다.
test("nextFrameIn: 다음 프레임으로 넘어갈 때까지 남은 시간(ms). 끝나면 처음부터", () => {
  const d = [100, 200, 100]; // 합 400
  assert.equal(nextFrameIn(d, 0), 100);
  assert.equal(nextFrameIn(d, 99), 1);
  assert.equal(nextFrameIn(d, 100), 200);
  assert.equal(nextFrameIn(d, 250), 50);
  assert.equal(nextFrameIn(d, 400), 100);
  assert.equal(nextFrameIn(d, 1350), 150);
});

test("nextFrameIn: 간격이 0이거나 없으면 100ms로 본다(frameAt과 같게)", () => {
  assert.equal(nextFrameIn([0, 0], 150), 50);
  assert.equal(nextFrameIn([], 500), 100);
});

test("nextFrameIn: 67ms 간격 그림을 남은 시간대로 넘기면 프레임마다 67ms씩 고르게 보인다", () => {
  const d = Array(10).fill(67), shown = [];
  for (let t = 0, i = 0; i < 9; i++) { const wait = nextFrameIn(d, t); shown.push(wait); t += wait; assert.equal(frameAt(d, t), i + 1); }
  assert.deepEqual([...new Set(shown)], [67]);
});

test("isAnimatable: gif·webp·apng만", () => {
  assert.equal(isAnimatable("a/b.GIF"), true);
  assert.equal(isAnimatable("x.webp"), true);
  assert.equal(isAnimatable("x.apng"), true);
  assert.equal(isAnimatable("x.png"), false);
});

test("animByFfmpeg: GIF·APNG는 ffmpeg로 푼다(Chrome보다 8~10배 빠르다). 움직이는 WebP는 ffmpeg가 못 풀어 Chrome으로", () => {
  assert.equal(animByFfmpeg("a/b.GIF"), true);
  assert.equal(animByFfmpeg("x.apng"), true);
  assert.equal(animByFfmpeg("x.webp"), false);
});

test("animFfmpegArgs: 프레임마다 PNG 하나(000부터), 폭은 800까지 줄이고 비율은 그대로, 150장까지", () => {
  const args = animFfmpegArgs("C:\Users\me\a.gif", "C:\Users\me\cache\anim-1-w800", 800);
  assert.deepEqual(args, ["-y", "-v", "error", "-i", "C:\Users\me\a.gif", "-frames:v", "150", "-fps_mode", "passthrough",
    "-vf", "scale='min(800,iw)':-1", "-start_number", "0", "C:\Users\me\cache\anim-1-w800-%03d.png"]);
});

test("animDurations: ffprobe의 프레임별 duration_time(초)을 ms로, 못 읽은 줄은 0(frameAt이 100ms로 본다)", () => {
  assert.deepEqual(animDurations("0.070000\r\n0.060000\nN/A\n\n"), [70, 60, 0]);
  assert.deepEqual(animDurations(""), []);
  assert.equal(animDurations(Array(200).fill("0.1").join("\n")).length, 150);
});

test("animFrameFiles: 캐시 안 프레임 경로. ffmpeg(GIF·APNG)는 png, Chrome(WebP)은 webp(png보다 7배 작아 옮기기가 빠르다)", () => {
  assert.deepEqual(animFrameFiles("cache/file-viewer", "anim-1-w800", 3, "webp"),
    ["cache/file-viewer/anim-1-w800-000.webp", "cache/file-viewer/anim-1-w800-001.webp", "cache/file-viewer/anim-1-w800-002.webp"]);
  assert.equal(animFrameFiles("c", "k", 1, "png")[0], "c/k-000.png");
});

// 프레임마다 그림 경로를 바꿔 끼우면 새 파일을 읽는 동안 자리가 비어 깜빡인다(MP4는 안 그렇다).
// 직전에 보인 프레임을 아래에 깔고, 다음 프레임은 미리 읽어 둔다.
test("animLayers: 지금 프레임 아래에 직전에 보인 프레임, 다음 프레임은 미리 읽을 것으로", () => {
  const f = ["a", "b", "c", "d"];
  assert.deepEqual(animLayers(f, 0, 1), { under: "a", top: "b", preload: "c" });
  assert.deepEqual(animLayers(f, 1, 3), { under: "b", top: "d", preload: "a" }, "건너뛴 프레임이 아니라 실제로 보인 프레임을 깔고, 끝에서는 처음을 미리 읽는다");
});

test("animLayers: 처음(직전 없음)이나 같은 프레임이면 아래에 깔 것이 없다", () => {
  const f = ["a", "b", "c"];
  assert.deepEqual(animLayers(f, undefined, 0), { under: null, top: "a", preload: "b" });
  assert.deepEqual(animLayers(f, 2, 2), { under: null, top: "c", preload: "a" });
});

test("animLayers: 프레임이 둘이면 미리 읽을 다음 프레임이 직전 프레임과 같아 따로 읽지 않는다", () => {
  assert.deepEqual(animLayers(["a", "b"], 0, 1), { under: "a", top: "b", preload: null });
});
