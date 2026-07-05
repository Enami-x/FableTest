/** @type {import('next').NextConfig} */
const nextConfig = {
  // The dashboard imports the pipeline's own .mjs libs (scripts/lib/*) and shells
  // out to its scripts. Those are server-only Node modules — never bundle them for
  // the client. reactStrictMode is fine; the fs work all happens in server code.
  reactStrictMode: true,
  experimental: {
    // Allow importing files from outside dashboard/ (the sibling scripts/ dir).
    externalDir: true,
  },
};

export default nextConfig;
