// Renders a GitHub-styled Light and Dark preview of ../MikeDominic92/README.md with Playwright.
// Output goes to ../bundles/MikeDominic92/ so preview images never enter either git repository.
//
//   node scripts/render_readme_preview.mjs
//
// The converter covers exactly the Markdown the profile README uses: headings, paragraphs,
// pipe tables, inline code, bold, links, raw <picture>/<sup> HTML, and blank-line spacing.

import { mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from '@playwright/test';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PROFILE = resolve(ROOT, '..', 'MikeDominic92');
const OUT = resolve(ROOT, '..', 'bundles', 'MikeDominic92');
const md = readFileSync(join(PROFILE, 'README.md'), 'utf8');

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const inline = (s) =>
  s
    .split(/(`[^`]+`)/)
    .map((part) =>
      part.startsWith('`')
        ? `<code>${esc(part.slice(1, -1))}</code>`
        : part
            .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
            .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>'),
    )
    .join('');

function toHtml(src) {
  const lines = src.split('\n');
  const out = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line.trim()) continue;
    if (line.startsWith('<picture>')) {
      const block = [];
      while (i < lines.length && !lines[i].startsWith('</picture>')) block.push(lines[i++]);
      out.push(`<p>${block.join('\n')}</picture></p>`);
    } else if (/^#{1,3} /.test(line)) {
      const level = line.match(/^#+/)[0].length;
      out.push(`<h${level}>${inline(line.slice(level + 1))}</h${level}>`);
    } else if (line.startsWith('|')) {
      const rows = [];
      while (i < lines.length && lines[i].startsWith('|')) rows.push(lines[i++]);
      i--;
      const cells = (r) => r.slice(1, -1).split(' | ').map((c) => c.trim());
      const head = cells(rows[0]).map((c) => `<th>${inline(c)}</th>`).join('');
      const body = rows
        .slice(2)
        .map((r) => `<tr>${cells(r).map((c) => `<td>${inline(c)}</td>`).join('')}</tr>`)
        .join('');
      out.push(`<table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>`);
    } else {
      const para = [line];
      while (i + 1 < lines.length && lines[i + 1].trim() && !/^(#|\||<picture>)/.test(lines[i + 1])) para.push(lines[++i]);
      out.push(`<p>${inline(para.join(' '))}</p>`);
    }
  }
  return out.join('\n');
}

const THEMES = {
  light: { bg: '#ffffff', fg: '#1f2328', muted: '#59636e', border: '#d1d9e0', link: '#0969da', code: 'rgba(129,139,152,0.12)', row: '#f6f8fa', page: '#ffffff' },
  dark: { bg: '#0d1117', fg: '#f0f6fc', muted: '#9198a1', border: '#3d444d', link: '#4493f8', code: 'rgba(101,108,118,0.2)', row: '#151b23', page: '#0d1117' },
};

const page = (t) => `<!doctype html><html><head><meta charset="utf-8"><base href="${pathToFileURL(PROFILE).href}/"><style>
body { margin: 0; background: ${t.page}; color: ${t.fg}; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Noto Sans", Helvetica, Arial, sans-serif; font-size: 16px; line-height: 1.5; }
.frame { width: 1012px; margin: 24px auto; border: 1px solid ${t.border}; border-radius: 6px; background: ${t.bg}; }
.bar { padding: 8px 16px; border-bottom: 1px solid ${t.border}; font-size: 14px; font-weight: 600; color: ${t.fg}; }
.bar span { color: ${t.muted}; font-weight: 400; }
article { padding: 32px; }
h1, h2 { padding-bottom: .3em; border-bottom: 1px solid ${t.border}; font-weight: 600; line-height: 1.25; margin: 24px 0 16px; }
h1 { font-size: 2em; margin-top: 0; } h2 { font-size: 1.5em; }
p { margin: 0 0 16px; }
a { color: ${t.link}; text-decoration: none; }
code { padding: .2em .4em; font-size: 85%; background: ${t.code}; border-radius: 6px; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
table { display: block; width: max-content; max-width: 100%; overflow: auto; border-collapse: collapse; margin: 0 0 16px; }
th, td { padding: 6px 13px; border: 1px solid ${t.border}; }
th { font-weight: 600; } tbody tr:nth-child(2n) { background: ${t.row}; }
img { max-width: 100%; box-sizing: content-box; }
sup { font-size: 75%; }
</style></head><body><div class="frame"><div class="bar">MikeDominic92 <span>/ README.md</span></div><article>${toHtml(md)}</article></div></body></html>`;

mkdirSync(OUT, { recursive: true });
const tmp = mkdtempSync(join(tmpdir(), 'readme-preview-'));
const browser = await chromium.launch();
try {
  for (const mode of ['light', 'dark']) {
    const ctx = await browser.newContext({ viewport: { width: 1060, height: 900 }, colorScheme: mode, deviceScaleFactor: 1 });
    const p = await ctx.newPage();
    // A file:// page (not setContent) so the relative ./docs/*.png sources resolve like GitHub's.
    const htmlPath = join(tmp, `preview-${mode}.html`);
    writeFileSync(htmlPath, page(THEMES[mode]));
    await p.goto(pathToFileURL(htmlPath).href, { waitUntil: 'load' });
    await p.evaluate(() => Promise.all([...document.images].map((i) => i.decode())));
    const out = join(OUT, `readme-preview-${mode}.png`);
    await p.screenshot({ path: out, fullPage: true });
    console.log(`ok   ${out} ${(statSync(out).size / 1024).toFixed(1)} KB`);
    await ctx.close();
  }
} finally {
  await browser.close();
  rmSync(tmp, { recursive: true, force: true });
}
