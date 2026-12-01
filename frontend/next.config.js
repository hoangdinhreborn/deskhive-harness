/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  async rewrites() {
    const backend = 'http://127.0.0.1:8000';
    return [
      {
        source: '/api/:path*',
        destination: `${backend}/api/:path*`,
      },
      {
        source: '/api-docs',
        destination: `${backend}/docs`,
      },
      {
        source: '/openapi.json',
        destination: `${backend}/openapi.json`,
      },
      {
        source: '/docs/oauth2-redirect',
        destination: `${backend}/docs/oauth2-redirect`,
      },
    ];
  },
};

module.exports = nextConfig;
