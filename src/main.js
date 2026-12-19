import './style.css';
import Lenis from 'lenis';
import { profile, socials, archiveLinks, works, vibes, vibeLog, experience, skills } from './data.js';
import { startLifeBackground } from './bg-life.js';
import { createHero } from './hero.js';
import { loadImage, pixelReveal, drawPixelated, scramble, startThumb } from './fx.js';

const $ = (s, r = document) => r.querySelector(s);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// ── boot sequence ────────────────────────────────────────────
const bootEl = $('#boot');
const bootLog = $('#boot-log');
const skipBoot = reduced || sessionStorage.getItem('booted');
let gpuResolve;
const gpuReady = new Promise((r) => (gpuResolve = r));

async function boot() {
  if (skipBoot) { bootEl.remove(); document.body.classList.add('ready'); return; }
  const lines = [
    'EMU/OS v2.0 — cold boot',
    '> mounting film grain ............ ok',
    '> seeding cellular automata ...... B3/S23',
    '> requesting gpu adapter ......... ',
    '> voxelizing hero ................ ok',
    '> welcome.',
  ];
  let skip = false;
  const done = () => (skip = true);
  addEventListener('keydown', done, { once: true });
  bootEl.addEventListener('pointerdown', done, { once: true });
  const wait = (ms) => new Promise((r) => setTimeout(r, skip ? 0 : ms));
  for (const [i, l] of lines.entries()) {
    bootLog.textContent += l;
    if (i === 3) bootLog.textContent += await Promise.race([gpuReady, wait(1600).then(() => '…')]);
    bootLog.textContent += '\n';
    await wait(110);
  }
  await wait(250);
  sessionStorage.setItem('booted', '1');
  bootEl.classList.add('out');
  document.body.classList.add('ready');
  setTimeout(() => bootEl.remove(), 700);
}
boot();

// ── background life ─────────────────────────────────────────
const bg = startLifeBackground($('#life-bg'), { reduced });

// ── hero ────────────────────────────────────────────────────
const setGpu = (name) => {
  $('#hud-gpu').textContent = name.toUpperCase();
  $('#foot-gpu').textContent = name;
  gpuResolve(name.toUpperCase());
};
createHero({
  stage: $('#stage'),
  asciiCanvas: $('#ascii-canvas'),
  hud: { gen: $('#hud-gen'), pop: $('#hud-pop'), fps: $('#hud-fps') },
  reduced,
  onBackend: setGpu,
}).then((hero) => {
  const btns = document.querySelectorAll('.mode-toggle button');
  const sync = (m) => btns.forEach((b) => b.classList.toggle('on', b.dataset.mode === m));
  sync(hero.mode);
  if (!hero.hasVoxel) btns[0].disabled = true;
  btns.forEach((b) => b.addEventListener('click', () => sync(hero.setMode(b.dataset.mode))));
});

// ── marquee ─────────────────────────────────────────────────
const names = skills.flatMap((g) => g.items.map(([n]) => n));
const chunk = names.map((n) => `<span>${esc(n)}</span><i>■</i>`).join('');
$('#marquee').innerHTML = chunk + chunk;

// ── work list ───────────────────────────────────────────────
let n = 0;
$('#work-list').innerHTML = works
  .map(
    (g, gi) => `
  <div class="work-group">
    <p class="group-label pixel"><span>[ ${String(gi + 1).padStart(2, '0')} ]</span> In ${esc(g.field)}</p>
    <ul>${g.projects
      .map((p) => {
        n++;
        return `
      <li class="work-row" data-img="${esc(p.image)}" data-title="${esc(p.title)}">
        <button class="row-head" aria-expanded="false">
          <span class="row-idx pixel">${String(n).padStart(3, '0')}</span>
          <span class="row-title">${esc(p.title)}</span>
          <span class="row-purpose">${esc(p.purpose)}</span>
          <span class="row-plus" aria-hidden="true">+</span>
        </button>
        <div class="row-body"><div class="row-inner">
          <div class="row-img graded"><img src="${esc(p.image)}" alt="${esc(p.title)} poster" loading="lazy" /></div>
          <div class="row-text">
            <ul class="bullets">${p.desc.split(/;\s*/).map((d) => `<li>${esc(d)}</li>`).join('')}</ul>
            <div class="tags">${p.stack.map((s) => `<span class="tag pixel">${esc(s)}</span>`).join('')}</div>
          </div>
        </div></div>
      </li>`;
      })
      .join('')}</ul>
  </div>`
  )
  .join('');

document.querySelectorAll('.work-row').forEach((row) => {
  const head = row.querySelector('.row-head');
  head.addEventListener('click', () => {
    const open = row.classList.toggle('open');
    head.setAttribute('aria-expanded', open);
  });
});

// cursor-following pixel preview (desktop)
if (finePointer) {
  const pv = $('#preview');
  const pvCanvas = pv.querySelector('canvas');
  const pvTag = pv.querySelector('.preview-tag');
  let tx = 0, ty = 0, x = 0, y = 0, vx = 0, active = null, cancel = () => {};
  addEventListener('pointermove', (e) => { tx = e.clientX; ty = e.clientY; }, { passive: true });
  document.querySelectorAll('.work-row').forEach((row) => {
    row.addEventListener('pointerenter', async () => {
      if (row.classList.contains('open')) return;
      active = row;
      pv.classList.add('on');
      pvTag.textContent = row.dataset.title;
      const img = await loadImage(row.dataset.img);
      if (active !== row) return;
      cancel();
      cancel = pixelReveal(pvCanvas, img);
    });
    row.addEventListener('pointerleave', () => { if (active === row) { active = null; pv.classList.remove('on'); } });
    row.addEventListener('click', () => { active = null; pv.classList.remove('on'); });
  });
  (function follow() {
    const px = x;
    x += (tx - x) * 0.14;
    y += (ty - y) * 0.14;
    vx += (x - px - vx) * 0.2;
    pv.style.transform = `translate(${x + 28}px, ${y - 120}px) rotate(${Math.max(-8, Math.min(8, vx * 0.4))}deg)`;
    requestAnimationFrame(follow);
  })();
  works.forEach((g) => g.projects.forEach((p) => loadImage(p.image).catch(() => {})));
}

// ── vibe lab ────────────────────────────────────────────────
const STATUS = { live: 'Live', built: 'Built', wip: 'In progress', next: 'Next' };
$('#vibes').innerHTML = vibes
  .map((v, i) => {
    const links = [
      v.url && `<a class="vibe-link" href="${esc(v.url)}" ${v.url.startsWith('#') ? '' : 'target="_blank" rel="noopener"'}>Open ↗</a>`,
      v.repo && `<a class="vibe-link" href="${esc(v.repo)}" target="_blank" rel="noopener">Source ↗</a>`,
    ].filter(Boolean).join('');
    return `
  <article class="vibe ${v.status === 'next' ? 'is-next' : ''} reveal" style="--d:${i * 90}ms">
    <div class="vibe-thumb"><canvas data-thumb="${esc(v.thumb)}"></canvas><span class="status pixel s-${esc(v.status)}">● ${STATUS[v.status] || v.status}</span></div>
    <div class="vibe-body">
      <div class="vibe-top"><h3>${esc(v.title)} <small>${esc(v.sub || '')}</small></h3><span class="pixel vibe-year">${esc(v.year)}</span></div>
      <p>${esc(v.blurb)}</p>
      <div class="tags">${v.stack.map((s) => `<span class="tag pixel">${esc(s)}</span>`).join('')}</div>
      ${links ? `<div class="vibe-links">${links}</div>` : ''}
    </div>
  </article>`;
  })
  .join('');
document.querySelectorAll('[data-thumb]').forEach((c) => startThumb(c, c.dataset.thumb));

// terminal typing
const term = $('#term');
let typed = false;
new IntersectionObserver(([e], obs) => {
  if (!e.isIntersecting || typed) return;
  typed = true;
  obs.disconnect();
  if (reduced) { term.textContent = vibeLog.join('\n'); return; }
  (async () => {
    for (const line of vibeLog) {
      for (const ch of line) { term.textContent += ch; await new Promise((r) => setTimeout(r, line.startsWith('>') ? 28 : 8)); }
      term.textContent += '\n';
      await new Promise((r) => setTimeout(r, 260));
    }
    term.classList.add('idle');
  })();
}, { threshold: 0.4 }).observe(term);

// ── about ───────────────────────────────────────────────────
$('#timeline').innerHTML = experience
  .map((e) => `
  <li><span class="tl-years pixel">${esc(e.years)}</span>
    <div>${e.roles.map((r) => `<div class="tl-role"><b>${esc(r.role)}</b><span>${esc(r.org)} <i>/ ${esc(r.type)}</i></span></div>`).join('')}</div>
  </li>`)
  .join('');

$('#skills').innerHTML = skills
  .map((g) => `
  <div class="skill-group"><p class="col-label pixel">${esc(g.level)}</p><div class="skill-chips">${g.items
    .map(([name, icon]) => `<span class="chip"><img src="/assets/${icon}.svg" alt="" width="16" height="16" loading="lazy" />${esc(name)}</span>`)
    .join('')}</div></div>`)
  .join('');

// pixelated portrait that resolves on hover
(async () => {
  const c = $('#portrait');
  const img = await loadImage('/assets/me.webp');
  const ctx = c.getContext('2d');
  drawPixelated(ctx, img, c.width, c.height, 36);
  let cancel = () => {};
  const fig = c.parentElement;
  const sharpen = () => { cancel(); cancel = pixelReveal(c, img, { stepMs: 55 }); fig.classList.add('sharp'); };
  const blur = () => { cancel(); cancel = pixelReveal(c, img, { reverse: true, to: 12, stepMs: 40 }); fig.classList.remove('sharp'); };
  fig.addEventListener('pointerenter', sharpen);
  fig.addEventListener('pointerleave', blur);
  if (!finePointer) {
    new IntersectionObserver(([e]) => (e.isIntersecting ? sharpen() : null), { threshold: 0.6 }).observe(fig);
  }
})();

// ── contact ─────────────────────────────────────────────────
$('#email-text').textContent = profile.email;
const toast = (msg) => {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('on');
  clearTimeout(t._t);
  t._t = setTimeout(() => t.classList.remove('on'), 1600);
};
$('#email').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(profile.email); toast('Copied to clipboard ■'); }
  catch { location.href = `mailto:${profile.email}`; }
});
const linkRow = (l, sub) => `<li><a href="${esc(l.url)}" target="_blank" rel="noopener"><span>${esc(l.label)}</span><em>${esc(sub || '')}</em><b>↗</b></a></li>`;
$('#socials').innerHTML = socials.map((s) => linkRow(s, s.handle)).join('');
$('#archive').innerHTML = archiveLinks.map((l) => linkRow(l, 'emu-portfolio.vercel.app')).join('') +
  linkRow({ label: 'Resume', url: profile.resume }, 'PDF');

$('#year').textContent = new Date().getFullYear();
setInterval(() => ($('#foot-gen').textContent = bg.gen), 1000);

// ── smooth scroll ───────────────────────────────────────────
let lenis = null;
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
  lenis ? lenis.scrollTo(target, { offset: -10, duration: 1.4 }) : target.scrollIntoView();
});

// ── reveals ─────────────────────────────────────────────────
const io = new IntersectionObserver(
  (entries) => entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }),
  { threshold: 0.15, rootMargin: '0px 0px -5% 0px' }
);
document.querySelectorAll('.reveal, .work-row, .timeline li, .skill-group').forEach((el) => io.observe(el));

// ── scramble on hover ───────────────────────────────────────
document.querySelectorAll('[data-scramble]').forEach((el) => {
  (el.closest('a') || el).addEventListener('pointerenter', () => scramble(el));
});

// ── pixel cursor ────────────────────────────────────────────
if (finePointer && !reduced) {
  const cur = $('#cursor');
  const label = cur.querySelector('span');
  document.body.classList.add('has-cursor');
  let cx = innerWidth / 2, cy = innerHeight / 2, x = cx, y = cy;
  addEventListener('pointermove', (e) => { cx = e.clientX; cy = e.clientY; }, { passive: true });
  document.addEventListener('pointerover', (e) => {
    const t = e.target.closest('a, button, .work-row, #stage, .portrait');
    cur.classList.toggle('hover', !!t);
    let l = '';
    if (t?.id === 'stage') l = 'seed';
    else if (t?.classList.contains('work-row')) l = t.classList.contains('open') ? 'close' : 'open';
    else if (t?.classList.contains('portrait')) l = 'resolve';
    label.textContent = l;
    cur.classList.toggle('labeled', !!l);
  });
  (function move() {
    x += (cx - x) * 0.3;
    y += (cy - y) * 0.3;
    cur.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
    requestAnimationFrame(move);
  })();
}
