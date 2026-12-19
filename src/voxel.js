// Voxel renderer for the hero Life grid.
// Uses three.js WebGPURenderer (falls back to WebGL2 automatically).
import * as THREE from 'three/webgpu';

const C_DEAD = new THREE.Color('#121c18');
const C_NEW = new THREE.Color('#c4f5d8');
const C_MID = new THREE.Color('#3f8f6d');
const C_OLD = new THREE.Color('#1d4a3a');
const C_HOVER = new THREE.Color('#d9c48f');

export async function createVoxel(container, state) {
  const { grid, heights, view } = state;
  const N = grid.w;
  const COUNT = N * N;

  const renderer = new THREE.WebGPURenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  await renderer.init();
  const backend = renderer.backend && renderer.backend.isWebGPUBackend ? 'WebGPU' : 'WebGL2';

  const canvas = renderer.domElement;
  canvas.classList.add('voxel');
  container.appendChild(canvas);

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x0a0e0c, 60, 120);

  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 400);
  camera.position.set(48, 40, 48);
  camera.lookAt(0, 0, 0);

  scene.add(new THREE.HemisphereLight(0xcfe9dc, 0x060908, 1.1));
  const key = new THREE.DirectionalLight(0xfff1d6, 2.6);
  key.position.set(-20, 40, 12);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x6fd3a6, 1.4);
  rim.position.set(30, 10, -30);
  scene.add(rim);

  const world = new THREE.Group();
  scene.add(world);

  // columns
  const geo = new THREE.BoxGeometry(1, 1, 1);
  geo.translate(0, 0.5, 0);
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.62, metalness: 0.08 });
  const cols = new THREE.InstancedMesh(geo, mat, COUNT);
  cols.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  world.add(cols);

  // base plate
  const plate = new THREE.Mesh(
    new THREE.BoxGeometry(N + 1.2, 0.4, N + 1.2),
    new THREE.MeshStandardMaterial({ color: 0x0c1310, roughness: 0.9 })
  );
  plate.position.y = -0.2;
  world.add(plate);

  // floating voxel dust
  const DUST = 140;
  const dust = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.22, 0.22, 0.22),
    new THREE.MeshBasicMaterial({ color: 0x9be0bb, transparent: true, opacity: 0.55, fog: true }),
    DUST
  );
  const dustP = new Float32Array(DUST * 4);
  for (let i = 0; i < DUST; i++) {
    dustP[i * 4] = (Math.random() - 0.5) * N * 1.6;
    dustP[i * 4 + 1] = Math.random() * 22;
    dustP[i * 4 + 2] = (Math.random() - 0.5) * N * 1.6;
    dustP[i * 4 + 3] = 0.2 + Math.random() * 0.8; // speed
  }
  world.add(dust);

  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const p = new THREE.Vector3();
  const s = new THREE.Vector3();
  const c = new THREE.Color();
  const half = N / 2 - 0.5;

  // pre-create instanceColor
  for (let i = 0; i < COUNT; i++) cols.setColorAt(i, C_DEAD);

  function resize() {
    const w = container.clientWidth || 1;
    const h = container.clientHeight || 1;
    const aspect = w / h;
    const fh = Math.max(30, 54 / aspect);
    camera.left = (-fh * aspect) / 2;
    camera.right = (fh * aspect) / 2;
    camera.top = fh / 2;
    camera.bottom = -fh / 2;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }
  resize();
  new ResizeObserver(resize).observe(container);

  // cursor → cell (ray / ground-plane intersection in world-group space)
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const hit = new THREE.Vector3();
  function pick(clientX, clientY) {
    const r = canvas.getBoundingClientRect();
    ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    if (!ray.ray.intersectPlane(ground, hit)) return null;
    world.worldToLocal(hit);
    const x = Math.round(hit.x + half);
    const z = Math.round(hit.z + half);
    if (x < 0 || z < 0 || x >= N || z >= N) return null;
    return [x, z];
  }

  let t = 0;
  function render(dt) {
    t += dt;
    world.rotation.y = view.rot;
    world.rotation.x = view.my * 0.06;
    world.position.y = 3.5 + Math.sin(t * 0.6) * 0.3;

    const { cells, age } = grid;
    for (let z = 0; z < N; z++) {
      for (let x = 0; x < N; x++) {
        const i = z * N + x;
        const hgt = heights[i];
        p.set(x - half, 0, z - half);
        s.set(0.86, Math.max(hgt, 0.04), 0.86);
        m.compose(p, q, s);
        cols.setMatrixAt(i, m);

        if (state.hover === i) c.copy(C_HOVER);
        else if (cells[i]) {
          const a = age[i];
          if (a < 4) c.lerpColors(C_NEW, C_MID, a / 4);
          else c.lerpColors(C_MID, C_OLD, Math.min((a - 4) / 14, 1));
        } else c.copy(C_DEAD).multiplyScalar(0.7 + hgt * 0.8);
        cols.setColorAt(i, c);
      }
    }
    cols.instanceMatrix.needsUpdate = true;
    cols.instanceColor.needsUpdate = true;

    for (let i = 0; i < DUST; i++) {
      const o = i * 4;
      dustP[o + 1] += dt * dustP[o + 3];
      if (dustP[o + 1] > 24) dustP[o + 1] = 0;
      p.set(dustP[o], dustP[o + 1], dustP[o + 2]);
      const sc = 0.6 + 0.4 * Math.sin(t * 2 + i);
      s.set(sc, sc, sc);
      m.compose(p, q, s);
      dust.setMatrixAt(i, m);
    }
    dust.instanceMatrix.needsUpdate = true;

    renderer.render(scene, camera);
  }

  return { backend, canvas, render, pick };
}
