import { readFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';
import { resolveLinkMode, resolveLinks, type FlagshipSlug } from './src/links.ts';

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

// Build-time link wiring keeps zero-JS first paint intact and adds 0 bytes to runtime JS.
function flagshipLinksPlugin(): Plugin {
  const resolved = resolveLinks(resolveLinkMode(process.env.LINK_MODE));
  const rewrite = (html: string): string => {
    let out = html.replace(
      /(<a\b[^>]*\bhref=")[^"]+("[^>]*\bdata-studio-link="true")/g,
      `$1${resolved.unifiedStudio}$2`,
    );
    out = out.replace(
      /(<a\b[^>]*\bhref=")[^"]+("[^>]*\bdata-kopai-link="true")/g,
      `$1${resolved.kopaiConsulting}$2`,
    );
    for (const slug of Object.keys(resolved.flagships) as FlagshipSlug[]) {
      const entry = resolved.flagships[slug];
      out = out.replace(
        new RegExp(`(<a\\b[^>]*\\bhref=")[^"]+("[^>]*\\bdata-app="${slug}")`, 'g'),
        `$1${entry.app}$2`,
      );
      out = out.replace(
        new RegExp(
          `(<a\\b[^>]*\\bhref=")[^"]+("[^>]*\\bdata-tour="${slug}"[^>]*>)[^<]+(</a>)`,
          'g',
        ),
        `$1${entry.landing}$2${entry.landingLabel}$3`,
      );
    }
    return out;
  };
  return {
    name: 'flagship-links-html',
    enforce: 'post',
    generateBundle(_opts, bundle) {
      const entry = bundle['index.html'];
      if (entry && entry.type === 'asset' && typeof entry.source === 'string') {
        entry.source = rewrite(entry.source);
      }
    },
  };
}

export default defineConfig({
  plugins: [flagshipLinksPlugin()],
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
