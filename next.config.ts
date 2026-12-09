import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    // The root layout lives in app/[lang], so unmatched URLs need app/global-not-found.tsx.
    globalNotFound: true,
  },
  // Macedonian is the default language.
  async redirects() {
    return [{ source: "/", destination: "/mk", permanent: false }];
  },
};

export default nextConfig;
