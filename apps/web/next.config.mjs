/**
 * `EXPORT=1 npm run build:web` writes plain files to `apps/web/out` (no Node server needed), which is how a phone or laptop can serve the
 * app itself (see docs/phone-hosting.md). The normal build, used by Vercel, is unchanged.
 */
const exporting = process.env.EXPORT === '1';

/** @type {import('next').NextConfig} */
const nextConfig = {
  // The engine is shipped as TypeScript source, so Next has to compile it.
  transpilePackages: ['@lagos/engine'],
  reactStrictMode: true,
  ...(exporting
    ? { output: 'export' }
    : {
        // Rooms used to live at /room/ABC234. Old links keep working.
        async redirects() { return [{ source: '/room/:code', destination: '/room?code=:code', permanent: true }]; },
      }),
};
export default nextConfig;
