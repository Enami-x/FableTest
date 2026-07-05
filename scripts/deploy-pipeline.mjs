#!/usr/bin/env node
// Orchestrated staged deployment pipeline. Walks through each wave in
// deployment-waves.json with mandatory human approval gates at each step.
//
// Usage:
//   node scripts/deploy-pipeline.mjs <slug>
//
// The pipeline:
//   1. Builds the site (if not already built).
//   2. For each wave (in order):
//      a. Shows the wave's pages and launches a preview.
//      b. PAUSES for human review and Checkpoint C approval.
//      c. Waits for human input: ENTER to deploy, 'stop' to halt, 'skip' to descope.
//      d. Deploys the wave and runs post-deploy QA.
//   3. After all waves: runs full-site QA and prints handoff summary.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { execSync, spawn } from "node:child_process";
import { createInterface } from "node:readline";
import { artifactPath, paths, ROOT } from "./lib/client-paths.mjs";

const slug = process.argv[2];
if (!slug) {
  console.error("Usage: node scripts/deploy-pipeline.mjs <slug>");
  process.exit(1);
}

// --- Load deployment waves ---
const wavesPath = artifactPath(slug, "06-deployment-waves.json");
if (!existsSync(wavesPath)) {
  console.error(`✗ Missing ${wavesPath}`);
  process.exit(1);
}

const rl = createInterface({ input: process.stdin, output: process.stdout });
function ask(prompt) {
  return new Promise((resolve) => rl.question(prompt, resolve));
}

const statusIcons = {
  live: "✅",
  building: "🔨",
  "in-review": "🔍",
  planned: "📋",
  "rolled-back": "⏪",
  descoped: "⏭",
};

function printStatus(wavesDoc) {
  console.log(`\n📊 Deployment Status for ${slug}:`);
  for (const w of wavesDoc.waves) {
    const icon = statusIcons[w.status] || "❓";
    const time = w.deployed_at ? ` (deployed ${w.deployed_at})` : "";
    const descope = w.descope_reason ? ` — ${w.descope_reason}` : "";
    console.log(`  ${icon} ${w.wave_id}: ${w.label} [${w.status ?? "planned"}]${time}${descope}`);
  }
  console.log("");
}

async function main() {
  const wavesDoc = JSON.parse(readFileSync(wavesPath, "utf8"));
  const siteDir = paths(slug).site;
  const brief = JSON.parse(readFileSync(artifactPath(slug, "06-build-brief.json"), "utf8"));

  console.log("═══════════════════════════════════════════════════════");
  console.log(`  🚀 PyroSynergy Staged Deployment Pipeline`);
  console.log(`  Client: ${brief.client_name ?? slug}`);
  console.log(`  Tier: ${brief.scope_tier}`);
  console.log(`  Waves: ${wavesDoc.waves.length}`);
  console.log("═══════════════════════════════════════════════════════");
  printStatus(wavesDoc);

  // --- Step 1: Ensure site is built ---
  const distDir = join(siteDir, "dist");
  if (!existsSync(distDir)) {
    console.log("🔨 No build output found. Building site first…\n");
    try {
      execSync(`node scripts/build-site.mjs ${slug}`, { cwd: ROOT, stdio: "inherit" });
    } catch {
      console.error("✗ Build failed. Fix build errors and re-run.");
      rl.close();
      process.exit(1);
    }
  } else {
    console.log("✓ Build output found at site/dist/\n");
  }

  // --- Step 2: Walk through each wave ---
  for (const wave of wavesDoc.waves) {
    // Skip already-deployed or descoped waves
    if (wave.status === "live") {
      console.log(`⏭ ${wave.wave_id}: "${wave.label}" — already live, skipping.\n`);
      continue;
    }
    if (wave.status === "descoped") {
      console.log(`⏭ ${wave.wave_id}: "${wave.label}" — descoped, skipping.\n`);
      continue;
    }

    // Check dependency
    if (wave.depends_on) {
      const dep = wavesDoc.waves.find((w) => w.wave_id === wave.depends_on);
      if (!dep || dep.status !== "live") {
        console.error(`✗ ${wave.wave_id} depends on "${wave.depends_on}" which is not yet live.`);
        console.error(`  Cannot proceed until dependency is deployed.\n`);
        break;
      }
    }

    // Mark as in-review
    wave.status = "in-review";
    writeFileSync(wavesPath, JSON.stringify(wavesDoc, null, 2) + "\n");

    console.log("───────────────────────────────────────────────────────");
    console.log(`  🔍 ${wave.wave_id}: "${wave.label}"`);
    console.log("───────────────────────────────────────────────────────");
    console.log(`  Pages in this wave:`);
    wave.pages.forEach((p) => console.log(`    • ${p}`));
    console.log(`  Components: ${wave.components.join(", ")}`);
    if (wave.integrations.length) console.log(`  Integrations: ${wave.integrations.join(", ")}`);
    console.log("");

    // Check if checkpoint C exists
    const cpPath = join(paths(slug).checkpoints, `checkpoint-C-${wave.wave_id}.json`);
    const cpExists = existsSync(cpPath);

    if (!cpExists) {
      console.log(`  ✋ CHECKPOINT C — ${wave.wave_id} needs approval.`);
      console.log("");
      console.log(`  To preview: node scripts/build-site.mjs ${slug} --preview`);
      console.log(`  To approve: node scripts/checkpoint-approve.mjs ${slug} C:${wave.wave_id} "<your-name>" "[notes]"`);
      console.log("");
    } else {
      const cp = JSON.parse(readFileSync(cpPath, "utf8"));
      console.log(`  ✓ Checkpoint C approved by ${cp.approver} at ${cp.decided_at}`);
      console.log("");
    }

    // --- PAUSE for human input ---
    const answer = await ask(
      `  What do you want to do?\n` +
        `    [ENTER]  → ${cpExists ? "Deploy this wave" : "I'll approve first, then deploy"}\n` +
        `    [stop]   → Halt the pipeline (resume later)\n` +
        `    [skip]   → Descope this wave (move to post-launch)\n` +
        `  > `,
    );

    const input = answer.trim().toLowerCase();

    if (input === "stop") {
      wave.status = "planned"; // reset from in-review
      writeFileSync(wavesPath, JSON.stringify(wavesDoc, null, 2) + "\n");
      console.log(`\n  ⏸ Pipeline paused at ${wave.wave_id}.`);
      console.log(`  Fix any issues and re-run: node scripts/deploy-pipeline.mjs ${slug}`);
      printStatus(wavesDoc);
      rl.close();
      process.exit(0);
    }

    if (input === "skip") {
      const reason = await ask("  Descope reason: ");
      wave.status = "descoped";
      wave.descope_reason = reason || "Descoped during deployment pipeline";
      wavesDoc.post_launch_enhancements = wavesDoc.post_launch_enhancements || [];
      wavesDoc.post_launch_enhancements.push(
        `${wave.wave_id} (${wave.label}): ${wave.pages.join(", ")}`,
      );
      writeFileSync(wavesPath, JSON.stringify(wavesDoc, null, 2) + "\n");
      console.log(`  ⏭ ${wave.wave_id} descoped. Moving to next wave.\n`);
      continue;
    }

    // ENTER pressed — try to deploy
    if (!cpExists) {
      // Re-check after they may have approved in another terminal
      if (!existsSync(cpPath)) {
        console.log(`\n  ⚠ Checkpoint C still not approved for ${wave.wave_id}.`);
        console.log(`  Please approve first, then re-run the pipeline.`);
        wave.status = "planned";
        writeFileSync(wavesPath, JSON.stringify(wavesDoc, null, 2) + "\n");
        rl.close();
        process.exit(1);
      }
    }

    // Deploy the wave
    console.log(`\n  📤 Deploying ${wave.wave_id}…`);
    try {
      execSync(`node scripts/deploy-wave.mjs ${slug} ${wave.wave_id}`, {
        cwd: ROOT,
        stdio: "inherit",
      });
    } catch {
      console.error(`\n  ✗ Deploy failed for ${wave.wave_id}. Pipeline halted.`);
      wave.status = "planned";
      writeFileSync(wavesPath, JSON.stringify(wavesDoc, null, 2) + "\n");
      rl.close();
      process.exit(1);
    }

    // Reload to get updated status
    const updated = JSON.parse(readFileSync(wavesPath, "utf8"));
    Object.assign(wavesDoc, updated);

    // Post-deploy QA
    console.log(`\n  🧪 Running post-deploy QA for ${wave.wave_id}…`);
    try {
      execSync(`node scripts/linkcheck.mjs ${slug}`, { cwd: ROOT, stdio: "pipe" });
      console.log(`  ✓ Post-deploy link check passed`);
    } catch {
      console.warn(`  ⚠ Post-deploy link check had issues (non-blocking)`);
    }

    printStatus(wavesDoc);
  }

  // --- Step 3: All waves processed ---
  const liveWaves = wavesDoc.waves.filter((w) => w.status === "live");
  const descopedWaves = wavesDoc.waves.filter((w) => w.status === "descoped");

  console.log("═══════════════════════════════════════════════════════");
  console.log("  📋 Deployment Summary");
  console.log("═══════════════════════════════════════════════════════");
  console.log(`  Live waves: ${liveWaves.length}/${wavesDoc.waves.length}`);
  if (descopedWaves.length) {
    console.log(`  Descoped: ${descopedWaves.map((w) => w.wave_id).join(", ")}`);
  }
  console.log(`  Domain: ${wavesDoc.production_url_strategy?.domain ?? "not configured"}`);
  console.log("");

  if (liveWaves.length === wavesDoc.waves.length - descopedWaves.length) {
    console.log("  🎉 All waves deployed! Run full-site QA:");
    console.log(`    node scripts/linkcheck.mjs ${slug}`);
    console.log("");
    console.log("  Then proceed to Stage 9 (Stress Test & Handoff).");
  } else {
    const remaining = wavesDoc.waves.filter((w) => w.status !== "live" && w.status !== "descoped");
    console.log(`  Remaining waves: ${remaining.map((w) => w.wave_id).join(", ")}`);
    console.log(`  Re-run: node scripts/deploy-pipeline.mjs ${slug}`);
  }

  printStatus(wavesDoc);
  rl.close();
}

main().catch((err) => {
  console.error("✗ Pipeline error:", err);
  rl.close();
  process.exit(1);
});
