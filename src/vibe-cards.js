// Renders Vibe Lab project cards (used on the home teaser and the /lab page).
import { esc } from './common.js';
import { startThumb } from './fx.js';

export const STATUS = { live: 'Live', built: 'Built', wip: 'In progress', next: 'Next' };
export const KIND = { html: 'HTML', python: 'Python', external: 'Web' };

const isExternal = (u) => /^https?:\/\//.test(u);

export function cardHTML(v, i = 0) {
  const links = [
    v.embed && `<a class="vibe-link run" href="/lab/?p=${esc(v.slug)}" data-run="${esc(v.slug)}">Run here ▶</a>`,
    v.url && `<a class="vibe-link" href="${esc(v.url)}" ${isExternal(v.url) ? 'target="_blank" rel="noopener"' : ''}>Open ↗</a>`,
    v.repo && `<a class="vibe-link" href="${esc(v.repo)}" target="_blank" rel="noopener">Source ↗</a>`,
  ].filter(Boolean).join('');
  const thumb = /[./]/.test(v.thumb || '')
    ? `<img src="${esc(v.thumb)}" alt="" loading="lazy" />`
    : `<canvas data-thumb="${esc(v.thumb || 'noise')}"></canvas>`;
  return `
  <article class="vibe ${v.status === 'next' ? 'is-next' : ''} reveal" style="--d:${(i % 3) * 90}ms" data-slug="${esc(v.slug || '')}" data-status="${esc(v.status)}" data-kind="${esc(v.kind || '')}">
    <div class="vibe-thumb graded-soft">${thumb}
      <span class="status pixel s-${esc(v.status)}">● ${STATUS[v.status] || esc(v.status)}</span>
      ${v.kind ? `<span class="kind pixel">${KIND[v.kind] || esc(v.kind)}</span>` : ''}
    </div>
    <div class="vibe-body">
      <div class="vibe-top"><h3>${esc(v.title)} <small>${esc(v.sub || '')}</small></h3><span class="pixel vibe-year">${esc(v.year || '')}</span></div>
      <p>${esc(v.blurb)}</p>
      <div class="tags">${(v.stack || []).map((s) => `<span class="tag pixel">${esc(s)}</span>`).join('')}</div>
      ${links ? `<div class="vibe-links">${links}</div>` : ''}
    </div>
  </article>`;
}

export function renderCards(container, list) {
  container.innerHTML = list.map(cardHTML).join('');
  container.querySelectorAll('[data-thumb]').forEach((c) => startThumb(c, c.dataset.thumb));
}
