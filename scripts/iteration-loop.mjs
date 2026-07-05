#!/usr/bin/env node
// Human-in-the-loop iteration cycle. This is the interactive orchestrator that
// combines deploy → feedback → fix → rebuild → re-approve → re-deploy into a
// repeatable loop controlled by human decisions.
//
// Usage:
//   node scripts/iteration-loop.mjs <slug>
//
// The cycle:
//   1. Show current deployment status.
//   2. Ask what the human wants to do:
//      (a) Review feedback and apply changes
//      (b) Build and deploy next wave
//      (c) Rebuild a deployed wave with changes
//      (d) Collect feedback for a live wave
//      (e) Stop — do not deploy anything further
//   3. Execute the choice and loop back to step 1.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { execSync } from "node:child_process";
import { createInterface } from "node:readline";
import { artifactPath, paths, ROOT } from "./lib/client-paths.mjs";

const slug = process.argv[2];
if (!slug) {
  console.error("Usage: node scripts/iteration-loop.mjs <slug>");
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

function loadState() {
  const briefPath = artifactPath(slug, "06-build-brief.json");
  const wavesPath = artifactPath(slug, "06-deployment-waves.json");
  const brief = existsSync(briefPath) ? JSON.parse(readFileSync(briefPath, "utf8")) : null;
  const wavesDoc = existsSync(wavesPath) ? JSON.parse(readFileSync(wavesPath, "utf8")) : null;
  return { brief, wavesDoc, briefPath, wavesPath };
}

function printStatus(wavesDoc) {
  if (!wavesDoc) {
    console.log("  No deployment waves configured.");
    return;
  }
  console.log("");
  for (const w of wavesDoc.waves) {
    const icon = statusIcons[w.status] || "❓";
    const time = w.deployed_at ? ` (deployed ${w.deployed_at})` : "";
    const descope = w.descope_reason ? ` — ${w.descope_reason}` : "";
    console.log(`  ${icon} ${w.wave_id}: ${w.label} [${w.status ?? "planned"}]${time}${descope}`);
  }
  console.log("");
}

function header(state) {
  const { brief, wavesDoc } = state;
  console.log("\n═══════════════════════════════════════════════════════");
  console.log("  🔄 PyroSynergy Iteration Loop");
  console.log(`  Client: ${brief?.client_name ?? slug}`);
  if (wavesDoc) {
    const live = wavesDoc.waves.filter((w) => w.status === "live").length;
    const total = wavesDoc.waves.length;
    console.log(`  Waves: ${live}/${total} live`);
  }
  console.log("═══════════════════════════════════════════════════════");
  printStatus(wavesDoc);
}

async function main() {
  let running = true;

  while (running) {
    const state = loadState();
    header(state);

    const { wavesDoc } = state;
    const liveWaves = wavesDoc?.waves.filter((w) => w.status === "live") ?? [];
    const pendingWaves = wavesDoc?.waves.filter(
      (w) => w.status !== "live" && w.status !== "descoped",
    ) ?? [];
    const hasPending = pendingWaves.length > 0;

    console.log("  What would you like to do?\n");
    console.log("    (a)  Review feedback and apply changes");
    if (hasPending) {
      console.log("    (b)  Build and deploy next wave");
    }
    if (liveWaves.length > 0) {
      console.log("    (c)  Rebuild a deployed wave with changes");
      console.log("    (d)  Collect feedback for a live wave");
    }
    console.log("    (e)  Stop — do not deploy anything further");
    console.log("");

    const choice = (await ask("  Choose [a/b/c/d/e]: ")).trim().toLowerCase();

    switch (choice) {
      case "a": {
        // Apply feedback
        const waveNum = await ask("  Which wave number? ");
        const feedbackPath = join(paths(slug).docs, `feedback-wave-${waveNum.trim()}.md`);
        if (!existsSync(feedbackPath)) {
          console.log(`\n  ⚠ No feedback file found for wave-${waveNum.trim()}.`);
          console.log(`  Generate one first with: node scripts/collect-feedback.mjs ${slug} --wave ${waveNum.trim()}`);
          break;
        }
        try {
          execSync(
            `node scripts/apply-feedback.mjs ${slug} --wave ${waveNum.trim()}`,
            { cwd: ROOT, stdio: "inherit" },
          );
        } catch {
          console.error("  ✗ Failed to apply feedback.");
        }
        break;
      }

      case "b": {
        if (!hasPending) {
          console.log("  No pending waves to deploy.");
          break;
        }
        // Deploy next wave via the pipeline
        const nextWave = pendingWaves[0];
        console.log(`\n  Deploying next wave: ${nextWave.wave_id} "${nextWave.label}"\n`);

        // Check checkpoint
        const cpPath = join(
          paths(slug).checkpoints,
          `checkpoint-C-${nextWave.wave_id}.json`,
        );
        if (!existsSync(cpPath)) {
          console.log(`  ✋ Checkpoint C not yet approved for ${nextWave.wave_id}.`);
          console.log(`  Preview: node scripts/build-site.mjs ${slug} --preview`);
          console.log(`  Approve: node scripts/checkpoint-approve.mjs ${slug} C:${nextWave.wave_id} "<name>" "[notes]"\n`);

          const proceed = await ask("  Have you approved? (y/n): ");
          if (proceed.trim().toLowerCase() !== "y") break;

          // Re-check
          if (!existsSync(cpPath)) {
            console.log("  ✗ Still not approved. Please approve first.");
            break;
          }
        }

        try {
          execSync(
            `node scripts/deploy-wave.mjs ${slug} ${nextWave.wave_id}`,
            { cwd: ROOT, stdio: "inherit" },
          );
        } catch {
          console.error("  ✗ Deploy failed.");
        }
        break;
      }

      case "c": {
        if (liveWaves.length === 0) {
          console.log("  No live waves to rebuild.");
          break;
        }
        console.log("\n  Live waves:");
        liveWaves.forEach((w) => console.log(`    ${w.wave_id}: ${w.label}`));
        const waveNum = await ask("  Which wave number to rebuild? ");
        const waveId = `wave-${waveNum.trim()}`;
        const wave = liveWaves.find((w) => w.wave_id === waveId);

        if (!wave) {
          console.log(`  ✗ ${waveId} is not a live wave.`);
          break;
        }

        console.log(`\n  Rebuilding ${waveId}…`);

        // Mark wave for rebuild
        wave.status = "building";
        const updatedWavesDoc = JSON.parse(readFileSync(state.wavesPath, "utf8"));
        const updWave = updatedWavesDoc.waves.find((w) => w.wave_id === waveId);
        if (updWave) updWave.status = "building";
        writeFileSync(state.wavesPath, JSON.stringify(updatedWavesDoc, null, 2) + "\n");

        // Rebuild
        try {
          execSync(`node scripts/build-site.mjs ${slug} --skip-install`, {
            cwd: ROOT,
            stdio: "inherit",
          });
          console.log("\n  ✓ Rebuild complete.");
          console.log(`  Now re-approve: node scripts/checkpoint-approve.mjs ${slug} C:${waveId} "<name>" "rebuilt with changes"`);
          console.log(`  Then re-deploy: node scripts/deploy-wave.mjs ${slug} ${waveId}`);
        } catch {
          console.error("  ✗ Rebuild failed.");
          // Reset status
          const resetDoc = JSON.parse(readFileSync(state.wavesPath, "utf8"));
          const resetWave = resetDoc.waves.find((w) => w.wave_id === waveId);
          if (resetWave) resetWave.status = "live";
          writeFileSync(state.wavesPath, JSON.stringify(resetDoc, null, 2) + "\n");
        }
        break;
      }

      case "d": {
        if (liveWaves.length === 0) {
          console.log("  No live waves to collect feedback for.");
          break;
        }
        console.log("\n  Live waves:");
        liveWaves.forEach((w) => console.log(`    ${w.wave_id}: ${w.label}`));
        const waveNum = await ask("  Collect feedback for which wave number? ");
        try {
          execSync(
            `node scripts/collect-feedback.mjs ${slug} --wave ${waveNum.trim()}`,
            { cwd: ROOT, stdio: "inherit" },
          );
          console.log(`\n  Fill in docs/feedback-wave-${waveNum.trim()}.md, then choose option (a) to apply.`);
        } catch {
          console.error("  ✗ Failed to generate feedback form.");
        }
        break;
      }

      case "e": {
        console.log("\n  ⏸ Iteration loop stopped.");
        console.log(`  Current state preserved. Resume with: node scripts/iteration-loop.mjs ${slug}`);
        printStatus(wavesDoc);
        running = false;
        break;
      }

      default:
        console.log("  Invalid choice. Please enter a, b, c, d, or e.");
    }

    if (running) {
      const cont = await ask("\n  Press ENTER to continue (or type 'quit' to exit): ");
      if (cont.trim().toLowerCase() === "quit") {
        running = false;
      }
    }
  }

  rl.close();
  console.log("\n  👋 Goodbye.\n");
}

main().catch((err) => {
  console.error("✗ Iteration loop error:", err);
  rl.close();
  process.exit(1);
});
