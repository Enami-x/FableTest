// Loads the versioned 🔒 vocabularies (scope tiers, block types, design tokens).
// Single source of truth: decisions/vocab.json. Everything downstream reads from here.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const VOCAB_PATH = join(__dirname, "..", "..", "decisions", "vocab.json");

export const vocab = JSON.parse(readFileSync(VOCAB_PATH, "utf8"));

export function enumFor(name) {
  if (name === "scopeTiers") return vocab.scopeTiers.enum;
  if (name === "blockTypes") return vocab.blockTypes.enum;
  throw new Error(`No vocab enum named "${name}"`);
}

// The current version each artifact should stamp into its vocabVersions field.
export const currentVersions = {
  scopeTiers: vocab.scopeTiers.version,
  blockTypes: vocab.blockTypes.version,
  designTokens: vocab.designTokens.version,
};
