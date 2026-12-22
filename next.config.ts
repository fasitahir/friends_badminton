import type { NextConfig } from "next";

const supabaseHostname = (() => {
  try {
    return process.env.NEXT_PUBLIC_SUPABASE_URL
      ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname
      : "";
  } catch {
    return "";
  }
})();

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), browsing-topics=()",
  },
];

const nextConfig: NextConfig = {
  // React Compiler (Forget) — memoises components automatically
  reactCompiler: true,

  // Enable gzip/brotli compression on the Node.js server
  compress: true,

  // Optimised package imports — reduces bundle by tree-shaking large libs
  experimental: {
    optimizePackageImports: ["recharts"],
  },

  // Custom HTTP headers for security and cache control
  async headers() {
    const isProd = process.env.NODE_ENV === "production";
    const globalHeaders = [
      ...securityHeaders,
      ...(isProd
        ? [
            {
              key: "Strict-Transport-Security",
              value: "max-age=63072000; includeSubDomains; preload",
            },
          ]
        : []),
      ...(isProd && supabaseHostname
        ? [
            {
              key: "Link",
              value: `<https://${supabaseHostname}>; rel=preconnect, <https://${supabaseHostname}>; rel=dns-prefetch`,
            },
          ]
        : []),
    ];

    const rules = [
      {
        source: "/(.*)",
        headers: globalHeaders,
      },
    ];

    if (isProd) {
      rules.push({
        source: "/favicon.ico",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=604800, stale-while-revalidate=86400",
          },
        ],
      });
    }

    return rules;
  },
};

export default nextConfig;
