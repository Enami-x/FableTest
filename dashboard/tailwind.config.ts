import type { Config } from "tailwindcss";

// Dashboard chrome tokens — deliberately neutral/utilitarian, distinct from any
// client's brand tokens (those live in each client's own site/). This is an
// internal tool, so it reads like an operations console, not a marketing page.
const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        canvas: "#0f1115",
        panel: "#171a21",
        panel2: "#1f232c",
        edge: "#2b303b",
        ink: "#e7e9ee",
        muted: "#9aa3b2",
        faint: "#6b7383",
        accent: "#5b9dff",
        good: "#4ade80",
        warn: "#f5b74e",
        bad: "#f06d6d",
      },
      fontFamily: {
        sans: ["ui-sans-serif", "system-ui", "Segoe UI", "sans-serif"],
        mono: ["ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
      },
    },
  },
  plugins: [],
};

export default config;
