"""
ASCII Yolka
-----------
A rotating 3D point-cloud snow-white Russian New Year tree rendered as coloured ASCII art.
Python (numpy) does all the 3D work and rasterises each frame into a grid of
characters + colours, then streams the frames to your browser (Server-Sent
Events). The browser only paints the characters onto a canvas.

Run:   python3 main.py        then open http://localhost:8000
Needs: numpy

On the website this same file runs in your browser via Pyodide (Python
compiled to WebAssembly): the page calls render(t) every frame directly,
so the server part below is skipped.
"""

import base64
import json
import sys
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

import numpy as np

# ---------------------------------------------------------------- settings
W, H = 120, 72          # character grid
FPS = 30
ASPECT = 1.8            # character cell height / width (browser uses the same)
TAU = 2 * np.pi
PORT = int(sys.argv[1]) if len(sys.argv) > 1 and sys.argv[1].isdigit() else 8000
IN_BROWSER = sys.platform == "emscripten"   # running inside Pyodide

FROST_SHADOW = np.array([0.32, 0.42, 0.62])   # snow in shade is bluish
FROST_LIGHT = np.array([1.00, 1.00, 1.00])     # sunlit snow is pure white
GOLD = np.array([1.00, 0.76, 0.22])
TINSEL = np.array([0.78, 0.88, 1.00])          # silver-blue tinsel
RED = np.array([0.92, 0.08, 0.12])
COBALT = np.array([0.15, 0.35, 1.00])
SILVER = np.array([0.85, 0.90, 1.00])
ICICLE = np.array([0.70, 0.88, 1.00])
SKIN = np.array([1.00, 0.82, 0.68])
BRONZE = np.array([0.85, 0.55, 0.20])
LIGHT_COLORS = np.array([      # the classic Soviet multicolour bulb garland
    [1.00, 0.15, 0.15],   # red
    [1.00, 0.85, 0.15],   # yellow
    [0.20, 0.95, 0.35],   # green
    [0.25, 0.50, 1.00],   # blue
    [1.00, 0.50, 0.10],   # orange
])

rng = np.random.default_rng(7)


def envelope(y):
    """Tree radius at height y (0 = bottom, 1 = top): a cone made of tiers."""
    tier = (y * 4.5) % 1.0                  # 0 at a tier's bottom edge, 1 at its top
    return 0.46 * (1 - y) * (0.78 + 0.28 * (1 - tier)) + 0.015


def fib_sphere(n):
    i = np.arange(n) + 0.5
    phi = np.arccos(1 - 2 * i / n)
    theta = np.pi * (1 + 5 ** 0.5) * i
    return np.stack([np.cos(theta) * np.sin(phi), np.cos(phi), np.sin(theta) * np.sin(phi)], 1)


# ------------------------------------------------------------ build the scene
class Cloud:
    """A bag of 3D points with normals, base colours, glyph sets and twinkle phases."""

    def __init__(self):
        self.parts = []

    def add(self, pos, nrm, col, glyphs, phase=None, kind=0):
        n = len(pos)
        self.parts.append(dict(
            pos=pos, nrm=nrm, col=np.broadcast_to(col, (n, 3)).astype(float),
            glyphs=glyphs, phase=rng.random(n) * TAU if phase is None else phase, kind=kind))


def build_tree():
    q = Cloud()

    # needles: dense shell close to the tiered envelope, a few points inside
    n = 9000
    y = 1 - np.sqrt(rng.random(n)) * 0.98          # more points where the tree is wide
    th = rng.random(n) * TAU
    rr = envelope(y) * (0.72 + 0.28 * rng.random(n) ** 0.35)
    pos = np.stack([np.cos(th) * rr, y, np.sin(th) * rr], 1) + rng.normal(0, 0.006, (n, 3))
    nrm = np.stack([np.cos(th), np.full(n, 0.55), np.sin(th)], 1)
    shade = rng.random(n)[:, None]
    col = FROST_SHADOW + (FROST_LIGHT - FROST_SHADOW) * (0.45 + 0.55 * shade)
    q.add(pos, nrm, col, "..,:;-=+*xX#%&@W", kind=0)

    # tinsel garland: a silver-blue spiral drooping in swags between hanging points
    u = np.linspace(0, 1, 2600)
    turns = 3.6
    Y0, Y1 = 0.08, 0.86
    yg = Y0 + 0.15 + (Y1 - Y0 - 0.15) * u
    ag = TAU * turns * u + 0.9
    swag = -0.035 * np.abs(np.sin(ag * 2.5))
    rg = envelope(yg) + 0.02
    line = np.stack([np.cos(ag) * rg, yg + swag, np.sin(ag) * rg], 1)
    for _ in range(3):
        nrm = np.stack([np.cos(ag), np.full_like(u, 0.3), np.sin(ag)], 1)
        q.add(line + 0.008 * rng.normal(0, 1, line.shape), nrm,
              TINSEL + u[:, None] * (SILVER - TINSEL), "-~=*#", kind=1)

    # vintage Soviet-style glass ornaments hanging all over the tree
    S = 1.7                                                 # ornament size
    sphere = fib_sphere(260)
    star_uv, star_ratio = star_shape(380, R=0.034 * S, r=0.015 * S)

    def matryoshka(c, out, side):
        """Nesting doll: a red egg-shaped body with a gold apron and a head with a face."""
        body = sphere * [0.024, 0.032, 0.024] * S
        head = sphere * 0.017 * S
        front = sphere @ out                                   # 1 = faces outwards
        apron = (front > 0.45) & (sphere[:, 1] < 0.35)
        col = np.where(apron[:, None], GOLD, RED)
        col[apron & (np.abs(sphere[:, 1] + 0.1) < 0.12)] = [0.2, 0.75, 0.3]   # green flowers
        q.add(c + [0, -0.02 * S, 0] + body, sphere, col, ".:o%@&", kind=2)
        face = sphere @ out > 0.4
        q.add(c + [0, 0.022 * S, 0] + head, sphere,
              np.where(face[:, None], SKIN, RED * 0.9), ".:oO@", kind=2)

    def ruby_star(c, out, side):
        """Flat five-pointed star facing outwards: ruby centre, gold edge."""
        pos = c + star_uv[:, :1] * side + star_uv[:, 1:] * [0, 1, 0] + out * 0.004
        col = np.where((star_ratio > 0.7)[:, None], GOLD, RED)
        q.add(pos, np.tile(out, (len(pos), 1)) + 0.2 * side, col, ".+*#@", kind=2)

    def pine_cone(c, out, side):
        """Gilded pine cone: a long egg with scaly bands."""
        pos = c + sphere * [0.014, 0.034, 0.014] * S
        band = (np.sin(sphere[:, 1] * 22) > 0).astype(float)[:, None]
        q.add(pos, sphere, GOLD * (0.75 + 0.25 * band) + BRONZE * 0.2 * (1 - band),
              ".,vVW#", kind=2)

    def rocket(c, out, side):
        """Space-age rocket: silver body with a red nose cone and red fins."""
        n = 300
        v = rng.random(n)
        th = rng.random(n) * TAU
        rad = np.where(v > 0.7, 0.011 * (1 - v) / 0.3, 0.011) * S
        ring = np.stack([np.cos(th), np.zeros(n), np.sin(th)], 1)
        pos = c + ring * rad[:, None] + [0, 1, 0] * (v[:, None] * 0.075 - 0.04) * S
        col = np.where((v > 0.7)[:, None] | (v < 0.12)[:, None], RED, SILVER)
        q.add(pos, ring + [0, 0.2, 0], col, ".:|H#A", kind=2)

    def bauble(c, out, side):
        """Classic glass ball with a gold band, hanging from a little cap."""
        size = 0.026 * S
        col = np.where((np.abs(sphere[:, 1]) < 0.25)[:, None], GOLD,
                       (RED, COBALT)[rng.integers(2)])
        q.add(c + sphere * size, sphere, col, ".:oO0@", kind=2)

    kinds = [matryoshka] * 3 + [ruby_star] * 3 + [pine_cone] * 2 + [rocket, bauble]
    count = 24
    for k in range(count):
        yo = 0.08 + 0.76 * (k + rng.random()) / count
        ao = k * 2.4 + rng.random() * 0.6                      # golden-angle spread
        ro = envelope(yo) + 0.03
        out = np.array([np.cos(ao), 0, np.sin(ao)])
        side = np.array([-np.sin(ao), 0, np.cos(ao)])
        centre = np.array([np.cos(ao) * ro, yo, np.sin(ao) * ro])
        kinds[rng.integers(len(kinds))](centre, out, side)

    # glass icicles hanging from the tier edges
    for k in range(26):
        yi = 0.08 + 0.78 * rng.random()
        ai = rng.random() * TAU
        ri = envelope(yi) + 0.012
        length = 0.05 + 0.04 * rng.random()
        v = rng.random(70)
        taper = 0.008 * (1 - v)
        th = rng.random(70) * TAU
        pos = np.stack([np.cos(ai) * ri + np.cos(th) * taper, yi - v * length,
                        np.sin(ai) * ri + np.sin(th) * taper], 1)
        nrm = np.stack([np.cos(ai + th * 0.3), np.zeros(70), np.sin(ai + th * 0.3)], 1)
        q.add(pos, nrm, ICICLE, "!|", kind=5)

    # fairy lights scattered over the surface, each with its own twinkle
    n = 170
    yl = 0.05 + 0.85 * rng.random(n)
    al = rng.random(n) * TAU
    rl = envelope(yl) + 0.012
    pos = np.stack([np.cos(al) * rl, yl, np.sin(al) * rl], 1)
    nrm = np.stack([np.cos(al), np.zeros(n), np.sin(al)], 1)
    q.add(pos, nrm, LIGHT_COLORS[rng.integers(len(LIGHT_COLORS), size=n)], ".+*", kind=3)

    # snowy ground disc
    n = 2200
    rr = 1.25 * np.sqrt(rng.random(n))
    th = rng.random(n) * TAU
    pos = np.stack([np.cos(th) * rr, np.full(n, -0.03), np.sin(th) * rr], 1)
    q.add(pos, np.tile([0, 1, 0], (n, 1)), np.array([0.80, 0.86, 1.00]), " .`:-", kind=4)

    # concatenate everything into flat arrays
    cat = lambda k: np.concatenate([p[k] for p in q.parts])
    glyph_tab, glyph_len, glyph_off = "", [], []
    for p in q.parts:
        glyph_off += [len(glyph_tab)] * len(p["pos"])
        glyph_len += [len(p["glyphs"])] * len(p["pos"])
        glyph_tab += p["glyphs"]
    nrm = cat("nrm")
    return dict(
        pos=cat("pos"), nrm=nrm / np.linalg.norm(nrm, axis=1, keepdims=True),
        col=cat("col"), phase=cat("phase"),
        kind=np.concatenate([np.full(len(p["pos"]), p["kind"]) for p in q.parts]),
        gtab=np.frombuffer(glyph_tab.encode(), np.uint8),
        goff=np.array(glyph_off), glen=np.array(glyph_len),
        jitter=rng.random(sum(len(p["pos"]) for p in q.parts)),
    )


def star_shape(n=420, R=0.055, r=0.024):
    """Filled 5-point star as (u, v) offsets, built in the camera plane."""
    a = rng.random(n) * TAU
    k = (a / (TAU / 10)).astype(int)
    frac = (a % (TAU / 10)) / (TAU / 10)
    edge = np.where(k % 2 == 0, R + (r - R) * frac, r + (R - r) * frac)
    d = edge * np.sqrt(rng.random(n))
    a = a + np.pi / 2
    return np.stack([np.cos(a) * d, np.sin(a) * d], 1), d / edge


TREE = build_tree()
STAR_UV, STAR_D = star_shape()
SNOW = rng.random((1300, 4))                     # x, y, z, speed
SKY = rng.random((260, 3))                      # col, row, phase
LIGHT_DIR = np.array([-0.55, 0.55, -0.65])
LIGHT_DIR /= np.linalg.norm(LIGHT_DIR)


# ------------------------------------------------------------------- render
def render(t):
    yaw = t * 0.55
    pitch = 0.20
    cy, sy = np.cos(yaw), np.sin(yaw)
    cp, sp = np.cos(pitch), np.sin(pitch)

    def to_camera(p, spin=True):
        x, y, z = p[:, 0], p[:, 1] - 0.5, p[:, 2]
        if spin:
            x, z = x * cy + z * sy, -x * sy + z * cy
        return np.stack([x, y * cp + z * sp, -y * sp + z * cp], 1)

    tr = TREE
    P = to_camera(tr["pos"])
    N = to_camera(tr["nrm"] + [0, 0.5, 0]) - to_camera(np.array([[0, 0.5, 0]]))
    lam = np.clip(N @ LIGHT_DIR, 0, 1)
    facing = np.clip(-N[:, 2], 0, 1)             # points facing the camera
    kind, phase = tr["kind"], tr["phase"]

    lum = 0.18 + 0.62 * lam + 0.2 * facing
    tw = 0.5 + 0.5 * np.sin(t * (2.2 + 1.7 * tr["jitter"]) + phase)
    lum = np.where(kind == 1, 0.45 + 0.35 * lam + 0.35 * tw ** 3, lum)   # garland glints
    lum = np.where(kind == 2, 0.25 + 0.75 * lam + 0.6 * (lam > 0.85), lum)  # bauble highlight
    lum = np.where(kind == 3, 0.25 + 1.1 * tw ** 2, lum)                 # twinkling lights
    lum = np.where(kind == 4, 0.25 + 0.35 * tr["jitter"], lum)
    lum = np.where(kind == 5, 0.45 + 0.5 * lam + 0.5 * tw ** 6, lum)    # icicles glint
    col = tr["col"] * lum[:, None]
    gi = np.clip((np.clip(lum, 0, 1) * 0.85 + 0.25 * tr["jitter"] - 0.1) * tr["glen"], 0, tr["glen"] - 1)
    glyph = tr["gtab"][tr["goff"] + gi.astype(int)]
    depth = P[:, 2] - 0.02 * (kind == 3)         # lights win ties with needles

    # ruby Kremlin star on top: a billboard that pulses
    top = to_camera(np.array([[0, 1.015, 0]]))[0]
    pulse = 0.85 + 0.25 * np.sin(t * 3.0)
    SP = np.column_stack([top[0] + STAR_UV[:, 0] * pulse, top[1] + STAR_UV[:, 1] * pulse,
                          np.full(len(STAR_UV), top[2] - 0.2)])
    rim = STAR_D > 0.86
    s_col = np.where(rim[:, None], GOLD * 1.3, np.array([1.0, 0.06, 0.08]) * (1.5 - 0.6 * STAR_D)[:, None])
    s_gly = np.where(rim, ord("*"), np.frombuffer(b"@#%"[0:3], np.uint8)[np.clip((STAR_D * 4.2).astype(int), 0, 2)])

    # snow falling in front of / behind the tree (does not spin)
    fall = (SNOW[:, 1] * 1.6 - t * (0.05 + 0.08 * SNOW[:, 3])) % 1.6 - 0.1
    sx = (SNOW[:, 0] * 2.8 - 1.4) + 0.03 * np.sin(t * 0.9 + SNOW[:, 3] * TAU)
    sz = SNOW[:, 2] * 2.8 - 1.4
    SNP = to_camera(np.stack([sx, fall, sz], 1), spin=False)
    sn_col = np.tile([0.85, 0.9, 1.0], (len(SNOW), 1)) * (0.4 + 0.6 * SNOW[:, 3:4])
    sn_gly = np.frombuffer(b".'*+", np.uint8)[(SNOW[:, 3] * 3.99).astype(int)]

    allP = np.concatenate([P, SP, SNP])
    allC = np.concatenate([col, s_col, sn_col])
    allG = np.concatenate([glyph, s_gly, sn_gly])
    allD = np.concatenate([depth, SP[:, 2], SNP[:, 2]])

    # perspective projection to the character grid
    zc = allP[:, 2] + 2.6
    f = 2.6 / zc
    scale = H * 0.68
    col_i = (W / 2 + allP[:, 0] * f * scale * ASPECT).astype(int)
    row_i = (H * 0.49 - allP[:, 1] * f * scale).astype(int)
    ok = (zc > 0.3) & (col_i >= 0) & (col_i < W) & (row_i >= 0) & (row_i < H) & (allG != 32)
    cell = row_i[ok] * W + col_i[ok]
    order = np.argsort(allD[ok], kind="stable")  # nearest first
    cell_sorted = cell[order]
    uniq, first = np.unique(cell_sorted, return_index=True)
    pick = np.flatnonzero(ok)[order[first]]

    chars = np.full(W * H, 32, np.uint8)
    rgb = np.zeros((W * H, 3))

    # background sky stars first, then the scene on top
    sc = (SKY[:, 0] * W).astype(int) + (SKY[:, 1] * H * 0.8).astype(int) * W
    sb = 0.15 + 0.35 * (0.5 + 0.5 * np.sin(t * 1.5 + SKY[:, 2] * TAU))
    chars[sc] = np.where(SKY[:, 2] > 0.9, ord("+"), ord("."))
    rgb[sc] = np.array([0.7, 0.75, 0.9]) * sb[:, None]

    chars[uniq] = allG[pick]
    rgb[uniq] = allC[pick]

    lights_on = int(np.sum((kind == 3) & (lum > 0.8)))
    return (chars.tobytes().decode("ascii"),
            (np.clip(rgb, 0, 1) * 255).astype(np.uint8),
            dict(rotation=float(np.degrees(yaw) % 360), lights=lights_on, points=int(len(allP))))


def frame(t):
    """Browser entry point: one frame as (chars, rgb bytes, info json)."""
    chars, rgb, info = render(t)
    return chars, rgb.tobytes(), json.dumps(info)


# ------------------------------------------------------------------ server


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def send_body(self, body, ctype):
        self.send_response(200)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path == "/":
            self.send_body(PAGE.encode(), "text/html; charset=utf-8")
        elif self.path == "/source":
            self.send_body(SOURCE.encode(), "text/plain; charset=utf-8")
        elif self.path == "/stream":
            self.stream()
        else:
            self.send_error(404)

    def stream(self):
        self.send_response(200)
        self.send_header("Content-Type", "text/event-stream")
        self.send_header("Cache-Control", "no-cache")
        self.end_headers()
        start = time.perf_counter()
        frame = 0
        try:
            while True:
                t = time.perf_counter() - start
                chars, rgb, info = render(t)
                msg = json.dumps(dict(w=W, h=H, aspect=ASPECT, t=t, chars=chars,
                                      rgb=base64.b64encode(rgb.tobytes()).decode(), **info))
                self.wfile.write(f"data: {msg}\n\n".encode())
                self.wfile.flush()
                frame += 1
                time.sleep(max(0.0, start + frame / FPS - time.perf_counter()))
        except (BrokenPipeError, ConnectionResetError):
            pass


if __name__ == "__main__" and not IN_BROWSER:
    PAGE = (Path(__file__).with_name("local.html")).read_text()
    SOURCE = Path(__file__).read_text()
    server = ThreadingHTTPServer(("127.0.0.1", PORT), Handler)
    server.daemon_threads = True
    print(f"🎄  Yolka running at http://localhost:{PORT}  (Ctrl+C to stop)")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
