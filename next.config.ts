import type { NextConfig } from 'next';

// The production Pages base path is the repo name. The PR-preview workflow
// overrides it with NEXT_PUBLIC_BASE_PATH=/compagniemedievale.ca/pr-preview/pr-N
// to build the same app under its preview path on the same Pages site.
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? '/compagniemedievale.ca';

const nextConfig: NextConfig = {
  output: 'export',
  basePath,
  trailingSlash: true,
  reactStrictMode: true,
  images: { unoptimized: true },
  poweredByHeader: false,
};

export default nextConfig;
