import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Dev-only: lets the dev server serve chunks to pages opened on 127.0.0.1 as well as localhost.
  allowedDevOrigins: ['127.0.0.1', 'localhost'],
  // This app is its own root even when checked out under a directory with another lockfile.
  turbopack: { root: process.cwd() },
};

export default nextConfig;
