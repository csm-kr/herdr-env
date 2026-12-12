import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as viewer from "../kind.js";

const cwd = "/home/me/project", path = "/home/me/qa/before.png";
const source = { machine: "dev", cwd };
const click = (raw, resolved = null) => ({ link: { kind: "file", raw, path: resolved }, source });

test("원격 이미지 링크는 클릭한 머신에서 열고 절대 경로 앞에 작업 폴더를 붙이지 않는다", () => {
  for (const raw of [path, "\u200c" + path, cwd + "/\u200c" + path, "file://" + cwd + "/%E2%80%8C" + path]) {
    assert.deepEqual(viewer.imageLinkRequest(click(raw)), { image: path, on: "dev" });
  }
  assert.deepEqual(viewer.imageLinkRequest(click("./out/shot.PNG")), { image: cwd + "/out/shot.PNG", on: "dev" });
  assert.deepEqual(viewer.imageLinkRequest(click("file:///home/me/%EB%B7%B0%20a.png")), { image: "/home/me/뷰 a.png", on: "dev" });
  assert.equal(viewer.imageLinkRequest(click("/home/me/가\u200c나.png")).image, "/home/me/가\u200c나.png");
});

test("로컬은 Herdr가 검증한 경로를 쓰고 웹 주소, 외부 호스트, 영상, 잘못된 링크는 넘긴다", () => {
  const local = { ...click("img/a.jpg", "C:\\work\\img\\a.jpg"), source: { machine: null } };
  assert.deepEqual(viewer.imageLinkRequest(local), { image: "C:\\work\\img\\a.jpg", on: null });
  for (const raw of ["https://example.org/a.png", "file://server/a.png", "file:///bad%zz.png", "file:///a%0Ab.png", "out/a.mp4", "~/a.png", "//server/a.png"]) {
    assert.equal(viewer.imageLinkRequest(click(raw)), null);
  }
  assert.equal(viewer.imageLinkRequest({ ...click("img/a.png"), source: {} }), null);
  assert.equal(viewer.imageLinkRequest({ link: { kind: "url", raw: path }, source }), null);
});

test("Codex 오류 패널에서 줄이 꺾인 폴더와 파일명을 복구하되 다른 오류나 본문은 건드리지 않는다", () => {
  const panel = ["│ before.png ×", "│", "답변 │ File not found", "│", "본문 │ before.png", "│ in /home/me/project//home/me/", "│ qa/", "│", "│ This file may have moved since the", "│ link was added."];
  const recover = lines => viewer.codexErrorImage(lines, cwd);
  assert.equal(recover(panel), path);
  assert.equal(recover(panel.map(line => line.replace("//", "/\u200c/"))), path);
  assert.equal(recover(panel.map(line => line.replace("//", "/"))), null);
  assert.equal(recover(panel.map(line => line.replace("before.png", "a.txt"))), null);
  assert.equal(recover(panel.map(line => line.replace("│", ""))), null);
  assert.equal(recover(panel.slice(0, 7)), null);
});

test("복사한 이미지 절대 경로의 맨 앞에 붙은 보이지 않는 문자는 무시한다", () => {
  assert.equal(viewer.parseOpenRequest("\u200c" + path)?.[0][0].path, path);
  assert.equal(viewer.parseOpenRequest(cwd + "/\u200c" + path, cwd)?.[0][0].path, path);
  assert.equal(viewer.parseOpenRequest("/home/me/a\u200cb.png")?.[0][0].path, "/home/me/a\u200cb.png");
});

test("Herdr가 지원하는 이미지에만 파일 링크 처리기를 등록한다", () => {
  const manifest = JSON.parse(readFileSync(new URL("../mod.json", import.meta.url)));
  const [rule] = manifest.link_handlers;
  assert.equal(rule.kind, "file");
  const matches = new RegExp(rule.pattern.replace(/^\(\?i\)/, ""), "i");
  for (const ext of ["png", "JPG", "jpeg", "gif", "webp", "bmp", "svg", "ico", "mp4", "js", "png.zip"]) {
    assert.equal(matches.test("a." + ext), viewer.kindOf("a." + ext) === "image");
  }
});

test("Mac 로컬 경로와 원격 리눅스 경로를 서로 다른 머신에서 연다", () => {
  const local = { machine: null, cwd: "/Users/me/work" };
  const image = "/Users/me/그림/a.png";
  for (const raw of ["\u200c" + image, "file:///Users/me/work/%E2%80%8C/Users/me/그림/a.png"]) {
    assert.deepEqual(viewer.imageLinkRequest({ ...click(raw), source: local }), { image, on: null });
  }
  assert.deepEqual(viewer.imageLinkRequest({ ...click("a.png", image), source: local }), { image, on: null });
  assert.equal(viewer.imageLinkRequest({ ...click("unknown.png"), source: local }), null);
  assert.equal(viewer.imageLinkRequest({ ...click("/home/me/missing.png"), source: local }), null);
});
