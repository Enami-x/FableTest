# Handoff — Bloom Bakery

> SYNTHETIC TEST FIXTURE. A human confirms QA thresholds and sends this — never AI fire-and-forget.

## What we built
A warm, story-first site (Tier T3) for Bloom Bakery: 10 pages covering the shop,
micro-café, sourcing/fermentation story, catering, and about, on the "Warm Grain"
brand direction selected at Checkpoint B.

- **Positioning:** London's sourdough story — slow-fermented, transparently sourced, séjour-style café.
- **Stack:** Astro + Tailwind (tokens from the approved mood board), Cloudflare Pages.
- **Booking:** Cal.com integration for café séjour seatings (to be wired — see open items).
- **Commerce:** /shop pre-orders + gift cards; Shopify → Bloom migration planned as deployment Phase 2.
- **Legal:** UK GDPR privacy, terms, PECR cookie notice (template-drafted; pending review).

## QA summary (see 09-qa-report.json)
Lighthouse 95/98/100/100 · load p95 410 ms @ 50 concurrent · 110 links checked, 0 broken.
*Performance/load figures are representative fixtures in this test run; link check is a real measurement on site/dist.*

## Before go-live (open punch list)
1. Wire Cal.com café booking + contact-form Cloudflare Worker (PL-1).
2. Plan Shopify → Bloom migration + redirects for /shop (PL-2).
3. Human/lawyer review of privacy + cookie pages (PL-3).

## Handoff package
- Live URL + Cloudflare Pages access
- Credentials via password-manager share (not email)
- DNS + hosting notes (bloombakery.com)
- CMS guide (n/a — no CMS this build)
