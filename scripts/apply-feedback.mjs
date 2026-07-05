#!/usr/bin/env node
// Read a filled-in feedback form (docs/feedback-wave-{n}.md) and apply changes
// to the build brief. Handles two kinds of changes:
//   1. Simple copy changes (text swaps) — auto-applied to build-brief.json.
//   2. Design/structural changes — flagged for manual implementation.
//
// After applying, triggers a rebuild of affected pages.
//
// Usage:
//   node scripts/apply-feedback.mjs <slug> --wave <n>
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { execSync } from "node:child_process";
import { artifactPath, paths, ROOT } from "./lib/client-paths.mjs";

const slug = process.argv[2];
const waveFlag = process.argv.indexOf("--wave");
const waveNum = waveFlag !== -1 ? process.argv[waveFlag + 1] : null;

if (!slug || !waveNum) {
  console.error("Usage: node scripts/apply-feedback.mjs <slug> --wave <n>");
  process.exit(1);
}

const waveId = `wave-${waveNum}`;
const feedbackPath = join(paths(slug).docs, `feedback-${waveId}.md`);

if (!existsSync(feedbackPath)) {
  console.error(`✗ Feedback file not found: ${feedbackPath}`);
  console.error(`  Generate one first: node scripts/collect-feedback.mjs ${slug} --wave ${waveNum}`);
  process.exit(1);
}

const briefPath = artifactPath(slug, "06-build-brief.json");
if (!existsSync(briefPath)) {
  console.error(`✗ Missing build brief: ${briefPath}`);
  process.exit(1);
}

const feedback = readFileSync(feedbackPath, "utf8");
const brief = JSON.parse(readFileSync(briefPath, "utf8"));

// --- Parse the feedback ---
console.log(`\n📋 Parsing feedback for ${waveId}…\n`);

// Check overall verdict
const isApproved = /\[x\]\s*\*\*APPROVED\*\*/i.test(feedback);
const needsChanges = /\[x\]\s*\*\*NEEDS CHANGES\*\*/i.test(feedback);
const stopDeployment = /\[x\]\s*\*\*STOP DEPLOYMENT\*\*/i.test(feedback);

if (stopDeployment) {
  console.log("  🛑 STOP DEPLOYMENT requested.");
  console.log("  The deployment pipeline will not proceed until issues are resolved.");
  console.log("  Review the feedback and make changes manually, then re-run.");
  process.exit(0);
}

if (isApproved) {
  console.log("  ✅ Wave approved! No changes needed.");
  console.log("  Proceed to the next wave or run the iteration loop.");
  process.exit(0);
}

if (!needsChanges) {
  console.log("  ⚠ No verdict checked in the feedback form.");
  console.log("  Please check one of: APPROVED, NEEDS CHANGES, or STOP DEPLOYMENT.");
  process.exit(1);
}

// --- Extract content change requests ---
console.log("  🔍 Looking for content changes…\n");

// Parse blockquote content after "Content changes needed:"
const contentSection = feedback.match(
  /## Content[\s\S]*?Content changes needed:\*\*\s*\n>\s*([\s\S]*?)(?=\n---|\n## |$)/i,
);
const contentChanges = contentSection?.[1]?.trim();

// Parse blockquote content after "Design changes needed:"
const designSection = feedback.match(
  /## Design[\s\S]*?Design changes needed:\*\*\s*\n>\s*([\s\S]*?)(?=\n---|\n## |$)/i,
);
const designChanges = designSection?.[1]?.trim();

// Parse blockquote content after "Functionality issues:"
const funcSection = feedback.match(
  /## Functionality[\s\S]*?Functionality issues:\*\*\s*\n>\s*([\s\S]*?)(?=\n---|\n## |$)/i,
);
const funcIssues = funcSection?.[1]?.trim();

// Parse per-page changes
const pageChangePattern = /### (.+?) \(`(.+?)`\)[\s\S]*?Changes needed:\*\*\s*\n>\s*([\s\S]*?)(?=\n###|\n---|\n## |$)/gi;
let match;
const pageChanges = [];
while ((match = pageChangePattern.exec(feedback)) !== null) {
  const [, title, pageSlug, changes] = match;
  const trimmed = changes.trim();
  if (trimmed && trimmed !== "(describe any copy, layout, or design changes here)") {
    pageChanges.push({ title, slug: pageSlug, changes: trimmed });
  }
}

// --- Apply simple text changes ---
let changesMade = 0;

// Parse "change X to Y" patterns from content changes
if (contentChanges && contentChanges !== "(list specific text changes: \"On the About page, change X to Y\")") {
  // Look for patterns like: change "X" to "Y" or replace "X" with "Y"
  const swapPattern = /(?:change|replace)\s+["'](.+?)["']\s+(?:to|with)\s+["'](.+?)["']/gi;
  let swapMatch;
  while ((swapMatch = swapPattern.exec(contentChanges)) !== null) {
    const [, oldText, newText] = swapMatch;
    let applied = false;

    // Search through all pages and blocks for the text
    for (const page of brief.copy.pages) {
      for (const block of page.blocks) {
        for (const field of ["heading", "subhead", "body", "submit_label"]) {
          if (block[field] && block[field].includes(oldText)) {
            block[field] = block[field].replace(oldText, newText);
            console.log(`  ✓ Changed "${oldText}" → "${newText}" in ${page.slug} > ${block.block_type}.${field}`);
            applied = true;
            changesMade++;
          }
        }
        // Check items arrays (stats, feature-grid, testimonials, etc.)
        if (block.items) {
          for (const item of block.items) {
            for (const field of ["heading", "body", "name", "role", "value", "label", "quote", "attribution", "q", "a", "price"]) {
              if (item[field] && typeof item[field] === "string" && item[field].includes(oldText)) {
                item[field] = item[field].replace(oldText, newText);
                console.log(`  ✓ Changed "${oldText}" → "${newText}" in ${page.slug} > ${block.block_type}.items.${field}`);
                applied = true;
                changesMade++;
              }
            }
          }
        }
        // Check CTA labels
        if (block.cta?.label?.includes(oldText)) {
          block.cta.label = block.cta.label.replace(oldText, newText);
          console.log(`  ✓ Changed CTA "${oldText}" → "${newText}" in ${page.slug} > ${block.block_type}`);
          applied = true;
          changesMade++;
        }
      }
      // Check SEO fields
      if (page.seo) {
        for (const field of ["title", "description"]) {
          if (page.seo[field]?.includes(oldText)) {
            page.seo[field] = page.seo[field].replace(oldText, newText);
            console.log(`  ✓ Changed SEO ${field} "${oldText}" → "${newText}" in ${page.slug}`);
            applied = true;
            changesMade++;
          }
        }
      }
    }

    if (!applied) {
      console.log(`  ⚠ Could not find "${oldText}" in any block — manual change needed.`);
    }
  }
}

// --- Report results ---
console.log(`\n📊 Feedback Processing Summary:`);
console.log(`   Auto-applied changes: ${changesMade}`);

if (pageChanges.length) {
  console.log(`\n   📝 Per-page changes (manual review needed):`);
  for (const pc of pageChanges) {
    console.log(`     ${pc.slug}: ${pc.changes.slice(0, 80)}${pc.changes.length > 80 ? "…" : ""}`);
  }
}

if (designChanges && designChanges !== "(describe any color, font, spacing, or layout changes)") {
  console.log(`\n   🎨 Design changes (manual implementation needed):`);
  console.log(`     ${designChanges.slice(0, 120)}${designChanges.length > 120 ? "…" : ""}`);
}

if (funcIssues && funcIssues !== "(describe any broken or confusing functionality)") {
  console.log(`\n   ⚙️  Functionality issues (manual fix needed):`);
  console.log(`     ${funcIssues.slice(0, 120)}${funcIssues.length > 120 ? "…" : ""}`);
}

// --- Save updated brief ---
if (changesMade > 0) {
  brief.generated_at = new Date().toISOString();
  writeFileSync(briefPath, JSON.stringify(brief, null, 2) + "\n");
  console.log(`\n  ✓ Updated build brief saved (${changesMade} changes applied).`);
  console.log(`\n  ⚠ Checkpoint B is now STALE — the build brief has changed.`);
  console.log(`  Re-approve: node scripts/checkpoint-approve.mjs ${slug} B "<name>" "post-feedback update"`);

  // Trigger rebuild
  console.log(`\n🔨 Rebuilding site with updated brief…`);
  try {
    execSync(`node scripts/build-site.mjs ${slug} --skip-install`, { cwd: ROOT, stdio: "inherit" });
    console.log(`\n  ✓ Rebuild complete.`);
  } catch {
    console.error(`  ✗ Rebuild failed. Fix errors and rebuild manually.`);
  }
} else {
  console.log(`\n  No auto-applicable changes found.`);
  console.log(`  Implement the flagged changes manually, then rebuild:`);
  console.log(`    node scripts/build-site.mjs ${slug} --skip-install`);
}
