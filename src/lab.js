// /lab/ page: project index + in-page player.
import { $, esc, initCommon, observeReveals, scrollToEl, typeTerminal } from './common.js';
import { vibes, vibeLog } from './data.js';
import { renderCards, STATUS, KIND } from './vibe-cards.js';

initCommon();
typeTerminal($('#term'), vibeLog);

const real = vibes.filter((v) => v.status !== 'next');
$('#lab-stats').innerHTML = [
  ['Experiments', real.length],
  ['Run here', vibes.filter((v) => v.embed).length],
  ['Live', vibes.filter((v) => v.status === 'live').length],
  ['In progress', vibes.filter((v) => v.status === 'wip').length],
].map(([k, v]) => `<div><b>${String(v).padStart(2, '0')}</b><span>${k}</span></div>`).join('');

// ── index + filters ─────────────────────────────────────────
const grid = $('#vibes');
const FILTERS = {
  all: () => true,
  runnable: (v) => !!v.embed,
  python: (v) => v.kind === 'python',
  html: (v) => v.kind === 'html' || v.kind === 'external',
  wip: (v) => v.status === 'wip',
};
function show(f) {
  const list = vibes.filter(FILTERS[f] || FILTERS.all);
  renderCards(grid, list.length ? list : [{ title: 'Nothing here yet', status: 'next', blurb: 'No experiments match this filter — yet.', thumb: 'noise' }]);
  observeReveals(grid);
  document.querySelectorAll('#filters button').forEach((b) => b.classList.toggle('on', b.dataset.f === f));
}
$('#filters').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (b) show(b.dataset.f);
});
show('all');

// ── player ──────────────────────────────────────────────────
const player = $('#player');
const frameWrap = $('#p-frame');
const loading = $('#p-loading');
let iframe = null;

function open(slug, { push = true } = {}) {
  const v = vibes.find((x) => x.slug === slug && x.embed);
  if (!v) return close({ push });

  $('#p-title').innerHTML = `${esc(v.title)} <small>${esc(v.sub || '')}</small>`;
  $('#p-meta').textContent = [STATUS[v.status], KIND[v.kind], v.year].filter(Boolean).join(' · ');
  $('#p-blurb').textContent = v.blurb;
  $('#p-open').href = v.embed;
  document.title = `${v.title} — Vibe Lab`;

  iframe?.remove();
  iframe = document.createElement('iframe');
  iframe.title = v.title;
  iframe.src = v.embed;
  iframe.allow = 'fullscreen; autoplay; gamepad; xr-spatial-tracking; clipboard-write';
  iframe.setAttribute('allowfullscreen', '');
  // projects run isolated from this page: scripts, same-origin fetches (e.g. main.py), forms, popups
  iframe.sandbox = 'allow-scripts allow-same-origin allow-forms allow-popups allow-pointer-lock allow-modals allow-downloads';
  loading.classList.remove('done');
  loading.querySelector('pre').textContent = `> booting ${v.slug} …\n> ${v.kind === 'python' ? 'fetching python runtime (first load ~10MB)' : 'loading'}`;
  iframe.addEventListener('load', () => loading.classList.add('done'));
  frameWrap.appendChild(iframe);

  player.hidden = false;
  if (push) history.pushState({ p: slug }, '', `/lab/?p=${encodeURIComponent(slug)}`);
  requestAnimationFrame(() => scrollToEl(player, -70));
}

function close({ push = true } = {}) {
  iframe?.remove();
  iframe = null;
  player.hidden = true;
  document.title = 'Vibe Lab — Enkhmunkh';
  if (push) history.pushState({}, '', '/lab/');
}

grid.addEventListener('click', (e) => {
  const a = e.target.closest('[data-run]');
  if (!a) return;
  e.preventDefault();
  open(a.dataset.run);
});
$('#p-close').addEventListener('click', () => { close(); scrollToEl(grid, -120); });
$('#p-reload').addEventListener('click', () => { if (iframe) { loading.classList.remove('done'); iframe.src = iframe.src; } });
$('#p-full').addEventListener('click', () => frameWrap.requestFullscreen?.());
addEventListener('popstate', () => {
  const p = new URLSearchParams(location.search).get('p');
  p ? open(p, { push: false }) : close({ push: false });
});

const initial = new URLSearchParams(location.search).get('p');
if (initial) open(initial, { push: false });

observeReveals();
