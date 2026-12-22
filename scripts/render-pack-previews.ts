/**
 * Draws the link preview picture for every lesson pack, using the Google
 * Chrome installed on this computer:
 *
 *   npm run previews:build
 *
 * They are ready-made files rather than Next's generated images because
 * those can break joined, right-to-left Arabic letters.
 * On other systems set CHROME to the browser's path.
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

import { LESSON_PACKS, type LessonPack } from "../src/data/lesson-packs";

const chrome =
  process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const font = pathToFileURL(resolve("src/app/fonts/NotoNaskhArabic-Medium.ttf")).href;
const outDir = resolve("public/previews");
const work = mkdtempSync(join(tmpdir(), "pack-previews-"));
mkdirSync(outDir, { recursive: true });

const page = (pack: LessonPack) => `<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:N;src:url("${font}")}
*{margin:0;box-sizing:border-box}
body{width:1200px;height:630px;background:linear-gradient(120deg,#1d4750,#0c1a2b);color:#fdf9f0;
font-family:"Helvetica Neue",Arial,sans-serif;padding:72px 80px;display:flex;justify-content:space-between;align-items:center;gap:50px}
.l{width:560px}.b{font-size:34px;font-weight:700}.b span{color:#ff9552}
h1{font-size:88px;line-height:1.05;letter-spacing:-.02em;margin:34px 0 28px}
p{font-size:34px;line-height:1.4;color:#cfdcdf}
.c{width:430px;height:430px;border-radius:40px;background:#fdf9f0;color:#14222c;display:flex;flex-direction:column;align-items:center;justify-content:center}
.a{font:500 140px/1.6 N}.t{font-size:38px;font-weight:600}
</style><div class="l"><div class="b">Arabic <span>AMAR</span></div><h1>${pack.title}</h1>
<p>${pack.wordIds.length} words, about 3 minutes.<br>Free, no sign-up.</p></div>
<div class="c"><div class="a" dir="rtl" lang="ar">${pack.preview.arabic}</div><div class="t">${pack.preview.english}</div></div>`;

try {
  for (const pack of LESSON_PACKS) {
    const html = join(work, `${pack.slug}.html`);
    const png = join(outDir, `start-${pack.slug}.png`);
    writeFileSync(html, page(pack));
    execFileSync(
      chrome,
      [
        "--headless=new",
        `--user-data-dir=${join(work, "profile")}`,
        "--hide-scrollbars",
        "--force-device-scale-factor=1",
        "--window-size=1200,630",
        "--virtual-time-budget=2000",
        `--screenshot=${png}`,
        pathToFileURL(html).href,
      ],
      { stdio: "ignore", timeout: 30_000 },
    );
    console.log(png);
  }
} finally {
  rmSync(work, { recursive: true, force: true });
}
