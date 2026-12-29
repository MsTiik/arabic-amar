import type { NextConfig } from "next";

const securityHeaders = [
  {
    key: "X-Content-Type-Options",
    value: "nosniff",
  },
  {
    key: "X-Frame-Options",
    value: "DENY",
  },
  {
    key: "Referrer-Policy",
    value: "strict-origin-when-cross-origin",
  },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  {
    key: "X-DNS-Prefetch-Control",
    value: "on",
  },
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' https://eu-assets.i.posthog.com",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob:",
      "font-src 'self'",
      "media-src 'self' blob: https://upload.wikimedia.org https://verses.quran.com",
      "connect-src 'self' https://*.supabase.co https://vitals.vercel-analytics.com https://eu.i.posthog.com https://eu-assets.i.posthog.com",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'none'",
      "upgrade-insecure-requests",
    ].join("; "),
  },
];

const nextConfig: NextConfig = {
  // Allow the live preview tunnel to hit dev-server resources (HMR, RSC
  // payloads) so the Devin tunnel domain isn't blocked by Next 16's default
  // cross-origin guard. The list is dev-only; production builds ignore it.
  allowedDevOrigins: ["*.devinapps.com"],

  // Talk to PostHog EU directly from the client (see src/instrumentation-client.ts)
  // rather than proxying via external rewrites, which bills 100% as Vercel Fast Origin Transfer.

  async headers() {
    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
      {
        // Static pronunciation recordings (6.8 MB in public/audio): cache aggressively.
        source: "/audio/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
      {
        // The service worker must never be cached, so updates roll out on
        // the next visit instead of being pinned by an old cached copy.
        source: "/sw.js",
        headers: [
          {
            key: "Cache-Control",
            value: "no-cache, no-store, must-revalidate",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
