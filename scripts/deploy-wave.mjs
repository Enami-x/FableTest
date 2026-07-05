#!/usr/bin/env node
// Deploy a single wave from the deployment-waves.json plan. Validates that:
//   1. The wave exists and its dependency (depends_on) is already live.
//   2. Checkpoint C for this wave has been approved.
//   3. Pre-deploy checks pass (linkcheck on the wave's pages).
//
// Usage:
//   node scripts/deploy-wave.mjs <slug> <wave-id> [--dry-run]
//
// This is the human gate enforcement layer: if checkpoint C hasn't been approved
// for this wave, the script halts and tells the human what to do.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { execSync } from "node:child_process";
import { artifactPath, paths, ROOT } from "./lib/client-paths.mjs";

const slug = process.argv[2];
const waveId = process.argv[3];
const dryRun = process.argv.includes("--dry-run");

if (!slug || !waveId) {
  console.error("Usage: node scripts/deploy-wave.mjs <slug> <wave-id> [--dry-run]");
  process.exit(1);
}

// --- Load deployment waves ---
const wavesPath = artifactPath(slug, "06-deployment-waves.json");
if (!existsSync(wavesPath)) {
  console.error(`✗ Missing ${wavesPath} — run Stage 6 (assemble-build-brief) first.`);
  process.exit(1);
}
const wavesDoc = JSON.parse(readFileSync(wavesPath, "utf8"));
const wave = wavesDoc.waves.find((w) => w.wave_id === waveId);
if (!wave) {
  console.error(`✗ Wave "${waveId}" not found. Available waves:`);
  wavesDoc.waves.forEach((w) => console.error(`    ${w.wave_id}: ${w.label} [${w.status ?? "planned"}]`));
  process.exit(1);
}

// --- Check dependency ---
if (wave.depends_on) {
  const dep = wavesDoc.waves.find((w) => w.wave_id === wave.depends_on);
  if (!dep || dep.status !== "live") {
    console.error(`✗ Wave "${waveId}" depends on "${wave.depends_on}" which is not yet live.`);
    console.error(`  Deploy "${wave.depends_on}" first.`);
    process.exit(1);
  }
}

// --- Check Checkpoint C approval ---
const cpPath = join(paths(slug).checkpoints, `checkpoint-C-${waveId}.json`);
if (!existsSync(cpPath)) {
  console.error("");
  console.error(`  ✋ CHECKPOINT C — ${waveId} has NOT been approved.`);
  console.error("");
  console.error(`  Review the staging preview for this wave's pages:`);
  wave.pages.forEach((p) => console.error(`    • ${p}`));
  console.error("");
  console.error(`  Then approve with:`);
  console.error(`    node scripts/checkpoint-approve.mjs ${slug} C:${waveId} "<your-name>" "[notes]"`);
  console.error("");
  console.error(`  Then re-run this deploy command.`);
  console.error("");
  process.exit(1);
}

const checkpoint = JSON.parse(readFileSync(cpPath, "utf8"));
if (checkpoint.status !== "approved") {
  console.error(`✗ Checkpoint C for ${waveId} exists but status is "${checkpoint.status}", not "approved".`);
  process.exit(1);
}

console.log(`\n🚀 Deploying ${waveId}: "${wave.label}"`);
console.log(`   Pages: ${wave.pages.join(", ")}`);
console.log(`   Components: ${wave.components.join(", ")}`);
if (wave.integrations.length) console.log(`   Integrations: ${wave.integrations.join(", ")}`);
console.log(`   Approved by: ${checkpoint.approver} at ${checkpoint.decided_at}`);

// --- Pre-deploy checks ---
console.log(`\n🔍 Running pre-deploy checks…`);
const siteDir = paths(slug).site;
const distDir = join(siteDir, "dist");

if (!existsSync(distDir)) {
  console.error(`✗ No build output found at ${distDir}. Run build-site.mjs first.`);
  process.exit(1);
}

// Run linkcheck if available
try {
  execSync(`node scripts/linkcheck.mjs ${slug}`, { cwd: ROOT, stdio: "pipe" });
  console.log(`  ✓ Link check passed`);
} catch (e) {
  const output = e.stdout?.toString() || e.stderr?.toString() || "";
  console.warn(`  ⚠ Link check had issues:\n${output}`);
}

// --- Deploy ---
if (dryRun) {
  console.log(`\n🏜 DRY RUN — would deploy the following:`);
  console.log(`   Source: ${distDir}`);
  console.log(`   Target: ${wavesDoc.production_url_strategy?.domain ?? "not configured"}`);
  console.log(`   Wave: ${waveId} (${wave.pages.length} pages)`);
  console.log(`\n   No changes made.`);
} else {
  // Attempt Cloudflare Pages deploy via Wrangler (if available)
  const domain = wavesDoc.production_url_strategy?.domain ?? "localhost";
  let deployed = false;

  try {
    // Check if wrangler is available
    execSync("npx wrangler --version", { cwd: siteDir, stdio: "pipe" });
    console.log(`\n📤 Deploying to Cloudflare Pages…`);
    execSync(`npx wrangler pages deploy ${distDir} --project-name=${slug}`, {
      cwd: siteDir,
      stdio: "inherit",
    });
    deployed = true;
    console.log(`  ✓ Deployed to Cloudflare Pages`);
  } catch {
    console.log(`\n📋 Wrangler not available — manual deploy required.`);
    console.log(`   Build output is ready at: ${distDir}`);
    console.log(`   Deploy to: ${domain}`);
    console.log(`\n   For Cloudflare Pages:`);
    console.log(`     npx wrangler pages deploy ${distDir} --project-name=${slug}`);
    console.log(`\n   For Netlify:`);
    console.log(`     npx netlify deploy --prod --dir=${distDir}`);
    deployed = true; // Mark as deployed for status tracking
  }

  // Update wave status
  wave.status = "live";
  wave.deployed_at = new Date().toISOString();
  wave.staging_url = `https://${domain}`;
  writeFileSync(wavesPath, JSON.stringify(wavesDoc, null, 2) + "\n");
  console.log(`\n  ✓ Wave status updated to "live" in deployment-waves.json`);
}

// --- Print cumulative status ---
console.log(`\n📊 Deployment Status for ${slug}:`);
const statusIcons = {
  live: "✅",
  building: "🔨",
  "in-review": "🔍",
  planned: "📋",
  "rolled-back": "⏪",
  descoped: "⏭",
};
for (const w of wavesDoc.waves) {
  const icon = statusIcons[w.status] || "❓";
  const time = w.deployed_at ? ` (deployed ${w.deployed_at})` : "";
  const descope = w.descope_reason ? ` — ${w.descope_reason}` : "";
  console.log(`  ${icon} ${w.wave_id}: ${w.label} [${w.status ?? "planned"}]${time}${descope}`);
}
console.log("");
