// LiquidGlass Morph Popover (ESM, zero dependencies).
// Uses CSS Level 2 translate/scale properties for GPU-composited FLIP morphing.

export interface LiquidGlassOptions {
  openDuration?: number;
  closeDuration?: number;
  padding?: number;
  align?: 'auto' | 'start' | 'center' | 'end';
  haspopup?: string;
  onOpen?: () => void;
  onClose?: () => void;
}

export interface LiquidGlassController {
  open: () => void;
  close: (opts?: { restoreFocus?: boolean }) => void;
  toggle: () => void;
  isOpen: () => boolean;
  destroy: () => void;
}

const OE = 'cubic-bezier(.22,1.12,.36,1)';
const CE = 'cubic-bezier(.23,1,.32,1)';
const M = 'data-glass-morphing';
const AE = 'aria-expanded';
const D = document;
const AC = AbortController;
const FS = '[data-lg-autofocus],button:not(:disabled),[href],[tabindex]:not([tabindex="-1"])';
const ID: Keyframe = { translate: '0 0 0', scale: '1 1', opacity: 1 };
const { max, min, round: R } = Math;
let uid = 0;

const rmMq = matchMedia('(prefers-reduced-motion:reduce)');
export const isReducedMotion = () => D.documentElement.matches('.stop-motion') || rmMq.matches;
const rm = isReducedMotion;
export const reducedMotionQuery = rmMq;
const sa = (e: Element, k: string, v: string | null) => (v == null ? e.removeAttribute(k) : e.setAttribute(k, v));
const rc = (e: Element) => e.getBoundingClientRect();
const foc = (e: HTMLElement) => e.focus({ preventScroll: true });
const on = (t: EventTarget, e: string, f: EventListener, o?: AddEventListenerOptions) => t.addEventListener(e, f, o);

export function createLiquidGlassPopover(
  btn: HTMLElement,
  el: HTMLElement,
  o: LiquidGlassOptions = {},
): LiquidGlassController {
  const { openDuration: om = 250, closeDuration: cm = 200, padding: p = 12 } = o;
  const ds = el.dataset;
  const es = el.style;
  const al = o.align ?? ds.lgAlign ?? 'auto';
  const pop = (m: 'showPopover' | 'hidePopover') => {
    try {
      (el as HTMLElement & { showPopover?: () => void; hidePopover?: () => void })[m]?.();
    } catch {}
  };

  el.id ||= `lg-${++uid}`;
  sa(btn, 'aria-controls', el.id);
  sa(btn, 'aria-haspopup', o.haspopup ?? 'dialog');

  let st = 0;
  let seq = 0;
  let anim: Animation | null = null;
  let oac: AbortController | null = null;
  const dac = new AC();

  const stop = () => (anim?.cancel(), (anim = null));
  const off = () => (oac?.abort(), (oac = null));
  const reset = () => {
    stop();
    off();
    el.hidden = true;
    ds.lgState = 'closed';
    pop('hidePopover');
    sa(btn, M, null);
    sa(btn, AE, 'false');
    st = 0;
  };
  reset();

  const place = (t: DOMRect) => {
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    const vw = innerWidth;
    const maxY = innerHeight - h - p;
    const y = t.bottom + 8;
    const above = t.top - h - 8;
    const cx = t.left + t.width / 2;
    const m = al == 'auto' ? (cx > vw * 0.66 ? 'end' : cx < vw * 0.34 ? 'start' : 'center') : al;
    es.left = `${R(max(p, min(vw - w - p, m == 'end' ? t.right - w : m == 'center' ? cx - w / 2 : t.left)))}px`;
    es.top = `${R(max(p, min(maxY, y > maxY && above >= p ? above : y)))}px`;
  };

  const flip = (a: DOMRect, b: DOMRect, opacity: number): Keyframe => {
    const bw = max(1, b.width);
    const bh = max(1, b.height);
    return {
      translate: `${R(a.left + (a.width - bw) / 2 - b.left)}px ${R(a.top + (a.height - bh) / 2 - b.top)}px 0`,
      scale: `${max(0.16, a.width / bw)} ${max(0.16, a.height / bh)}`,
      opacity,
    };
  };

  const hide = (rf: boolean) => {
    reset();
    if (rf) foc(btn);
    o.onClose?.();
  };

  const play = (f: Keyframe[], ms: number, ea: string, id: number, dn?: () => void) => {
    anim = el.animate(f, { duration: ms, easing: ea, fill: dn ? 'forwards' : 'none' });
    anim.finished.then(() => seq == id && (stop(), dn?.())).catch(() => {});
  };

  const close = ({ restoreFocus: rf = true }: { restoreFocus?: boolean } = {}) => {
    if (st != 1) return;
    const id = ++seq;
    stop();
    off();
    st = 2;
    sa(btn, AE, 'false');
    if (rm() || !('animate' in el)) return hide(rf);
    ds.lgState = 'closing';
    play([ID, flip(rc(btn), rc(el), 0)], cm, CE, id, () => hide(rf));
  };

  const open = () => {
    if (st == 1) return;
    const id = ++seq;
    stop();
    st = 1;
    const tr = rc(btn);
    el.hidden = false;
    ds.lgState = 'measuring';
    pop('showPopover');
    place(tr);
    sa(btn, AE, 'true');
    sa(btn, M, 'true');
    ds.lgState = 'open';
    off();
    oac = new AC();
    const s = oac.signal;
    const c: AddEventListenerOptions = { capture: true, signal: s };
    on(D, 'pointerdown', (e) => {
      const n = e.target as Node | null;
      if (n && !el.contains(n) && !btn.contains(n)) close({ restoreFocus: false });
    }, c);
    on(D, 'keydown', (e) => {
      if ((e as KeyboardEvent).key == 'Escape') {
        e.preventDefault();
        close();
      }
    }, c);
    on(self, 'resize', () => place(rc(btn)), { signal: s });
    if (!rm() && 'animate' in el) play([flip(tr, rc(el), 0.55), ID], om, OE, id);
    foc(el.querySelector<HTMLElement>(FS) || el);
    o.onOpen?.();
  };

  const toggle = () => (st == 1 ? close() : open());
  on(btn, 'click', (e) => (e.preventDefault(), toggle()), { signal: dac.signal });

  return { open, close, toggle, isOpen: () => st == 1, destroy: () => (reset(), dac.abort()) };
}

export function initLiquidGlassPopovers(root: ParentNode = D, o: LiquidGlassOptions = {}): () => void {
  const hs = [...root.querySelectorAll<HTMLElement>('[data-lg-popover-target]')].flatMap((t) => {
    const p = D.getElementById(t.dataset.lgPopoverTarget || '');
    return p ? [createLiquidGlassPopover(t, p, o)] : [];
  });
  return () => hs.forEach((h) => h.destroy());
}
