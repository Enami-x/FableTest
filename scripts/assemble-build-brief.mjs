#!/usr/bin/env node
// Stage 6 helper: assemble 06-build-brief.json from the selected direction, the
// copy deck, and the scope tier — the single input contract for Stage 7. Keeps the
// brief mechanically in sync with its sources. Usage:
//   node scripts/assemble-build-brief.mjs <slug>
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { artifactPath, clientDir } from "./lib/client-paths.mjs";
import { validate } from "./lib/schema-validate.mjs";
import { currentVersions } from "./lib/vocab.mjs";

const slug = process.argv[2];
if (!slug) { console.error("Usage: node scripts/assemble-build-brief.mjs <slug>"); process.exit(1); }

const read = (f) => JSON.parse(readFileSync(artifactPath(slug, f), "utf8"));
const direction = read("04-direction-inputs.json");
const selected = read("05-selected-direction.json");
const copy = read("06-copy-deck.json");

// Display name for headers/footers/titles: prefer intake.json's name, else titleize
// the slug ("bloom-bakery" → "Bloom Bakery").
const intakePath = join(clientDir(slug), "intake.json");
const titleize = (s) => s.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
const clientName = existsSync(intakePath)
  ? (JSON.parse(readFileSync(intakePath, "utf8")).name || titleize(slug))
  : titleize(slug);

const brief = {
  client_slug: slug,
  client_name: clientName,
  stage: 6,
  generated_at: new Date().toISOString(),
  generated_by: "claude-code",
  vocabVersions: {
    scopeTiers: currentVersions.scopeTiers,
    blockTypes: currentVersions.blockTypes,
    designTokens: currentVersions.designTokens,
  },
  scope_tier: direction.scope_tier,
  design: {
    tokens: selected.tokens,
    imagery_direction: selected.imagery_direction,
  },
  copy: {
    pages: copy.pages,
    voice_notes: copy.voice_notes,
    legal_pages: copy.legal_pages,
  },
};

// Guard: contact-form requires a backend tier (T2+). Catch it here, not in Stage 7.
const hasContactForm = copy.pages.some((p) => p.blocks.some((b) => b.block_type === "contact-form"));
if (hasContactForm && brief.scope_tier === "T1") {
  console.error("✗ contact-form block present but scope_tier is T1 (no backend). Bump tier or remove the form.");
  process.exit(1);
}

const out = artifactPath(slug, "06-build-brief.json");
writeFileSync(out, JSON.stringify(brief, null, 2) + "\n");

const { valid, errors } = validate(brief, "build-brief");
if (!valid) { console.error("✗ Assembled brief failed schema:"); errors.forEach((e) => console.error(`    ${e}`)); process.exit(1); }
console.log(`✓ Assembled 06-build-brief.json (tier ${brief.scope_tier}, ${brief.copy.pages.length} pages)`);
