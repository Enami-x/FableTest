// Design tokens drop straight in — no translation (see decisions/design-tokens.md).
export default { content: ['./**/*.html'], theme: { extend: {
  "colors": {
    "brand": {
      "50": "#fdf3e2",
      "600": "#c9852a",
      "DEFAULT": "#e5a13a"
    },
    "accent": {
      "600": "#174a3d",
      "DEFAULT": "#1f5d4c"
    },
    "ink": "#22312c",
    "surface": "#fffdf8",
    "muted": "#6b7a72"
  },
  "fontFamily": {
    "heading": [
      "Fraunces",
      "Georgia",
      "serif"
    ],
    "body": [
      "Inter",
      "sans-serif"
    ]
  },
  "fontSize": {
    "hero": "3.25rem",
    "h2": "2rem"
  },
  "borderRadius": {
    "DEFAULT": "0.75rem",
    "lg": "1.25rem"
  },
  "spacing": {
    "section": "5.5rem"
  }
} } };
