// Everything in this folder is served as-is at /lab/projects/<your-slug>/
const c = document.getElementById('c');
const ctx = c.getContext('2d');
let t = 0;
(function loop() {
  t += 0.02;
  ctx.fillStyle = 'rgba(5,7,10,.2)';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.fillStyle = '#9be0bb';
  ctx.fillRect(c.width / 2 + Math.cos(t) * 160 - 6, c.height / 2 + Math.sin(t * 2) * 80 - 6, 12, 12);
  requestAnimationFrame(loop);
})();
