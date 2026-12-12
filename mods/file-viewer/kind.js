// 파일 종류 판별과 PowerShell 인자 만들기. herdr 모듈을 쓰지 않아 node로 테스트한다.
const KINDS = {
  image: ["png", "jpg", "jpeg", "gif", "webp", "bmp", "svg", "ico"],
  audio: ["mp3", "wav", "flac", "m4a", "ogg", "aac", "wma", "opus"],
  video: ["mp4", "mov", "mkv", "webm", "avi", "wmv", "m4v"],
  html: ["html", "htm"],
  mermaid: ["mmd", "mermaid"],
  pdf: ["pdf"],
};

// ── PDF: Poppler(pdfinfo·pdftoppm·pdftotext)로 쪽 그림과 글을 만든다. ──
// pdfinfo 출력에서 쪽 수, 제목, 첫 쪽 크기(pt)를 읽는다. 쪽 수가 없으면(PDF가 아님) null.
export function parsePdfInfo(out) {
  const pages = out?.match(/^Pages:\s+(\d+)/m);
  if (!pages) return null;
  const size = out.match(/^Page size:\s+([\d.]+) x ([\d.]+)/m);
  return { pages: Number(pages[1]), title: out.match(/^Title:\s+(.*?)\s*$/m)?.[1] ?? "", w: size ? Number(size[1]) : 0, h: size ? Number(size[2]) : 0 };
}

// 다음에 그릴 쪽 범위: 5쪽씩(먼저 보이게), 한도(limit, "더 보기"로 20쪽씩 늘린다)까지. 다 그렸으면 null.
export function pdfNext(pages, shown, limit, step = 5) {
  const last = Math.min(pages, limit, shown + step);
  return last > shown ? { first: shown + 1, last } : null;
}

// pdftoppm이 만드는 쪽 그림 이름: 쪽 번호를 전체 쪽 수의 자릿수만큼 0으로 채운다.
export function pdfPageFile(prefix, page, pages) {
  return `${prefix}-${String(page).padStart(String(pages).length, "0")}.png`;
}

export function pdftoppmArgs({ src, prefix, first, last, width }) {
  return ["-q", "-png", "-f", String(first), "-l", String(last), "-scale-to-x", String(width), "-scale-to-y", "-1", src, prefix];
}

export function pdfKey(path, mtime, size, width) {
  return htmlShotKey(path, mtime, size, width).replace(/^html-/, "pdf-");
}

// PATH에 pdftoppm이 없을 때 찾아볼 자리. winget(Poppler)은 버전 폴더라 main.js가 따로 찾는다.
export function popplerCandidates(platform, home) {
  if (platform === "windows") return [`${home}/scoop/apps/poppler/current/bin/pdftoppm.exe`, "C:/ProgramData/chocolatey/bin/pdftoppm.exe", "C:/Program Files/poppler/Library/bin/pdftoppm.exe"];
  if (platform === "macos") return ["/opt/homebrew/bin/pdftoppm", "/usr/local/bin/pdftoppm"];
  return ["/usr/bin/pdftoppm", "/usr/local/bin/pdftoppm"];
}

// CSV(또는 sep으로 나눈 TSV)를 행 배열로. 따옴표 안의 쉼표·줄바꿈과 ""(따옴표 하나)를 안다. 행은 max개까지.
export function parseCsv(text, sep = ",", max = 5000) {
  const rows = [];
  let row = [], cell = "", quoted = false;
  for (let i = 0; i < text.length && rows.length < max; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"' && cell === "") quoted = true;
    else if (c === sep) { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cell); rows.push(row); row = []; cell = "";
    } else cell += c;
  }
  if ((cell || row.length) && rows.length < max) { row.push(cell); rows.push(row); }
  return rows;
}

// 모드가 다시 읽힐 때(파일 저장 등) 바로 전에 온 열기 요청을 놓치지 않는다: 10초 안의 요청은 아직 안 본 것(0)으로 둔다.
export function initialSeen(msg, now, window = 10000) {
  if (!msg) return 0;
  return now - msg.seq < window ? 0 : msg.seq;
}

// 지금 보고 있는 스페이스: focused().space가 먼저다. spaces()의 active는 머신마다 하나씩 있어서,
// 원격 스페이스에 있어도 이 PC 쪽 스페이스를 잡아 미리보기가 엉뚱한 스페이스(setting 등)에 열렸다.
export function currentSpace(focused, spaces) {
  return spaces.find(s => s.id === focused?.space) ?? spaces.find(s => s.active) ?? null;
}

// 경로를 찾아볼 다른 머신: 연결돼 준비된 것만(꺼진 머신은 exec가 타임아웃까지 기다린다).
export function readyRemotes(list) {
  return list.filter(m => m.name && m.layout === "ready").map(m => m.name);
}

// 트리와 미리보기 사이 경계를 끌 때 트리 너비: 180px 이상, 미리보기가 320px은 남게.
export function clampTree(w, total) {
  return Math.round(Math.max(180, Math.min(w, total - 320)));
}

// 아래 재생 막대(−10초·+10초·⇄)는 A/B 비교일 때만 띄운다. 영상 하나·소리 하나는 각자 화면에 조작이 있고,
// 막대가 올라오면 미리보기가 밀려 화면이 바뀐다는 요청이 있었다.
export function showMediaBar(track) {
  return Boolean(track && track.items.length === 2);
}

// 글의 보이는 폭(칸): 한글·한자·가나·전각은 2칸, 나머지는 1칸. CSV 열 너비에 쓴다.
export function textWidth(s) {
  let w = 0;
  for (const ch of s) w += /[ᄀ-ᅟ⺀-꓏가-힣豈-﫿︰-﹏＀-｠￠-￦]/.test(ch) ? 2 : 1;
  return w;
}

// CSV 열 너비(px): 앞 500행에서 열마다 가장 넓은 글(최대 48칸). 불러올 때 한 번만 계산한다.
export function csvWidths(rows) {
  const cols = Math.max(0, ...rows.map(r => r.length)), sample = rows.slice(0, 500);
  return Array.from({ length: cols }, (_, c) => Math.min(48, Math.max(3, ...sample.map(r => textWidth(r[c] ?? "")))) * 7.4 + 18);
}

// 캐시 정리: maxAge(기본 3일)보다 오래된 파일, 그리고 남은 합이 maxBytes(기본 500MB)를 넘으면 오래된 것부터. 지울 경로 목록.
export function cacheToDelete(files, now, { maxAge = 3 * 86400000, maxBytes = 500 * 1048576 } = {}) {
  const out = [], keep = [];
  for (const f of files) (now - f.mtime > maxAge ? out : keep).push(f);
  keep.sort((a, b) => a.mtime - b.mtime);
  let total = keep.reduce((n, f) => n + f.size, 0);
  for (const f of keep) { if (total <= maxBytes) break; out.push(f); total -= f.size; }
  return out.map(f => f.path);
}

// 파일 안 검색(대소문자 무시): [{ line(1부터), text, at: 찾은 자리들 }], max줄까지.
export function findLines(text, query, max = 500) {
  if (!query) return [];
  const q = query.toLowerCase(), out = [];
  const lines = text.split(/\r?\n/);
  for (let i = 0; i < lines.length && out.length < max; i++) {
    // 소문자로 바꿀 때 길이가 바뀌는 글자(İ 등)가 있으면 원래 자리로 되돌리는 표를 만든다.
    let low = lines[i].toLowerCase(), map = null;
    if (low.length !== lines[i].length) {
      low = ""; map = [];
      for (let j = 0; j < lines[i].length; j++) { const l = lines[i][j].toLowerCase(); low += l; for (let n = 0; n < l.length; n++) map.push(j); }
    }
    const at = [];
    for (let k = low.indexOf(q); k >= 0; k = low.indexOf(q, k + q.length)) at.push(map ? map[k] : k);
    if (at.length) out.push({ line: i + 1, text: lines[i], at });
  }
  return out;
}

// git status --porcelain=v1 -z 출력을 트리 표시(A·U·D·M)로. 경로는 저장소 기준이라, 지금 폴더의 저장소 안 위치(prefix,
// `git rev-parse --show-prefix`)를 떼고 보는 폴더 문자열(root) 그대로 키를 만든다. 그래야 Windows의 \ 경로나 심볼릭 링크 폴더에서도 맞는다.
export function gitMarks(statusZ, prefix, root, max = 5000) {
  const marks = {};
  for (const entry of statusZ.split("\0").filter(Boolean).slice(0, max)) {
    const xy = entry.slice(0, 2), path = entry.slice(3);
    if (prefix && !path.startsWith(prefix)) continue;
    marks[`${root}/${path.slice(prefix.length)}`] = xy === "??" || xy.includes("A") ? "A" : xy.includes("U") ? "U" : xy.includes("D") ? "D" : "M";
  }
  return marks;
}

// 로그 따라가기: 끝의 n줄(마지막 빈 줄 제외).
export function tailLines(text, n) {
  const lines = text.split(/\r?\n/);
  if (lines.at(-1) === "") lines.pop();
  return lines.slice(-n);
}

// git diff 출력을 줄마다 { kind: meta | hunk | add | del | ctx, text }로.
export function parseDiff(text) {
  if (!text) return [];
  const lines = text.split(/\r?\n/);
  if (lines.at(-1) === "") lines.pop();
  return lines.map(l => ({
    kind: /^(diff |index |--- |\+\+\+ |new file|deleted file|similarity|rename |old mode|new mode)/.test(l) ? "meta"
      : l.startsWith("@@") ? "hunk" : l.startsWith("+") ? "add" : l.startsWith("-") ? "del" : "ctx",
    text: l,
  }));
}

// 마크다운을 글 조각({md})과 ```mermaid 조각({mermaid})으로 나눈다. mermaid 블록이 없으면 null(그냥 마크다운으로 그린다).
export function splitMermaid(text) {
  const re = /^```mermaid[ \t]*\r?\n([\s\S]*?)\r?\n```[ \t]*$/gm, parts = [];
  let at = 0, m;
  while ((m = re.exec(text))) {
    if (m.index > at) parts.push({ md: text.slice(at, m.index) });
    parts.push({ mermaid: m[1] });
    at = m.index + m[0].length;
  }
  if (!parts.length) return null;
  if (at < text.length) parts.push({ md: text.slice(at) });
  return parts;
}

// 사진 확대 단계. zoom이 null이면 "맞춤"이고 fit은 그때의 배율이다. dir: +1 키우기, -1 줄이기.
const ZOOMS = [0.1, 0.25, 0.5, 0.75, 1, 1.5, 2, 3, 4, 6, 8];
export function zoomStep(zoom, dir, fit) {
  const now = zoom ?? fit;
  if (dir > 0) return ZOOMS.find(z => z > now + 1e-9) ?? ZOOMS.at(-1);
  return [...ZOOMS].reverse().find(z => z < now - 1e-9) ?? ZOOMS[0];
}

// 움직일 수 있는 그림인가(GIF·WebP·APNG). Herdr의 image()는 첫 장면만 그려서, 프레임으로 풀어 직접 넘긴다.
export function isAnimatable(path) {
  return ["gif", "webp", "apng"].includes(extOf(path));
}

// GIF·APNG는 ffmpeg로 프레임을 푼다(780×780 50장 GIF: Chrome 10초 → ffmpeg 1초). 움직이는 WebP는 ffmpeg가 못 풀어 Chrome으로.
export function animByFfmpeg(path) {
  return ["gif", "apng"].includes(extOf(path));
}

// 프레임마다 PNG 하나(<접두어>-000.png부터, anim-frames.js와 같은 이름), 폭은 maxW까지 줄이고 비율은 그대로, 150장까지.
export function animFfmpegArgs(src, out, maxW) {
  return ["-y", "-v", "error", "-i", src, "-frames:v", "150", "-fps_mode", "passthrough",
    "-vf", `scale='min(${maxW},iw)':-1`, "-start_number", "0", `${out}-%03d.png`];
}

// ffprobe -show_entries frame=duration_time의 줄(초)을 프레임별 간격(ms)으로. 못 읽은 값은 0(frameAt이 100ms로 본다).
export function animDurations(text) {
  return text.split(/\r?\n/).filter(l => l.trim()).slice(0, 150).map(l => Math.round((Number(l) || 0) * 1000));
}

// 캐시 안 프레임 경로(<접두어>-000.<ext>부터). ffmpeg(GIF·APNG)는 png, Chrome(WebP)은 webp로 쓴다.
export function animFrameFiles(dir, key, count, ext) {
  return Array.from({ length: count }, (_, i) => `${dir}/${key}-${String(i).padStart(3, "0")}.${ext}`);
}

// 지난 시간(elapsed ms)에 보여 줄 프레임 번호. durations: 프레임별 간격(ms), 끝나면 처음부터. 0 이하 간격은 100ms(브라우저와 같게).
export function frameAt(durations, elapsed) {
  if (!durations.length) return 0;
  const d = durations.map(x => (x > 0 ? x : 100)), total = d.reduce((a, b) => a + b, 0);
  let t = elapsed % total;
  for (let i = 0; i < d.length; i++) { if (t < d[i]) return i; t -= d[i]; }
  return 0;
}

// 움직이는 그림을 그릴 그림들. 프레임마다 경로를 바꿔 끼우면 새 파일을 읽는 동안 자리가 비어 깜빡이므로(MP4는 안 그렇다),
// 직전에 실제로 보인 프레임(shown)을 지금 프레임(i) 아래에 깔고, 다음 프레임은 미리 읽어 둔다. 겹치는 것은 null.
export function animLayers(frames, shown, i) {
  const top = frames[i], under = shown != null && shown !== i ? frames[shown] ?? null : null;
  const next = frames.length > 1 ? frames[(i + 1) % frames.length] : null;
  return { under, top, preload: next && next !== top && next !== under ? next : null };
}

// 다음 프레임으로 넘어갈 때까지 남은 시간(ms). 이만큼만 기다렸다 넘기면 원래 간격대로 고르게 보인다(정해진 간격으로 확인하면 들쭉날쭉해진다).
export function nextFrameIn(durations, elapsed) {
  if (!durations.length) return 100;
  const d = durations.map(x => (x > 0 ? x : 100)), total = d.reduce((a, b) => a + b, 0);
  let t = elapsed % total;
  for (let i = 0; i < d.length; i++) { if (t < d[i]) return d[i] - t; t -= d[i]; }
  return d[0];
}

// HTML을 브라우저로 그린 그림의 캐시 이름(조각은 -0.png, -1.png …). 파일·수정 시각·크기·너비가 같으면 다시 그리지 않는다.
export function htmlShotKey(path, mtime, size, width) {
  let h = 5381;
  for (const ch of `${path}|${mtime}|${size}`) h = (h * 33 + ch.codePointAt(0)) >>> 0;
  return `html-${h.toString(16)}-w${width}`;
}

// HTML을 그릴 너비: 미리보기 폭을 100px 단위로 내리고 480~1280px 사이로.
export function htmlWidth(box) {
  return Math.max(480, Math.min(1280, Math.floor(box / 100) * 100));
}

// 그린 다이어그램 캐시 이름: 코드 해시·길이·색(d 어두움/l 밝음).
export function mermaidName(code, dark) {
  let h = 5381;
  for (const ch of code) h = (h * 33 + ch.codePointAt(0)) >>> 0;
  return `mmd-${h.toString(16)}-${code.length}-${dark ? "d" : "l"}.png`;
}

// Mermaid를 그릴 브라우저 자리(있는 첫 것을 쓴다). 다른 PC에도 옮길 모드라 Edge 하나에 묶지 않는다.
// 하나도 없으면 mermaid-cli가 받아 둔 Chromium(puppeteer)을 쓴다.
export function browserCandidates(platform, home) {
  if (platform === "windows") return [
    "C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
    `${home}/AppData/Local/Google/Chrome/Application/chrome.exe`,
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
  ];
  if (platform === "macos") return [
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
  ];
  return ["/usr/bin/google-chrome", "/usr/bin/google-chrome-stable", "/usr/bin/chromium", "/usr/bin/chromium-browser", "/snap/bin/chromium", "/usr/bin/microsoft-edge"];
}

// mpv 자리(PATH에 없을 때 찾아볼 곳). winget(shinchiro)은 PATH에 넣지 않는다.
export function mpvCandidates(platform, home) {
  if (platform === "windows") return [
    "C:/Program Files/MPV Player/mpv.exe", "C:/Program Files/mpv/mpv.exe", `${home}/AppData/Local/Programs/mpv/mpv.exe`,
    `${home}/scoop/apps/mpv/current/mpv.exe`, "C:/ProgramData/chocolatey/lib/mpvio.install/tools/mpv.exe",
  ];
  if (platform === "macos") return ["/opt/homebrew/bin/mpv", "/usr/local/bin/mpv", "/Applications/mpv.app/Contents/MacOS/mpv"];
  return ["/usr/bin/mpv", "/usr/local/bin/mpv", "/snap/bin/mpv"];
}

// 테마 배경색(#rrggbb 또는 rgb(...))이 어두우면 true.
export function isDark(color) {
  const hex = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})/i.exec(color ?? ""), rgb = /rgba?\((\d+)\D+(\d+)\D+(\d+)/.exec(color ?? "");
  const [r, g, b] = hex ? hex.slice(1).map(x => parseInt(x, 16)) : rgb ? rgb.slice(1).map(Number) : [0, 0, 0];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b < 128;
}

// 경로의 마지막 이름에서만 확장자를 소문자로(없으면 ""). 폴더 이름의 점(proj.v2/Makefile)이나 점으로 시작하는 이름(.gitignore)은 확장자가 아니다.
export function extOf(path) {
  const name = path.split(/[\\/]/).pop(), dot = name.lastIndexOf(".");
  return dot > 0 ? name.slice(dot + 1).toLowerCase() : "";
}

// 경로의 마지막 이름에서 확장자를 보고 "image" | "audio" | "video" | "html" | "other"를 돌려준다.
export function kindOf(path) {
  const name = path.split(/[\\/]/).pop(), dot = name.lastIndexOf(".");
  if (dot <= 0) return "other";
  const ext = name.slice(dot + 1).toLowerCase();
  return Object.keys(KINDS).find(kind => KINDS[kind].includes(ext)) ?? "other";
}

// PowerShell 작은따옴표 문자열. PowerShell은 둥근 따옴표도 따옴표로 읽어서 같이 두 번 쓴다.
export function psQuote(text) {
  return "'" + text.replace(/['‘’‚‛]/g, "$&$&") + "'";
}

export function winPath(path) {
  return path.replace(/\//g, "\\");
}

// 이 PC의 프로그램에 넘길 경로 표기: Windows만 \ 로 바꾸고, macOS·리눅스는 그대로 둔다.
export function localPath(path, platform) {
  return platform === "windows" ? winPath(path) : path;
}

export function fileManagerLabel(platform, dir, copy = false) {
  const manager = platform === "windows" ? "탐색기" : platform === "macos" ? "Finder" : "파일 관리자";
  return (copy ? "다운로드 후 " : "") + manager + (dir ? "에서 열기" : "에서 보기");
}

export function fileManagerCommands(platform, path, dir) {
  if (platform === "windows") {
    const nativePath = localPath(path, platform);
    return [["explorer.exe", dir ? [nativePath] : ["/select,", nativePath]]];
  }
  if (platform === "macos") return [["open", dir ? [path] : ["-R", path]]];
  if (dir) return [["xdg-open", [path]]];
  const uri = "file://" + path.split("/").map(part => encodeURIComponent(part).replace(/'/g, "%27")).join("/");
  return [
    ["gdbus", ["call", "--session", "--dest", "org.freedesktop.FileManager1", "--object-path",
      "/org/freedesktop/FileManager1", "--method", "org.freedesktop.FileManager1.ShowItems", "['" + uri + "']", "''"]],
    ["xdg-open", [path.slice(0, path.lastIndexOf("/")) || "/"]],
  ];
}

export function isWslMachine(machine) {
  return Boolean(machine?.via && /^(?:"(?:[^"]*\\)?wsl(?:\.exe)?"|(?:[^\s"]*\\)?wsl(?:\.exe)?)(?:\s|$)/i.test(machine.target.trimStart()));
}

export function windowsWslPath(output) {
  const path = output.replace(/\r?\n$/, "");
  if (/[\r\n\0]/.test(path)) return null;
  return /^(?:[a-z]:\\|\\\\(?:wsl\.localhost|wsl\$)\\[^\\]+(?:\\|$))/i.test(path) ? path : null;
}

// 다른 머신의 폴더를 이 PC에서 네트워크 공유(Samba 등)로 볼 수 있으면 그 주소를 돌려준다. 복사하지 않고 원본을 연다.
// shares: { "<머신 이름>": { "<그 머신의 폴더>": "<이 PC에서 보이는 주소>" } }. 공유 밖의 경로는 null.
export function sharePath(shares, on, path) {
  for (const [folder, share] of Object.entries(shares?.[on] ?? {})) {
    const base = folder.replace(/\/+$/, "");
    if (path === base || path.startsWith(base + "/")) return share.replace(/[\\/]+$/, "") + path.slice(base.length);
  }
  return null;
}

// 그림(w×h)을 영역 box 안에 비율을 지켜 맞춘 크기. 영역보다 작은 그림은 키우지 않는다.
// 크기를 모르면(0) 영역의 짧은 변으로 정사각형을 잡는다.
export function fit(box, w, h) {
  if (!w || !h) { const side = Math.min(box.w, box.h); return { w: side, h: side }; }
  const scale = Math.min(box.w / w, box.h / h, 1);
  return { w: Math.round(w * scale), h: Math.round(h * scale) };
}

// 다른 머신에서 가져온 파일을 이 PC에 둘 때 쓰는 이름. 머신과 경로가 같으면 같은 이름이라 다시 가져오면 덮어쓴다.
export function remoteName(on, path) {
  let hash = 5381;
  for (const ch of `${on}:${path}`) hash = (hash * 33 + ch.codePointAt(0)) >>> 0;
  const name = path.split("/").pop(), dot = name.lastIndexOf(".");
  return hash.toString(16).padStart(8, "0") + (dot > 0 ? name.slice(dot).toLowerCase() : "");
}

// 재생바에 쓰는 시간 표시. 한 시간이 넘으면 h:mm:ss.
export function clock(s) {
  s = Number.isFinite(s) ? Math.max(0, Math.floor(s)) : 0;
  const m = Math.floor(s / 60), h = Math.floor(m / 60), ss = String(s % 60).padStart(2, "0");
  return h ? `${h}:${String(m % 60).padStart(2, "0")}:${ss}` : `${m}:${ss}`;
}

// 지금 재생 위치(초). ffplay는 위치를 알려 주지 않아서, 시작한 자리와 흐른 시간으로 센다.
export function position(track, now) {
  if (!track) return 0;
  const p = track.playing ? track.offset + (now - track.startedAt) / 1000 : track.offset;
  return track.duration ? Math.min(p, track.duration) : p;
}

// 옮길 위치. 끝에 딱 붙이면 ffplay가 바로 끝나서 0.25초 앞에서 멈춘다.
export function seekTo(seconds, duration) {
  return Math.max(0, duration ? Math.min(seconds, duration - 0.25) : seconds);
}

// 재생바에서 누른 자리(x, 막대 너비)를 초로 바꾼다.
export function clickToSeconds(x, width, duration) {
  if (!width) return 0;
  return duration * Math.min(1, Math.max(0, x / width));
}

// ffplay에 넘길 인자 한 줄. 소리는 창 없이, 영상은 파일 이름을 제목으로 단 창으로 띄운다.
// 영상 창은 높이만 720으로 정해 4K도 화면을 넘지 않게 하고, 너비는 ffplay가 비율대로 맞춘다.
// 다른 머신의 파일은 sftp 주소로 받아 그대로 둔다.
export function ffplayArgs(path, at, video) {
  const p = path.startsWith("sftp://") ? path : winPath(path);
  // 명령줄 한 줄로 넘기므로 "가 있으면 인자가 깨지고 ffplay 옵션이 끼어든다. 그런 이름은 틀지 않는다.
  if (p.includes('"')) throw new Error('파일 이름에 큰따옴표(")가 있어 재생할 수 없습니다');
  const view = video ? `-window_title "${p.split(/[\\/]/).pop()}" -y 720` : "-nodisp";
  return `-autoexit -loglevel quiet -ss ${at} ${view} -i "${p}"`;
}

// macOS용 ffplay 인자. 셸을 거치지 않고 배열로 넘겨서, 이름에 큰따옴표나 공백이 있어도 경로 한 칸에 그대로 들어간다.
export function ffplayArgv(path, at, video) {
  return ["-autoexit", "-loglevel", "quiet", "-ss", String(at),
    ...(video ? ["-window_title", path.split("/").pop(), "-y", "720"] : ["-nodisp"]), "-i", path];
}

// `ssh -G <대상>` 출력에서 실제로 붙을 사용자, 호스트, 포트를 읽는다.
export function parseSshG(text) {
  const get = key => text.match(new RegExp(`^${key} (.+?)\\r?$`, "m"))?.[1];
  return { user: get("user"), hostname: get("hostname"), port: Number(get("port") ?? 22) };
}

// ffmpeg·ffplay가 다른 머신의 파일을 받지 않고 바로 읽는 주소.
// ffmpeg의 sftp는 %인코딩을 풀지 않아서 경로를 그대로 붙인다.
export function sftpUrl({ user, hostname, port }, path) {
  return `sftp://${user}@${hostname}${port && port !== 22 ? `:${port}` : ""}${path}`;
}

// "81", "1:21", "1:02:03", "81.5"를 초로. 읽을 수 없으면 0.
export function parseTime(text) {
  if (!/^\d+(:\d{1,2}){0,2}(\.\d+)?$/.test(text ?? "")) return 0;
  return text.split(":").reduce((sum, part) => sum * 60 + Number(part), 0);
}

// Ctrl+Shift+G(복사한 경로 없음): 미리보기 탭이 아니면 그리로 가고(지금 탭을 기억), 미리보기 탭이면 기억한 탭으로 돌아간다.
// current: 지금 탭, viewer: 이 스페이스의 미리보기 탭(없으면 null), back: 기억한 탭, tabs: 이 스페이스의 탭들.
// 미리보기 탭에서 다시 누르면 돌아가면서 미리보기 탭을 닫는다(close). 저장 안 한 편집(dirty)이 있으면 남긴다.
export function viewerToggle({ current, viewer, back, tabs, dirty = false }) {
  if (viewer && current === viewer) return { action: "back", tab: tabs.includes(back) ? back : null, close: dirty ? null : viewer };
  return { action: "open", back: current };
}

// 경로를 찾아볼 머신 순서(null = 이 PC). Windows 경로는 이 PC에만 있다. 리눅스 경로는 정해진 머신(first) 먼저,
// 이 PC가 Windows면 이 PC는 빼고 다른 머신들에서 찾는다 (이 PC 스페이스에서 우분투 경로를 열 때 "No folder"가 났다).
export function machineCandidates(path, first, remotes, localIsWindows) {
  if (/^[A-Za-z]:[\\/]/.test(path)) return [null];
  const rest = remotes.filter(m => m !== first);
  if (first) return [first, ...rest];
  if (localIsWindows) return rest.length ? rest : [null];
  return [null, ...rest];
}

// 복사한 확장자의 마지막 한 글자가 잘렸을 때만 영상 확장자를 보완한다.
function completeVideoSuffix(path) {
  const extension = extOf(path);
  if (extension.length < 2 || kindOf(path) !== "other") return null;
  const matches = KINDS.video.filter(value => value.length === extension.length + 1 && value.startsWith(extension));
  if (matches.length !== 1) return null;
  const last = matches[0].at(-1);
  return path + (path.endsWith(extension.toUpperCase()) ? last.toUpperCase() : last);
}

// 정확한 경로를 먼저 찾고, 보완 경로를 하나로 좁혀 실제 존재를 확인한 경우에만 연다.
export async function locateOpenCandidate(candidates, machines, existing) {
  for (const on of machines) {
    const c = await existing(candidates, on);
    if (c) return { c, on };
  }
  const repairs = candidates.flatMap(candidate => {
    const path = completeVideoSuffix(candidate.path);
    return path ? [{ ...candidate, path }] : [];
  });
  if (repairs.length === 1) {
    for (const on of machines) {
      const c = await existing(repairs, on);
      if (c) return { c, on };
    }
  }
  return { c: candidates[0], on: machines[0] };
}

// 트리가 처음 뜰 때 미리보기 탭처럼 터미널이 없는 곳이면 폴더를 정할 수 없다.
// 이 스페이스에 마지막으로 보낸 폴더(tree 메시지), 없으면 이 스페이스 터미널의 폴더, 그것도 없으면 스페이스 폴더.
export function pickFolder({ tree, space, cwds }) {
  if (tree?.space === space.id && tree.cwd) return { cwd: tree.cwd, on: tree.on ?? null };
  return { cwd: cwds[0] || space.folder, on: space.machine ?? null };
}

// Ctrl+Shift+G로 미리보기 탭에 갈 때 보낼 열기 요청: 떠나는 탭의 터미널 폴더·머신(파일은 열지 않는다).
// 그래야 미리보기가 예전에 보던 폴더(D:\Uploads 등)에 머물지 않고 그 스페이스의 폴더를 보여 준다. 폴더를 모르면 null.
export function folderRequest(loc) {
  return loc?.cwd ? { folder: loc.cwd, on: loc.on ?? null, file: null } : null;
}

// 프로젝트(git 저장소) 루트: 지금 폴더(cwd) 끝이 저장소 안 위치(prefix, `git rev-parse --show-prefix`)와 맞으면 그만큼 올라간 곳.
// 지금 경로 표기(\, 심볼릭 링크 없는 경로)를 그대로 둔다. 끝이 안 맞으면(심볼릭 링크 폴더 등) null.
export function repoRoot(cwd, prefix) {
  const parts = prefix.split("/").filter(Boolean);
  if (!parts.length) return cwd;
  const sep = cwd.includes("\\") && !cwd.includes("/") ? "\\" : "/", segs = cwd.replace(/[\\/]+$/, "").split(/[\\/]/);
  const tail = segs.slice(-parts.length).map(s => s.toLowerCase()).join("/");
  if (segs.length <= parts.length || tail !== parts.map(s => s.toLowerCase()).join("/")) return null;
  return segs.slice(0, -parts.length).join(sep);
}

// 프로젝트(git 저장소) 루트를 git 없이: 위로 올라가며 `.git`(폴더든 worktree의 파일이든)이 있는 첫 폴더.
// prefix는 git rev-parse --show-prefix처럼 루트 기준 위치에 / 를 붙인 것(맨 위면 ""). 경로 표기(\ /)는 그대로 둔다.
// 저장소 밖이면 null. exists가 던지면(fs가 못 읽는 홈 밖) 그대로 던져서 부르는 쪽이 git으로 넘어가게 한다.
// 프로그램 하나 띄우는 데 몇 초 걸리는 PC에서 git rev-parse를 기다리지 않으려고 쓴다.
export async function findRepoRoot(cwd, exists) {
  if (!cwd) return null;
  const sep = cwd.includes("\\") && !cwd.includes("/") ? "\\" : "/", segs = cwd.replace(/[\\/]+$/, "").split(/[\\/]/);
  for (let n = segs.length; n > 0; n--) {
    const dir = segs.slice(0, n).join(sep);
    if (await exists(`${dir || sep}${dir ? sep : ""}.git`)) {
      const rest = segs.slice(n);
      return { root: dir || sep, prefix: rest.length ? `${rest.join("/")}/` : "" };
    }
  }
  return null;
}

// fs.readdir(…, { withFileTypes: true }) 결과를 트리 항목 { name, dir }로. .git은 빼고, node 목록처럼 501개까지.
export function direntEntries(dirents) {
  const out = [];
  for (const d of dirents) {
    if (d.name === ".git") continue;
    if (out.length > 500) break;
    out.push({ name: d.name, dir: d.isDirectory() });
  }
  return out;
}

// 목록을 먼저 보여 준 뒤 node로 받은 [이름, 폴더인지, 크기, 수정 시각(초)]을 같은 항목 객체에 채운다.
// 링크는 node가 가리키는 쪽을 따라서 폴더인지도 고쳐 준다. 바뀐 게 있으면 true.
export function mergeStats(entries, rows) {
  const by = new Map(rows.map(r => [r[0], r]));
  let changed = false;
  for (const e of entries) {
    const r = by.get(e.name);
    if (!r) continue;
    const [, dir, size, mtime] = r;
    if (e.dir !== dir || e.size !== size || e.mtime !== mtime) { Object.assign(e, { dir, size, mtime }); changed = true; }
  }
  return changed;
}

// 프로젝트 루트 버튼: 루트가 아니면 루트로 가며 지금 폴더를 기억하고, 루트에 있으면 기억한 폴더로 돌아간다.
// 필요 없으면(루트를 모르거나, 루트에 있고 돌아갈 곳이 없으면) null. 구분자(\ /)와 끝의 구분자는 같은 폴더로 본다.
export function rootStep({ current, root, back }) {
  const norm = p => (p ?? "").replace(/\\/g, "/").replace(/\/+$/, "").toLowerCase();
  if (!root || !current) return null;
  if (norm(current) !== norm(root)) return { go: root, back: current, label: "⌂ 프로젝트 루트" };
  return back ? { go: back, back: null, label: "↩ 원래 폴더" } : null;
}

// 새로고침 버튼: 트리는 늘 다시 읽고, 열린 파일은 고친 게 없고 지금 트리 폴더 기준일 때만 다시 읽는다.
export function reloadFile({ file, dirty, fileRoot, root }) {
  return Boolean(file) && !dirty && fileRoot === root;
}

// 새 미리보기 탭을 둘 자리: 지금 탭 바로 오른쪽(1부터). 모르는 탭이면 맨 끝.
export function rightOf(tabs, current) {
  const i = tabs.indexOf(current);
  return i < 0 ? tabs.length + 1 : i + 2;
}

// 사용자 mpv 설정에 유휴 모드가 켜져 있어도 미리보기 플레이어는 영상이 준비된 뒤 창을 띄우고 끝나면 닫는다.
const MPV_PLAYBACK = ["--idle=no", "--force-window=no", "--keep-open=no"];

// 영상 재생 창(mpv.exe)은 화면 가운데에 화면의 70% 크기로 띄운다.
export function mpvWindowArgs({ src, at, title }) {
  return [...MPV_PLAYBACK, "--autofit=70%x70%", "--geometry=50%:50%", `--title=${title}`,
    ...(at > 0 ? [`--start=${at}`] : []), src];
}

// 장면 자리에 붙일 mpv 창: 테두리 없이 화면 밖에서 띄우고, 도우미(mpv-dock.ps1)가 Herdr에 딸리게 한 뒤 장면 자리로 옮긴다.
// 영상을 읽을 때 창 크기를 영상에 맞춰 바꾸지 않게 하고, 탭을 떠나면 멈출 수 있도록 파이프를 연다.
export function mpvDockArgs({ src, at, title, ipc }) {
  return [...MPV_PLAYBACK, "--no-border", "--auto-window-resize=no", "--geometry=1x1+-32000+-32000",
    `--input-ipc-server=${ipc}`, `--title=${title}`, ...(at > 0 ? [`--start=${at}`] : []), src];
}

// 붙인 mpv 창이 놓일 자리(Herdr 창 안 좌표, 논리 px). ▶를 누른 순간의 장면 자리(anchor.poster)를 기준으로
// 그 뒤 바뀐 뷰어 위치·크기와 트리 너비(트리+경계, 접었으면 0)만큼 옮긴다. 장면은 미리보기 칸 가운데에 있다.
// anchor.poster·root는 창 좌표, now.poster·tree는 모드 크기라 앱 확대(now.zoom)를 곱해 창 좌표로 맞춘다.
export function dockRect(anchor, now) {
  const z = now.zoom > 0 ? now.zoom : 1, w = now.poster.w * z, h = now.poster.h * z;
  const cx = anchor.poster.x + anchor.poster.width / 2 + (now.root.x - anchor.root.x) + ((now.tree - anchor.tree) * z + now.root.width - anchor.root.width) / 2;
  const cy = anchor.poster.y + anchor.poster.height / 2 + (now.root.y - anchor.root.y) + (now.root.height - anchor.root.height) / 2;
  return { x: Math.round(cx - w / 2), y: Math.round(cy - h / 2), w: Math.round(w), h: Math.round(h) };
}

// 창 좌표 크기(on_size_change가 주는 값)를 모드 크기로 바꾼다. 모드가 준 w·h는 창에서 앱 확대(zoom)배로 그려지기 때문이다.
export function toUnits(size, zoom) {
  if (!size) return null;
  const z = zoom > 0 ? zoom : 1;
  return { width: Math.floor(size.width / z + 1e-3), height: Math.floor(size.height / z + 1e-3) };
}

// 도우미에게 넘기는 한 줄: "x y w h 보임(1/0)".
export function dockLine(rect, visible) {
  const r = rect ?? { x: 0, y: 0, w: 0, h: 0 };
  return [r.x, r.y, r.w, r.h].map(Math.round).join(" ") + (visible ? " 1" : " 0");
}

// Start-Process에 넘길 한 줄: 인자마다 큰따옴표로 감싼다(PowerShell 5는 배열을 따옴표 없이 이어 붙인다).
export function quoteArgs(args) {
  if (args.some(a => a.includes('"'))) throw new Error('인자에 큰따옴표(")가 있어 재생할 수 없습니다');
  return args.map(a => `"${a}"`).join(" ");
}

// 영상 장면(w×h) 한가운데 놓을 재생 버튼: 짧은 변의 10%, 32~48px.
export function playBadge(w, h) {
  const size = Math.round(Math.min(48, Math.max(32, Math.min(w, h) * 0.1)));
  return { size, left: Math.round((w - size) / 2), top: Math.round((h - size) / 2) };
}

// "경로 복사" 버튼이 복사할 경로: 보고 있는 파일(폴더 기준 상대 경로)이 있으면 그 파일, 없으면 폴더.
// Windows 폴더(C:\…)면 \ 로 잇는다.
export function copyPath(root, file) {
  if (!file) return root ?? "";
  const win = /^[A-Za-z]:[\\/]/.test(root), sep = win ? "\\" : "/";
  return root.replace(/[\\/]+$/, "") + sep + (win ? file.replace(/\//g, "\\") : file);
}

// 다운로드 폴더에 이미 같은 이름이 있으면 Windows 탐색기처럼 "이름 (1).확장자"로 비켜 간다(대소문자 무시).
// 점으로 시작하는 이름(.env)과 확장자 없는 폴더는 끝에 붙인다.
export function freeName(name, taken) {
  const used = new Set(taken.map(n => n.toLowerCase()));
  const dot = name.lastIndexOf("."), base = dot > 0 ? name.slice(0, dot) : name, ext = dot > 0 ? name.slice(dot) : "";
  let out = name;
  for (let i = 1; used.has(out.toLowerCase()); i++) out = `${base} (${i})${ext}`;
  return out;
}

// 트리에서 우클릭하면 뜨는 메뉴. 다운로드는 이 PC의 다운로드 폴더로 가져온다(다른 머신은 scp).
// 트리의 빈 곳(entry.top: 맨 위 폴더)은 새 파일·새 폴더만.
export function treeMenu(entry, revealLabel) {
  const create = [{ id: "newFile", label: "새 파일" }, { id: "newFolder", label: "새 폴더" }];
  if (entry.top) return create;
  return [
    ...create,
    { id: "download", label: "다운로드 폴더로 받기" },
    { id: "downloads", label: "다운로드 폴더 열기" },
    { id: "copy", label: "경로 복사" },
    entry.dir ? { id: "root", label: "이 폴더를 루트로" } : { id: "open", label: "기본 앱으로 열기" },
    ...(revealLabel ? [{ id: "reveal", label: revealLabel }] : []),
    { id: "delete", label: "삭제" },
  ];
}

// 새 파일·새 폴더를 만들 곳(트리 기준 경로): 폴더를 우클릭하면 그 안, 파일이면 그 파일이 있는 폴더.
export function createParent(path, dir) {
  if (dir) return path;
  const cut = path.lastIndexOf("/");
  return cut < 0 ? "" : path.slice(0, cut);
}

// 이름 칸에 처음 넣어 둘 이름. 같은 이름이 있으면 freeName처럼 (1)을 붙인다.
export function newName(kind, taken) {
  return freeName(kind === "folder" ? "새 폴더" : "새 파일.txt", taken);
}

// 새 이름을 쓸 수 있으면 null, 아니면 이유. 다른 머신(리눅스)도 Windows 규칙으로 막아 어디로 옮겨도 깨지지 않게 한다.
export function checkNewName(name, taken) {
  if (!name.trim()) return "이름을 넣으세요";
  if (/[\\/:*?"<>|\u0000-\u001f]/.test(name)) return '이름에 \\ / : * ? " < > | 는 쓸 수 없습니다';
  if (name === "." || name === "..") return "쓸 수 없는 이름입니다";
  if (/[. ]$/.test(name)) return "이름 끝에 점이나 공백은 쓸 수 없습니다";
  if (/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\..*)?$/i.test(name)) return "Windows가 따로 쓰는 이름이라 쓸 수 없습니다";
  if (taken.some(n => n.toLowerCase() === name.toLowerCase())) return "같은 이름이 이미 있습니다";
  return null;
}

// 새 파일·폴더를 만드는 명령 [프로그램, 인자]. 있는 것은 덮지 않는다. 경로는 인자로 넘겨 따옴표·한글 문제가 없게 한다.
// 이 PC는 node(모드의 fs는 ~/.config/herdr-app 밖에 못 쓴다), 다른 머신은 sh(set -C: > 가 있는 파일을 덮지 않는다).
const NODE_CREATE = "const fs=require('fs'),[k,p]=process.argv.slice(1);try{k==='folder'?fs.mkdirSync(p):fs.writeFileSync(p,'',{flag:'wx'})}catch(e){process.stderr.write(e.code==='EEXIST'?'같은 이름이 이미 있습니다':e.message);process.exit(1)}";
export function createCommand(kind, path, on) {
  if (on) return ["sh", ["-c", 'if [ "$1" = folder ]; then mkdir -- "$2"; else set -C; : > "$2"; fi', "sh", kind, path]];
  return ["node", ["-e", NODE_CREATE, kind, path]];
}

// 트리에서 지우는 명령 [프로그램, 인자]. 이 PC는 휴지통으로 옮기고(Windows: VisualBasic FileSystem, macOS: Finder),
// 다른 머신은 휴지통이 없어 rm -r. 경로는 인자로 넘긴다. 빈 경로·맨 위(/, 드라이브)는 실수로라도 만들지 않는다.
export function deleteCommand(path, on, platform) {
  if (!path || /^([A-Za-z]:)?[\\/]*$/.test(path)) throw new Error(`지울 수 없는 경로입니다: ${path}`);
  if (on) return ["sh", ["-c", 'rm -r -- "$1"', "sh", path]];
  if (platform === "macos") return ["osascript", ["-e", "on run argv", "-e", 'tell application "Finder" to delete (POSIX file (item 1 of argv) as alias)', "-e", "end run", path]];
  return ["powershell", ["-NoProfile", "-Command", "& { param($p) Add-Type -AssemblyName Microsoft.VisualBasic; $fs = [Microsoft.VisualBasic.FileIO.FileSystem]; " +
    "if (Test-Path -LiteralPath $p -PathType Container) { $fs::DeleteDirectory($p, 'OnlyErrorDialogs', 'SendToRecycleBin') } " +
    "elseif (Test-Path -LiteralPath $p) { $fs::DeleteFile($p, 'OnlyErrorDialogs', 'SendToRecycleBin') } else { throw '파일이 없습니다' } } " + psQuote(path)]];
}

// 삭제 확인 창의 글.
export function deleteNotice(name, dir, on) {
  const what = `${dir ? "폴더" : "파일"} '${name}'`;
  return on ? `${on}의 ${what}${dir ? "와 그 안의 모든 것" : ""}을 지웁니다. 휴지통이 없어 되돌릴 수 없습니다.` : `${what}을 휴지통으로 옮깁니다.`;
}

// 다른 머신의 폴더 목록(GNU find). -H: 시작 폴더가 심볼릭 링크(~/ep2)여도 따라간다. 없으면 목록이 빈다.
export function remoteListArgs(path) {
  return ["-H", path, "-mindepth", "1", "-maxdepth", "1", "-not", "-name", ".git", "-printf", "%Y\\t%s\\t%T@\\t%f\\0"];
}

// Ctrl+클릭한 herdrview: 링크의 기록(link.txt: "<받은 시각 ms>\n<주소>")을 읽는다.
// Codex가 절대 경로 앞의 U+200C를 상대 경로의 첫 글자로 보고 작업 폴더를 붙이는 경우가 있다.
function cleanAbsolute(path, cwd) {
  const prefix = cwd && cwd.replace(/\/+$/, "") + "/\u200c/";
  if (prefix && path.startsWith(prefix)) return path.slice(prefix.length - 1);
  return path.replace(/^\u200c(?=\/)/, "");
}

export function imageLinkRequest({ link, source }) {
  if (link.kind !== "file") return null;
  let image = link.path;
  if (!image) {
    image = link.raw;
    if (/^file:/i.test(image)) {
      const uri = image.match(/^file:\/\/(?:localhost)?(\/[^?#]*)$/i);
      if (!uri) return null;
      try { image = decodeURIComponent(uri[1]); } catch { return null; }
    }
    const cleaned = cleanAbsolute(image, source.cwd);
    if (!source.machine && (cleaned === image || !source.cwd?.startsWith("/"))) return null;
    image = cleaned;
    if (/^(?:\/\/|[~$]|[a-z][\w+.-]*:)/i.test(image)) return null;
    if (!image.startsWith("/")) {
      if (!source.cwd?.startsWith("/")) return null;
      image = source.cwd.replace(/\/+$/, "") + "/" + image.replace(/^\.\//, "");
    }
  }
  if (/[\r\n\0]/.test(image) || kindOf(image) !== "image") return null;
  return { image, on: source.machine ?? null };
}

// Codex의 오류 패널에서만 줄이 꺾인 폴더를 합친다. 화면에는 U+200C가 빠져 //로 보일 수 있다.
export function codexErrorImage(lines, cwd) {
  if (!cwd?.startsWith("/")) return null;
  const panel = lines.map(line => line.includes("│") ? line.slice(line.lastIndexOf("│") + 1).trim() : "");
  const i = panel.indexOf("File not found");
  if (i < 0 || panel[i + 1] !== "" || !panel[i + 3]?.startsWith("in /")) return null;
  const name = panel[i + 2];
  if (kindOf(name) !== "image" || /[\/\\]/.test(name)) return null;
  const end = panel.indexOf("", i + 4);
  if (end < 0 || !panel[end + 1]?.startsWith("This file may have moved")) return null;
  const folder = panel.slice(i + 3, end).join("").slice(3);
  const base = cwd.replace(/\/+$/, "") + "/";
  if (!folder.startsWith(base) || !folder.endsWith("/")) return null;
  const path = cleanAbsolute(folder.slice(base.length), null);
  return /^\/[^/]/.test(path) ? path + name : null;
}

// 주소는 herdrview://<머신>/<절대 경로>#t=<시각>. 머신 칸이 비면 machine은 null(뷰어가 정한다).
// Windows 경로는 herdrview:///C:/… 로 쓴다. maxAge(ms)보다 오래됐거나 읽을 수 없으면 null.
export function parseLinkRequest(text, now, maxAge = 10000) {
  const [head, url = ""] = (text ?? "").replace(/^\uFEFF/, "").split(/\r?\n/);
  const stamp = /^\d+$/.test(head) ? Number(head) : NaN;
  if (!(now - stamp <= maxAge)) return null;
  const link = parseViewerUrl(url);
  return link ? { stamp, ...link } : null;
}

export function parseClipboardLink(text) {
  const value = (text ?? "").trim();
  if (!value || value.length > 4096 || /[\r\n]/.test(value)) return null;
  const markdown = value.match(/\]\((herdrview:\/\/[^)]*)\)$/i);
  return parseViewerUrl(markdown?.[1] ?? value);
}

function parseViewerUrl(url) {
  const m = url.trim().match(/^herdrview:\/\/([^/#]*)(\/[^#]*)(?:#t=(.*))?$/i);
  if (!m) return null;
  let path = m[2];
  try { path = decodeURIComponent(path); } catch {}
  if (/^\/[A-Za-z]:\//.test(path)) path = path.slice(1);
  return { machine: m[1] || null, path, t: parseTime(m[3]) };
}

// 복사한 글이 한 줄짜리 상대 경로(output/html/detail-page.html, 끝에 #t= 가능)면 { rel, t }, 아니면 null.
// 에이전트가 프로젝트 기준 상대 경로로 결과물을 알릴 때 쓴다. 폴더가 하나 이상 있어야 한다(README.md 같은 낱말은 아님).
export function parseRelative(text) {
  const line = (text ?? "").trim();
  if (!line || /[\r\n]/.test(line) || line.length > 1024) return null;
  const s = line.replace(/^[`'"(<]+/, "").replace(/[`'"),.;>]+$/, "").replace(/^\.\//, "");
  if (/\s/.test(s) || /^[A-Za-z][A-Za-z0-9+.-]*:/.test(s) || s.startsWith("/") || s.startsWith("\\")) return null;
  const m = s.match(/^(.+?)(?:#t=([\d:.]+))?$/);
  // 에이전트가 흔히 붙이는 :줄[:칸] 번호(src/a.ts:42)는 떼어 line으로 둔다.
  const lm = m[1].match(/^(.*?):(\d+)(?::\d+)?$/), rel = (lm ? lm[1] : m[1]).replace(/[\\/]+$/, "");
  if (!/[\\/]/.test(rel)) return null;
  return { rel: rel.replace(/\\/g, "/"), t: parseTime(m[2]), ...(lm ? { line: Number(lm[2]) } : {}) };
}

// 그 상대 경로로 끝나는 파일이 여럿이면 가장 최근에 바뀐 것(방금 만든 결과물일 가능성이 크다).
export function pickNewest(found) {
  return found.length ? found.reduce((a, b) => (b.mtime > a.mtime ? b : a)).path : null;
}

// 터미널에서 복사한 글에서 열 파일을 읽는다: 절대 경로 줄 한두 개, 각각 끝에 #t=<시각>을 붙일 수 있다.
// 두 개면 A/B 비교다. 따옴표·백틱과 끝의 쉼표·마침표·괄호는 떼어 낸다. 경로가 없으면 null.
// Claude Code 화면은 긴 경로를 터미널 폭에서 진짜 줄바꿈으로 자르므로, 경로 줄 뒤에 띄어쓰기 없는 줄이 이어지면
// 붙여 본다. 어디까지가 경로인지 글만으로는 알 수 없어서, 경로마다 후보를 긴 것부터 돌려준다: [[{path, t}, …], …].
// 실제로 있는 파일은 뷰어가 머신에 물어 고른다.
const START = /^[`'"(<]*(?:\/|[A-Za-z]:[\\/])/;
export function parseOpenRequest(text, cwd) {
  if (!text || text.length > 4096) return null;
  const groups = [], joins = new Set();
  let open = false;
  for (const raw of text.split(/\r?\n/)) {
    const line = cleanAbsolute(raw.trim(), cwd);
    if (START.test(line)) {
      if (groups.length === 2) break;
      // 화면 폭에서 "/" 자리로 꺾이면 다음 줄도 / 로 시작한다. 앞줄이 아직 끝나지 않은 경로면 이어 붙일 수도 있다고 표시한다.
      const last = open ? groups.at(-1).at(-1) : null;
      if (last && !/\s|#t=/.test(last) && !/[`'"),;>]$/.test(last)) joins.add(groups.length - 1);
      groups.push([line]); open = true;
    }
    else if (open && line && !/\s/.test(line)) groups.at(-1).push(line);
    else open = false;
  }
  const out = groups.map((parts, i) => {
    const seen = new Set(), candidates = [];
    const add = (text, joined) => {
      const m = text.replace(/^[`'"(<]+/, "").replace(/[`'"),.;>]+$/, "").match(/^(.+?)(?:#t=([\d:.]+))?$/);
      // 끝의 :줄[:칸] 번호(/home/x/b.ts:10:5)는 뗀다.
      const p = m ? m[1].replace(/(.):(\d+)(?::\d+)?$/, "$1") : null;
      if (p && !seen.has(p)) { seen.add(p); candidates.push({ path: p, t: parseTime(m[2]), ...(joined ? { joined: true } : {}) }); }
    };
    // 다음 경로 줄까지 이어 붙인 후보(joined)가 먼저다. 이게 실제로 있으면 두 번째 경로(B)는 없는 것이다.
    const next = joins.has(i) ? groups[i + 1] : null;
    for (let n = next?.length ?? 0; n > 0; n--) add([...parts, ...next.slice(0, n)].join(""), true);
    for (let n = parts.length; n > 0; n--) add(parts.slice(0, n).join(""), false);
    return candidates;
  });
  return out.length ? out : null;
}

// 파일 크기를 짧게: 900 B, 2.4 KB, 379 MB, 2.8 GB.
export function formatSize(n) {
  const units = ["B", "KB", "MB", "GB", "TB"];
  let i = 0;
  while (n >= 1024 && i < units.length - 1) { n /= 1024; i++; }
  return i === 0 ? `${n} B` : `${n < 10 ? n.toFixed(1) : Math.round(n)} ${units[i]}`;
}

// 수정 시각(초): 올해면 "11-13 10:35", 아니면 "2025-01-02". 모르면(0) 빈 글.
export function formatDate(sec, now = new Date()) {
  if (!sec) return "";
  const d = new Date(sec * 1000), p = n => String(n).padStart(2, "0");
  return d.getFullYear() === now.getFullYear() ? `${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
    : `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

// 다른 머신의 폴더 목록: find -mindepth 1 -maxdepth 1 -printf '%Y\t%s\t%T@\t%f\0' 출력. %Y는 링크면 가리키는 쪽 종류.
export function parseFindListing(out) {
  return out.split("\0").filter(Boolean).map(rec => {
    const [type, size, mtime, ...name] = rec.split("\t");
    return { name: name.join("\t"), dir: type === "d", size: Number(size) || 0, mtime: Math.floor(Number(mtime)) || 0 };
  });
}

// 그림 파일 앞부분 바이트에서 너비·높이를 읽는다. 모르는 형식은 0.
export function imageSize(b) {
  const be16 = i => (b[i] << 8) | b[i + 1], le16 = i => b[i] | (b[i + 1] << 8);
  const le32 = i => (b[i] | (b[i + 1] << 8) | (b[i + 2] << 16) | (b[i + 3] << 24));
  if (b.length >= 24 && b[0] === 0x89 && b[1] === 0x50) return { w: (be16(16) << 16) | be16(18), h: (be16(20) << 16) | be16(22) };
  if (b.length >= 10 && b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46) return { w: le16(6), h: le16(8) };
  if (b.length >= 26 && b[0] === 0x42 && b[1] === 0x4d) return { w: le32(18), h: Math.abs(le32(22)) };
  if (b.length >= 30 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) {
    const kind = String.fromCharCode(b[12], b[13], b[14], b[15]);
    if (kind === "VP8X") return { w: 1 + b[24] + (b[25] << 8) + (b[26] << 16), h: 1 + b[27] + (b[28] << 8) + (b[29] << 16) };
    if (kind === "VP8 ") return { w: le16(26) & 0x3fff, h: le16(28) & 0x3fff };
    if (kind === "VP8L") { const v = le32(21); return { w: (v & 0x3fff) + 1, h: ((v >> 14) & 0x3fff) + 1 }; }
  }
  if (b.length >= 4 && b[0] === 0xff && b[1] === 0xd8) {
    for (let i = 2; i + 9 < b.length;) {
      if (b[i] !== 0xff) { i++; continue; }
      const m = b[i + 1];
      if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return { w: be16(i + 7), h: be16(i + 5) };
      i += 2 + be16(i + 2);
    }
  }
  return { w: 0, h: 0 };
}

// ffprobe -show_format -show_streams JSON을 한 줄로: 해상도 · fps · 코덱 · 길이 · 비트레이트 · 소리.
export function mediaSummary(probe) {
  if (!probe) return "";
  const v = probe.streams?.find(s => s.codec_type === "video"), a = probe.streams?.find(s => s.codec_type === "audio"), out = [];
  if (v) {
    out.push(`${v.width}×${v.height}`);
    const [n, d] = (v.avg_frame_rate || "0/1").split("/").map(Number), fps = d ? n / d : 0;
    if (fps) out.push(`${Number.isInteger(fps) ? fps : fps.toFixed(2)} fps`);
    out.push(v.pix_fmt ? `${v.codec_name} ${v.pix_fmt}` : v.codec_name);
  }
  const dur = Number(probe.format?.duration);
  if (dur) out.push(clock(dur));
  const rate = Number(probe.format?.bit_rate);
  if (v && rate) out.push(`${Math.round(rate / 1e6)} Mb/s`);
  if (a) out.push(`${a.codec_name} ${Number(a.sample_rate) / 1000} kHz ${a.channels}ch`);
  else if (v) out.push("소리 없음");
  return out.join(" · ");
}

// 경로 막대: 루트부터 한 칸씩, 누르면 그 폴더로 가는 경로들. Windows는 드라이브부터, 원래 쓰던 구분자를 따른다.
export function breadcrumbs(root) {
  if (!root) return [];
  const sep = root.includes("\\") ? "\\" : "/", parts = root.split(/[\\/]/).filter(Boolean);
  if (/^[A-Za-z]:$/.test(parts[0] ?? "")) {
    return parts.map((label, i) => ({ label, path: i === 0 ? label + sep : parts.slice(0, i + 1).join(sep) }));
  }
  return [{ label: "/", path: "/" }, ...parts.map((label, i) => ({ label, path: "/" + parts.slice(0, i + 1).join("/") }))];
}

// 고친 채로 다른 파일·폴더로 가려 할 때: 처음엔 막고(armed에 기억), 같은 곳을 한 번 더 누르면 버리고 넘어간다.
export function discardGate(dirty, armed, target) {
  if (!dirty) return { allow: true, armed: null };
  return armed === target ? { allow: true, armed: null } : { allow: false, armed: target };
}

// 트리 패널과 미리보기 탭은 shared 메시지({seq, space, …})로 주고받는다. 처음 보는 것이고 내 스페이스(또는 스페이스 없음)로 온 것만 받는다.
export function follows(msg, seen, space) {
  return Boolean(msg) && msg.seq > seen && (!msg.space || msg.space === space);
}

// 절대 경로를 폴더와 파일 이름으로 나눈다. 뷰어는 폴더를 열고 그 안의 파일을 고른다.
export function splitPath(path) {
  const cut = Math.max(path.lastIndexOf("/"), path.lastIndexOf("\\"));
  return { folder: path.slice(0, cut) || "/", file: path.slice(cut + 1) };
}

// HTML 글에서 그 HTML 기준 상대 경로로 부르는 파일(src·poster·<link href>·CSS url())을 찾는다.
// 주소(https:, data:)·루트(/)·#은 뺀다. ?·# 뒤는 떼고 %인코딩은 푼다. 다른 머신의 HTML을 기본 앱으로 열 때 같이 가져온다.
export function htmlAssets(text) {
  const out = new Set();
  const add = raw => {
    let p = raw.replace(/&quot;|&#39;|&#x27;/g, "").replace(/&amp;/g, "&").trim().replace(/^['"]|['"]$/g, "");
    if (!p || /^[a-z][a-z0-9+.-]*:/i.test(p) || p.startsWith("/") || p.startsWith("#")) return;
    p = p.split(/[?#]/)[0];
    try { p = decodeURIComponent(p); } catch {}
    p = p.replace(/^(\.\/)+/, "");
    if (p && !p.endsWith("/")) out.add(p);
  };
  for (const m of text.matchAll(/\b(?:src|poster)\s*=\s*(?:"([^"]*)"|'([^']*)')/gi)) add(m[1] ?? m[2]);
  for (const m of text.matchAll(/<link\b[^>]*?\bhref\s*=\s*(?:"([^"]*)"|'([^']*)')/gi)) add(m[1] ?? m[2]);
  for (const m of text.matchAll(/(?<![\w$.])url\(\s*([^)]*?)\s*\)/g)) add(m[1]);
  return [...out];
}

// 다른 머신의 HTML(절대 경로)과 그 HTML이 부르는 파일을 이 PC에 같은 모양으로 놓을 계획.
// 모두를 담는 가장 깊은 공통 폴더를 기준으로 HTML 자리(html)와, 놓을 폴더별로 묶은 원격 파일(groups)을 돌려준다.
export function htmlBundle(htmlPath, assets) {
  const parts = p => { const out = []; for (const s of p.split("/")) { if (!s || s === ".") continue; if (s === "..") out.pop(); else out.push(s); } return out; };
  const dirOf = p => p.slice(0, p.lastIndexOf("/"));
  const html = "/" + parts(htmlPath).join("/");
  const files = [...new Set(assets.map(a => "/" + parts(`${dirOf(html)}/${a}`).join("/")))].filter(f => f !== html).sort();
  let common = parts(dirOf(html));
  for (const f of files) { const d = parts(dirOf(f)); let i = 0; while (i < common.length && common[i] === d[i]) i++; common = common.slice(0, i); }
  const rel = p => parts(p).slice(common.length).join("/");
  const groups = new Map();
  for (const f of files) { const d = rel(dirOf(f)); if (!groups.has(d)) groups.set(d, []); groups.get(d).push(f); }
  return { html: rel(html), groups: [...groups].map(([dir, files]) => ({ dir, files })) };
}
