import createMDX from "@next/mdx";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../..", import.meta.url));

/** @type {import('next').NextConfig} */
const config = {
  devIndicators: false,
  async redirects() {
    return [
      // Preserve filters and view settings from the original homepage gallery.
      {
        source: "/",
        has: [{ type: "query", key: "collection" }],
        destination: "/components",
        permanent: false,
      },
      {
        source: "/",
        has: [{ type: "query", key: "view", value: "list|grid" }],
        destination: "/components",
        permanent: false,
      },
      {
        source: "/components/voice-bloom",
        destination: "/components/voice-transcript",
        permanent: false,
      },
      { source: "/demo/voice-bloom", destination: "/demo/voice-transcript", permanent: false },
      {
        source: "/backgrounds",
        has: [{ type: "query", key: "preview", value: "(?<art>cobalt-ridge|cloud-range)" }],
        destination: "/backgrounds/:art",
        permanent: false,
      },
    ];
  },
  poweredByHeader: false,
  reactStrictMode: true,
  pageExtensions: ["ts", "tsx", "mdx"],
  transpilePackages: ["@ordinary/registry"],
  turbopack: { root },
};

export default createMDX()(config);
