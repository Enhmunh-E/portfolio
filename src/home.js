// Home page
import { $, esc, reduced, finePointer, initCommon, observeReveals, toast, typeTerminal } from './common.js';
import { profile, socials, archiveLinks, works, vibes, vibeLog, experience, skills } from './data.js';
import { createHero } from './hero.js';
import { loadImage, pixelReveal, drawPixelated } from './fx.js';
import { renderCards } from './vibe-cards.js';

initCommon();

// ── boot sequence ────────────────────────────────────────────
const bootEl = $('#boot');
const bootLog = $('#boot-log');
const skipBoot = reduced || sessionStorage.getItem('booted');
let gpuResolve;
const gpuReady = new Promise((r) => (gpuResolve = r));

(async function boot() {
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
})();

// ── hero ────────────────────────────────────────────────────
createHero({
  stage: $('#stage'),
  asciiCanvas: $('#ascii-canvas'),
  hud: { gen: $('#hud-gen'), pop: $('#hud-pop'), fps: $('#hud-fps') },
  reduced,
  onBackend: (name) => {
    $('#hud-gpu').textContent = name.toUpperCase();
    $('#foot-gpu').textContent = name;
    gpuResolve(name.toUpperCase());
  },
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

// ── vibe lab teaser ─────────────────────────────────────────
const featured = vibes.filter((v) => v.status !== 'next').slice(0, 3);
renderCards($('#vibes'), featured);
$('#lab-count').textContent = `${vibes.filter((v) => v.status !== 'next').length} experiments`;
typeTerminal($('#term'), vibeLog);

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

(async () => {
  const c = $('#portrait');
  const img = await loadImage('/assets/me.webp');
  drawPixelated(c.getContext('2d'), img, c.width, c.height, 36);
  let cancel = () => {};
  const fig = c.parentElement;
  const sharpen = () => { cancel(); cancel = pixelReveal(c, img, { stepMs: 55 }); fig.classList.add('sharp'); };
  const blur = () => { cancel(); cancel = pixelReveal(c, img, { reverse: true, to: 12, stepMs: 40 }); fig.classList.remove('sharp'); };
  fig.addEventListener('pointerenter', sharpen);
  fig.addEventListener('pointerleave', blur);
  if (!finePointer) new IntersectionObserver(([e]) => e.isIntersecting && sharpen(), { threshold: 0.6 }).observe(fig);
})();

// ── contact ─────────────────────────────────────────────────
$('#email-text').textContent = profile.email;
$('#email').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(profile.email); toast('Copied to clipboard ■'); }
  catch { location.href = `mailto:${profile.email}`; }
});
const linkRow = (l, sub) => `<li><a href="${esc(l.url)}" target="_blank" rel="noopener"><span>${esc(l.label)}</span><em>${esc(sub || '')}</em><b>↗</b></a></li>`;
$('#socials').innerHTML = socials.map((s) => linkRow(s, s.handle)).join('');
$('#archive').innerHTML =
  archiveLinks.map((l) => linkRow(l, 'emu-portfolio.vercel.app')).join('') + linkRow({ label: 'Resume', url: profile.resume }, 'PDF');

observeReveals();

// arriving from /lab with a hash (e.g. /#work): jump there once laid out
if (location.hash) {
  const t = $(location.hash);
  if (t) setTimeout(() => t.scrollIntoView(), 50);
}
