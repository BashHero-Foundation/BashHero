import type { NextConfig } from "next";

const isScorm = process.env.NEXT_PUBLIC_BACKEND_TYPE === "SCORM";

const nextConfig: NextConfig = {
  /* config options here */
  output: 'export',
  trailingSlash: true,
  images: {
    unoptimized: true,
  },
  assetPrefix: isScorm ? './' : undefined,
};
export default nextConfig;
