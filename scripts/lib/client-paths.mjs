// Per-client workspace layout. Everything a stage reads or writes lives under
// clients/<slug>/. The pipeline tool has no database — the folder IS the state.
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const __dirname = dirname(fileURLToPath(import.meta.url));
export const ROOT = join(__dirname, "..", "..");
export const CLIENTS_DIR = join(ROOT, "clients");

// Ordered artifacts: which stage produces them and which schema validates them.
export const ARTIFACTS = [
  { stage: 1, file: "01-footprint-report.json", schema: "footprint-report" },
  { stage: 2, file: "02-questionnaire.json", schema: "questionnaire" },
  { stage: 2, file: "02-client-profile.json", schema: "client-profile" },
  { stage: 3, file: "03-competitive-research.json", schema: "competitive-research" },
  { stage: 4, file: "04-direction-inputs.json", schema: "direction-inputs" },
  { stage: 5, file: "05-selected-direction.json", schema: "selected-direction" },
  { stage: 6, file: "06-copy-deck.json", schema: "copy-deck" },
  { stage: 6, file: "06-build-brief.json", schema: "build-brief" },
  { stage: 6, file: "06-deployment-waves.json", schema: "deployment-waves" },
  { stage: 7, file: "07-build-manifest.json", schema: "build-manifest" },
  { stage: 8, file: "08-predeploy-review.json", schema: "predeploy-review" },
  { stage: 9, file: "09-qa-report.json", schema: "qa-report" },
];

export function clientDir(slug) {
  return join(CLIENTS_DIR, slug);
}

export function paths(slug) {
  const dir = clientDir(slug);
  return {
    dir,
    artifacts: join(dir, "artifacts"),
    moodboards: join(dir, "artifacts", "moodboards"),
    checkpoints: join(dir, "checkpoints"),
    site: join(dir, "site"),
    docs: join(dir, "docs"),
    docsFragments: join(dir, "docs", "fragments"),
    env: join(dir, ".env"),
    manual: join(dir, "manual-inputs"),
  };
}

export function artifactPath(slug, file) {
  return join(paths(slug).artifacts, file);
}
