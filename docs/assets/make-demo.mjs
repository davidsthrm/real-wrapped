// Records the README demo loop: welcome screen, sample data, dashboard, year review.
// Start the app first (npm run dev), then: node docs/assets/make-demo.mjs [url]
// Uses the installed Google Chrome and needs Pillow for gif.py.
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const here = path.dirname(fileURLToPath(import.meta.url));
const url = process.argv[2] ?? "http://localhost:3000";
const frames = fs.mkdtempSync(path.join(process.env.TMPDIR ?? "/tmp", "rw-demo-"));

const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 1100, height: 760 }, deviceScaleFactor: 1 });
// hide the Next.js dev indicator, which `npm run dev` shows in a corner
await page.addInitScript(() => document.addEventListener("DOMContentLoaded", () => {
  const st = document.createElement("style"); st.textContent = "nextjs-portal{display:none!important}"; document.head.append(st);
}));
await page.goto(url);
await page.getByRole("button", { name: "Try with sample data" }).waitFor();
await page.waitForTimeout(600);

const cdp = await page.context().newCDPSession(page);
const list = [];
let last = Date.now();
cdp.on("Page.screencastFrame", async (f) => {
  const now = Date.now();
  if (list.length) list[list.length - 1][1] = now - last;
  last = now;
  const name = `f${String(list.length).padStart(4, "0")}.jpg`;
  fs.writeFileSync(path.join(frames, name), Buffer.from(f.data, "base64"));
  list.push([name, 40]);
  await cdp.send("Page.screencastFrameAck", { sessionId: f.sessionId }).catch(() => {});
});
await cdp.send("Page.startScreencast", { format: "jpeg", quality: 90, everyNthFrame: 2 });

await page.waitForTimeout(900);
await page.getByRole("button", { name: "Try with sample data" }).click();
await page.getByRole("button", { name: /^See \d{4}$/ }).waitFor({ timeout: 30000 });
await page.waitForTimeout(1600);
await page.mouse.move(550, 500);
for (let i = 0; i < 6; i++) {
  await page.mouse.wheel(0, 110);
  await page.waitForTimeout(90);
}
await page.waitForTimeout(1200);
for (let i = 0; i < 6; i++) {
  await page.mouse.wheel(0, -110);
  await page.waitForTimeout(90);
}
await page.waitForTimeout(500);
await page.getByRole("button", { name: /^See \d{4}$/ }).click();
await page.waitForTimeout(1600);
for (let i = 0; i < 2; i++) {
  await page.keyboard.press("ArrowRight");
  await page.waitForTimeout(1500);
}
await cdp.send("Page.stopScreencast");
await browser.close();

if (list.length) list[list.length - 1][1] = 1200;
fs.writeFileSync(path.join(frames, "frames.json"), JSON.stringify(list));
const out = path.join(here, "demo.gif");
const r = spawnSync("python3", [path.join(here, "gif.py"), frames, out], { stdio: "inherit" });
fs.rmSync(frames, { recursive: true, force: true });
process.exit(r.status ?? 1);
