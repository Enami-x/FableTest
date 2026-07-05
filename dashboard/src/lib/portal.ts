import "server-only";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { randomBytes } from "node:crypto";
// @ts-expect-error - plain Node ESM, no types
import { clientDir } from "../../../scripts/lib/client-paths.mjs";
import { listClientSlugs } from "./pipeline";

// Per-client public access token. No login system — a client reaches their
// questionnaire / brief-approval pages via an unguessable link. The token is
// persisted in clients/<slug>/portal.json so it's stable and lives in the same
// file workspace as everything else (no database).
interface Portal {
  client_slug: string;
  token: string;
  created_at: string;
}

function portalPath(slug: string) {
  return join(clientDir(slug), "portal.json");
}

export function ensureToken(slug: string): string {
  const p = portalPath(slug);
  if (existsSync(p)) {
    try {
      return (JSON.parse(readFileSync(p, "utf8")) as Portal).token;
    } catch {
      /* fall through and regenerate */
    }
  }
  const token = randomBytes(18).toString("base64url");
  const data: Portal = { client_slug: slug, token, created_at: new Date().toISOString() };
  writeFileSync(p, JSON.stringify(data, null, 2) + "\n");
  return token;
}

// Resolve a public token back to its client slug (scans the workspace). Returns
// null for unknown tokens so portal routes can 404 cleanly.
export function resolveToken(token: string): string | null {
  if (!token || !/^[A-Za-z0-9_-]+$/.test(token)) return null;
  for (const slug of listClientSlugs()) {
    const p = portalPath(slug);
    if (!existsSync(p)) continue;
    try {
      const data = JSON.parse(readFileSync(p, "utf8")) as Portal;
      if (data.token === token) return slug;
    } catch {
      /* ignore malformed */
    }
  }
  return null;
}

export interface OnboardingAnswers {
  client_slug: string;
  submitted_at: string;
  answers: { id: string; question: string; answer: string }[];
}

export function readAnswers(slug: string): OnboardingAnswers | null {
  const p = join(clientDir(slug), "artifacts", "onboarding-answers.json");
  if (!existsSync(p)) return null;
  try {
    return JSON.parse(readFileSync(p, "utf8"));
  } catch {
    return null;
  }
}
