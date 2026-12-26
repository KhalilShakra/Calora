import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  turbopack: {
    root: process.cwd(),
  },
  async rewrites() {
    return [
      { source: "/favicon.ico", destination: "/icon.svg" },
      { source: "/apple-touch-icon.png", destination: "/icon.svg" },
      { source: "/apple-touch-icon-precomposed.png", destination: "/icon.svg" },
    ];
  },
  headers: async () => [
    {
      source: "/sw.js",
      headers: [
        { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
        { key: "Service-Worker-Allowed", value: "/" },
      ],
    },
  ],
};

export default nextConfig;
