// Optional progressive enhancement for the static showcase page.
// The page is complete without this file; it adds LiquidGlass popover morphing,
// theme, lens View Transitions, filter, offscreen video reel pausing, and state tools.

import { initLiquidGlassPopovers, isReducedMotion, reducedMotionQuery } from './liquidglass-popover';

type Theme = 'auto' | 'light' | 'dark';
interface State {
  v: 1;
  seed: 20261207;
  theme: Theme;
  focus: string;
  query: string;
}

const KEY = 'portfoliohub:v1:state';
const D = document;
const H = history;
const LS = localStorage;
const fresh = (): State => ({ v: 1, seed: 20261207, theme: 'auto', focus: '', query: '' });

const $ = <T extends HTMLElement = HTMLElement>(id: string) => D.getElementById(id) as T;
const qsa = <T extends HTMLElement = HTMLElement>(sel: string) => [...D.querySelectorAll<T>(sel)];
const root = D.documentElement;
const list = $('project-list');
const rows = [...list.children] as HTMLElement[];
const input = $<HTMLInputElement>('system-filter');
const file = $<HTMLInputElement>('import-file');
const lenses = qsa<HTMLAnchorElement>('[data-lens]');
const dark = matchMedia('(prefers-color-scheme:dark)');

// Progressive View Transitions helper; cleanly skipped when reduced motion is preferred.
const vt = (fn: () => void) => {
  const start = (D as { startViewTransition?: (cb: () => void) => unknown }).startViewTransition;
  start && !isReducedMotion() ? start.call(D, fn) : fn();
};

const norm = (raw: unknown): string => {
  const v = String(raw).trim().toLowerCase();
  const d = lenses.find((a) => a.dataset.order && (a.dataset.lens == v || a.dataset.alias!.split(' ').includes(v)));
  return d ? d.dataset.lens! : '';
};

const valid = (o: any): State | null =>
  o?.v === 1 &&
  o.seed === 20261207 &&
  ['auto', 'light', 'dark'].includes(o.theme) &&
  typeof o.query == 'string' &&
  o.query.length <= 1e4
    ? { ...fresh(), theme: o.theme, focus: norm(o.focus), query: o.query }
    : null;

const notify = (msg: string) => ($('state-note').textContent = msg);

let s = fresh();
try {
  s = valid(JSON.parse(LS.getItem(KEY)!)) || s;
} catch {
  // Unreadable or blocked storage: keep defaults in memory.
}

const save = () => {
  try {
    LS.setItem(KEY, JSON.stringify(s));
  } catch {
    notify('Storage blocked: state lasts for this tab only.');
  }
};

const setUrl = () => {
  const u = new URL(location.href);
  u.searchParams.delete('profile');
  s.focus ? u.searchParams.set('for', s.focus) : u.searchParams.delete('for');
  H.replaceState(null, '', u);
};

const isDark = () => (s.theme == 'auto' ? dark.matches : s.theme == 'dark');

const render = () => {
  root.dataset.theme = s.theme;
  $('theme-label').textContent = isDark() ? 'Light Mode' : 'Dark Mode';

  const lens = lenses.find((a) => a.dataset.lens == s.focus)!;
  const pri = lens.dataset.order || '';
  const top = [...pri].map((n) => rows[+n - 1]);
  [...top, ...rows.filter((r) => !top.includes(r))].forEach((r, i) => {
    i && i == pri.length ? (r.dataset.groupBreak = 'true') : delete r.dataset.groupBreak;
    list.append(r);
  });
  list.toggleAttribute('data-focused', !!pri);

  const q = s.query.trim().toLowerCase();
  let shown = 0;
  for (const r of rows) shown += +!(r.hidden = !!q && !r.textContent!.toLowerCase().includes(q));
  if (input.value != s.query) input.value = s.query;

  for (const a of lenses) a == lens ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current');
  const name = lens.dataset.name || lens.textContent;
  const note = $('focus-note');
  note.hidden = !pri;
  note.textContent = `Focus: ${name}. Closest matches listed first.`;
  $('index-status').textContent = `Showing ${shown} of 6 systems\u00a0· ${name} lens.`;
  const alert = $('empty-alert');
  alert.hidden = !!shown;
  alert.textContent = shown ? '' : alert.dataset.msg!;
};

const params = new URLSearchParams(location.search);
const asked = params.get('for') ?? params.get('profile');
if (asked != null) s.focus = norm(asked);

for (const el of qsa('[data-js]')) el.hidden = false;
initLiquidGlassPopovers();
render();
dark.onchange = render;

// Mobile GPU and battery guard: play reels only when visible and neither reduced-motion nor Save-Data is active.
const reels = qsa<HTMLVideoElement>('.shot-reel');
const canPlay = () => !isReducedMotion() && !((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData);
if (reels.length && 'IntersectionObserver' in self) {
  const io = new IntersectionObserver(
    (es) => {
      for (const e of es) {
        const v = e.target as HTMLVideoElement;
        e.isIntersecting && canPlay() ? v.play().catch(() => {}) : v.pause();
      }
    },
    { threshold: 0.35 },
  );
  for (const v of reels) io.observe(v);
  reducedMotionQuery.onchange = () => {
    if (!canPlay()) for (const v of reels) v.pause();
  };
}

input.oninput = () => {
  s.query = input.value;
  save();
  render();
};

D.onclick = (e) => {
  const t = (e.target as Element).closest<HTMLElement>('[data-lens],[data-act]');
  const act = t?.dataset.act;
  if (!t) return;
  if (act == 'export') {
    const a = D.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(s, null, 2)], { type: 'application/json' }));
    a.download = 'portfoliohub-state.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1e3);
    return notify('State exported.');
  }
  if (act == 'import') return file.click();
  if (act == 'reset') {
    s = fresh();
    try {
      LS.removeItem(KEY);
    } catch {
      // Storage blocked: the in-memory reset still applies.
    }
    notify('Demo reset.');
    return vt(() => (render(), H.replaceState(null, '', location.pathname)));
  }
  if (act == 'theme') {
    s.theme = isDark() ? 'light' : 'dark';
    save();
    return vt(render);
  }
  e.preventDefault();
  s.focus = t.dataset.lens!;
  save();
  vt(() => (render(), setUrl()));
};

file.onchange = async () => {
  const f = file.files![0];
  file.value = '';
  let next: State | null = null;
  try {
    next = f.size < 1e5 ? valid(JSON.parse(await f.text())) : null;
  } catch {
    // Malformed JSON falls through to the notice below.
  }
  if (!next) return notify('Import skipped: invalid state file.');
  s = next;
  save();
  setUrl();
  render();
  notify('State imported.');
};
