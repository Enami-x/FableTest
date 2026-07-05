// Newsletter signup API route. Validates email, saves to local JSON database,
// and forwards to the configured newsletter service.
// Submissions stored in: data/submissions/newsletter.json
export const prerender = false;

import type { APIRoute } from "astro";
import { saveSubmission, countSubmissions } from "../../lib/storage";

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export const POST: APIRoute = async ({ request, clientAddress }) => {
  const headers = {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  };

  try {
    const contentType = request.headers.get("content-type") ?? "";
    let json: Record<string, any> | null = null;

    if (contentType.includes("application/json")) {
      json = await request.json().catch(() => null);
    } else if (contentType.includes("form")) {
      const data = await request.formData().catch(() => null);
      json = data ? Object.fromEntries(data.entries()) : null;
    } else {
      json = await request.clone().json().catch(() => null);
      if (!json) {
        const data = await request.formData().catch(() => null);
        json = data ? Object.fromEntries(data.entries()) : null;
      }
    }

    if (!json) {
      return new Response(
        JSON.stringify({ success: false, message: "Invalid request." }),
        { status: 400, headers },
      );
    }

    const email = String(json.email ?? "").trim();
    if (!email || !isValidEmail(email)) {
      return new Response(
        JSON.stringify({ success: false, message: "Please enter a valid email address." }),
        { status: 400, headers },
      );
    }

    // Honeypot check
    if (json.website && String(json.website).length > 0) {
      return new Response(
        JSON.stringify({ success: true, message: "You're subscribed!" }),
        { status: 200, headers },
      );
    }

    // Save to file-based database
    const saved = saveSubmission("newsletter", {
      email,
      ip: clientAddress ?? "unknown",
    });
    const total = countSubmissions("newsletter");
    console.log(`[newsletter] Saved #${total}: ${saved.id} â€” ${email}`);

    // Forward to Buttondown if configured
    const buttondownKey = import.meta.env.BUTTONDOWN_API_KEY;
    if (buttondownKey) {
      try {
        const res = await fetch("https://api.buttondown.email/v1/subscribers", {
          method: "POST",
          headers: {
            Authorization: `Token ${buttondownKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ email }),
        });
        if (!res.ok && res.status !== 409) {
          // 409 = already subscribed, which is fine
          console.error("[newsletter] Buttondown error:", await res.text());
        }
      } catch (err) {
        console.error("[newsletter] Buttondown delivery failed:", err);
      }
    }

    // Forward to generic webhook if configured
    const webhookUrl = import.meta.env.NEWSLETTER_WEBHOOK;
    if (webhookUrl) {
      try {
        await fetch(webhookUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(saved),
        });
      } catch (err) {
        console.error("[newsletter] Webhook delivery failed:", err);
      }
    }

    return new Response(
      JSON.stringify({ success: true, message: "You're subscribed! Check your inbox." }),
      { status: 200, headers },
    );
  } catch (err) {
    console.error("[newsletter] Unexpected error:", err);
    return new Response(
      JSON.stringify({ success: false, message: "Something went wrong. Please try again." }),
      { status: 500, headers },
    );
  }
};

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
