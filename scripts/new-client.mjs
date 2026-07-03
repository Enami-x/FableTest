#!/usr/bin/env node
// Scaffold a per-client workspace. Usage:
//   node scripts/new-client.mjs <slug> "<Business Name>" [domain]
import { mkdirSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { paths, clientDir } from "./lib/client-paths.mjs";

const [slug, name, domain = ""] = process.argv.slice(2);
if (!slug || !name) {
  console.error('Usage: node scripts/new-client.mjs <slug> "<Business Name>" [domain]');
  process.exit(1);
}
if (!/^[a-z0-9-]+$/.test(slug)) {
  console.error(`Slug "${slug}" must be lowercase letters, digits, and hyphens only.`);
  process.exit(1);
}
if (existsSync(clientDir(slug))) {
  console.error(`Client "${slug}" already exists at ${clientDir(slug)}`);
  process.exit(1);
}

const p = paths(slug);
for (const dir of [p.dir, p.artifacts, p.moodboards, p.checkpoints, p.site, p.manual]) {
  mkdirSync(dir, { recursive: true });
}

writeFileSync(
  join(p.dir, "intake.json"),
  JSON.stringify(
    { client_slug: slug, name, domain: domain || null, socials: [], notes: "", created_at: new Date().toISOString() },
    null,
    2
  ) + "\n"
);

writeFileSync(
  p.env,
  [
    "# Per-client secrets (git-ignored, kept out of AI context except the stage that needs them).",
    "# Only a Claude API key is required for the reasoning stages; third-party keys are per-service.",
    "# ANTHROPIC_API_KEY=      # from console.anthropic.com — covers all AI-reasoning stages",
    "# SERPAPI_KEY=            # Stage 1/3 search (free tier = prototyping only)",
    "# UNSPLASH_ACCESS_KEY=    # Stage 5 imagery",
    "# CALCOM_API_KEY=         # Stage 7, T3 booking",
    "# STRIPE_SECRET_KEY=      # Stage 7, T3 e-commerce",
    "",
  ].join("\n")
);

writeFileSync(
  join(p.dir, "README.md"),
  `# ${name} — client workspace\n\nSlug: \`${slug}\`  ·  Domain: ${domain || "(none)"}\n\n` +
    "Run stages in order (see `/skills`), validate after each:\n\n" +
    "```\nnode scripts/validate-artifact.mjs " + slug + "\nnode scripts/pipeline-status.mjs " + slug + "\n```\n"
);

console.log(`Created client workspace: ${p.dir}`);
console.log("  artifacts/  moodboards/  checkpoints/  site/  manual-inputs/  .env  intake.json");
