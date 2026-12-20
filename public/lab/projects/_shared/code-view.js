// Tiny VS Code–style code viewer for lab projects (no dependencies).
// Usage (from any lab project page):
//   const { mountCode } = await import('../_shared/code-view.js');
//   mountCode(document.getElementById('source'), sourceText, { filename: 'main.py' });

const CONTROL = new Set(('if elif else for while return import from as try except finally raise with ' +
  'break continue pass yield await async in not and or is global nonlocal lambda del assert match case').split(' '));
const DECL = new Set('def class'.split(' '));
const CONST = new Set('True False None'.split(' '));
const BUILTINS = new Set(('print len range int str float bool list dict set tuple min max abs sum enumerate ' +
  'zip map filter sorted reversed open isinstance issubclass super type round any all iter next repr ' +
  'hasattr getattr setattr vars dir id hash ord chr divmod pow format input __import__ Exception ValueError ' +
  'TypeError KeyError IndexError RuntimeError StopIteration').split(' '));

const TOKEN = new RegExp(
  [
    /(#[^\n]*)/, // 1 comment
    /((?:[rRbBfFuU]{1,2})?(?:"""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'))/, // 2 string
    /(@[\w.]+)/, // 3 decorator
    /(\b(?:0[xob][\da-fA-F_]+|\d[\d_]*\.?[\d_]*(?:[eE][+-]?\d+)?j?)\b)/, // 4 number
    /([A-Za-z_]\w*)/, // 5 identifier
    /(\s+)/, // 6 whitespace
    /([^\sA-Za-z_\d#"']+|.)/, // 7 punctuation / operators
  ].map((r) => r.source).join('|'),
  'g'
);

const esc = (s) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
const span = (cls, s) => `<span class="tk-${cls}">${esc(s)}</span>`;

export function highlightPython(code) {
  let out = '';
  let prevWord = '';
  let m;
  TOKEN.lastIndex = 0;
  while ((m = TOKEN.exec(code))) {
    const [tok, comment, string, deco, num, ident, ws] = m;
    if (comment) out += span('comment', tok);
    else if (string) {
      // highlight {…} inside f-strings
      if (/^[rRbBuU]?[fF]/.test(tok)) {
        out += tok.split(/(\{[^{}]*\})/).map((p) => (/^\{.*\}$/.test(p) ? span('fexpr', p) : span('string', p))).join('');
      } else out += span('string', tok);
    } else if (deco) out += span('func', tok);
    else if (num) out += span('number', tok);
    else if (ident) {
      const after = code.slice(TOKEN.lastIndex).match(/^\s*(.)/)?.[1];
      let cls = 'var';
      if (CONTROL.has(tok)) cls = 'control';
      else if (DECL.has(tok)) cls = 'keyword';
      else if (CONST.has(tok) || tok === 'self' || tok === 'cls') cls = 'keyword';
      else if (prevWord === 'def') cls = 'func';
      else if (prevWord === 'class') cls = 'class';
      else if (/^[A-Z][A-Z\d_]+$/.test(tok)) cls = 'const';
      else if (after === '(') cls = BUILTINS.has(tok) ? 'func' : /^[A-Z]/.test(tok) ? 'class' : 'func';
      else if (BUILTINS.has(tok) && /^[A-Z]/.test(tok)) cls = 'class';
      out += span(cls, tok);
      prevWord = tok;
      continue;
    } else if (ws) out += tok;
    else out += span('punct', tok);
    if (!ws) prevWord = '';
  }
  return out;
}

export function mountCode(el, code, { filename = 'main.py', lang = 'Python' } = {}) {
  const lines = code.replace(/\n$/, '').split('\n').length;
  el.classList.add('code-view');
  el.innerHTML = `
    <div class="cv-bar">
      <span class="cv-tab"><i class="cv-icon">py</i>${esc(filename)}</span>
      <span class="cv-meta">${lines} lines · ${esc(lang)}</span>
      <button class="cv-copy" type="button">Copy</button>
    </div>
    <div class="cv-scroll">
      <pre class="cv-gutter" aria-hidden="true">${Array.from({ length: lines }, (_, i) => i + 1).join('\n')}</pre>
      <pre class="cv-code"><code>${highlightPython(code.replace(/\n$/, ''))}</code></pre>
    </div>`;
  const btn = el.querySelector('.cv-copy');
  btn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(code);
      btn.textContent = 'Copied';
    } catch {
      btn.textContent = 'Select & copy';
    }
    setTimeout(() => (btn.textContent = 'Copy'), 1400);
  });
}
