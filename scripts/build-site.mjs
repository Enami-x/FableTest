#!/usr/bin/env node
// Stage 7 helper: build a static site from 06-build-brief.json. Demonstrates the
// build contract concretely — design tokens drop into tailwind.config with no
// translation, and each block_type maps 1:1 to a component renderer. Emits the
// site under clients/<slug>/site/ plus 07-build-manifest.json.
//
// This is a minimal real build (static HTML + generated CSS from the tokens) so it
// renders and can be QA'd without a heavy framework install. The production skill
// swaps these renderers for Astro components; the brief→component mapping is identical.
//   node scripts/build-site.mjs <slug>
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync } from "node:fs";
import { join } from "node:path";
import { artifactPath, paths } from "./lib/client-paths.mjs";
import { validate } from "./lib/schema-validate.mjs";
import { currentVersions } from "./lib/vocab.mjs";

const slug = process.argv[2];
if (!slug) { console.error("Usage: node scripts/build-site.mjs <slug>"); process.exit(1); }

const brief = JSON.parse(readFileSync(artifactPath(slug, "06-build-brief.json"), "utf8"));
const { tokens, imagery_direction } = brief.design;
const site = paths(slug).site;

if (existsSync(site)) rmSync(site, { recursive: true, force: true });
mkdirSync(site, { recursive: true });

const esc = (s = "") => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const c = (path, fallback) => path ?? fallback;

// --- relative-path resolution (file:// double-click compatibility) ---
// Absolute "/"-rooted hrefs resolve to the filesystem root under file://, not the
// site root. Every internal link is instead computed relative to the depth of the
// page it's rendered on. External links, fragments, and mailto:/tel: are untouched.
const isExternal = (href) => /^(?:[a-z][a-z0-9+.-]*:)?\/\//i.test(href) || /^(mailto:|tel:)/i.test(href);
function pageDepth(slug) {
  return slug === "/" ? 0 : slug.replace(/^\//, "").split("/").filter(Boolean).length;
}
function upPrefix(fromSlug) {
  return "../".repeat(pageDepth(fromSlug));
}
// Resolve an internal target ("/", "/shop", …) to a path relative to fromSlug's page.
// Non-"/"-rooted, external, fragment, mailto:/tel: targets pass through unchanged.
function internalHref(fromSlug, target) {
  if (!target || target.startsWith("#") || isExternal(target) || !target.startsWith("/")) return target;
  const segs = target === "/" ? [] : target.replace(/^\//, "").split("/").filter(Boolean);
  const down = segs.length ? segs.join("/") + "/index.html" : "index.html";
  return upPrefix(fromSlug) + down;
}

// --- tokens → tailwind.config (no translation) + standalone CSS vars for rendering ---
writeFileSync(
  join(site, "tailwind.config.mjs"),
  "// Design tokens drop straight in — no translation (see decisions/design-tokens.md).\n" +
    "export default { content: ['./**/*.html'], theme: { extend: " +
    JSON.stringify(tokens, null, 2) +
    " } };\n"
);

const col = tokens.colors || {};
const brand = (col.brand && (col.brand.DEFAULT || col.brand)) || "#333";
const accent = (col.accent && (col.accent.DEFAULT || col.accent)) || brand;
const cssVars = [
  `--brand:${brand}`,
  `--accent:${accent}`,
  `--ink:${c(col.ink, "#111")}`,
  `--surface:${c(col.surface, "#fff")}`,
  `--muted:${c(col.muted, "#666")}`,
  `--radius:${c(tokens.borderRadius && tokens.borderRadius.DEFAULT, "0.5rem")}`,
  `--section:${c(tokens.spacing && tokens.spacing.section, "4rem")}`,
  `--font-heading:${(tokens.fontFamily?.heading || ["serif"]).join(",")}`,
  `--font-body:${(tokens.fontFamily?.body || ["sans-serif"]).join(",")}`,
].join(";");

writeFileSync(
  join(site, "styles.css"),
  `:root{${cssVars}}
*{box-sizing:border-box}
body{margin:0;font-family:var(--font-body),system-ui,sans-serif;color:var(--ink);background:var(--surface);line-height:1.55}
header,footer{padding:1rem 1.5rem}
header{display:flex;gap:1rem;flex-wrap:wrap;align-items:center;border-bottom:1px solid #0001}
header a{color:var(--ink);text-decoration:none;font-weight:600}
main{max-width:960px;margin:0 auto;padding:0 1.5rem}
section{padding:var(--section) 0;border-bottom:1px solid #0001}
h1,h2,h3{font-family:var(--font-heading),serif}
.hero h1{font-size:3rem;line-height:1.05;margin:.2rem 0}
.btn{display:inline-block;background:var(--accent);color:#fff;padding:.7rem 1.2rem;border-radius:var(--radius);text-decoration:none;font-weight:600}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:1rem}
.card{border:1px solid #0001;border-radius:var(--radius);padding:1.1rem;background:#fff}
.stat{font-size:1.8rem;font-weight:700;color:var(--accent)}
.muted{color:var(--muted)}
blockquote{margin:0;padding:1rem 1.25rem;border-left:3px solid var(--brand);background:#0000000a;border-radius:var(--radius)}
label{display:block;margin:.6rem 0 .2rem;font-weight:600}
input,textarea{width:100%;padding:.6rem;border:1px solid #0003;border-radius:var(--radius);font:inherit}
footer{background:var(--ink);color:#fff}
footer a{color:#fff}
`
);

// --- one renderer per block_type (1:1 with the block vocabulary) ---
// Each renderer takes (b, fromSlug) so any cta.href inside it can be relativized
// to the depth of the page currently being rendered.
const items = (b) => b.items || [];
const renderers = {
  hero: (b, s) => `<section class="hero"><h1>${esc(b.heading)}</h1><p class="muted">${esc(b.subhead)}</p>${b.cta ? btn(b.cta, s) : ""}${mediaNote(b)}</section>`,
  stats: (b) => `<section><h2>${esc(b.heading)}</h2><div class="grid">${items(b).map((i) => `<div class="card"><div class="stat">${esc(i.value)}</div><div class="muted">${esc(i.label)}</div></div>`).join("")}</div></section>`,
  "feature-grid": (b) => `<section><h2>${esc(b.heading)}</h2><div class="grid">${items(b).map((i) => `<div class="card"><h3>${esc(i.heading)}</h3><p>${esc(i.body)}</p></div>`).join("")}</div></section>`,
  "feature-split": (b, s) => `<section><h2>${esc(b.heading)}</h2><p>${esc(b.body)}</p>${b.cta ? btn(b.cta, s) : ""}${mediaNote(b)}</section>`,
  testimonial: (b) => `<section>${items(b).map((i) => `<blockquote>“${esc(i.quote)}”<br><span class="muted">— ${esc(i.attribution)}</span></blockquote>`).join("")}</section>`,
  "logo-cloud": (b) => `<section><h2>${esc(b.heading || "")}</h2>${mediaNote(b)}</section>`,
  pricing: (b, s) => `<section><h2>${esc(b.heading)}</h2><div class="grid">${items(b).map((i) => `<div class="card"><h3>${esc(i.name)}</h3><div class="stat">${esc(i.price)}</div><ul>${(i.features || []).map((f) => `<li>${esc(f)}</li>`).join("")}</ul>${i.cta ? btn(i.cta, s) : ""}</div>`).join("")}</div></section>`,
  faq: (b) => `<section><h2>${esc(b.heading)}</h2>${items(b).map((i) => `<details><summary>${esc(i.q)}</summary><p>${esc(i.a)}</p></details>`).join("")}</section>`,
  "cta-band": (b, s) => `<section><h2>${esc(b.heading)}</h2>${b.body ? `<p>${esc(b.body)}</p>` : ""}${b.cta ? btn(b.cta, s) : ""}</section>`,
  gallery: (b) => `<section><h2>${esc(b.heading || "Gallery")}</h2>${mediaNote(b)}</section>`,
  team: (b) => `<section><h2>${esc(b.heading)}</h2><div class="grid">${items(b).map((i) => `<div class="card"><h3>${esc(i.name)}</h3><p class="muted">${esc(i.role)}</p></div>`).join("")}</div></section>`,
  // form action is a backend route (mounted at the site root regardless of page
  // depth), not a page path — deliberately left root-relative, unlike page links.
  "contact-form": (b) => `<section><h2>${esc(b.heading)}</h2><form method="post" action="/api/contact">${(b.fields || []).map(field).join("")}<p><button class="btn" type="submit">${esc(b.submit_label || "Send")}</button></p></section></form>`.replace("</section></form>", "</form></section>"),
  "rich-text": (b) => `<section>${b.heading ? `<h2>${esc(b.heading)}</h2>` : ""}<p>${esc(b.body)}</p></section>`,
  footer: (b) => "", // rendered globally below
};
function btn(cta, fromSlug) { return `<p><a class="btn" href="${esc(internalHref(fromSlug, cta.href))}">${esc(cta.label)}</a></p>`; }
function mediaNote(b) { return b.media_hint ? `<p class="muted"><em>Image: ${esc(b.media_hint)}</em></p>` : ""; }
function field(f) {
  const input = f.type === "textarea" ? `<textarea name="${esc(f.name)}"${f.required ? " required" : ""}></textarea>` : `<input type="${esc(f.type)}" name="${esc(f.name)}"${f.required ? " required" : ""}>`;
  return `<label>${esc(f.label)}</label>${input}`;
}

// Nav/footer depend on the current page's depth, so they're built per-page (fromSlug)
// rather than once globally — that's what the old absolute "/"-rooted links missed.
function buildNav(fromSlug) {
  return brief.copy.pages.filter((p) => !p.is_legal).map((p) => `<a href="${esc(internalHref(fromSlug, p.slug))}">${esc(p.title)}</a>`).join("");
}
function buildLegalNav(fromSlug) {
  return brief.copy.pages.filter((p) => p.is_legal).map((p) => `<a href="${esc(internalHref(fromSlug, p.slug))}">${esc(p.title)}</a>`).join(" · ");
}

const usedBlockTypes = new Set();
function renderPage(page) {
  const fromSlug = page.slug;
  const body = page.blocks.map((b) => { usedBlockTypes.add(b.block_type); return (renderers[b.block_type] || ((x) => `<section><!-- unhandled: ${x.block_type} --></section>`))(b, fromSlug); }).join("\n");
  const stylesheetHref = upPrefix(fromSlug) + "styles.css";
  const homeHref = internalHref(fromSlug, "/");
  const bookHref = internalHref(fromSlug, "/book"); // pre-existing hardcoded CTA; unrelated to this path fix
  const footer = `<footer><p><strong>${esc(brief.client_slug)}</strong></p><p>${buildLegalNav(fromSlug)}</p></footer>`;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(page.seo.title)}</title><meta name="description" content="${esc(page.seo.description)}">
<link rel="stylesheet" href="${esc(stylesheetHref)}"></head><body>
<header><a href="${esc(homeHref)}">${esc(brief.client_slug)}</a>${buildNav(fromSlug)}<a class="btn" href="${esc(bookHref)}">Book</a></header>
<main>${body}</main>${footer}</body></html>`;
}

let pageCount = 0;
for (const page of brief.copy.pages) {
  const dir = page.slug === "/" ? site : join(site, page.slug.replace(/^\//, ""));
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "index.html"), renderPage(page));
  pageCount++;
}

// --- build manifest ---
const tierBackend = { T1: null, T2: "Cloudflare Worker (form handler)", T3: "Cal.com booking + Cloudflare Worker (contact form)", T4: "custom API (scoped separately)" };
const integrations = [];
if (brief.scope_tier === "T3") integrations.push({ name: "Cal.com", purpose: "Online booking (mobile-first)" });
if (brief.copy.pages.some((p) => p.blocks.some((b) => b.block_type === "contact-form"))) integrations.push({ name: "Cloudflare Worker", purpose: "Contact form submission handler" });

const manifest = {
  client_slug: slug,
  stage: 7,
  generated_at: new Date().toISOString(),
  generated_by: "claude-code",
  vocabVersions: { scopeTiers: currentVersions.scopeTiers, blockTypes: currentVersions.blockTypes, designTokens: currentVersions.designTokens },
  scope_tier: brief.scope_tier,
  stack: {
    frontend: "Static HTML (Astro-equivalent renderers; production skill uses Astro)",
    styling: "Tailwind theme.extend from tokens (tailwind.config.mjs) + generated CSS vars",
    backend: tierBackend[brief.scope_tier],
    cms: null,
    hosting_target: "Cloudflare Pages",
  },
  staging_url: null,
  site_dir: "site/",
  components: [...usedBlockTypes].sort(),
  integrations,
  env_vars: brief.scope_tier === "T3" ? ["CALCOM_API_KEY", "CONTACT_FORM_WEBHOOK"] : [],
  known_limitations: [
    "Static renderers stand in for Astro components (identical block→component mapping).",
    "Booking + form handler are declared integrations, not wired in this test build.",
    "Imagery is placeholder notes: " + (imagery_direction || []).slice(0, 2).join("; "),
  ],
};

writeFileSync(artifactPath(slug, "07-build-manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
const { valid, errors } = validate(manifest, "build-manifest");
if (!valid) { console.error("✗ build-manifest failed schema:"); errors.forEach((e) => console.error(`    ${e}`)); process.exit(1); }
console.log(`✓ Built ${pageCount} pages → site/  (components: ${manifest.components.join(", ")})`);
console.log(`✓ 07-build-manifest.json written and valid (tier ${brief.scope_tier})`);
