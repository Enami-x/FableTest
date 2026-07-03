# Handoff — Marigold Physiotherapy

> SYNTHETIC TEST FIXTURE. A human confirms QA thresholds and sends this — never AI fire-and-forget.

## What we built
A fast, mobile-first site (Tier T3) for Marigold Physiotherapy: 9 pages including
per-service content, published pricing, and an online-booking page, on the "Warm
Marigold" brand direction.

- **Positioning:** Book the right physio in two taps — clear prices, real humans.
- **Stack:** Astro + Tailwind (tokens from the approved mood board), Cloudflare Pages.
- **Booking:** Cal.com integration (to be wired — see open items).
- **Legal:** UK GDPR privacy, terms, PECR cookie notice (template-drafted; pending review).

## QA summary (see 09-qa-report.json)
Lighthouse 96/98/100/100 · load p95 380 ms @ 50 concurrent · 0 broken links.
*Performance/load figures are representative fixtures in this test run.*

## Before go-live (open punch list)
1. Wire Cal.com booking + contact-form handler (PL-1).
2. Human/lawyer review of privacy + cookie pages (PL-2).

## Handoff package
- Live URL + Cloudflare Pages access
- Credentials via password-manager share (not email)
- DNS + hosting notes
- CMS guide (n/a — no CMS this build)
