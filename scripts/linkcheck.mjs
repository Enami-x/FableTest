#!/usr/bin/env node
// Zero-dep internal link checker for a built static site. Real measurement (no
// install needed) used by Stages 8/9. Verifies every internal href/src resolves
// to a real file.
//
// Web root: the Astro production output at site/dist/ when present, otherwise
// site/ itself. Root-absolute links ("/shop", "/_astro/x.css") resolve against
// that web root (as a browser/host would); relative links ("../about/") resolve
// from the linking file's own folder. Skips external/anchor/mailto:/tel: and
// never descends into node_modules.
//   node scripts/linkcheck.mjs <slug>   → prints JSON { checked, broken[] }
import { readdirSync, readFileSync, existsSync, statSync } from "node:fs";
import { join, extname, dirname, resolve, relative } from "node:path";
import { paths } from "./lib/client-paths.mjs";

const slug = process.argv[2];
if (!slug) { console.error("Usage: node scripts/linkcheck.mjs <slug>"); process.exit(1); }
const site = paths(slug).site;
// Prefer the built output as the web root; fall back to the site dir.
// Hybrid/server Astro builds emit static files under dist/client/.
const webRoot = existsSync(join(site, "dist", "client")) ? join(site, "dist", "client")
  : existsSync(join(site, "dist")) ? join(site, "dist") : site;

const SKIP = new Set(["node_modules", ".astro"]);
function walk(dir) {
  return readdirSync(dir).flatMap((f) => {
    if (SKIP.has(f)) return [];
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

const isExternal = (href) => /^(?:[a-z][a-z0-9+.-]*:)?\/\//i.test(href) || /^(mailto:|tel:|#)/i.test(href);

const htmlFiles = existsSync(webRoot) ? walk(webRoot).filter((f) => f.endsWith(".html")) : [];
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
  const key = `${relative(webRoot, from)} -> ${href}`;
  if (seen.has(key)) continue;
  seen.add(key);
  // Root-absolute → from the web root; otherwise from the linking file's folder.
  const resolved = href.startsWith("/") ? resolve(webRoot, "." + href) : resolve(dirname(from), href);
  const target = extname(resolved) ? resolved : join(resolved, "index.html");
  if (!existsSync(target) && !existsSync(resolved)) broken.push(key);
}

const result = { web_root: relative(site, webRoot) || ".", checked: seen.size, broken: broken.sort() };
console.log(JSON.stringify(result, null, 2));
process.exit(broken.length ? 1 : 0);
