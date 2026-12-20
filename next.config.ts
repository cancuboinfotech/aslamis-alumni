import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  serverExternalPackages: ['bcryptjs'],
  experimental: {
    // Hostinger's build sandbox blocks loopback TCP, which Turbopack's default
    // child-process loader runtime needs. Run PostCSS in worker threads instead.
    turbopackPluginRuntimeStrategy: 'workerThreads',
  },
};

export default nextConfig;
