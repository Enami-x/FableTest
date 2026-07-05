// Booking proxy API route (T3 scope tier). Redirects to the configured booking
// service (Cal.com by default) or returns a fallback booking page.
// Reads BOOKING_URL from environment. Saves booking requests to local JSON database.
// Submissions stored in: data/submissions/booking.json
export const prerender = false;

import type { APIRoute } from "astro";
import { saveSubmission, countSubmissions } from "../../lib/storage";

export const GET: APIRoute = async () => {
  const bookingUrl = import.meta.env.BOOKING_URL || import.meta.env.CALCOM_URL;

  if (!bookingUrl) {
    // Return a helpful JSON response with instructions
    return new Response(
      JSON.stringify({
        success: false,
        message: "Booking is not yet configured. Please contact us directly via the contact form.",
        fallback: true,
        configure: "Set BOOKING_URL or CALCOM_URL in your .env file to enable booking redirects.",
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json" },
      },
    );
  }

  // Redirect to the external booking service
  return new Response(null, {
    status: 302,
    headers: { Location: bookingUrl },
  });
};

export const POST: APIRoute = async ({ request, clientAddress }) => {
  const bookingUrl = import.meta.env.BOOKING_URL || import.meta.env.CALCOM_URL;
  const headers = {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
  };

  try {
    const body = await request.json().catch(() => ({}));

    // Save booking request to database
    const saved = saveSubmission("booking", {
      ip: clientAddress ?? "unknown",
      service: body.service || "general",
      name: body.name || "unknown",
      email: body.email || "unknown",
      date: body.date || null,
      notes: body.notes || null,
      booking_url_configured: !!bookingUrl,
    });
    const total = countSubmissions("booking");
    console.log(`[booking] Saved #${total}: ${saved.id}`, JSON.stringify(body));

    if (!bookingUrl) {
      return new Response(
        JSON.stringify({
          success: true,
          message: "Your booking request has been saved. We'll contact you to confirm.",
          booking_id: saved.id,
        }),
        { status: 200, headers },
      );
    }

    // Build redirect URL with params for the external booking service
    const params = new URLSearchParams();
    if (body.service) params.set("service", body.service);
    if (body.name) params.set("name", body.name);
    if (body.email) params.set("email", body.email);

    const redirectUrl = `${bookingUrl}${params.toString() ? "?" + params.toString() : ""}`;

    return new Response(
      JSON.stringify({ success: true, booking_url: redirectUrl, booking_id: saved.id }),
      { status: 200, headers },
    );
  } catch (err) {
    console.error("[booking] Error:", err);
    return new Response(
      JSON.stringify({ success: false, message: "Booking request failed." }),
      { status: 500, headers },
    );
  }
};
