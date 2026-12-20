// Shared by every page: Life background, smooth scroll, reveals,
// text scramble, pixel cursor, toast.
import './style.css';
import Lenis from 'lenis';
import { startLifeBackground } from './bg-life.js';
import { scramble } from './fx.js';

export const $ = (s, r = document) => r.querySelector(s);
export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
export const esc = (s) =>
  String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export let lenis = null;
export let bg = null;

export function initCommon() {
  bg = startLifeBackground($('#life-bg'), { reduced });

  if (!reduced) {
    lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
    const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
  }
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const target = $(a.getAttribute('href'));
    if (!target) return;
    e.preventDefault();
    scrollToEl(target);
  });

  const year = $('#year');
  if (year) year.textContent = new Date().getFullYear();
  const footGen = $('#foot-gen');
  if (footGen) setInterval(() => (footGen.textContent = bg.gen), 1000);

  initCursor();
}

export function scrollToEl(el, offset = -10) {
  lenis ? lenis.scrollTo(el, { offset, duration: 1.2 }) : el.scrollIntoView();
}

// call after rendering dynamic content
const io = new IntersectionObserver(
  (entries) => entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }),
  { threshold: 0.15, rootMargin: '0px 0px -5% 0px' }
);
export function observeReveals(root = document) {
  root.querySelectorAll('.reveal:not(.in), .work-row:not(.in), .timeline li:not(.in), .skill-group:not(.in)').forEach((el) => io.observe(el));
  root.querySelectorAll('[data-scramble]:not([data-sc])').forEach((el) => {
    el.dataset.sc = '1';
    (el.closest('a') || el).addEventListener('pointerenter', () => scramble(el));
  });
}

export function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('on');
  clearTimeout(t._t);
  t._t = setTimeout(() => t.classList.remove('on'), 1600);
}

function initCursor() {
  if (!finePointer || reduced) return;
  const cur = $('#cursor');
  const label = cur.querySelector('span');
  document.body.classList.add('has-cursor');
  let cx = innerWidth / 2, cy = innerHeight / 2, x = cx, y = cy;
  addEventListener('pointermove', (e) => { cx = e.clientX; cy = e.clientY; }, { passive: true });
  document.addEventListener('pointerover', (e) => {
    const t = e.target.closest('a, button, .work-row, #stage, .portrait, [data-cursor]');
    cur.classList.toggle('hover', !!t);
    let l = t?.dataset.cursor || '';
    if (t?.id === 'stage') l = 'seed';
    else if (t?.classList.contains('work-row')) l = t.classList.contains('open') ? 'close' : 'open';
    else if (t?.classList.contains('portrait')) l = 'resolve';
    label.textContent = l;
    cur.classList.toggle('labeled', !!l);
  });
  // the cursor can't follow into iframes — hide it there
  document.addEventListener('pointerout', (e) => { if (!e.relatedTarget) cur.style.opacity = '0'; });
  document.addEventListener('pointerover', () => (cur.style.opacity = '1'));
  (function move() {
    x += (cx - x) * 0.3;
    y += (cy - y) * 0.3;
    cur.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
    requestAnimationFrame(move);
  })();
}

// typed-out terminal
export function typeTerminal(el, lines) {
  let typed = false;
  new IntersectionObserver(([e], obs) => {
    if (!e.isIntersecting || typed) return;
    typed = true;
    obs.disconnect();
    if (reduced) { el.textContent = lines.join('\n'); return; }
    (async () => {
      for (const line of lines) {
        for (const ch of line) { el.textContent += ch; await new Promise((r) => setTimeout(r, line.startsWith('>') ? 26 : 8)); }
        el.textContent += '\n';
        await new Promise((r) => setTimeout(r, 240));
      }
    })();
  }, { threshold: 0.3 }).observe(el);
}
