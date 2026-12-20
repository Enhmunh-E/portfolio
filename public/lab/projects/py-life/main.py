# PyLife — Conway's Game of Life in plain Python.
# Runs in the browser through Pyodide (CPython compiled to WebAssembly).
# `js` is Pyodide's bridge to the browser: document, window, canvas, events…

import random
from js import document, window
from pyodide.ffi import create_proxy

W, H, CELL = 72, 44, 10
TICK_MS = 110

canvas = document.getElementById("board")
canvas.width, canvas.height = W * CELL, H * CELL
ctx = canvas.getContext("2d")
stats = document.getElementById("stats")

grid = [[1 if random.random() < 0.22 else 0 for _ in range(W)] for _ in range(H)]
age = [[0] * W for _ in range(H)]
gen = 0
running = True


def step():
    """One generation of B3/S23 on a wrapping (toroidal) grid."""
    global grid, gen
    new = [[0] * W for _ in range(H)]
    for y in range(H):
        up, down = grid[(y - 1) % H], grid[(y + 1) % H]
        row = grid[y]
        for x in range(W):
            l, r = (x - 1) % W, (x + 1) % W
            n = up[l] + up[x] + up[r] + row[l] + row[r] + down[l] + down[x] + down[r]
            alive = n == 3 or (row[x] and n == 2)
            new[y][x] = 1 if alive else 0
            age[y][x] = age[y][x] + 1 if alive else 0
    grid = new
    gen += 1


def draw():
    ctx.fillStyle = "#05070a"
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    pop = 0
    for y in range(H):
        for x in range(W):
            if grid[y][x]:
                pop += 1
                ctx.fillStyle = "#c4f5d8" if age[y][x] < 3 else "#3f8f6d"
                ctx.fillRect(x * CELL + 1, y * CELL + 1, CELL - 2, CELL - 2)
    stats.textContent = f"gen {gen:05d} · pop {pop:04d} · python {__import__('sys').version.split()[0]}"


def tick(*_):
    if running:
        step()
    draw()


# ── interaction: click / drag to draw, buttons to control ──
drawing = False


def cell_at(evt):
    rect = canvas.getBoundingClientRect()
    x = int((evt.clientX - rect.left) / rect.width * W)
    y = int((evt.clientY - rect.top) / rect.height * H)
    return max(0, min(W - 1, x)), max(0, min(H - 1, y))


def on_down(evt):
    global drawing
    drawing = True
    on_move(evt)


def on_move(evt):
    if drawing:
        x, y = cell_at(evt)
        grid[y][x] = 1
        draw()


def on_up(evt):
    global drawing
    drawing = False


def toggle(evt):
    global running
    running = not running
    evt.target.textContent = "Play" if not running else "Pause"


def randomize(evt):
    global grid, gen
    grid = [[1 if random.random() < 0.22 else 0 for _ in range(W)] for _ in range(H)]
    gen = 0


def clear(evt):
    global grid, gen
    grid = [[0] * W for _ in range(H)]
    gen = 0
    draw()


for name, fn in [("pointerdown", on_down), ("pointermove", on_move)]:
    canvas.addEventListener(name, create_proxy(fn))
window.addEventListener("pointerup", create_proxy(on_up))
document.getElementById("toggle").addEventListener("click", create_proxy(toggle))
document.getElementById("random").addEventListener("click", create_proxy(randomize))
document.getElementById("clear").addEventListener("click", create_proxy(clear))

window.setInterval(create_proxy(tick), TICK_MS)
print("PyLife running — click or drag on the board to draw cells.")
