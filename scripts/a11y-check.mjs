#!/usr/bin/env node
// Automated accessibility check (axe-core, WCAG 2.0/2.1/2.2 A + AA) on the
// pages that render without a database: the landing page, auth pages, the
// accessibility statement, the 404 page and the static early-access site.
// It catches regressions; it does not replace manual keyboard and
// screen-reader testing.
//
//   npm run build && npm run start &   # app on http://localhost:3000
//   npm run a11y                        # or: A11Y_BASE_URL=http://host:port npm run a11y
//
// Exits 1 if any page has a violation of impact "serious" or "critical"
// (A11Y_FAIL_ON=moderate to be stricter).
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const require = createRequire(import.meta.url);
const axeSource = await readFile(require.resolve("axe-core/axe.min.js"), "utf8");

const BASE = (process.env.A11Y_BASE_URL ?? "http://localhost:3000").replace(/\/$/, "");
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const IMPACT = ["minor", "moderate", "serious", "critical"];
const FAIL_FROM = IMPACT.indexOf(process.env.A11Y_FAIL_ON ?? "serious");

const APP_PAGES = [
  "/",
  "/login",
  "/signup",
  "/accessibility",
  "/privacy",
  "/terms",
  "/this-page-does-not-exist",
];
const STATIC_PAGES = ["/index.html", "/accessibility.html"];
const VIEWPORTS = [
  { name: "desktop", width: 1280, height: 900 },
  { name: "mobile", width: 390, height: 844 },
];

// The early-access site is plain files: serve them on a free port.
const STATIC_ROOT = fileURLToPath(new URL("../early-access/", import.meta.url));
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css",
  ".js": "text/javascript",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
};
const server = createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, "http://x").pathname));
  if (path.includes("..")) return res.writeHead(400).end();
  try {
    const body = await readFile(join(STATIC_ROOT, path === "/" ? "index.html" : path));
    res.writeHead(200, { "content-type": MIME[extname(path)] ?? "application/octet-stream" });
    res.end(body);
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const STATIC_BASE = `http://127.0.0.1:${server.address().port}`;

async function check(page, url) {
  await page.goto(url, { waitUntil: "networkidle" });
  // Let entrance animations finish so colours are measured at rest.
  await page.waitForTimeout(1500);
  await page.addScriptTag({ content: axeSource });
  return page.evaluate(async (tags) => {
    const result = await axe.run(document, { runOnly: tags });
    return result.violations.map((v) => ({
      id: v.id,
      impact: v.impact,
      help: v.help,
      nodes: v.nodes.map((n) => n.target.join(" ")),
    }));
  }, TAGS);
}

const browser = await chromium.launch();
let failed = 0;
try {
  for (const vp of VIEWPORTS) {
    const context = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      locale: "he-IL",
      reducedMotion: "reduce",
    });
    const page = await context.newPage();
    const targets = [
      ...APP_PAGES.map((p) => BASE + p),
      ...STATIC_PAGES.map((p) => `${STATIC_BASE}${p}`),
    ];
    for (const url of targets) {
      const label = `[${vp.name}] ${url.replace(BASE, "").replace(STATIC_BASE, "early-access")}`;
      let violations;
      try {
        violations = await check(page, url);
      } catch (error) {
        console.error(`✗ ${label}: could not load (${error.message.split("\n")[0]})`);
        failed++;
        continue;
      }
      const blocking = violations.filter((v) => IMPACT.indexOf(v.impact) >= FAIL_FROM);
      if (violations.length === 0) console.log(`✓ ${label}`);
      else console.log(`${blocking.length ? "✗" : "!"} ${label}`);
      for (const v of violations) {
        console.log(`    ${v.impact.padEnd(8)} ${v.id}: ${v.help}`);
        for (const node of v.nodes.slice(0, 5)) console.log(`             ${node}`);
      }
      failed += blocking.length;
    }
    await context.close();
  }
} finally {
  await browser.close();
  server.close();
}

if (failed) {
  console.error(`\n${failed} blocking accessibility violation(s).`);
  process.exit(1);
}
console.log("\nNo blocking accessibility violations.");
