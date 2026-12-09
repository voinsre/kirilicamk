import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    // The root layout lives in app/[lang], so unmatched URLs need app/global-not-found.tsx.
    globalNotFound: true,
  },
  // The motion library's copied code loads fonts from this site on other origins. The fonts are open-licence.
  async headers() {
    return [{ source: "/fonts/:path*", headers: [{ key: "Access-Control-Allow-Origin", value: "*" }] }];
  },
  // www to the bare domain; Macedonian is the default language.
  async redirects() {
    return [
      // One address for the site: www goes to the bare domain, path kept.
      { source: "/:path*", has: [{ type: "host", value: "www.kirilicamk.com" }], destination: "https://kirilicamk.com/:path*", permanent: true },
      { source: "/", destination: "/mk", permanent: false },
    ];
  },
};

export default nextConfig;
