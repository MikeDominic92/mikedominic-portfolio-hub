// Build budget gate: zero sourcemaps, JS under 6144 B raw and 3072 B gzipped, no banned strings in any dist/ file, no inline code.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const DIST = fileURLToPath(new URL('../dist/', import.meta.url));
const RAW_BUDGET = 6144;
const GZIP_BUDGET = 3072;
const BANNED = ['Three.js', 'three.module', 'Next.js', '__NEXT_DATA__', 'MatrixRain', 'github-readme-stats', 'vercel.app', 'react-dom'];

const walk = (dir) =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });

const files = walk(DIST);
const rel = (p) => p.slice(DIST.length);
const maps = files.filter((f) => f.endsWith('.map'));
const js = files.filter((f) => f.endsWith('.js'));
const jsBytes = js.reduce((n, f) => n + statSync(f).size, 0);
const jsGzipBytes = js.reduce((n, f) => n + gzipSync(readFileSync(f), { level: 9 }).length, 0);
// Every text file in dist/ (HTML, JS, CSS, SVG, manifests) is scanned case-insensitively.
const textFiles = files.filter((f) => !/\.(png|woff2?|ico|jpe?g|gif|webp|webm|mp4)$/i.test(f));
const bannedHits = textFiles.flatMap((f) => {
  const text = readFileSync(f, 'utf8').toLowerCase();
  return BANNED.filter((b) => text.includes(b.toLowerCase())).map((b) => `${rel(f)}: ${b}`);
});
const html = readFileSync(join(DIST, 'index.html'), 'utf8');
const inlineScript = /<script(?![^>]*\bsrc=)[^>]*>/i.test(html);
const inlineStyle = /<style[\s>]/i.test(html) || /\sstyle="/i.test(html);

const problems = [];
if (maps.length) problems.push(`sourcemaps present: ${maps.map(rel).join(', ')}`);
if (jsBytes >= RAW_BUDGET) problems.push(`JS ${jsBytes} B exceeds ${RAW_BUDGET} B raw budget`);
if (jsGzipBytes >= GZIP_BUDGET) problems.push(`JS ${jsGzipBytes} B gzip exceeds ${GZIP_BUDGET} B gzip budget`);
if (bannedHits.length) problems.push(`banned strings: ${bannedHits.join(', ')}`);
if (inlineScript) problems.push('inline <script> in dist/index.html breaks script-src self');
if (inlineStyle) problems.push('inline style in dist/index.html breaks style-src self');

console.log(
  `dist budget: ${files.length} files, ${maps.length} .map, JS ${jsBytes} B raw / ${jsGzipBytes} B gzip of ${RAW_BUDGET}/${GZIP_BUDGET} B (${js.map(rel).join(', ')})`,
);
if (problems.length) {
  for (const p of problems) console.error(`FAIL ${p}`);
  process.exit(1);
}
console.log('dist budget: PASS');
