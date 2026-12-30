import createMDX from "@next/mdx";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../..", import.meta.url));

/** @type {import('next').NextConfig} */
const config = {
  devIndicators: false,
  // Older gallery links opened the viewer directly.
  async redirects() {
    return [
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
