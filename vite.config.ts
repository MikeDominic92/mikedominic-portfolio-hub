import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';

// The preview server enforces the exact production header set from netlify.toml,
// so Playwright fails on any CSP violation before a deploy ever would.
const toml = readFileSync(new URL('./netlify.toml', import.meta.url), 'utf8');
const header = (name: string): string => {
  const m = toml.match(new RegExp(`^\\s*${name} = "([^"]+)"`, 'm'));
  if (!m) throw new Error(`netlify.toml is missing ${name}`);
  return m[1];
};
const headers = Object.fromEntries(
  [
    'Content-Security-Policy',
    'X-Content-Type-Options',
    'X-Frame-Options',
    'Referrer-Policy',
    'Permissions-Policy',
  ].map((h) => [h, header(h)]),
);

export default defineConfig({
  build: {
    sourcemap: false,
    target: 'es2022',
    modulePreload: false,
    cssCodeSplit: false,
    assetsInlineLimit: 0,
  },
  preview: {
    host: '127.0.0.1',
    // PREVIEW_PORT lets parallel checkouts on one machine avoid colliding on the default port.
    port: Number(process.env.PREVIEW_PORT ?? 4173),
    strictPort: true,
    headers,
  },
});
