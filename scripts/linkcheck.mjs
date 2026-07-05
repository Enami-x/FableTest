#!/usr/bin/env node
// Zero-dep internal link checker for a built static site. Real measurement (no
// install needed) used by Stages 8/9. Scans site/**/*.html for internal hrefs
// (relative, resolved from each file's own folder — links are relative since
// build-site.mjs generates them relative-to-page-depth for file:// compatibility)
// and verifies each resolves to a real file on disk. Skips external/anchor/
// mailto:/tel: links.
//   node scripts/linkcheck.mjs <slug>   → prints JSON { checked, broken[] }
import { readdirSync, readFileSync, existsSync, statSync } from "node:fs";
import { join, extname, dirname, resolve, relative } from "node:path";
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

const isExternal = (href) => /^(?:[a-z][a-z0-9+.-]*:)?\/\//i.test(href) || /^(mailto:|tel:|#)/i.test(href);

const htmlFiles = existsSync(site) ? walk(site).filter((f) => f.endsWith(".html")) : [];
const links = []; // { href, from } — from = absolute path of the HTML file containing the link
for (const f of htmlFiles) {
  const html = readFileSync(f, "utf8");
  for (const m of html.matchAll(/(?:href|src)="([^"#?]*)(?:[#?][^"]*)?"/g)) {
    const href = m[1];
    if (!href || isExternal(href)) continue;
    links.push({ href, from: f });
  }
}

const seen = new Set();
const broken = [];
for (const { href, from } of links) {
  const key = `${relative(site, from)} -> ${href}`;
  if (seen.has(key)) continue;
  seen.add(key);
  // Resolve relative to the linking file's own directory (matches browser/file:// behavior).
  const resolved = resolve(dirname(from), href);
  const target = extname(resolved) ? resolved : join(resolved, "index.html");
  if (!existsSync(target) && !existsSync(resolved)) broken.push(key);
}

const result = { checked: seen.size, broken: broken.sort() };
console.log(JSON.stringify(result, null, 2));
process.exit(broken.length ? 1 : 0);
