# Adding a project to the Vibe Lab

The Vibe Lab lives at **`/lab/`**. Each project is a card. If the project has an
`embed`, the card gets a **Run here ▶** button, and the project opens in a player
on the same page (an isolated iframe) at `/lab/?p=<slug>`.

There are two steps for every project:

1. **Put the project somewhere the site can load it.** That means a folder in
   `public/lab/projects/<slug>/`, or a URL if it's deployed elsewhere.
2. **Add an entry to `vibes` in `src/data.js`.**

```
public/lab/projects/
├── _shared/lab-project.css   ← optional styles that match the site (dark green, mono)
├── _template-html/           ← copy this for HTML / CSS / JS projects
├── _template-python/         ← copy this for Python projects
└── py-life/                  ← working Python example (Game of Life)
```

Everything in `public/` is copied to the site unchanged. A file at
`public/lab/projects/my-thing/index.html` is served at `/lab/projects/my-thing/index.html`.

---

## A. HTML / CSS / JavaScript project

```bash
cp -R public/lab/projects/_template-html public/lab/projects/my-thing
```

Edit `index.html`, `style.css` and `script.js`. You can add images, sounds and
more JS files, and import libraries from a CDN, for example
`import * as THREE from 'https://esm.sh/three'`. Always use **relative paths**
(`./img.png`, not `/img.png`).

Then add the card in `src/data.js`:

```js
{
  slug: 'my-thing',
  title: 'My Thing',
  sub: 'one-line subtitle',
  status: 'wip',            // 'live' | 'built' | 'wip' | 'next'
  kind: 'html',             // badge: 'html' | 'python' | 'external'
  year: '2026',
  blurb: 'What it is, in two sentences.',
  stack: ['Canvas', 'JS'],
  thumb: 'noise',           // or an image: '/lab/projects/my-thing/thumb.png'
  embed: '/lab/projects/my-thing/index.html',
  url: null,                // "Open ↗" link
  repo: null,               // "Source ↗" link
},
```

> **Projects with their own build step** (React, Vite, Svelte…): build them and
> copy the output (`dist/`) into `public/lab/projects/<slug>/`. In Vite, set
> `base: './'` in that project's config so its asset paths are relative.

---

## B. Python project (runs in the visitor's browser)

Python runs client-side through **Pyodide**, which is CPython compiled to
WebAssembly. You don't need a server, and it works on Vercel as a static site.

```bash
cp -R public/lab/projects/_template-python public/lab/projects/my-py-thing
```

- Write your code in **`main.py`**. `print()` shows up in the console box on the
  page. `from js import document, window` gives you the page, including the DOM,
  canvas and events. Wrap Python callbacks with `pyodide.ffi.create_proxy`; see
  `py-life/main.py` for click handlers and `setInterval`.
- To use packages, list them in `index.html`:
  `const PACKAGES = ['numpy', 'matplotlib']`. Most of the scientific stack is
  available (numpy, pandas, matplotlib, scikit-learn, sympy…). For pure-Python
  packages from PyPI, use `await pyodide.loadPackage('micropip')` and then
  `await micropip.install('name')` inside your Python.
- Add the `vibes` entry with `kind: 'python'` and
  `embed: '/lab/projects/my-py-thing/index.html'`.

**What it can't do:** run a web server (Flask/FastAPI), open raw sockets, read
files on your disk, or use packages with C extensions that Pyodide doesn't ship.
The first load downloads about 10 MB, and after that it's cached.

---

## C. Python backend (Flask / FastAPI / API calls with secret keys)

If the Python has to run on a **server**, for example to keep an API key secret,
talk to a database, or run heavy models, you have two options.

**1. A Vercel Python function in this repo.** Files in a top-level `api/` folder
become serverless endpoints:

```python
# api/hello.py  →  https://<site>/api/hello
from http.server import BaseHTTPRequestHandler
import json

class handler(BaseHTTPRequestHandler):
    def do_GET(self):
        self.send_response(200)
        self.send_header('Content-Type', 'application/json')
        self.end_headers()
        self.wfile.write(json.dumps({'msg': 'hi from python'}).encode())
```

Put Python dependencies in a top-level `requirements.txt`. Your lab project's
HTML then calls it with `fetch('/api/hello')`. Use `vercel dev` to test this
locally, because `npm run dev` only serves the front end. Secrets go in the Vercel
project's Environment Variables, never in the code.

**2. Deploy it on its own** (a Streamlit, Gradio or Flask app on Vercel, Render,
Railway or Hugging Face Spaces) and embed its URL. That leads to option D.

---

## D. A project that's already deployed elsewhere

Point `embed` at its URL:

```js
embed: 'https://higanbana-zeta.vercel.app/',
kind: 'external',
```

The other site has to **allow being framed**. If the player stays blank, that
site sends `X-Frame-Options: DENY` or a `frame-ancestors` CSP. In that case, set
`embed: null` and use `url` instead, so the card opens it in a new tab.

---

## Test and ship

```bash
npm run dev                 # open http://localhost:5173/lab/
npm run build               # make sure it builds
```

Push to the `version2` branch and Vercel redeploys on its own.
