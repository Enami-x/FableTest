// View stored submissions. GET /api/submissions returns all submissions
// grouped by type (contact, newsletter, booking).
// This is an admin-only endpoint — in production, add authentication.
export const prerender = false;

import type { APIRoute } from "astro";
import { loadSubmissions, getStorageDir } from "../../lib/storage";

export const GET: APIRoute = async ({ url }) => {
  const headers = {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
  };

  // Optional filter by type: /api/submissions?type=contact
  const typeFilter = url.searchParams.get("type");

  const types = typeFilter ? [typeFilter] : ["contact", "newsletter", "booking"];
  const result: Record<string, any> = {
    storage_dir: getStorageDir(),
    retrieved_at: new Date().toISOString(),
    data: {},
  };

  for (const type of types) {
    const submissions = loadSubmissions(type);
    result.data[type] = {
      count: submissions.length,
      submissions: submissions.slice(-50), // Last 50 entries
    };
  }

  return new Response(JSON.stringify(result, null, 2), {
    status: 200,
    headers,
  });
};
