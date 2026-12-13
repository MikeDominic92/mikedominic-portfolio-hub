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
const flagships = Object.values(claims.flagships) as Flagship[];
const byId = claims.flagships as Record<string, Flagship>;
const DEFAULT_ORDER = flagships.map((f) => f.name);
const ORIGIN = `http://127.0.0.1:${process.env.PREVIEW_PORT ?? 4173}`;
const KEY = 'portfoliohub:v1:state';
const REPORT = join('qa-artifacts', 'qa-report.json');
// Visible pill labels; claims.json keeps the canonical lens keys and priorities.
const PILL: Record<string, string> = {
  'support-rca': 'Support & SQL',
  solutions: 'Solutions & SSO',
  grc: 'IAM & GRC',
  'people-ai': 'People AI',
  gateway: 'LLM Reliability',
};
const SLUGS = Object.keys(byId);

async function checkConsultingLink(page: Page, container: string, mobile = false) {
  const link = page.locator(container).getByRole('link', { name: 'KOPAI Consulting', exact: true });
  await expect(link).toBeVisible();
  await expect(link).toHaveAttribute('href', claims.consulting.url);
  if (mobile) {
    const box = await link.boundingBox();
    expect(box?.width, `${container} KOPAI tap width`).toBeGreaterThanOrEqual(44);
    expect(box?.height, `${container} KOPAI tap height`).toBeGreaterThanOrEqual(44);
  }
}

// qa-report.json is merged after every record so a worker restart never loses earlier results.
function record(section: string, key: string, value: unknown): void {
  const data = existsSync(REPORT) ? JSON.parse(readFileSync(REPORT, 'utf8')) : { generated: 'playwright e2e', sections: {} };
  data.sections[section] ??= {};
  data.sections[section][key] = value;
  writeFileSync(REPORT, `${JSON.stringify(data, null, 2)}\n`);
}

// Fails any test on console errors, page errors, non-local requests, or HTTP >= 400.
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
  page.$$eval('#project-list > li:not([hidden]) .project-title', (els) => els.map((e) => e.textContent!.trim()));

const overflow = (page: Page) =>
  page.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, innerWidth: window.innerWidth }));

// A middle dot is orphaned when it renders on a later line than the visible character before it.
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

// Each command in the Reproduce block must occupy exactly one rendered line.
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
  expect(pairs.length).toBeGreaterThanOrEqual(40);
  return miss;
}

test.describe('zero-JS first paint', () => {
  test.use({ javaScriptEnabled: false, viewport: { width: 1440, height: 900 } });

  test('static showcase renders completely without JavaScript', async ({ page }) => {
    const problems = guard(page);
    await page.goto('/');
    await expect(page.locator('h1')).toHaveText('Michael Hoang');
    await expect(page.locator('#role-line')).toHaveText(claims.identity.role);
    expect(await visibleTitles(page)).toEqual(DEFAULT_ORDER);
    expect(await claimParity(page)).toEqual([]);
    for (const k of ['csat_sla', 'zero_edit', 'eval_lab'])
      await expect(page.locator(`[data-claim="baseline.${k}.value"]`)).toBeVisible();
    await expect(page.locator('.hero-ctas a')).toHaveText([
      'Explore 6 Live Systems', 'KOPAI Consulting \u2197',
    ]);
    await expect(page.locator('.topnav a')).toHaveText(['Systems', 'Verification', 'Background', 'KOPAI \u2197']);
    await checkConsultingLink(page, '.hero-ctas');
    await checkConsultingLink(page, '.topnav');
    await expect(page.locator('a[href="https://github.com/MikeDominic92"]').first()).toBeVisible();
    await expect(page.locator('a[href="mailto:MDCheung92@gmail.com"]').first()).toBeVisible();
    const resolvedLinks = resolveLinks();
    expect(resolvedLinks.kopaiConsulting).toBe(claims.consulting.url);
    for (const [slug, f] of Object.entries(byId) as [FlagshipSlug, Flagship][]) {
      const row = page.locator('#project-list > li', { has: page.locator('.project-title', { hasText: f.name }) });
      const links = resolvedLinks.flagships[slug];
      await expect(row.locator('.project-links a')).toHaveText(['Launch Live App', links.landingLabel, 'GitHub Code', 'Architecture']);
      await expect(row.locator('.project-links a').nth(0)).toHaveAttribute('href', links.app);
      await expect(row.locator('.project-links a').nth(1)).toHaveAttribute('href', links.landing);
      await expect(row.locator('.test-pill')).toHaveText('30s Browser Test');
      await expect(row.locator('.eval')).toHaveText(f.eval);
    }
    await expect(page.locator(`.project-links a[href="${resolvedLinks.flagships.vendorauditai.app}"]`)).toHaveCount(1);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://mikedominic-portfolio-26.netlify.app/');
    const diagram = page.locator('img.diagram-light');
    await diagram.scrollIntoViewIfNeeded();
    await expect(diagram).toBeVisible();
    expect(await diagram.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth)).toBe(2400);
    await expect(page.locator('#overview')).not.toContainText(/20261207|synthetic data/i);
    await expect(page.locator('#systems .section-head')).not.toContainText(/20261207|synthetic data/i);
    await expect(page.locator('#verification [data-claim="verification.seed"]')).toHaveText('20261207');
    await expect(page.locator('#verification table tbody tr')).toHaveCount(6);
    await expect(page.locator('#credentials [data-claim^="certifications."][data-claim$=".name"]')).toHaveCount(10);
    await expect(page.locator('#decisions .decisions > li')).toHaveCount(3);
    await expect(page.locator('.colophon')).toContainText('Last verified: 2026-12-12');
    // Controls that need JavaScript stay out of the zero-JS page instead of rendering dead buttons.
    await expect(page.locator('#theme-btn')).toBeHidden();
    await expect(page.locator('#system-filter')).toBeHidden();
    for (const reel of await page.locator('.shot-reel').all()) {
      await expect(reel).toBeHidden();
    }
    const o = await overflow(page);
    expect(o.scrollWidth).toBeLessThanOrEqual(o.innerWidth);
    await diagram.evaluate((i: HTMLImageElement) => i.decode());
    await page.evaluate(() => window.scrollTo({ top: 0, left: 0, behavior: 'instant' }));
    await page.screenshot({ path: 'qa-artifacts/1440x900-nojs-full.png', fullPage: true });
    expect(problems).toEqual([]);
    record('zero_js', 'first_paint', { titles: DEFAULT_ORDER.length, data_claim_parity: 'pass', overflow: o });
  });

  test('zero-JS mobile layout holds at 360x740', async ({ browser }) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    const problems = guard(page);
    await page.goto('/');
    await checkConsultingLink(page, '.hero-ctas', true);
    expect(await visibleTitles(page)).toEqual(DEFAULT_ORDER);
    const o = await overflow(page);
    expect(o.scrollWidth).toBeLessThanOrEqual(o.innerWidth);
    expect(problems).toEqual([]);
    await ctx.close();
  });
});

test.describe('focus lenses', () => {
  const lensCases = Object.entries(claims.lenses as Record<string, { label: string; order: string[] }>);

  for (const [lens, { label, order }] of lensCases) {
    test(`?for=${lens} floats ${order.map((id) => byId[id].name).join(' then ')} to the top`, async ({ page }) => {
      const problems = guard(page);
      await page.goto(`/?for=${lens}`);
      const titles = await visibleTitles(page);
      const want = order.map((id) => byId[id].name);
      expect(titles.slice(0, want.length)).toEqual(want);
      expect(titles).toHaveLength(6);
      const breakRow = page.locator('#project-list > li[data-group-break="true"]');
      await expect(breakRow).toHaveCount(1);
      expect(await page.locator('#project-list > li').nth(want.length).getAttribute('data-group-break')).toBe('true');
      await expect(page.locator('#focus-note')).toBeVisible();
      await expect(page.locator('#focus-note')).toHaveText(`Focus: ${PILL[lens]}. Closest matches listed first.`);
      await expect(page.locator(`.lenses a[data-lens="${lens}"]`)).toHaveAttribute('aria-current', 'true');
      await expect(page.locator(`.lenses a[data-lens="${lens}"]`)).toHaveText(PILL[lens]);
      expect(label.length).toBeGreaterThan(0);
      await expect(page.locator('#index-status')).toHaveText(`Showing 6 of 6 systems · ${PILL[lens]} lens.`);
      expect(problems).toEqual([]);
      record('lenses', `for=${lens}`, titles);
    });
  }

  test('?for=se normalizes to the solutions lens', async ({ page }) => {
    await page.goto('/?for=se');
    expect((await visibleTitles(page)).slice(0, 2)).toEqual(['OnboardBridge', 'ResolveGraph']);
  });

  test('every ?profile= preset maps to its neutral lens with zero logos or company names', async ({ page }) => {
    const problems = guard(page);
    const aliases = Object.entries(claims.lens_aliases as Record<string, string>);
    const results: Record<string, string> = {};
    for (const [alias, lens] of aliases) {
      await page.goto(`/?profile=${alias}`);
      const first = (await visibleTitles(page))[0];
      expect(first, alias).toBe(byId[claims.lenses[lens].order[0]].name);
      const note = (await page.locator('#focus-note').textContent()) ?? '';
      for (const word of alias.split('-')) {
        if (word.length > 3 && !['grc', 'solutions', 'support', 'gateway', 'people', 'compliance', 'automation', 'security', 'onboarding', 'provider', 'multi', 'skills', 'supply', 'chain', 'secrets', 'cloud', 'vendor', 'risk', 'desk', 'hris'].includes(word))
          expect(note.toLowerCase(), alias).not.toContain(word);
      }
      results[alias] = first;
    }
    expect((await visibleTitles(page)).length).toBe(6);
    // Exactly the two diagrams plus the six committed app screenshots: no logos or company images.
    expect(await page.locator('img').count()).toBe(8);
    expect((await page.$$eval('img:not(.diagram-light):not(.diagram-dark)', (els) => els.map((i) => i.getAttribute('src')))).sort()).toEqual(
      SLUGS.map((s) => `/previews/${s}.png`).sort(),
    );
    await page.goto('/?profile=tines-grc-automation');
    expect((await visibleTitles(page)).slice(0, 2)).toEqual(['AegisJIT', 'VendorAuditAI']);
    await page.goto('/?profile=ethena-compliance-saas');
    expect((await visibleTitles(page))[0]).toBe('OnboardBridge');
    expect(problems).toEqual([]);
    record('lenses', 'profile_aliases', results);
  });

  test('?for= wins over ?profile=, and hostile values fall back to All', async ({ page }) => {
    const problems = guard(page);
    await page.goto('/?for=gateway&profile=tines-grc-automation');
    expect((await visibleTitles(page))[0]).toBe('GatewayPulse');
    for (const bad of ['%3Cscript%3Ex%3C%2Fscript%3E', 'constructor', '__proto__', 'toString', '1e309']) {
      await page.goto(`/?for=${bad}`);
      expect(await visibleTitles(page)).toEqual(DEFAULT_ORDER);
      await expect(page.locator('#focus-note')).toBeHidden();
    }
    expect(problems).toEqual([]);
  });

  test('lens links reorder in place without a full reload', async ({ page }) => {
    const problems = guard(page);
    await page.goto('/');
    await page.evaluate(() => ((window as any).__noReload = true));
    await page.locator('.lenses a[data-lens="grc"]').click();
    await expect(page).toHaveURL(/\?for=grc$/);
    expect(await page.evaluate(() => (window as any).__noReload)).toBe(true);
    expect((await visibleTitles(page)).slice(0, 2)).toEqual(['AegisJIT', 'VendorAuditAI']);
    await page.locator('.lenses a[data-lens=""]').click();
    await expect(page).toHaveURL(`${ORIGIN}/`);
    expect(await visibleTitles(page)).toEqual(DEFAULT_ORDER);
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
        await checkConsultingLink(page, '.hero-ctas', vp.mobile);
        await checkConsultingLink(page, '.colophon', vp.mobile);
        if (!vp.mobile) await checkConsultingLink(page, '.topnav');

        const o = await overflow(page);
        expect(o.scrollWidth, 'horizontal overflow').toBeLessThanOrEqual(o.innerWidth);
        expect(await orphanDots(page), 'line opens with an orphan middle dot').toEqual([]);
        const figureLines = await page.$$eval('.figure .nw', (els) => {
          const range = document.createRange();
          return els.map((el) => {
            range.selectNodeContents(el);
            return range.getClientRects().length;
          });
        });
        expect(figureLines, '99% CSAT, 100% SLA and zero-edit each occupy one line').toEqual([1, 1, 1]);
        const cmd = await commandLines(page);
        expect(cmd.rendered, 'Reproduce commands broke mid-token').toBe(cmd.lines);

        // The visible diagram follows the OS scheme with zero JS involvement.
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
            body: fam('.lead'),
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
          'main, section, p, table, th, td, pre, figure, ol, ul, li, .project, .directory, .colophon',
          (els) => els.filter((e) => getComputedStyle(e).backdropFilter !== 'none').map((e) => e.className || e.tagName),
        );
        expect(glass, 'backdrop-filter behind content').toEqual([]);

        // SaaS depth: rounded cards and controls, a bordered surface, and a soft shadow on every product card.
        const square = await page.$$eval('.btn, .chips li, .project, .diagram, .proof-card, .browser, .lenses a', (els) =>
          els.filter((e) => getComputedStyle(e).borderRadius === '0px').map((e) => e.className),
        );
        expect(square, 'square-cornered controls').toEqual([]);
        const flat = await page.$$eval('.project', (els) => els.filter((e) => getComputedStyle(e).boxShadow === 'none').length);
        expect(flat).toBe(0);
        // Top bar is opaque matte (zero glass-on-glass); LiquidGlass popover is the sole optical blur surface.
        const topSelfGlass = await page.$eval('.topbar', (e) => getComputedStyle(e).backdropFilter);
        expect(topSelfGlass).toBe('none');
        const topBeforeGlass = await page.$eval('.topbar', (e) => getComputedStyle(e, '::before').backdropFilter);
        expect(topBeforeGlass).toBe('none');
        const popGlass = await page.$eval('#state-popover', (e) => getComputedStyle(e).backdropFilter);
        expect(popGlass).toContain('blur');
        const topbarHeight = await page.$eval('.topbar', (e) => e.getBoundingClientRect().height);
        expect(topbarHeight).toBe(64);
        // All 6 passing eval bars fill 100% width and video reels omit static autoplay.
        const covWidths = await page.$$eval('.cov-fill', (els) => els.map((e) => e.getAttribute('width')));
        expect(covWidths).toEqual(['100', '100', '100', '100', '100', '100']);
        const reelAttrs = await page.$$eval('.shot-reel', (els) =>
          els.map((e) => ({ autoplay: e.hasAttribute('autoplay'), preload: e.getAttribute('preload') })),
        );
        expect(reelAttrs).toHaveLength(6);
        for (const r of reelAttrs) {
          expect(r.autoplay).toBe(false);
          expect(r.preload).toBe('none');
        }

        // All six app screenshots load from this origin inside browser frames at 16:10.
        const shots = page.locator('#project-list .shot img');
        await expect(shots).toHaveCount(6);
        const previews: { src: string; natural: number; ratio: number; frame: boolean; loading: string }[] = [];
        for (let i = 0; i < 6; i++) {
          const img = shots.nth(i);
          await img.scrollIntoViewIfNeeded();
          await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth), { timeout: 15_000 }).toBeGreaterThan(0);
          previews.push(
            await img.evaluate((el: HTMLImageElement) => {
              const r = el.parentElement!.getBoundingClientRect();
              return {
                src: el.getAttribute('src')!,
                natural: el.naturalWidth,
                ratio: Math.round((r.width / r.height) * 100) / 100,
                frame: !!el.closest('.browser')?.querySelector('.browser-bar .url')?.textContent?.endsWith('.netlify.app'),
                loading: el.loading,
              };
            }),
          );
        }
        expect(previews.map((p) => p.src)).toEqual(SLUGS.map((s) => `/previews/${s}.png`));
        for (const p of previews) {
          expect(p.natural, p.src).toBe(1440);
          expect(p.ratio, p.src).toBeCloseTo(1.6, 1);
          expect(p.frame, p.src).toBe(true);
        }
        expect(previews.map((p) => p.loading)).toEqual(['eager', 'lazy', 'lazy', 'lazy', 'lazy', 'lazy']);
        await page.evaluate(() => window.scrollTo(0, 0));

        const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag22aa']).analyze();
        const violations = axe.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
        expect(violations, 'axe WCAG 2.2 AA').toEqual([]);

        await page.locator(`img.diagram-${scheme}`).evaluate((i: HTMLImageElement) => i.decode());
        await page.screenshot({ path: `qa-artifacts/${vp.name}-${scheme}.png` });
        if (!vp.mobile || scheme === 'light')
          await page.screenshot({ path: `qa-artifacts/${vp.name}-${scheme}-full.png`, fullPage: true });
        if (vp.name === '1440x900') {
          await page.locator('#state-btn').click();
          await expect(page.locator('#state-popover')).toBeVisible();
          await page.screenshot({ path: `qa-artifacts/1440x900-popover-${scheme}.png`, animations: 'disabled' });
        }

        expect(problems).toEqual([]);
        record('matrix', `${vp.name}-${scheme}`, {
          overflow: o,
          small_targets: smallTargets.length,
          axe_violations: violations.length,
          axe_passes: axe.passes.length,
          fonts: fonts.loaded,
          inter: fonts.inter.length,
          backdrop_on_content: glass.length,
          previews_loaded: previews.filter((p) => p.natural > 0).length,
          console_or_network_problems: problems.length,
        });
        await ctx.close();
      });
    }
  }

  test('manual theme toggle overrides the OS scheme and swaps the diagram instantly', async ({ browser }) => {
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
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor)).toBe('rgb(11, 11, 12)');
    // The header background switches immediately while link colors are still changing.
    await page.waitForFunction(() => !document.getAnimations().some((animation) => animation.playState === 'running'));
    const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag22aa']).analyze();
    expect(axe.violations.map((v) => [v.id, v.nodes.map((node) => node.target)])).toEqual([]);
    // Explicit light wins over an OS dark preference too.
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.locator('#theme-btn').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await expect(page.locator('img.diagram-light')).toBeVisible();
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor)).toBe('rgb(250, 249, 246)');
    expect(problems).toEqual([]);
    record('theme', 'manual_toggle', { dark_axe_violations: axe.violations.length, overrides_os: true });
    await ctx.close();
  });
});

test.describe('live filter mutation fuzz', () => {
  test('hostile, huge, unicode, and domain inputs filter deterministically with zero errors', async ({ page }) => {
    const problems = guard(page);
    page.on('dialog', (d) => {
      problems.push(`dialog: ${d.message()}`);
      void d.dismiss();
    });
    await page.goto('/');
    const scriptsBefore = await page.locator('script').count();
    const input = page.locator('#system-filter');
    const cases = [
      '',
      'a'.repeat(10000),
      '\u{1F642} مرحبا',
      '<script>x</script>',
      '<img src=x onerror="window.__xss=1">',
      '-1',
      '1e309',
      'SAML',
      'OSCAL',
      'sse',
      '   ',
    ];
    const results: Record<string, number> = {};
    for (const value of cases) {
      await input.fill(value);
      const expected = await page.$$eval(
        '#project-list > li',
        (els, q) => els.filter((e) => !q || e.textContent!.toLowerCase().includes(q)).map((e) => e.querySelector('.project-title')!.textContent!.trim()),
        value.trim().toLowerCase(),
      );
      const shown = await visibleTitles(page);
      expect(shown.sort(), value.slice(0, 20)).toEqual(expected.sort());
      await expect(page.locator('#index-status')).toContainText(`Showing ${shown.length} of 6 systems`);
      const alert = page.locator('#empty-alert');
      if (shown.length === 0) {
        await expect(alert).toBeVisible();
        await expect(alert).toHaveAttribute('role', 'alert');
        await expect(alert).toContainText('No system matches this filter');
      } else {
        await expect(alert).toBeHidden();
      }
      results[value.length > 24 ? `${value.slice(0, 8)}...(${value.length})` : value] = shown.length;
    }
    expect(results['SAML']).toBe(1);
    await input.fill('SAML');
    expect(await visibleTitles(page)).toEqual(['OnboardBridge']);
    await input.fill('OSCAL');
    expect(await visibleTitles(page)).toEqual(['AegisJIT']);
    expect(await page.evaluate(() => (window as any).__xss)).toBeUndefined();
    expect(await page.locator('script').count()).toBe(scriptsBefore);
    expect(await page.locator('#project-list script').count()).toBe(0);
    expect(await page.$$eval('#project-list img', (els) => els.map((i) => i.getAttribute('src')))).toEqual(SLUGS.map((s) => `/previews/${s}.png`));
    expect(await page.locator('#project-list [onerror]').count()).toBe(0);
    expect(problems).toEqual([]);
    record('fuzz', 'visible_rows_by_input', results);
  });
});

test.describe('persistence, reset, export, and import', () => {
  test('theme, lens, and filter survive reload, and Reset Demo restores defaults', async ({ page }) => {
    const problems = guard(page);
    await page.goto('/');
    await page.locator('#theme-btn').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.locator('.lenses a[data-lens="grc"]').click();
    // The view transition commits the lens URL after the click handler returns.
    await expect(page).toHaveURL(/\?for=grc$/);
    await page.locator('#system-filter').fill('OSCAL');
    await page.reload();

    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect(page).toHaveURL(/\?for=grc$/);
    await expect(page.locator('.lenses a[data-lens="grc"]')).toHaveAttribute('aria-current', 'true');
    await expect(page.locator('#system-filter')).toHaveValue('OSCAL');
    expect(await visibleTitles(page)).toEqual(['AegisJIT']);
    const stored = JSON.parse((await page.evaluate((k) => localStorage.getItem(k), KEY))!);
    expect(stored).toEqual({ v: 1, seed: 20261207, theme: 'dark', focus: 'grc', query: 'OSCAL' });

    // Stored focus also applies on a bare URL.
    await page.goto('/');
    expect((await visibleTitles(page))[0]).toBe('AegisJIT');

    await page.locator('#reset-demo-btn').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'auto');
    await expect(page).toHaveURL(`${ORIGIN}/`);
    await expect(page.locator('#system-filter')).toHaveValue('');
    expect(await visibleTitles(page)).toEqual(DEFAULT_ORDER);
    expect(await page.$$eval('#project-list > li .project-num', (e) => e.map((n) => n.textContent))).toEqual(
      flagships.map((f) => f.index),
    );
    await expect(page.locator('#focus-note')).toBeHidden();
    await expect(page.locator('#project-list > li[data-group-break]')).toHaveCount(0);
    expect(await page.evaluate((k) => localStorage.getItem(k), KEY)).toBeNull();
    await page.reload();
    expect(await visibleTitles(page)).toEqual(DEFAULT_ORDER);
    await expect(page.locator('#theme-btn')).toHaveText('Dark Mode');
    expect(problems).toEqual([]);
    record('persistence', 'reload_and_reset', { persisted: stored, reset: 'default order 01..06, auto theme, empty filter, key removed' });
  });

  test('Export State and Import State round-trip, and malformed files are refused politely', async ({ page }, info) => {
    const problems = guard(page);
    await page.goto('/?for=people-ai');
    await page.locator('#theme-btn').click();
    await page.locator('#system-filter').fill('PII');
    await page.locator('#state-btn').click();
    await expect(page.locator('#state-popover')).toBeVisible();
    await expect(page.locator('#state-btn')).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('#state-btn')).toHaveAttribute('data-glass-morphing', 'true');
    await expect(page.locator('#state-popover .lg-studio-link')).toHaveAttribute('href', resolveLinks().unifiedStudio);
    await expect(page.locator('#state-popover [data-kopai-link]')).toHaveAttribute('href', claims.consulting.url);
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.locator('.menu-panel [data-act="export"]').click(),
    ]);
    expect(download.suggestedFilename()).toBe('portfoliohub-state.json');
    const exportedPath = info.outputPath('exported.json');
    await download.saveAs(exportedPath);
    const exported = JSON.parse(readFileSync(exportedPath, 'utf8'));
    expect(exported).toEqual({ v: 1, seed: 20261207, theme: 'dark', focus: 'people-ai', query: 'PII' });

    await page.locator('#menu-reset-btn').click();
    await expect(page).toHaveURL(`${ORIGIN}/`);
    expect(await visibleTitles(page)).toEqual(DEFAULT_ORDER);
    await page.locator('#import-file').setInputFiles(exportedPath);
    await expect(page.locator('#state-note')).toHaveText('State imported.');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect(page).toHaveURL(/\?for=people-ai$/);
    await expect(page.locator('#system-filter')).toHaveValue('PII');
    expect((await visibleTitles(page))[0]).toBe('GuardFlow');

    for (const bad of ['{not json', '{"v":2,"seed":20261207,"theme":"dark","focus":"","query":""}', '{"v":1,"seed":1,"theme":"dark","focus":"","query":""}', '[]', 'null']) {
      await page.locator('#import-file').setInputFiles({ name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from(bad) });
      await expect(page.locator('#state-note')).toHaveText('Import skipped: invalid state file.');
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
      expect((await visibleTitles(page))[0]).toBe('GuardFlow');
    }
    await page.keyboard.press('Escape');
    await expect(page.locator('#state-popover')).toBeHidden();
    await expect(page.locator('#state-btn')).toBeFocused();
    await expect(page.locator('#state-btn')).toHaveAttribute('aria-expanded', 'false');
    expect(problems).toEqual([]);
    record('persistence', 'export_import', { exported, malformed_refused: 5 });
  });

  test('corrupt storage and blocked storage degrade to defaults without errors', async ({ browser }) => {
    const ctx = await browser.newContext();
    await ctx.addInitScript((k) => {
      if (location.search.includes('corrupt')) localStorage.setItem(k, '{"v":1,"seed":20261207,"theme":"neon"');
      if (location.search.includes('blocked'))
        Storage.prototype.setItem = () => {
          throw new DOMException('quota', 'QuotaExceededError');
        };
    }, KEY);
    const page = await ctx.newPage();
    const problems = guard(page);
    await page.goto('/?corrupt=1');
    expect(await visibleTitles(page)).toEqual(DEFAULT_ORDER);
    await expect(page.locator('#theme-btn')).toHaveText('Dark Mode');
    await page.goto('/?blocked=1');
    await page.locator('#theme-btn').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.locator('#state-btn').click();
    await expect(page.locator('#state-note')).toHaveText('Storage blocked: state lasts for this tab only.');
    expect(problems).toEqual([]);
    await ctx.close();
  });
});

test.describe('build budget', () => {
  test('dist ships zero sourcemaps, under 6144 B raw / 3072 B gzipped JS, and no heavyweight runtimes', () => {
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
    // Palette and type discipline: no generic purple accents, no CDN fonts, no off-system families.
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
      js_budget_raw: 6144,
      js_budget_gzip: 3072,
      banned_runtime_strings: banned.length,
      off_brand_strings: offBrand.length,
      pngs,
    });
  });

  test('Grid and Rows view switcher transforms showcase layout cleanly across desktop, tablet, and mobile', async ({ page }) => {
    const problems = guard(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    const gridCols = await page.$eval('#project-list', (el) => getComputedStyle(el).gridTemplateColumns.split(' ').length);
    expect(gridCols).toBe(3);
    await page.locator('#view-rows').click();
    await expect(page.locator('#view-rows')).toBeChecked();
    const rowCols = await page.$eval('#project-list', (el) => getComputedStyle(el).gridTemplateColumns.split(' ').length);
    expect(rowCols).toBe(1);
    const o = await overflow(page);
    expect(o.scrollWidth).toBeLessThanOrEqual(o.innerWidth);
    const firstShotRatio = await page.$eval('#project-list .shot', (el) => {
      const r = el.getBoundingClientRect();
      return Math.round((r.width / r.height) * 100) / 100;
    });
    expect(firstShotRatio).toBeCloseTo(1.6, 1);
    const clippedSummaries = await page.$$eval('#project-list .project-summary', (els) =>
      els.filter((el) => el.scrollHeight > el.clientHeight + 2).map((el) => el.textContent?.slice(0, 32)),
    );
    expect(clippedSummaries, 'Rows mode must render full descriptions without clipped lines').toEqual([]);
    await page.locator('#systems').scrollIntoViewIfNeeded();
    await page.screenshot({ path: 'qa-artifacts/1440x900-rows-light.png' });

    // Tablet (768x1024): Grid uses 2 columns and Rows switches to compact horizontal 1-col rows.
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.locator('#view-grid').click();
    expect(await page.$eval('#project-list', (el) => getComputedStyle(el).gridTemplateColumns.split(' ').length)).toBe(2);
    await page.locator('#view-rows').click();
    expect(await page.$eval('#project-list', (el) => getComputedStyle(el).gridTemplateColumns.split(' ').length)).toBe(1);
    await page.locator('#p-resolvegraph').scrollIntoViewIfNeeded();
    await page.screenshot({ path: 'qa-artifacts/768x1024-rows-light.png' });
    const tabOverflow = await overflow(page);
    expect(tabOverflow.scrollWidth).toBeLessThanOrEqual(tabOverflow.innerWidth);

    // Mobile (390x844): Rows condenses cards into compact ledger rows without horizontal overflow.
    await page.setViewportSize({ width: 390, height: 844 });
    await page.locator('#view-grid').click();
    const gridH = await page.$eval('#p-resolvegraph', (el) => el.getBoundingClientRect().height);
    await page.locator('#view-rows').click();
    const rowH = await page.$eval('#p-resolvegraph', (el) => el.getBoundingClientRect().height);
    expect(rowH).toBeLessThan(gridH - 120);
    const mobOverflow = await overflow(page);
    expect(mobOverflow.scrollWidth).toBeLessThanOrEqual(mobOverflow.innerWidth);

    // Compact Mobile (320x728): Rows titles remain single-line and unbroken with zero horizontal overflow.
    await page.setViewportSize({ width: 320, height: 728 });
    await page.locator('#p-resolvegraph').scrollIntoViewIfNeeded();
    await page.screenshot({ path: 'qa-artifacts/320x728-rows-light.png' });
    const wrappedTitles = await page.$$eval('#project-list .project-title', (els) =>
      els
        .filter((el) => {
          const lh = parseFloat(getComputedStyle(el).lineHeight);
          return el.getBoundingClientRect().height > lh * 1.45;
        })
        .map((el) => el.textContent?.trim()),
    );
    expect(wrappedTitles, 'Rows mode titles at 320px must stay unbroken on one line').toEqual([]);
    const minOverflow = await overflow(page);
    expect(minOverflow.scrollWidth).toBeLessThanOrEqual(minOverflow.innerWidth);
    expect(problems).toEqual([]);
  });
});
