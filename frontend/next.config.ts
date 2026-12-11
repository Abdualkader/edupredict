import type { NextConfig } from "next";

const BACKEND_URL = (
  process.env.BACKEND_INTERNAL_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "http://127.0.0.1:8000"
).replace(/\/+$/, "");

const nextConfig: NextConfig = {
  skipTrailingSlashRedirect: true,
  /* config options here */
  experimental: {
    agentFeedback: true,
    agentUpgrade: "security",
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async rewrites() {
    return [
      {
        source: "/api/v1/messages",
        destination: `${BACKEND_URL}/api/v1/messages/`,
      },
      {
        source: "/api/v1/messages/",
        destination: `${BACKEND_URL}/api/v1/messages/`,
      },
      {
        source: "/api/messages",
        destination: `${BACKEND_URL}/api/v1/messages/`,
      },
      {
        source: "/api/messages/",
        destination: `${BACKEND_URL}/api/v1/messages/`,
      },
      {
        source: "/api/v1/:path*",
        destination: `${BACKEND_URL}/api/v1/:path*`,
      },
      {
        source: "/api/predictions/:path*",
        destination: `${BACKEND_URL}/api/predictions/:path*`,
      },
      {
        source: "/api/models/:path*",
        destination: `${BACKEND_URL}/api/v1/models/:path*`,
      },
      {
        source: "/api/students/:path*",
        destination: `${BACKEND_URL}/api/students/:path*`,
      },
      {
        source: "/api/analytics/:path*",
        destination: `${BACKEND_URL}/api/analytics/:path*`,
      },
      {
        source: "/api/settings/:path*",
        destination: `${BACKEND_URL}/api/settings/:path*`,
      },
      {
        source: "/api/ml/:path*",
        destination: `${BACKEND_URL}/api/ml/:path*`,
      },
      {
        source: "/api/auth/:path*",
        destination: `${BACKEND_URL}/api/v1/auth/:path*`,
      },
      {
        source: "/api/messages/:path*",
        destination: `${BACKEND_URL}/api/v1/messages/:path*`,
      },
    ];
  },
};

export default nextConfig;
