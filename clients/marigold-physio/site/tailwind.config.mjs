import { readFileSync } from "node:fs";

// The design tokens ARE a Tailwind theme.extend object (see decisions/design-tokens.md).
// They drop straight in — no translation. Swapping src/data/build-brief.json for a
// different client re-themes the entire component library with zero code changes.
const brief = JSON.parse(readFileSync(new URL("./src/data/build-brief.json", import.meta.url)));
const tokens = brief.design.tokens;

/** @type {import('tailwindcss').Config} */
export default {
  content: ["./src/**/*.{astro,html,js,jsx,ts,tsx,md,mdx}"],
  theme: {
    extend: {
      colors: tokens.colors,
      fontFamily: tokens.fontFamily,
      fontSize: tokens.fontSize,
      borderRadius: tokens.borderRadius,
      spacing: tokens.spacing,
    },
  },
  plugins: [],
};
