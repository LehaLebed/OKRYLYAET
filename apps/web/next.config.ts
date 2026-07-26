import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  transpilePackages: ['@okrylyaet/db', '@okrylyaet/validation'],
};

export default nextConfig;
