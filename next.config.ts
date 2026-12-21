import type { NextConfig } from "next";

/** The main address. The older addresses forward to it, keeping the page and query. */
const MAIN_HOST = "sojournal-studio.vercel.app";
const OLD_HOSTS = ["sojourn-al-studio.vercel.app", "sojournal-six.vercel.app"];

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  async redirects() {
    return OLD_HOSTS.map((host) => ({
      source: "/:path*",
      has: [{ type: "host" as const, value: host }],
      destination: `https://${MAIN_HOST}/:path*`,
      permanent: true,
    }));
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
