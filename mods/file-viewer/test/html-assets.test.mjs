// 다른 머신의 HTML을 기본 앱으로 열 때 그 HTML이 부르는 그림·CSS도 같이 가져오기 테스트. 실행: node --test test/html-assets.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { htmlAssets, htmlBundle } from "../kind.js";

test("htmlAssets: src·poster·<link href>·CSS url()의 상대 경로만, 주소·data:·루트·#·<a href>·스크립트의 URL()은 뺀다", () => {
  const html = `<link rel="stylesheet" href="css/site.css"><a href="other.html">x</a>
    <img src="../media/gifs/set-1.webp"><img data-src='./media/%ED%95%9C.png?v=2'><video poster="v/p.jpg#t"></video>
    <img src="https://a.com/x.png"><img src="data:image/png;base64,AAAA"><img src="/abs/y.png"><a href="#top"></a>
    <div style="background:url('../media/images/bg.jpg')"></div><i style="--i:url(&quot;data:image/svg+xml,%3Csvg%3E&quot;)"></i>
    <img src="../media/gifs/set-1.webp"><script>new URL(original, document.baseURI); c.toDataURL("image/png")</script>`;
  assert.deepEqual(htmlAssets(html).sort(), ["../media/gifs/set-1.webp", "../media/images/bg.jpg", "css/site.css", "media/한.png", "v/p.jpg"]);
});

test("htmlBundle: 모두를 담는 공통 폴더 아래 같은 모양으로 놓을 자리와, 폴더별로 묶은 원격 파일", () => {
  const plan = htmlBundle("/home/me/p/output/html/detail-page.html", ["../media/gifs/a.webp", "../media/gifs/b.webp", "../media/images/c.png"]);
  assert.deepEqual(plan, {
    html: "html/detail-page.html",
    groups: [
      { dir: "media/gifs", files: ["/home/me/p/output/media/gifs/a.webp", "/home/me/p/output/media/gifs/b.webp"] },
      { dir: "media/images", files: ["/home/me/p/output/media/images/c.png"] },
    ],
  });
});

test("htmlBundle: 부르는 파일이 없거나 HTML 옆 폴더뿐이면 HTML 폴더가 기준", () => {
  assert.deepEqual(htmlBundle("/home/me/a.html", []), { html: "a.html", groups: [] });
  assert.deepEqual(htmlBundle("/home/me/a.html", ["img/x.png", "y.png"]), { html: "a.html", groups: [{ dir: "img", files: ["/home/me/img/x.png"] }, { dir: "", files: ["/home/me/y.png"] }] });
});
