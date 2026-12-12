import { test } from "node:test";
import assert from "node:assert/strict";
import * as viewer from "../kind.js";

test("Finder와 탐색기는 파일을 선택하고 폴더는 직접 연다", () => {
  assert.deepEqual(viewer.fileManagerCommands("macos", "/Users/me/내 보고서.png", false), [
    ["open", ["-R", "/Users/me/내 보고서.png"]],
  ]);
  assert.deepEqual(viewer.fileManagerCommands("macos", "/Users/me/내 폴더", true), [
    ["open", ["/Users/me/내 폴더"]],
  ]);
  assert.deepEqual(viewer.fileManagerCommands("windows", "C:/Work/내 보고서, v2.png", false), [
    ["explorer.exe", ["/select,", String.raw`C:\Work\내 보고서, v2.png`]],
  ]);
  assert.deepEqual(viewer.fileManagerCommands("windows", String.raw`\\wsl.localhost\Ubuntu\home\me`, true), [
    ["explorer.exe", [String.raw`\\wsl.localhost\Ubuntu\home\me`]],
  ]);
});

test("Linux는 파일 URI로 원본을 선택하고 지원하지 않으면 해당 폴더를 연다", () => {
  assert.deepEqual(viewer.fileManagerCommands("linux", "/home/me/it's #1.png", false), [
    ["gdbus", ["call", "--session", "--dest", "org.freedesktop.FileManager1", "--object-path",
      "/org/freedesktop/FileManager1", "--method", "org.freedesktop.FileManager1.ShowItems",
      "['file:///home/me/it%27s%20%231.png']", "''"]],
    ["xdg-open", ["/home/me"]],
  ]);
  assert.deepEqual(viewer.fileManagerCommands("linux", "/home/me/project", true), [
    ["xdg-open", ["/home/me/project"]],
  ]);
});

test("hc의 WSL 전송을 SSH와 구분하고 wslpath 출력을 Windows 경로로 제한한다", () => {
  assert.equal(viewer.isWslMachine({ via: true, target: "wsl.exe -d Ubuntu -e sh -c" }), true);
  assert.equal(viewer.isWslMachine({ via: true, target: String.raw`"C:\Windows\System32\wsl.exe" -d Ubuntu -e sh -c` }), true);
  assert.equal(viewer.isWslMachine({ via: false, target: "wsl" }), false);
  assert.equal(viewer.isWslMachine({ via: true, target: "ssh wsl" }), false);
  assert.equal(viewer.windowsWslPath("C:\\Work\\내 파일.png\r\n"), String.raw`C:\Work\내 파일.png`);
  assert.equal(viewer.windowsWslPath("\\\\wsl.localhost\\Ubuntu\\home\\me\n"), String.raw`\\wsl.localhost\Ubuntu\home\me`);
  assert.equal(viewer.windowsWslPath("/home/me\n"), null);
  assert.equal(viewer.windowsWslPath("\\\\other-host\\share\\file\n"), null);
});

test("파일과 폴더 메뉴에서 파일 관리자를 열 수 있고 원격 복사는 문구로 알 수 있다", () => {
  assert.equal(viewer.fileManagerLabel("macos", false), "Finder에서 보기");
  assert.equal(viewer.fileManagerLabel("windows", true), "탐색기에서 열기");
  assert.equal(viewer.fileManagerLabel("linux", false, true), "다운로드 후 파일 관리자에서 보기");
  for (const dir of [false, true]) {
    const label = viewer.fileManagerLabel("windows", dir);
    assert.deepEqual(viewer.treeMenu({ dir }, label).find(item => item.id === "reveal"), { id: "reveal", label });
  }
});

test("재설치해도 다른 머신의 폴더를 PC에 연결해 둔 공유 경로로 열 수 있다", () => {
  const shares = { dev: { "/home/me/qa/": "Z:/qa/" }, mac: { "/home/me/qa": "/Volumes/qa" } };
  assert.equal(viewer.sharePath(shares, "dev", "/home/me/qa/그림.png"), "Z:/qa/그림.png");
  assert.equal(viewer.sharePath(shares, "mac", "/home/me/qa/a.png"), "/Volumes/qa/a.png");
  assert.equal(viewer.sharePath(shares, "dev", "/home/me/qa-old/a.png"), null);
  assert.equal(viewer.sharePath(shares, "other", "/home/me/qa/a.png"), null);
  assert.equal(viewer.sharePath(null, "dev", "/home/me/qa/a.png"), null);
});
