#!/usr/bin/env node
// Generate a structured feedback form for a deployed wave's pages.
// The output is a markdown checklist at docs/feedback-wave-{n}.md that a human
// fills in — either directly or during a review call. A companion script
// (apply-feedback.mjs) then reads the filled form and applies changes.
//
// Usage:
//   node scripts/collect-feedback.mjs <slug> --wave <n>
//   node scripts/collect-feedback.mjs <slug>              # generates for ALL pending waves
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { artifactPath, paths } from "./lib/client-paths.mjs";

const slug = process.argv[2];
const waveFlag = process.argv.indexOf("--wave");
const waveNum = waveFlag !== -1 ? process.argv[waveFlag + 1] : null;

if (!slug) {
  console.error("Usage: node scripts/collect-feedback.mjs <slug> [--wave <n>]");
  process.exit(1);
}

// --- Load data ---
const briefPath = artifactPath(slug, "06-build-brief.json");
const wavesPath = artifactPath(slug, "06-deployment-waves.json");
if (!existsSync(briefPath)) {
  console.error(`✗ Missing ${briefPath}`);
  process.exit(1);
}
const brief = JSON.parse(readFileSync(briefPath, "utf8"));
const clientName = brief.client_name ?? brief.client_slug;

let wavesDoc = null;
let targetWaves = [];

if (existsSync(wavesPath)) {
  wavesDoc = JSON.parse(readFileSync(wavesPath, "utf8"));
  if (waveNum) {
    const waveId = `wave-${waveNum}`;
    const wave = wavesDoc.waves.find((w) => w.wave_id === waveId);
    if (!wave) {
      console.error(`✗ Wave "${waveId}" not found.`);
      process.exit(1);
    }
    targetWaves = [wave];
  } else {
    // Generate for all live waves that don't already have feedback
    targetWaves = wavesDoc.waves.filter((w) => w.status === "live");
  }
} else {
  // No waves file — generate feedback for the whole site
  targetWaves = [{ wave_id: "wave-all", label: "Full site", pages: brief.copy.pages.map((p) => p.slug) }];
}

const docsDir = paths(slug).docs;
mkdirSync(docsDir, { recursive: true });

for (const wave of targetWaves) {
  const wavePages = brief.copy.pages.filter((p) => wave.pages.includes(p.slug));
  const timestamp = new Date().toISOString().split("T")[0];

  let md = `# Wave ${wave.wave_id.replace("wave-", "")} Feedback — ${clientName}\n\n`;
  md += `> Generated: ${timestamp} | Wave: "${wave.label}"\n`;
  md += `> Fill in this checklist and save. Then run:\n`;
  md += `>   node scripts/apply-feedback.mjs ${slug} --wave ${wave.wave_id.replace("wave-", "")}\n\n`;
  md += `---\n\n`;

  // Per-page feedback
  md += `## Pages\n\n`;
  for (const page of wavePages) {
    md += `### ${page.title} (\`${page.slug}\`)\n\n`;
    md += `- [ ] Looks good as-is\n`;
    md += `- [ ] Needs changes (describe below)\n\n`;
    md += `**Changes needed:**\n\n`;
    md += `> (describe any copy, layout, or design changes here)\n\n`;

    // Per-block feedback
    if (page.blocks && page.blocks.length > 0) {
      md += `**Block-level feedback:**\n\n`;
      for (const block of page.blocks) {
        const label = block.heading || block.block_type;
        md += `- [ ] ${block.block_type}: "${label}" — OK\n`;
      }
      md += `\n`;
    }
  }

  // Design feedback
  md += `---\n\n## Design\n\n`;
  md += `- [ ] Colors match brand expectations\n`;
  md += `- [ ] Typography is readable and appropriate\n`;
  md += `- [ ] Mobile layout works well\n`;
  md += `- [ ] Desktop layout works well\n`;
  md += `- [ ] Animations/transitions feel right\n\n`;
  md += `**Design changes needed:**\n\n`;
  md += `> (describe any color, font, spacing, or layout changes)\n\n`;

  // Content feedback
  md += `---\n\n## Content\n\n`;
  md += `- [ ] Headlines are accurate and compelling\n`;
  md += `- [ ] Body copy is correct and reads well\n`;
  md += `- [ ] CTAs are clear and action-oriented\n`;
  md += `- [ ] Testimonials/reviews are accurate\n`;
  md += `- [ ] Pricing information is correct\n\n`;
  md += `**Content changes needed:**\n\n`;
  md += `> (list specific text changes: "On the About page, change X to Y")\n\n`;

  // Functionality feedback
  md += `---\n\n## Functionality\n\n`;
  md += `- [ ] Contact form works correctly\n`;
  md += `- [ ] Navigation is intuitive on desktop\n`;
  md += `- [ ] Navigation is intuitive on mobile\n`;
  md += `- [ ] All links work (no broken links)\n`;
  md += `- [ ] Booking/purchase flow works (if applicable)\n\n`;
  md += `**Functionality issues:**\n\n`;
  md += `> (describe any broken or confusing functionality)\n\n`;

  // Overall verdict
  md += `---\n\n## Overall Verdict\n\n`;
  md += `- [ ] **APPROVED** — ready to keep live / proceed to next wave\n`;
  md += `- [ ] **NEEDS CHANGES** — apply changes, rebuild, then re-review\n`;
  md += `- [ ] **STOP DEPLOYMENT** — halt all further deployment until issues are resolved\n\n`;
  md += `**Additional notes:**\n\n`;
  md += `> (any other feedback, concerns, or priorities)\n`;

  const feedbackPath = join(docsDir, `feedback-${wave.wave_id}.md`);
  writeFileSync(feedbackPath, md);
  console.log(`✓ Feedback form generated: docs/feedback-${wave.wave_id}.md`);
}

console.log(`\nFill in the feedback form(s), then run:`);
if (waveNum) {
  console.log(`  node scripts/apply-feedback.mjs ${slug} --wave ${waveNum}`);
} else {
  console.log(`  node scripts/apply-feedback.mjs ${slug} --wave <n>`);
}
