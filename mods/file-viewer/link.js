import { run, setShared } from "herdr";
import { imageLinkRequest } from "./kind.js";

export function handleLink(click) {
  const request = imageLinkRequest(click);
  if (!request) return "pass";
  setShared("file-viewer.request", { ...request, seq: Date.now() });
  run("mod.open", { name: "file-viewer" });
  return "handled";
}
