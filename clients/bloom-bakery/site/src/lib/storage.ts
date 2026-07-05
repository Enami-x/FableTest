// Simple file-based JSON storage for form submissions.
// Stores submissions in data/submissions/<type>.json (one file per form type).
// Each file is a JSON array of submission objects.
//
// This is NOT a production database — it's a lightweight local store so submissions
// aren't lost when the server restarts. For production, swap in a real DB or
// forward to a webhook/email service via env vars.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { join } from "node:path";

// Use process.cwd() which is the site root in Astro dev/build
const STORAGE_DIR = join(process.cwd(), "data", "submissions");

export interface Submission {
  id: string;
  timestamp: string;
  type: string;
  ip?: string;
  [key: string]: any;
}

function ensureDir(): void {
  if (!existsSync(STORAGE_DIR)) {
    mkdirSync(STORAGE_DIR, { recursive: true });
  }
}

function filePath(type: string): string {
  return join(STORAGE_DIR, `${type}.json`);
}

function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

/** Load all submissions of a given type */
export function loadSubmissions(type: string): Submission[] {
  const path = filePath(type);
  if (!existsSync(path)) return [];
  try {
    return JSON.parse(readFileSync(path, "utf8"));
  } catch {
    return [];
  }
}

/** Save a new submission and return it with a generated id */
export function saveSubmission(type: string, data: Record<string, any>): Submission {
  ensureDir();
  const submissions = loadSubmissions(type);
  const submission: Submission = {
    id: generateId(),
    timestamp: new Date().toISOString(),
    type,
    ...data,
  };
  submissions.push(submission);
  writeFileSync(filePath(type), JSON.stringify(submissions, null, 2) + "\n");
  return submission;
}

/** Get count of submissions */
export function countSubmissions(type: string): number {
  return loadSubmissions(type).length;
}

/** Get storage directory path (for display) */
export function getStorageDir(): string {
  return STORAGE_DIR;
}
