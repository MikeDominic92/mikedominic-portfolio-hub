import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { resolveLinks, type FlagshipSlug } from '../src/links';

interface Flagship {
  index: string;
  name: string;
  eval: string;
  proof: string;
}
const claims = JSON.parse(readFileSync('claims.json', 'utf8'));
const byId = claims.flagships as Record<string, Flagship>;
const SHOWCASE_ORDER = ['ResolveGraph', 'GatewayPulse', 'OnboardBridge', 'AegisJIT', 'VendorAuditAI', 'GuardFlow'];
const ORIGIN = `http://127.0.0.1:${process.env.PREVIEW_PORT ?? 4173}`;
const KEY = 'portfoliohub:v2:theme';
const REPORT = join('qa-artifacts', 'qa-report.json');
const LENS_LABEL: Record<string, string> = {
  'support-rca': 'Support & SQL',
  solutions: 'Solutions & SSO',
  grc: 'IAM & GRC',
  'people-ai': 'People AI',
  gateway: 'LLM Reliability',
};
const SLUGS = Object.keys(byId);

async function checkConsultingLink(page: Page, container: string, mobile = false) {
  const link = page.locator(container).locator('a[data-kopai-link="true"]');
  await expect(link).toBeVisible();
  await expect(link).toHaveAttribute('href', claims.consulting.url);
  if (mobile) {
    const box = await link.boundingBox();
    expect(box?.width, `${container} KOPAI tap width`).toBeGreaterThanOrEqual(44);
    expect(box?.height, `${container} KOPAI tap height`).toBeGreaterThanOrEqual(44);
  }
}

function record(section: string, key: string, value: unknown): void {
  const data = existsSync(REPORT) ? JSON.parse(readFileSync(REPORT, 'utf8')) : { generated: 'playwright e2e', sections: {} };
  data.sections[section] ??= {};
  data.sections[section][key] = value;
  writeFileSync(REPORT, `${JSON.stringify(data, null, 2)}\n`);
}

function guard(page: Page) {
  const problems: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') problems.push(`console: ${m.text()}`);
  });
  page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`));
  page.on('request', (r) => {
    const u = r.url();
    if (!u.startsWith(ORIGIN) && !u.startsWith('data:') && !u.startsWith('blob:')) problems.push(`egress: ${u}`);
  });
  page.on('response', (r) => {
    if (r.status() >= 400) problems.push(`http ${r.status()}: ${r.url()}`);
  });
  return problems;
}

const visibleTitles = (page: Page) =>
  page.$$eval('#project-list .card-title', (els) => els.map((e) => e.textContent!.trim()));

const overflow = (page: Page) =>
  page.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, innerWidth: window.innerWidth }));

const orphanDots = (page: Page) =>
  page.evaluate(() => {
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    const rectOf = (node: Text, i: number) => {
      range.setStart(node, i);
      range.setEnd(node, i + 1);
      return range.getClientRects()[0];
    };
    const hits: string[] = [];
    let prev: DOMRect | undefined;
    let prevText = '';
    for (let n = walker.nextNode() as Text | null; n; n = walker.nextNode() as Text | null) {
      const s = n.data;
      for (let i = 0; i < s.length; i++) {
        if (!s[i].trim()) continue;
        const r = rectOf(n, i);
        if (!r || !r.width) continue;
        if (s[i] === '\u00b7' && prev && r.top > prev.bottom - 2) hits.push(`after "${prevText}"`);
        prev = r;
        prevText = s.slice(Math.max(0, i - 24), i + 1);
      }
    }
    return hits;
  });

const commandLines = (page: Page) =>
  page.$eval('.verify-cmd code', (code) => {
    const lh = parseFloat(getComputedStyle(code).lineHeight);
    const lines = code.textContent!.split('\n').length;
    return { lines, rendered: Math.round(code.getBoundingClientRect().height / lh) };
  });

async function claimParity(page: Page): Promise<string[]> {
  const pairs = await page.$$eval('[data-claim]', (els) =>
    els.map((e) => [e.getAttribute('data-claim')!, e.textContent!.trim()] as const),
  );
  const miss: string[] = [];
  for (const [path, text] of pairs) {
    const want = path.split('.').reduce<any>((o, k) => o?.[k], claims);
    if (String(want) !== text) miss.push(`${path}: page "${text}" vs claims "${want}"`);
  }
  expect(pairs.length).toBe(59);
  return miss;
}

test.describe('zero-JS first paint', () => {
  test.use({ javaScriptEnabled: false, viewport: { width: 1440, height: 900 } });

  test('static studio showcase renders completely without JavaScript', async ({ page }) => {
    const problems = guard(page);
    await page.goto('/');
    await expect(page.locator('h1')).toHaveText('AI support that ships without edits, and without leaks.');
    await expect(page.locator('[data-claim="identity.name"]')).toHaveText(claims.identity.name);
    await expect(page.locator('[data-claim="identity.role"]')).toHaveText(claims.identity.role);
    expect(await visibleTitles(page)).toEqual(SHOWCASE_ORDER);
    expect(await claimParity(page)).toEqual([]);
    for (const k of ['csat_sla', 'zero_edit', 'eval_lab'])
      await expect(page.locator(`[data-claim="baseline.${k}.value"]`)).toBeVisible();
    await expect(page.locator('.topnav a')).toHaveText(['Systems', 'Proof', 'Certifications', 'Contact']);
    await expect(page.locator('.hero a[data-kopai-link]')).toHaveCount(0);
    await expect(page.locator('.topbar a[data-kopai-link]')).toHaveCount(0);
    await checkConsultingLink(page, '.colophon');
    await expect(page.locator('a[href="https://github.com/MikeDominic92"]').first()).toBeVisible();
    await expect(page.locator('a[href="mailto:MDCheung92@gmail.com"]').first()).toBeVisible();

    const resolvedLinks = resolveLinks();
    expect(resolvedLinks.kopaiConsulting).toBe(claims.consulting.url);
    for (const [slug, f] of Object.entries(byId) as [FlagshipSlug, Flagship][]) {
      const card = page.locator(`#p-${slug}`);
      const links = resolvedLinks.flagships[slug];
      await expect(card.locator('.card-actions .btn-carbon')).toHaveText('Launch live app');
      await expect(card.locator('.card-actions .btn-carbon')).toHaveAttribute('href', links.app);
      await expect(card.locator('.card-links a').nth(0)).toHaveAttribute('href', links.landing);
      await expect(card.locator('.card-links a')).toHaveText(['Live Console', 'Architecture', 'GitHub Code']);
      await expect(card.locator('.eval')).toHaveText(f.eval);
    }
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://mikedominic-portfolio-26.netlify.app/');
    const diagram = page.locator('img.diagram-light');
    await diagram.scrollIntoViewIfNeeded();
    await expect(diagram).toBeVisible();
    expect(await diagram.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth)).toBe(2400);
    await expect(page.locator('#overview')).not.toContainText(/20261207|synthetic data/i);
    await expect(page.locator('#systems .showcase-head')).not.toContainText(/20261207|synthetic data/i);
    await expect(page.locator('#verification [data-claim="verification.seed"]')).toHaveText('20261207');
    await expect(page.locator('#verification table tbody tr')).toHaveCount(7);
    await expect(page.locator('#credentials [data-claim^="certifications."][data-claim$=".name"]')).toHaveCount(10);
    await expect(page.locator('.colophon')).toContainText('Last verified: 2026-12-12');
    await expect(page.locator('#theme-btn')).toBeHidden();
    const o = await overflow(page);
    expect(o.scrollWidth).toBeLessThanOrEqual(o.innerWidth);
    await diagram.evaluate((i: HTMLImageElement) => i.decode());
    await page.evaluate(() => window.scrollTo({ top: 0, left: 0, behavior: 'instant' }));
    await page.screenshot({ path: 'qa-artifacts/1440x900-nojs-full.png', fullPage: true });
    expect(problems).toEqual([]);
    record('zero_js', 'first_paint', { titles: SHOWCASE_ORDER.length, data_claim_parity: 'pass', overflow: o });
  });

  test('zero-JS mobile layout holds at 360x740', async ({ browser }) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    const problems = guard(page);
    await page.goto('/');
    await checkConsultingLink(page, '.colophon', true);
    expect(await visibleTitles(page)).toEqual(SHOWCASE_ORDER);
    const o = await overflow(page);
    expect(o.scrollWidth).toBeLessThanOrEqual(o.innerWidth);
    expect(problems).toEqual([]);
    await ctx.close();
  });
});

test.describe('role focus lenses', () => {
  const lensCases = Object.entries(claims.lenses as Record<string, { label: string; order: string[] }>);

  for (const [lens, { label }] of lensCases) {
    test(`?for=${lens} highlights matching band cleanly`, async ({ page }) => {
      const problems = guard(page);
      await page.goto(`/?for=${lens}`);
      await expect(page.locator(`.role-index a[data-lens="${lens}"]`)).toHaveAttribute('aria-current', 'true');
      await expect(page.locator(`.role-index a[data-lens="${lens}"]`)).toHaveText(LENS_LABEL[lens]);
      await expect(page.locator('#focus-note')).toBeVisible();
      await expect(page.locator('#focus-note')).toHaveText(`Role focus: ${LENS_LABEL[lens]}. Matched track highlighted below.`);
      await expect(page.locator('.role-band[data-active-band="true"]')).toHaveCount(1);
      expect(label.length).toBeGreaterThan(0);
      expect(problems).toEqual([]);
      record('lenses', `for=${lens}`, LENS_LABEL[lens]);
    });
  }

  test('?for=se normalizes to solutions track', async ({ page }) => {
    await page.goto('/?for=se');
    await expect(page.locator('#band-solutions')).toHaveAttribute('data-active-band', 'true');
  });

  test('every ?profile= preset maps without company names and loads only committed media', async ({ page }) => {
    const problems = guard(page);
    const aliases = Object.entries(claims.lens_aliases as Record<string, string>);
    const results: Record<string, string> = {};
    for (const [alias, lens] of aliases) {
      await page.goto(`/?profile=${alias}`);
      const activeBand = page.locator('.role-band[data-active-band="true"]');
      await expect(activeBand).toHaveCount(1);
      const note = (await page.locator('#focus-note').textContent()) ?? '';
      for (const word of alias.split('-')) {
        if (word.length > 3 && !['grc', 'solutions', 'support', 'gateway', 'people', 'compliance', 'automation', 'security', 'onboarding', 'provider', 'multi', 'skills', 'supply', 'chain', 'secrets', 'cloud', 'vendor', 'risk', 'desk', 'hris'].includes(word))
          expect(note.toLowerCase(), alias).not.toContain(word);
      }
      results[alias] = lens;
    }
    expect(await page.locator('img').count()).toBe(9);
    const cardImgSrcs = (await page.$$eval('#project-list .card-media img', (els) => els.map((i) => i.getAttribute('src')))).sort();
    expect(cardImgSrcs).toEqual(SLUGS.map((s) => `/previews/${s}.png`).sort());
    expect(problems).toEqual([]);
    record('lenses', 'profile_aliases', results);
  });

  test('?for= wins over ?profile=, and hostile values fall back to All Roles', async ({ page }) => {
    const problems = guard(page);
    await page.goto('/?for=gateway&profile=tines-grc-automation');
    await expect(page.locator('#band-support')).toHaveAttribute('data-active-band', 'true');
    for (const bad of ['%3Cscript%3Ex%3C%2Fscript%3E', 'constructor', '__proto__', 'toString', '1e309']) {
      await page.goto(`/?for=${bad}`);
      expect(await visibleTitles(page)).toEqual(SHOWCASE_ORDER);
      await expect(page.locator('#focus-note')).toBeHidden();
    }
    expect(problems).toEqual([]);
  });

  test('role links highlight track in place without a full reload', async ({ page }) => {
    const problems = guard(page);
    await page.goto('/');
    await page.evaluate(() => ((window as any).__noReload = true));
    await page.locator('.role-index a[data-lens="grc"]').click();
    await expect(page).toHaveURL(/\?for=grc$/);
    expect(await page.evaluate(() => (window as any).__noReload)).toBe(true);
    await expect(page.locator('#band-security')).toHaveAttribute('data-active-band', 'true');
    await page.locator('.role-index a[data-lens=""]').click();
    await expect(page).toHaveURL(`${ORIGIN}/`);
    await expect(page.locator('#focus-note')).toBeHidden();
    expect(problems).toEqual([]);
  });
});

const VIEWPORTS = [
  { name: '320x728', width: 320, height: 728, mobile: true },
  { name: '360x740', width: 360, height: 740, mobile: true },
  { name: '375x812', width: 375, height: 812, mobile: true },
  { name: '390x844', width: 390, height: 844, mobile: true },
  { name: '430x932', width: 430, height: 932, mobile: true },
  { name: '768x1024', width: 768, height: 1024, mobile: true },
  { name: '1024x768', width: 1024, height: 768, mobile: false },
  { name: '1440x900', width: 1440, height: 900, mobile: false },
  { name: '1920x1080', width: 1920, height: 1080, mobile: false },
];

test.describe('visual, layout, and accessibility matrix', () => {
  for (const vp of VIEWPORTS) {
    for (const scheme of ['light', 'dark'] as const) {
      test(`${vp.name} ${scheme}`, async ({ browser }) => {
        const ctx = await browser.newContext({
          viewport: { width: vp.width, height: vp.height },
          isMobile: vp.mobile,
          hasTouch: vp.mobile,
          colorScheme: scheme,
        });
        const page = await ctx.newPage();
        const problems = guard(page);
        await page.goto('/');
        await page.evaluate(() => document.fonts.ready);
        await page.waitForLoadState('networkidle');
        await checkConsultingLink(page, '.colophon', vp.mobile);

        const o = await overflow(page);
        expect(o.scrollWidth, 'horizontal overflow').toBeLessThanOrEqual(o.innerWidth);
        expect(await orphanDots(page), 'line opens with an orphan middle dot').toEqual([]);
        const cmd = await commandLines(page);
        expect(cmd.rendered, 'Verify commands broke mid-token').toBe(cmd.lines);

        await expect(page.locator(`img.diagram-${scheme}`)).toBeVisible();
        await expect(page.locator(`img.diagram-${scheme === 'light' ? 'dark' : 'light'}`)).toBeHidden();

        let smallTargets: string[] = [];
        if (vp.mobile) {
          smallTargets = await page.$$eval('a, button, summary, input:not([type=file])', (els) =>
            els
              .filter((e) => {
                const r = e.getBoundingClientRect();
                return r.width > 0 && r.height > 0 && r.bottom > 0 && getComputedStyle(e).visibility !== 'hidden';
              })
              .filter((e) => {
                const r = e.getBoundingClientRect();
                return r.height < 44 || r.width < 44;
              })
              .map((e) => `${e.tagName.toLowerCase()} "${e.textContent!.trim().slice(0, 30)}" ${Math.round(e.getBoundingClientRect().width)}x${Math.round(e.getBoundingClientRect().height)}`),
          );
          expect(smallTargets, 'touch targets under 44px').toEqual([]);
        }

        const fonts = await page.evaluate(() => {
          const loaded = [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family.replace(/"/g, ''));
          const families = new Set<string>();
          for (const el of document.querySelectorAll('body *')) families.add(getComputedStyle(el).fontFamily);
          const fam = (sel: string) => getComputedStyle(document.querySelector(sel)!).fontFamily;
          return {
            loaded: [...new Set(loaded)].sort(),
            inter: [...families].filter((f) => /\bInter\b/i.test(f)),
            h1: fam('h1'),
            body: fam('.hero-sub'),
            mono: fam('.eval'),
          };
        });
        expect(fonts.loaded).toEqual(['Geist Mono Variable', 'Libre Baskerville', 'Manrope Variable']);
        expect(fonts.inter).toEqual([]);
        expect(fonts.h1).toMatch(/^"?Libre Baskerville/);
        expect(fonts.body).toMatch(/^"?Manrope Variable/);
        expect(fonts.mono).toMatch(/^"?Geist Mono Variable/);
        const h1Children = await page.locator('h1 *').count();
        expect(h1Children, 'h1 has no mixed-font child spans').toBe(0);

        const glass = await page.$$eval(
          'header, main, footer, section, article, p, table, figure, .studio-card, .hero-frame',
          (els) => els.filter((e) => getComputedStyle(e).backdropFilter !== 'none').map((e) => e.className || e.tagName),
        );
        expect(glass, 'zero glass blur anywhere').toEqual([]);

        const square = await page.$$eval('.btn-carbon, .studio-card, .hero-frame, .diagram-frame', (els) =>
          els.filter((e) => getComputedStyle(e).borderRadius === '0px').map((e) => e.className),
        );
        expect(square, 'square-cornered controls').toEqual([]);
        const flat = await page.$$eval('.studio-card', (els) => els.filter((e) => getComputedStyle(e).boxShadow === 'none').length);
        expect(flat).toBe(0);
        const topbarHeight = await page.$eval('.topbar', (e) => e.getBoundingClientRect().height);
        expect(topbarHeight).toBe(64);

        const shots = page.locator('.hero-frame img, #project-list .card-media img');
        await expect(shots).toHaveCount(7);
        const previews: { src: string; natural: number; ratio: number }[] = [];
        for (let i = 0; i < 7; i++) {
          const img = shots.nth(i);
          await img.scrollIntoViewIfNeeded();
          await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth), { timeout: 15_000 }).toBeGreaterThan(0);
          previews.push(
            await img.evaluate((el: HTMLImageElement) => {
              const r = el.getBoundingClientRect();
              return {
                src: el.getAttribute('src')!,
                natural: el.naturalWidth,
                ratio: Math.round((r.width / r.height) * 100) / 100,
              };
            }),
          );
        }
        for (const p of previews) {
          expect(p.natural, p.src).toBe(1440);
          expect(p.ratio, p.src).toBeCloseTo(1.6, 1);
        }

        await page.evaluate(() => window.scrollTo(0, 0));
        const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag22aa']).analyze();
        const violations = axe.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
        expect(violations, 'axe WCAG 2.2 AA').toEqual([]);

        await page.locator(`img.diagram-${scheme}`).evaluate((i: HTMLImageElement) => i.decode());
        await page.evaluate(() => window.scrollTo({ top: 0, left: 0, behavior: 'instant' }));
        await page.screenshot({ path: `qa-artifacts/${vp.name}-${scheme}.png` });
        if (vp.name === '1440x900') {
          await page.evaluate(() => {
            const band = document.getElementById('band-solutions');
            if (band) window.scrollTo({ top: band.getBoundingClientRect().top + window.scrollY - 88, left: 0, behavior: 'instant' });
          });
          await page.screenshot({ path: `qa-artifacts/1440x900-showcase-${scheme}.png` });
          await page.evaluate(() => window.scrollTo({ top: 0, left: 0, behavior: 'instant' }));
        }
        if (!vp.mobile || scheme === 'light')
          await page.screenshot({ path: `qa-artifacts/${vp.name}-${scheme}-full.png`, fullPage: true });
        if (vp.name === '1440x900') {
          await page.goto('/?for=grc');
          await expect(page.locator('#band-security')).toHaveAttribute('data-active-band', 'true');
          const focusedAxe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag22aa']).analyze();
          const focusedViolations = focusedAxe.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
          expect(focusedViolations, 'axe WCAG 2.2 AA when ?for=grc active').toEqual([]);
        }

        expect(problems).toEqual([]);
        record('matrix', `${vp.name}-${scheme}`, {
          overflow: o,
          small_targets: smallTargets.length,
          axe_violations: violations.length,
          axe_passes: axe.passes.length,
          fonts: fonts.loaded,
          inter: fonts.inter.length,
          previews_loaded: previews.length,
          console_or_network_problems: problems.length,
        });
        await ctx.close();
      });
    }
  }

  test('manual theme toggle overrides OS scheme and swaps diagram cleanly', async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'light' });
    const page = await ctx.newPage();
    const problems = guard(page);
    await page.goto('/');
    await expect(page.locator('#theme-btn')).toHaveText('Dark Mode');
    await page.locator('#theme-btn').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect(page.locator('#theme-btn')).toHaveText('Light Mode');
    await expect(page.locator('img.diagram-dark')).toBeVisible();
    await expect(page.locator('img.diagram-light')).toBeHidden();
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor)).toBe('rgb(10, 10, 11)');
    await page.waitForFunction(() => !document.getAnimations().some((a) => a.playState === 'running'));
    const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag22aa']).analyze();
    expect(axe.violations.map((v) => [v.id, v.nodes.map((node) => node.target)])).toEqual([]);

    await page.emulateMedia({ colorScheme: 'dark' });
    await page.locator('#theme-btn').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await expect(page.locator('img.diagram-light')).toBeVisible();
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor)).toBe('rgb(247, 245, 240)');
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    expect(problems).toEqual([]);
    await ctx.close();
  });

  test('corrupt or blocked storage degrades cleanly without errors', async ({ browser }) => {
    const ctx = await browser.newContext();
    await ctx.addInitScript((k) => {
      if (location.search.includes('corrupt')) localStorage.setItem(k, 'bad_theme');
      if (location.search.includes('blocked'))
        Storage.prototype.setItem = () => {
          throw new DOMException('quota', 'QuotaExceededError');
        };
    }, KEY);
    const page = await ctx.newPage();
    const problems = guard(page);
    await page.goto('/?corrupt=1');
    await expect(page.locator('#theme-btn')).toHaveText('Dark Mode');
    await page.goto('/?blocked=1');
    await page.locator('#theme-btn').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    expect(problems).toEqual([]);
    await ctx.close();
  });
});

test.describe('build budget', () => {
  test('dist ships zero sourcemaps, compact JS under budget, and clean design tokens', () => {
    const walk = (dir: string): string[] =>
      readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? walk(join(dir, f)) : [join(dir, f)]));
    const files = walk('dist');
    const maps = files.filter((f) => f.endsWith('.map'));
    const js = files.filter((f) => f.endsWith('.js'));
    const jsBytes = js.reduce((n, f) => n + statSync(f).size, 0);
    const jsGzipBytes = js.reduce((n, f) => n + gzipSync(readFileSync(f), { level: 9 }).length, 0);
    const text = files
      .filter((f) => !/\.(png|woff2?|ico|jpe?g|gif|webp|webm|mp4)$/i.test(f))
      .map((f) => readFileSync(f, 'utf8'))
      .join('\n')
      .toLowerCase();
    const banned = ['Three.js', 'three.module', 'Next.js', '__NEXT_DATA__', 'MatrixRain', 'github-readme-stats', 'vercel.app', 'react-dom'].filter((b) =>
      text.includes(b.toLowerCase()),
    );
    const html = readFileSync('dist/index.html', 'utf8');
    const pngs = files.filter((f) => f.endsWith('.png')).map((f) => ({ f, kb: Math.round(statSync(f).size / 1024) }));
    expect(maps).toEqual([]);
    expect(jsBytes).toBeLessThan(6144);
    expect(jsGzipBytes).toBeLessThan(3072);
    expect(banned).toEqual([]);
    const offBrand = ['#6366f1', '#7c3aed', '#8b5cf6', '#7c5cff', '#080c14', '#0f1624', '#60a5fa', '#f6f8fc', 'fonts.googleapis', 'fonts.gstatic', 'fraunces', 'playfair', '"inter"'].filter((b) =>
      text.includes(b),
    );
    expect(offBrand).toEqual([]);
    expect(pngs.filter((p) => p.f.includes('previews')).length).toBe(6);
    expect(html).not.toMatch(/<script(?![^>]*\bsrc=)[^>]*>/i);
    expect(html).not.toMatch(/<style[\s>]|\sstyle="/i);
    for (const p of pngs) expect(p.kb, p.f).toBeLessThan(1024);
    record('build', 'budget', {
      files: files.length,
      maps: maps.length,
      js_bytes: jsBytes,
      js_gzip_bytes: jsGzipBytes,
      banned_runtime_strings: banned.length,
      off_brand_strings: offBrand.length,
      pngs,
    });
  });
});
