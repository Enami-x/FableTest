// Booking proxy API route (T3 scope tier). Redirects to the configured booking
// service (Cal.com by default) or returns the booking URL for client-side redirect.
// Reads BOOKING_URL from environment. This keeps the booking integration config
// in one place rather than hardcoded across components.
export const prerender = false;

import type { APIRoute } from "astro";

export const GET: APIRoute = async () => {
  const bookingUrl = import.meta.env.BOOKING_URL || import.meta.env.CALCOM_URL;

  if (!bookingUrl) {
    return new Response(
      JSON.stringify({
        success: false,
        message: "Booking is not yet configured. Please contact us directly.",
        fallback: true,
      }),
      {
        status: 503,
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

export const POST: APIRoute = async ({ request }) => {
  const bookingUrl = import.meta.env.BOOKING_URL || import.meta.env.CALCOM_URL;
  const headers = {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
  };

  if (!bookingUrl) {
    return new Response(
      JSON.stringify({
        success: false,
        message: "Booking is not yet configured.",
      }),
      { status: 503, headers },
    );
  }

  // Forward the booking request to the external service
  try {
    const body = await request.json();
    console.log("[booking] Request:", JSON.stringify(body));

    // For Cal.com integration, redirect to their booking page with params
    const params = new URLSearchParams();
    if (body.service) params.set("service", body.service);
    if (body.name) params.set("name", body.name);
    if (body.email) params.set("email", body.email);

    const redirectUrl = `${bookingUrl}${params.toString() ? "?" + params.toString() : ""}`;

    return new Response(
      JSON.stringify({ success: true, booking_url: redirectUrl }),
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
