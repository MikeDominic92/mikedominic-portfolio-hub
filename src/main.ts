// Minimal progressive enhancement: manual Light/Dark theme persistence and ?for= role focus highlighting.
// Page renders cleanly without JavaScript.

type Theme = 'auto' | 'light' | 'dark';

const KEY = 'portfoliohub:v2:theme';
const D = document;
const root = D.documentElement;
const dark = matchMedia('(prefers-color-scheme:dark)');
const roleLinks = [...D.querySelectorAll<HTMLAnchorElement>('[data-lens]')];
const bands = [...D.querySelectorAll<HTMLElement>('.role-band')];

let theme: Theme = 'auto';
try {
  const saved = localStorage.getItem(KEY);
  if (saved === 'light' || saved === 'dark' || saved === 'auto') theme = saved;
} catch {
  // Ignore storage restrictions.
}

const isDark = () => (theme === 'auto' ? dark.matches : theme === 'dark');

const applyTheme = () => {
  root.dataset.theme = theme;
  const label = D.getElementById('theme-label');
  if (label) label.textContent = isDark() ? 'Light Mode' : 'Dark Mode';
};

const normLens = (raw: string | null): string => {
  if (!raw) return '';
  const v = raw.trim().toLowerCase();
  const hit = roleLinks.find(
    (a) => a.dataset.order && (a.dataset.lens === v || (a.dataset.alias || '').split(' ').includes(v)),
  );
  return hit ? hit.dataset.lens || '' : '';
};

const applyLens = (lens: string, scroll = false) => {
  for (const a of roleLinks) {
    if ((a.dataset.lens || '') === lens) a.setAttribute('aria-current', 'true');
    else a.removeAttribute('aria-current');
  }
  const active = roleLinks.find((a) => (a.dataset.lens || '') === lens);
  const note = D.getElementById('focus-note');
  if (note) {
    if (lens && active) {
      note.hidden = false;
      note.textContent = `Role focus: ${active.dataset.name || active.textContent}. Matched track highlighted below.`;
    } else {
      note.hidden = true;
      note.textContent = '';
    }
  }
  for (const b of bands) {
    const keys = (b.dataset.band || '').split(' ');
    b.dataset.activeBand = lens && keys.includes(lens) ? 'true' : 'false';
    b.dataset.dimBand = lens && !keys.includes(lens) ? 'true' : 'false';
  }
  if (scroll && lens) {
    const target = bands.find((b) => (b.dataset.band || '').split(' ').includes(lens));
    target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
};

for (const el of D.querySelectorAll<HTMLElement>('[data-js]')) el.hidden = false;
applyTheme();
dark.onchange = applyTheme;

const params = new URLSearchParams(location.search);
applyLens(normLens(params.get('for') ?? params.get('profile')));

D.addEventListener('click', (e) => {
  const target = (e.target as Element).closest<HTMLElement>('[data-act="theme"], [data-lens]');
  if (!target) return;
  if (target.dataset.act === 'theme') {
    theme = isDark() ? 'light' : 'dark';
    try {
      localStorage.setItem(KEY, theme);
    } catch {
      // In-memory theme still updates.
    }
    const start = (D as { startViewTransition?: (cb: () => void) => unknown }).startViewTransition;
    const reduced = matchMedia('(prefers-reduced-motion:reduce)').matches;
    start && !reduced ? start.call(D, applyTheme) : applyTheme();
    return;
  }
  e.preventDefault();
  const lens = target.dataset.lens || '';
  const u = new URL(location.href);
  u.searchParams.delete('profile');
  if (lens) u.searchParams.set('for', lens);
  else u.searchParams.delete('for');
  history.replaceState(null, '', u);
  applyLens(lens, true);
});
