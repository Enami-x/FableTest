#!/usr/bin/env node
// Stage 7: build the client's website from 06-build-brief.json.
//
// This instantiates the canonical Astro template (templates/astro-site/) into
// clients/<slug>/site/ and drops the approved build brief into its data slot.
// The result is a REAL componentized Astro project — reusable components, design
// tokens flowing into tailwind.config with no translation, data-driven pages —
// identical for every client. No per-client hand-authoring, no static-HTML stand-in.
//
// The Astro production build (→ site/dist/) is run when the toolchain is present
// (site/node_modules installed); otherwise the source project is written and the
// dist build is reported as skipped, so this works offline. Always writes an
// accurate 07-build-manifest.json.
//   node scripts/build-site.mjs <slug>
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, statSync, copyFileSync, rmSync } from "node:fs";
import { join, dirname, relative } from "node:path";
import { execSync } from "node:child_process";
import { artifactPath, paths, ROOT } from "./lib/client-paths.mjs";
import { validate } from "./lib/schema-validate.mjs";
import { currentVersions } from "./lib/vocab.mjs";

const slug = process.argv[2];
if (!slug) { console.error("Usage: node scripts/build-site.mjs <slug>"); process.exit(1); }

const brief = JSON.parse(readFileSync(artifactPath(slug, "06-build-brief.json"), "utf8"));
const { imagery_direction } = brief.design;
const site = paths(slug).site;
const template = join(ROOT, "templates", "astro-site");

if (!existsSync(template)) { console.error(`✗ Missing template at ${template}`); process.exit(1); }

// --- copy the template project into site/, preserving an existing node_modules ---
// We sync source files rather than nuking site/ so an installed toolchain survives
// re-runs. dist/ is rebuilt below; node_modules is never touched by the copy.
const SKIP_DIRS = new Set(["node_modules", "dist", ".astro"]);
function copyTree(src, dst) {
  mkdirSync(dst, { recursive: true });
  for (const entry of readdirSync(src)) {
    const from = join(src, entry);
    const to = join(dst, entry);
    const st = statSync(from);
    if (st.isDirectory()) {
      if (SKIP_DIRS.has(entry)) continue;
      copyTree(from, to);
    } else {
      copyFileSync(from, to);
    }
  }
}

mkdirSync(site, { recursive: true });
// Clear the site of everything EXCEPT an installed toolchain (node_modules), so
// stale output from a previous build — e.g. old static-HTML page folders — never
// lingers next to the fresh Astro project. node_modules is preserved for speed.
for (const entry of readdirSync(site)) {
  if (entry === "node_modules") continue;
  rmSync(join(site, entry), { recursive: true, force: true });
}
copyTree(template, site);

// --- inject the approved build brief as the site's single data source ---
mkdirSync(join(site, "src", "data"), { recursive: true });
writeFileSync(join(site, "src", "data", "build-brief.json"), JSON.stringify(brief, null, 2) + "\n");

// --- discover which block types (→ components) this client's pages actually use ---
const usedBlockTypes = new Set();
for (const page of brief.copy.pages) for (const b of page.blocks) usedBlockTypes.add(b.block_type);
usedBlockTypes.delete("footer"); // rendered globally by Footer.astro, not a page block
const pageCount = brief.copy.pages.length;

// --- optionally run the real Astro build (best-effort, offline-safe) ---
let distBuilt = false;
let buildNote = "Astro dist build skipped (run `npm install && npm run build` in site/ to produce dist/).";
const astroBin = join(site, "node_modules", ".bin", process.platform === "win32" ? "astro.cmd" : "astro");
if (existsSync(astroBin)) {
  try {
    execSync("npm run build", { cwd: site, stdio: "inherit" });
    distBuilt = existsSync(join(site, "dist", "index.html"));
    buildNote = distBuilt ? "Astro production build emitted to site/dist/." : "npm run build ran but no dist/index.html found.";
  } catch (e) {
    buildNote = `Astro build attempted but failed: ${e.message}`;
  }
}

// --- build manifest (accurate: real Astro, auto-decided infra surfaced) ---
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
    frontend: "Astro (componentized, data-driven from build-brief.json)",
    styling: "Tailwind theme.extend from design tokens (tailwind.config.mjs), no translation",
    // AUTO-DECIDED by scope tier — surfaced in the dashboard for pre-deploy review.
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
    buildNote,
    "Booking + form handler are declared integrations, not wired in this build.",
    "Imagery is placeholder notes: " + (imagery_direction || []).slice(0, 2).join("; "),
  ],
};

writeFileSync(artifactPath(slug, "07-build-manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
const { valid, errors } = validate(manifest, "build-manifest");
if (!valid) { console.error("✗ build-manifest failed schema:"); errors.forEach((e) => console.error(`    ${e}`)); process.exit(1); }

console.log(`✓ Instantiated Astro project → ${relative(ROOT, site)}/  (${pageCount} pages, components: ${manifest.components.join(", ")})`);
console.log(`✓ ${distBuilt ? "Astro dist built" : "dist build skipped (offline-safe)"} — ${buildNote}`);
console.log(`✓ 07-build-manifest.json written and valid (tier ${brief.scope_tier}, frontend: Astro)`);
