#!/usr/bin/env node
// Stage 7 helper: build a production-quality Astro site from 06-build-brief.json.
//
// This script replaces the old raw-HTML generator. It:
//   1. Copies the Astro template into clients/<slug>/site/ (or uses it in place).
//   2. Copies 06-build-brief.json into src/data/build-brief.json (the only per-client input).
//   3. Runs `npm install` and `npm run build` to produce static output in dist/.
//   4. Emits 07-build-manifest.json (validated against schemas/build-manifest.schema.json).
//
// Usage:
//   node scripts/build-site.mjs <slug>                 # full build → dist/
//   node scripts/build-site.mjs <slug> --preview       # dev server (live reload)
//   node scripts/build-site.mjs <slug> --skip-install   # skip npm install (already done)
//
// The design tokens drop into tailwind.config with no translation step. Each
// block_type in the copy deck maps 1:1 to an Astro component via BlockRenderer.
// A client swap re-themes the entire component library with zero code changes.
import { readFileSync, writeFileSync, mkdirSync, existsSync, cpSync, rmSync } from "node:fs";
import { join, resolve } from "node:path";
import { execSync, spawn } from "node:child_process";
import { artifactPath, paths, ROOT } from "./lib/client-paths.mjs";
import { validate } from "./lib/schema-validate.mjs";
import { currentVersions } from "./lib/vocab.mjs";

const slug = process.argv[2];
const flags = process.argv.slice(3);
const preview = flags.includes("--preview");
const skipInstall = flags.includes("--skip-install");

if (!slug) {
  console.error("Usage: node scripts/build-site.mjs <slug> [--preview] [--skip-install]");
  process.exit(1);
}

// --- Paths ---
const briefPath = artifactPath(slug, "06-build-brief.json");
if (!existsSync(briefPath)) {
  console.error(`✗ Missing ${briefPath} — run Stages 1–6 first.`);
  process.exit(1);
}
const brief = JSON.parse(readFileSync(briefPath, "utf8"));
const templateDir = join(ROOT, "templates", "astro-site");
const siteDir = paths(slug).site;
const dataTarget = join(siteDir, "src", "data", "build-brief.json");

// --- Copy template to client site directory ---
console.log(`📦 Setting up Astro project for ${slug}…`);
if (!existsSync(join(siteDir, "package.json"))) {
  // First build: copy the template
  mkdirSync(siteDir, { recursive: true });
  cpSync(templateDir, siteDir, {
    recursive: true,
    filter: (src) => {
      // Skip node_modules, dist, and .astro cache from template
      const rel = src.replace(templateDir, "");
      return !rel.includes("node_modules") && !rel.includes("dist") && !rel.includes(".astro");
    },
  });
  console.log(`  ✓ Template copied to ${siteDir}`);
} else {
  // Subsequent builds: update only the data and components (preserve node_modules)
  const componentsSrc = join(templateDir, "src", "components");
  const componentsDst = join(siteDir, "src", "components");
  cpSync(componentsSrc, componentsDst, { recursive: true });

  const pagesSrc = join(templateDir, "src", "pages");
  const pagesDst = join(siteDir, "src", "pages");
  cpSync(pagesSrc, pagesDst, { recursive: true });

  const stylesSrc = join(templateDir, "src", "styles");
  const stylesDst = join(siteDir, "src", "styles");
  cpSync(stylesSrc, stylesDst, { recursive: true });

  const layoutsSrc = join(templateDir, "src", "layouts");
  const layoutsDst = join(siteDir, "src", "layouts");
  cpSync(layoutsSrc, layoutsDst, { recursive: true });

  // Sync shared lib modules (storage, utils, etc.)
  const libSrc = join(templateDir, "src", "lib");
  if (existsSync(libSrc)) {
    const libDst = join(siteDir, "src", "lib");
    cpSync(libSrc, libDst, { recursive: true });
  }

  // Copy config files (including package.json so new dependencies propagate)
  for (const cfg of ["package.json", "astro.config.mjs", "tailwind.config.mjs", "tsconfig.json"]) {
    const src = join(templateDir, cfg);
    if (existsSync(src)) cpSync(src, join(siteDir, cfg));
  }
  console.log(`  ✓ Template components/pages/configs updated`);
}

// --- Drop build brief into the data directory ---
mkdirSync(join(siteDir, "src", "data"), { recursive: true });
writeFileSync(dataTarget, readFileSync(briefPath, "utf8"));
console.log(`  ✓ build-brief.json → src/data/`);

// --- Copy .env if it exists ---
const clientEnv = paths(slug).env;
if (existsSync(clientEnv)) {
  cpSync(clientEnv, join(siteDir, ".env"));
  console.log(`  ✓ .env copied`);
}

// --- npm install ---
if (!skipInstall) {
  console.log(`📥 Installing dependencies…`);
  try {
    execSync("npm install", { cwd: siteDir, stdio: "inherit" });
    console.log(`  ✓ Dependencies installed`);
  } catch (e) {
    console.error(`✗ npm install failed. If offline, use --skip-install with an existing node_modules.`);
    process.exit(1);
  }
} else {
  console.log(`  ⏭ Skipping npm install (--skip-install)`);
}

// --- Preview mode ---
if (preview) {
  console.log(`\n🔍 Starting dev server for ${slug}…`);
  console.log(`   http://localhost:4321\n`);
  const dev = spawn("npm", ["run", "dev"], { cwd: siteDir, stdio: "inherit", shell: true });
  dev.on("close", (code) => process.exit(code ?? 0));
  // Don't emit build manifest in preview mode
} else {
  // --- Production build ---
  console.log(`🔨 Building site…`);
  try {
    execSync("npm run build", { cwd: siteDir, stdio: "inherit" });
    console.log(`  ✓ Build complete → site/dist/`);
  } catch (e) {
    console.error(`✗ Build failed.`);
    process.exit(1);
  }

  // --- Collect build metadata ---
  const usedBlockTypes = new Set();
  for (const page of brief.copy.pages) {
    for (const block of page.blocks) {
      usedBlockTypes.add(block.block_type);
    }
  }

  const hasContactForm = brief.copy.pages.some((p) =>
    p.blocks.some((b) => b.block_type === "contact-form"),
  );
  const tierBackend = {
    T1: null,
    T2: "Astro API routes (contact form handler)",
    T3: "Astro API routes (contact form + booking proxy) + Cal.com integration",
    T4: "Astro API routes + custom API (scoped separately)",
  };
  const integrations = [];
  if (brief.scope_tier === "T3")
    integrations.push({ name: "Cal.com", purpose: "Online booking (mobile-first)" });
  if (hasContactForm)
    integrations.push({ name: "Astro API Route", purpose: "Contact form submission handler (/api/contact)" });

  const envVars = [];
  if (hasContactForm) envVars.push("CONTACT_FORM_WEBHOOK");
  if (brief.scope_tier === "T3") envVars.push("BOOKING_URL", "CALCOM_URL");

  const { tokens, imagery_direction } = brief.design;

  const manifest = {
    client_slug: slug,
    stage: 7,
    generated_at: new Date().toISOString(),
    generated_by: "claude-code",
    vocabVersions: {
      scopeTiers: currentVersions.scopeTiers,
      blockTypes: currentVersions.blockTypes,
      designTokens: currentVersions.designTokens,
    },
    scope_tier: brief.scope_tier,
    stack: {
      frontend: "Astro 4 (hybrid output) + Tailwind CSS — data-driven from build-brief.json",
      styling: "Tailwind theme.extend from design tokens (zero-translation token consumption)",
      backend: tierBackend[brief.scope_tier] ?? null,
      cms: null,
      hosting_target: "Cloudflare Pages (static) + Workers (API routes)",
    },
    staging_url: null,
    site_dir: "site/",
    components: [...usedBlockTypes].sort(),
    integrations,
    env_vars: envVars,
    known_limitations: [
      "Images are placeholder notes (media_hint) until real assets are provided.",
      imagery_direction
        ? "Imagery direction: " + imagery_direction.slice(0, 3).join("; ")
        : "No imagery direction specified.",
    ],
  };

  writeFileSync(
    artifactPath(slug, "07-build-manifest.json"),
    JSON.stringify(manifest, null, 2) + "\n",
  );
  const { valid, errors } = validate(manifest, "build-manifest");
  if (!valid) {
    console.error("✗ build-manifest failed schema:");
    errors.forEach((e) => console.error(`    ${e}`));
    process.exit(1);
  }

  const pageCount = brief.copy.pages.length;
  console.log(`\n✅ Built ${pageCount} pages → site/dist/ (Astro + Tailwind)`);
  console.log(`   Components: ${manifest.components.join(", ")}`);
  console.log(`   Tier: ${brief.scope_tier} | Backend: ${manifest.stack.backend ?? "none"}`);
  console.log(`✓ 07-build-manifest.json written and valid`);
}
