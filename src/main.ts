// Optional progressive enhancement for the static showcase page.
// The page is complete without this file; it adds theme, lens, filter, and state tools.
// Lens priorities (data-order) and preset slugs (data-alias) live on the lens links in
// index.html, where tests compare them against claims.json.

type Theme = 'auto' | 'light' | 'dark';
interface State {
  v: 1;
  seed: 20261207;
  theme: Theme;
  focus: string;
  query: string;
}

const KEY = 'portfoliohub:v1:state';
const fresh = (): State => ({ v: 1, seed: 20261207, theme: 'auto', focus: '', query: '' });

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const root = document.documentElement;
const list = $('project-list');
const rows = [...list.children] as HTMLElement[];
const input = $<HTMLInputElement>('system-filter');
const file = $<HTMLInputElement>('import-file');
const lenses = [...document.querySelectorAll<HTMLAnchorElement>('[data-lens]')];
const dark = matchMedia('(prefers-color-scheme: dark)');

// Unknown or hostile values resolve to the neutral "All" lens.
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
  s = valid(JSON.parse(localStorage.getItem(KEY)!)) || s;
} catch {
  // Unreadable or blocked storage: keep defaults in memory.
}

const save = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    notify('Storage blocked: state lasts for this tab only.');
  }
};

const setUrl = () => {
  const u = new URL(location.href);
  u.searchParams.delete('profile');
  s.focus ? u.searchParams.set('for', s.focus) : u.searchParams.delete('for');
  history.replaceState(null, '', u);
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

for (const el of document.querySelectorAll<HTMLElement>('[data-js]')) el.hidden = false;
render();
dark.onchange = render;

input.oninput = () => {
  s.query = input.value;
  save();
  render();
};

const menu = $<HTMLDetailsElement>('state-menu');
// Clicking anywhere outside the State & Export popover closes it.
document.onclick = (e) => {
  const t = (e.target as Element).closest<HTMLElement>('[data-lens],[data-act]');
  if (!menu.contains(e.target as Node)) menu.open = false;
  const act = t?.dataset.act;
  if (!t) return;
  if (act == 'export') {
    const a = document.createElement('a');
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
      localStorage.removeItem(KEY);
    } catch {
      // Storage blocked: the in-memory reset still applies.
    }
    history.replaceState(null, '', location.pathname);
    notify('Demo reset.');
    return render();
  }
  if (act) s.theme = isDark() ? 'light' : 'dark';
  else {
    e.preventDefault();
    s.focus = t.dataset.lens!;
    setUrl();
  }
  save();
  render();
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
