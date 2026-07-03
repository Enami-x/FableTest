#!/usr/bin/env node
// Zero-dep internal link checker for a built static site. Real measurement (no
// install needed) used by Stages 8/9. Scans site/**/*.html for root-relative
// hrefs and verifies each resolves to an index.html or asset on disk.
//   node scripts/linkcheck.mjs <slug>   → prints JSON { checked, broken[] }
import { readdirSync, readFileSync, existsSync, statSync } from "node:fs";
import { join, extname } from "node:path";
import { paths } from "./lib/client-paths.mjs";

const slug = process.argv[2];
if (!slug) { console.error("Usage: node scripts/linkcheck.mjs <slug>"); process.exit(1); }
const site = paths(slug).site;

function walk(dir) {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

const htmlFiles = existsSync(site) ? walk(site).filter((f) => f.endsWith(".html")) : [];
const hrefs = new Set();
for (const f of htmlFiles) {
  const html = readFileSync(f, "utf8");
  for (const m of html.matchAll(/(?:href|src)="(\/[^"#?]*)"/g)) hrefs.add(m[1]);
}

const broken = [];
for (const href of hrefs) {
  if (extname(href)) {
    if (!existsSync(join(site, href.replace(/^\//, "")))) broken.push(href);
  } else {
    const target = join(site, href.replace(/^\//, ""), "index.html");
    if (!existsSync(target)) broken.push(href);
  }
}

const result = { checked: hrefs.size, broken: broken.sort() };
console.log(JSON.stringify(result, null, 2));
process.exit(broken.length ? 1 : 0);
