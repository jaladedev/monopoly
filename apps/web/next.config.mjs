/** @type {import('next').NextConfig} */
const nextConfig = {
  // The engine is shipped as TypeScript source, so Next has to compile it.
  transpilePackages: ['@lagos/engine'],
  reactStrictMode: true,
};
export default nextConfig;
