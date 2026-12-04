import type { NextConfig } from 'next';
import path from 'path';

const rootDir = path.resolve(process.cwd());

const nextConfig: NextConfig = {
  reactStrictMode: true,
  allowedDevOrigins: [
    '**.run.app',
    '**.googleusercontent.com',
    '**.google.com',
    'localhost',
    '127.0.0.1',
  ],
  images: {
    unoptimized: true,
  },
  turbopack: {},
  async rewrites() {
    const apiBase = (
      process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1'
    ).replace(/\/+$/, '');
    return [
      {
        source: '/api/proxy/:path*',
        destination: `${apiBase}/:path*`,
      },
    ];
  },
  webpack: (config) => {
    config.resolve.alias['@'] = rootDir;
    return config;
  },
};

export default nextConfig;
