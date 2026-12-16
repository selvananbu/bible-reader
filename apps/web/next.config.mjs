/** Static export: every chapter of every version is a plain HTML page on a CDN. No server. */
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || '';

export default {
  output: 'export',
  basePath,
  trailingSlash: true,
  images: { unoptimized: true },
  transpilePackages: ['@bible/core'],
};
