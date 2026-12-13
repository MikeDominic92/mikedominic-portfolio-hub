// Renders the Swiss monograph systems overview diagrams (light and dark) with Playwright.
// Fonts load from node_modules as data URLs, data comes from claims.json, and no network is used.
//
//   node scripts/render_diagrams.mjs
//
// Writes docs/arch-{light,dark}.png, public/diagrams/systems-{light,dark}.png, and,
// when the sibling profile repo exists, ../MikeDominic92/docs/systems-{light,dark}.png.

import { copyFileSync, existsSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PROFILE_REPO = resolve(ROOT, '..', 'MikeDominic92');
const claims = JSON.parse(readFileSync(join(ROOT, 'claims.json'), 'utf8'));

// CSS canvas size. Screenshots use deviceScaleFactor 2, so each PNG is 2400x1280.
const W = 1200;
const H = 640;
const SCALE = 2;

const PALETTES = {
  light: { bg: '#F7F5F0', band: '#EFECE4', ink: '#111110', muted: '#4A4843', rule: '#E4E0D6', accent: '#A3371E' },
  dark: { bg: '#0A0A0B', band: '#1B1A1E', ink: '#F5F3EE', muted: '#A8A59E', rule: '#2A292E', accent: '#EB785B' },
};

const font = (pkg, file) =>
  `data:font/woff2;base64,${readFileSync(join(ROOT, 'node_modules', pkg, 'files', file)).toString('base64')}`;
const FONTS = `
@font-face { font-family: "Libre Baskerville"; font-weight: 400; src: url(${font('@fontsource/libre-baskerville', 'libre-baskerville-latin-400-normal.woff2')}) format("woff2"); }
@font-face { font-family: "Libre Baskerville"; font-weight: 700; src: url(${font('@fontsource/libre-baskerville', 'libre-baskerville-latin-700-normal.woff2')}) format("woff2"); }
@font-face { font-family: "Manrope Variable"; font-weight: 200 800; src: url(${font('@fontsource-variable/manrope', 'manrope-latin-wght-normal.woff2')}) format("woff2-variations"); }
@font-face { font-family: "Geist Mono Variable"; font-weight: 100 900; src: url(${font('@fontsource-variable/geist-mono', 'geist-mono-latin-wght-normal.woff2')}) format("woff2-variations"); }
`;

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Geometry (px): three columns joined by orthogonal connectors.
const M = 40;
const TOP = 146;
const COL1 = { x: M, w: 262 };
const COL2 = { x: 346, w: 520 };
const COL3 = { x: 910, w: 250 };
const ROW_H = 52;
const GROUP_HEAD = 28;
const GROUP_PAD = 10;
const GROUP_GAP = 12;
const BOX1_H = 216;
const BOX_GAP = 16;

function groupLayout() {
  const groups = Object.entries(claims.groups).map(([key, label]) => ({
    key,
    label,
    items: Object.values(claims.flagships).filter((f) => f.group === key),
  }));
  let y = TOP;
  for (const g of groups) {
    g.y = y;
    g.h = GROUP_HEAD + g.items.length * ROW_H + GROUP_PAD;
    g.mid = y + g.h / 2;
    y += g.h + GROUP_GAP;
  }
  return groups;
}

function arrow(x1, y1, x2, y2, color) {
  // Orthogonal segment with a crisp filled head at (x2, y2), pointing right or down.
  const head =
    x2 > x1
      ? `${x2},${y2} ${x2 - 8},${y2 - 4.5} ${x2 - 8},${y2 + 4.5}`
      : `${x2},${y2} ${x2 - 4.5},${y2 - 8} ${x2 + 4.5},${y2 - 8}`;
  const ex = x2 > x1 ? x2 - 8 : x2;
  const ey = x2 > x1 ? y2 : y2 - 8;
  return `<line x1="${x1}" y1="${y1}" x2="${ex}" y2="${ey}" stroke="${color}" stroke-width="1.5"/><polygon points="${head}" fill="${color}"/>`;
}

function line(x1, y1, x2, y2, color) {
  return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="1.5"/>`;
}

function html(variant, p) {
  const groups = groupLayout();
  const v = claims.verification;
  const b = claims.baseline;
  const isHub = variant === 'hub';
  const groupsBottom = groups.at(-1).y + groups.at(-1).h;
  const box2H = groupsBottom - (TOP + BOX1_H + BOX_GAP);

  const title = isHub ? 'Systems Overview' : 'Michael Hoang · Systems Overview';
  const subtitle = isHub
    ? 'Six browser-standalone flagships, five focus lenses, and one claims.json parity contract.'
    : esc(claims.identity.role);
  const stamp = isHub ? 'Portfolio Hub · mikedominic-portfolio-26.netlify.app' : 'github.com/MikeDominic92';

  const col1 = isHub
    ? `
    <div class="box key" style="left:${COL1.x}px; top:${TOP}px; width:${COL1.w}px; height:${BOX1_H}px;">
      <div class="serif h">Portfolio Hub</div>
      <div class="lines">
        <div>Static HTML monograph</div>
        <div>Complete with JavaScript off</div>
        <div>Optional script under 3 KB</div>
        <div>Light and Dark by CSS tokens</div>
      </div>
      <div class="mono foot">CSP ${esc(v.csp_connect)}</div>
    </div>
    <div class="box" style="left:${COL1.x}px; top:${TOP + BOX1_H + BOX_GAP}px; width:${COL1.w}px; height:${box2H}px;">
      <div class="serif h small">Focus lenses</div>
      <div class="mono list">
        ${Object.keys(claims.lenses).map((k) => `<div>?for=${esc(k)}</div>`).join('')}
      </div>
      <div class="note">Highlights track. Never edits a metric.</div>
    </div>`
    : `
    <div class="box key" style="left:${COL1.x}px; top:${TOP}px; width:${COL1.w}px; height:${BOX1_H}px;">
      <div class="serif h small">Verified baseline</div>
      ${['csat_sla', 'zero_edit', 'eval_lab']
        .map((k) => `<div class="metric"><div class="mono fig">${esc(b[k].value)}</div><div class="ctx">${esc(b[k].context_short)}</div></div>`)
        .join('')}
    </div>
    <div class="box" style="left:${COL1.x}px; top:${TOP + BOX1_H + BOX_GAP}px; width:${COL1.w}px; height:${box2H}px;">
      <div class="serif h small">Credentials</div>
      <div class="metric"><div class="mono fig">${esc(b.certifications.value)}</div><div class="ctx">${esc(b.certifications.context)}</div></div>
      <div class="ctx gap">WGU B.S. Cybersecurity and<br>Information Assurance<br>(In Progress)</div>
    </div>`;

  const col1AnchorY = TOP + BOX1_H / 2;
  const col1SecondY = TOP + BOX1_H + BOX_GAP + box2H / 2;

  const col2 = groups
    .map(
      (g) => `
    <div class="group" style="left:${COL2.x}px; top:${g.y}px; width:${COL2.w}px; height:${g.h}px;">
      <div class="glabel">${esc(g.label)}</div>
      ${g.items
        .map(
          (f, i) => `
        <div class="row" style="top:${GROUP_HEAD + i * ROW_H}px;">
          <div class="mono num">${esc(f.index)}</div>
          <div class="serif name">${esc(f.name)}</div>
          <div class="mono chips">${f.chips.map(esc).join(' · ')}</div>
          <div class="mono eval">${esc(f.eval)}</div>
          <div class="elabel">${esc(f.eval_label)}</div>
        </div>`,
        )
        .join('')}
    </div>`,
    )
    .join('');

  const CLAIMS_H = 180;
  const LEDGER_TOP = TOP + CLAIMS_H + 22;
  const col3 = `
    <div class="box key" style="left:${COL3.x}px; top:${TOP}px; width:${COL3.w}px; height:${CLAIMS_H}px;">
      <div class="mono h">claims.json</div>
      <div class="note tight">One source for every figure</div>
      <div class="mono list compact">
        <div>index.html · data-claim</div>
        <div>README.md · metrics block</div>
        <div>Profile README · proof table</div>
        <div>golden/results.json</div>
      </div>
    </div>
    <div class="box" style="left:${COL3.x}px; top:${LEDGER_TOP}px; width:${COL3.w}px; height:${groupsBottom - LEDGER_TOP}px;">
      <div class="mono big">${esc(v.eval_checks)}</div>
      <div class="note tight">eval checks, six flagships</div>
      <div class="ledger">
        <div><span>Leak rate</span><span class="mono">${esc(v.leak_rate)}</span></div>
        <div><span>Synthetic seed</span><span class="mono">${esc(v.seed)}</span></div>
        <div><span>Calibration runs</span><span class="mono">${esc(v.calibration_runs)}</span></div>
        <div><span>Brier Skill Score</span><span class="mono">${esc(v.bss)}</span></div>
      </div>
    </div>`;

  // Connectors.
  const trunk1 = COL1.x + COL1.w + 20;
  const trunk2 = COL2.x + COL2.w + 20;
  const ys = groups.map((g) => g.mid);
  const minY = Math.min(...ys, col1AnchorY);
  const maxY = Math.max(...ys, col1SecondY);
  const claimsMid = TOP + 64;
  const svg = `
    <svg class="wires" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
      ${line(COL1.x + COL1.w, col1AnchorY, trunk1, col1AnchorY, p.muted)}
      ${line(COL1.x + COL1.w, col1SecondY, trunk1, col1SecondY, p.muted)}
      ${line(trunk1, minY, trunk1, maxY, p.muted)}
      ${ys.map((y) => arrow(trunk1, y, COL2.x - 1, y, p.accent)).join('')}
      ${ys.map((y) => line(COL2.x + COL2.w, y, trunk2, y, p.muted)).join('')}
      ${line(trunk2, Math.min(...ys, claimsMid), trunk2, Math.max(...ys), p.muted)}
      ${arrow(trunk2, claimsMid, COL3.x - 1, claimsMid, p.accent)}
      ${arrow(COL3.x + COL3.w / 2, TOP + CLAIMS_H, COL3.x + COL3.w / 2, LEDGER_TOP - 1, p.accent)}
    </svg>`;

  const evalSum = Object.values(claims.flagships)
    .map((f) => f.eval_passed)
    .join(' + ');

  return `<!doctype html><html><head><meta charset="utf-8"><style>
${FONTS}
* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { width: ${W}px; height: ${H}px; background: ${p.bg}; color: ${p.ink}; overflow: hidden; }
body { position: relative; font-family: "Manrope Variable", sans-serif; font-size: 14px; line-height: 1.5; word-spacing: 0.1em; font-kerning: normal; -webkit-font-smoothing: antialiased; }
.serif { font-family: "Libre Baskerville", serif; font-weight: 700; word-spacing: 0.02em; }
.mono { font-family: "Geist Mono Variable", monospace; font-variant-numeric: tabular-nums; word-spacing: 0; }
.nw, .lines div, .list div, .ctx, .note, .chips, .elabel, .ledger span, .glabel, .colhead, .footer { white-space: nowrap; }
.title { position: absolute; left: ${M}px; top: 26px; font-size: 32px; line-height: 1.2; letter-spacing: -0.01em; }
.subtitle { position: absolute; left: ${M}px; top: 70px; font-size: 15px; color: ${p.muted}; white-space: nowrap; }
.stamp { position: absolute; right: ${M}px; top: 32px; text-align: right; font-size: 13px; line-height: 1.7; color: ${p.muted}; }
.rule { position: absolute; left: ${M}px; right: ${M}px; height: 1px; background: ${p.rule}; }
.colhead { position: absolute; top: 114px; font-size: 13.5px; font-weight: 600; color: ${p.muted}; }
.box { position: absolute; border: 1px solid ${p.rule}; background: ${p.bg}; padding: 16px 16px; }
.box.key { border-left: 2px solid ${p.accent}; }
.h { font-size: 21px; line-height: 1.25; }
.h.small { font-size: 19px; }
.mono.h { font-size: 19px; font-weight: 600; }
.lines { margin-top: 12px; display: grid; gap: 5px; font-size: 14px; }
.foot { position: absolute; left: 16px; bottom: 14px; font-size: 13px; color: ${p.accent}; }
.list { margin-top: 10px; display: grid; gap: 3px; font-size: 13px; }
.list.compact { margin-top: 12px; gap: 5px; font-size: 12.5px; }
.note { margin-top: 10px; font-size: 13px; color: ${p.muted}; }
.note.tight { margin-top: 4px; }
.metric { margin-top: 10px; }
.fig { font-size: 15.5px; font-weight: 600; white-space: nowrap; }
.ctx { font-size: 13px; color: ${p.muted}; }
.ctx.gap { margin-top: 10px; }
.group { position: absolute; border: 1px solid ${p.rule}; background: ${p.band}; }
.glabel { position: absolute; left: 16px; top: 6px; font-size: 13.5px; font-weight: 600; color: ${p.muted}; }
.row { position: absolute; left: 0; right: 0; height: ${ROW_H}px; }
.num { position: absolute; left: 16px; top: 8px; font-size: 12.5px; color: ${p.muted}; }
.name { position: absolute; left: 48px; top: 4px; font-size: 18px; line-height: 1.3; }
.chips { position: absolute; left: 48px; top: 29px; font-size: 12.5px; color: ${p.muted}; }
.eval { position: absolute; right: 16px; top: 2px; font-size: 22px; font-weight: 500; line-height: 1.2; }
.elabel { position: absolute; right: 16px; top: 29px; font-size: 13px; color: ${p.muted}; }
.big { font-size: 32px; font-weight: 500; line-height: 1.1; }
.ledger { margin-top: 10px; display: grid; gap: 0; }
.ledger div { display: flex; justify-content: space-between; padding: 6px 0; border-top: 1px solid ${p.rule}; font-size: 13px; color: ${p.muted}; }
.ledger .mono { color: ${p.ink}; font-size: 14px; }
.wires { position: absolute; left: 0; top: 0; pointer-events: none; }
.footer { position: absolute; top: 612px; font-size: 12.5px; color: ${p.muted}; }
</style></head><body>
  <div class="serif title">${esc(title)}</div>
  <div class="subtitle">${subtitle}</div>
  <div class="mono stamp">${esc(stamp)}<br>Last verified ${esc(claims.last_verified)}</div>
  <div class="rule" style="top:104px"></div>
  <div class="colhead" style="left:${COL1.x}px">${isHub ? 'Entry point' : 'Baseline and credentials'}</div>
  <div class="colhead" style="left:${COL2.x}px">Flagship systems by domain group</div>
  <div class="colhead" style="left:${COL3.x}px">Parity contract</div>
  ${svg}
  ${col1}
  ${col2}
  ${col3}
  <div class="rule" style="top:${groupsBottom + 10}px"></div>
  <div class="mono footer" style="left:${M}px">Eval checks ${evalSum} = ${claims.verification.eval_checks_passed} · seed ${esc(v.seed)} · synthetic data only</div>
  <div class="mono footer" style="right:${M}px">${isHub ? 'docs/arch' : 'docs/systems'} · rendered from claims.json</div>
</body></html>`;
}

async function audit(page) {
  // Fail loudly on clipped or overlapping text boxes inside the canvas.
  return page.evaluate(() => {
    const issues = [];
    for (const el of document.querySelectorAll('body *:not(svg):not(svg *)')) {
      if (el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflow !== 'visible') issues.push(`clip: ${el.className}`);
      const r = el.getBoundingClientRect();
      if (r.width && (r.right > innerWidth + 0.5 || r.bottom > innerHeight + 0.5)) issues.push(`outside canvas: ${el.className}`);
    }
    // Every text node must stay inside its box or group, with no visible spill past a border.
    for (const box of document.querySelectorAll('.box, .group')) {
      const b = box.getBoundingClientRect();
      for (const el of box.querySelectorAll('*')) {
        if (el.childElementCount) continue;
        const r = el.getBoundingClientRect();
        if (!r.width) continue;
        if (r.left < b.left - 0.5 || r.right > b.right - 4 || r.bottom > b.bottom - 4)
          issues.push(`spill: ${el.className || el.tagName} "${el.textContent.trim().slice(0, 30)}"`);
      }
    }
    const [fl, fr] = [...document.querySelectorAll('.footer')].map((e) => e.getBoundingClientRect());
    if (fl.right > fr.left - 16) issues.push('footer overlap');
    const sub = document.querySelector('.subtitle').getBoundingClientRect();
    const stamp = document.querySelector('.stamp').getBoundingClientRect();
    if (sub.right > stamp.left - 16 && sub.top < stamp.bottom) issues.push('subtitle overlaps stamp');
    const rows = [...document.querySelectorAll('.row')];
    for (const row of rows) {
      const parts = ['.name', '.chips', '.eval', '.elabel'].map((s) => row.querySelector(s).getBoundingClientRect());
      const [name, chips, ev, el] = parts;
      if (name.right > ev.left - 8 || chips.right > el.left - 8) issues.push(`row overlap: ${row.textContent.trim().slice(0, 24)}`);
    }
    const fonts = [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family.replace(/"/g, ''));
    for (const want of ['Libre Baskerville', 'Manrope Variable', 'Geist Mono Variable'])
      if (!fonts.includes(want)) issues.push(`font not loaded: ${want}`);
    return issues;
  });
}

const targets = [
  { variant: 'hub', dir: join(ROOT, 'docs'), base: 'arch', copies: [join(ROOT, 'public', 'diagrams'), 'systems'] },
  ...(process.argv.includes('--include-profile') && existsSync(PROFILE_REPO)
    ? [{ variant: 'profile', dir: join(PROFILE_REPO, 'docs'), base: 'systems' }]
    : []),
];

const browser = await chromium.launch();
let failed = false;
try {
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: SCALE });
  for (const t of targets) {
    for (const mode of ['light', 'dark']) {
      await page.setContent(html(t.variant, PALETTES[mode]), { waitUntil: 'load' });
      await page.evaluate(() => document.fonts.ready);
      const issues = await audit(page);
      mkdirSync(t.dir, { recursive: true });
      const out = join(t.dir, `${t.base}-${mode}.png`);
      await page.screenshot({ path: out, type: 'png' });
      const kb = statSync(out).size / 1024;
      const sizeOk = kb > 20 && kb < 400;
      console.log(`${sizeOk && !issues.length ? 'ok  ' : 'FAIL'} ${out.replace(`${ROOT}/`, '')} ${kb.toFixed(1)} KB${issues.length ? ` ${issues.join('; ')}` : ''}`);
      if (!sizeOk || issues.length) failed = true;
      if (t.copies) {
        const [dir, base] = t.copies;
        mkdirSync(dir, { recursive: true });
        copyFileSync(out, join(dir, `${base}-${mode}.png`));
        console.log(`     copied to ${join(dir, `${base}-${mode}.png`).replace(`${ROOT}/`, '')}`);
      }
    }
  }
} finally {
  await browser.close();
}
process.exit(failed ? 1 : 0);
