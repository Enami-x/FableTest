import { defineConfig } from "astro/config";
import tailwind from "@astrojs/tailwind";

// Static output. Global base styles come from src/styles/global.css (which owns the
// @tailwind directives), so we disable the integration's injected base sheet.
export default defineConfig({
  integrations: [tailwind({ applyBaseStyles: false })],
});
