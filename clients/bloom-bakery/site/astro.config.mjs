import { defineConfig } from "astro/config";
import tailwind from "@astrojs/tailwind";
import node from "@astrojs/node";

// Hybrid output: pages are static by default (pre-rendered at build time), but
// API routes under src/pages/api/ opt into server-side rendering so they can
// handle POST requests (contact form, booking proxy, newsletter signup).
// The Node adapter runs these as serverless-compatible handlers.
export default defineConfig({
  output: "hybrid",
  adapter: node({ mode: "standalone" }),
  integrations: [tailwind({ applyBaseStyles: false })],
});
