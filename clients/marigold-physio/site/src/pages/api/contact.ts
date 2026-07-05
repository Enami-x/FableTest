// Contact form API route. Validates fields, saves to local JSON database,
// logs submission, and optionally forwards to a webhook.
// Submissions stored in: data/submissions/contact.json
export const prerender = false;

import type { APIRoute } from "astro";
import { saveSubmission, countSubmissions } from "../../lib/storage";

// Basic in-memory rate limiting (per IP, 5 requests/minute).
const rateMap = new Map<string, { count: number; reset: number }>();
const RATE_LIMIT = 5;
const RATE_WINDOW_MS = 60_000;

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = rateMap.get(ip);
  if (!entry || now > entry.reset) {
    rateMap.set(ip, { count: 1, reset: now + RATE_WINDOW_MS });
    return false;
  }
  entry.count++;
  return entry.count > RATE_LIMIT;
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export const POST: APIRoute = async ({ request, clientAddress }) => {
  // CORS headers for cross-origin submissions
  const headers = {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  };

  // Rate limit check
  const ip = clientAddress ?? "unknown";
  if (isRateLimited(ip)) {
    return new Response(
      JSON.stringify({ success: false, message: "Too many requests. Please try again later." }),
      { status: 429, headers },
    );
  }

  try {
    const contentType = request.headers.get("content-type") ?? "";
    let json: Record<string, any> | null = null;

    if (contentType.includes("application/json")) {
      json = await request.json().catch(() => null);
    } else if (contentType.includes("form")) {
      const data = await request.formData().catch(() => null);
      json = data ? Object.fromEntries(data.entries()) : null;
    } else {
      // Try JSON first, then formData as fallback
      json = await request.clone().json().catch(() => null);
      if (!json) {
        const data = await request.formData().catch(() => null);
        json = data ? Object.fromEntries(data.entries()) : null;
      }
    }

    if (!json) {
      return new Response(
        JSON.stringify({ success: false, message: "Invalid request body." }),
        { status: 400, headers },
      );
    }

    // Honeypot spam check â€” if the hidden "website" field is filled, it's a bot
    if (json.website && String(json.website).length > 0) {
      // Silently accept but don't process (bots think it worked)
      return new Response(
        JSON.stringify({ success: true, message: "Thank you! We'll be in touch." }),
        { status: 200, headers },
      );
    }

    // Validate required fields
    const name = String(json.name ?? "").trim();
    const email = String(json.email ?? "").trim();
    const message = String(json.message ?? "").trim();

    const errors: string[] = [];
    if (!name) errors.push("Name is required.");
    if (!email) errors.push("Email is required.");
    else if (!isValidEmail(email)) errors.push("Please enter a valid email address.");
    if (!message) errors.push("Message is required.");

    if (errors.length > 0) {
      return new Response(
        JSON.stringify({ success: false, message: errors.join(" ") }),
        { status: 400, headers },
      );
    }

    // Save to file-based database
    const submissionData = {
      ip,
      name,
      email,
      message,
      phone: String(json.phone ?? "").trim() || undefined,
    };
    const saved = saveSubmission("contact", submissionData);
    const total = countSubmissions("contact");
    console.log(`[contact-form] Saved #${total}: ${saved.id}`, JSON.stringify(submissionData));

    // Forward to webhook if configured
    const webhookUrl = import.meta.env.CONTACT_FORM_WEBHOOK;
    if (webhookUrl) {
      try {
        await fetch(webhookUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(saved),
        });
      } catch (err) {
        console.error("[contact-form] Webhook delivery failed:", err);
        // Don't fail the user-facing response for a webhook failure
      }
    }

    return new Response(
      JSON.stringify({ success: true, message: "Thank you! We'll be in touch shortly." }),
      { status: 200, headers },
    );
  } catch (err) {
    console.error("[contact-form] Unexpected error:", err);
    return new Response(
      JSON.stringify({ success: false, message: "Something went wrong. Please try again." }),
      { status: 500, headers },
    );
  }
};

// Handle CORS preflight
export const OPTIONS: APIRoute = async () => {
  return new Response(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    },
  });
};
