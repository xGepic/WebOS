// webOS website: the 3D scene. The Desktop is a plate standing in the slot the page gives it; what lies on it are flat
// sheets that come down onto it, lift when they are moved, and a Window that opens over all of them.
// 1 world unit = 1 CSS px at z = 0; the Desktop itself is measured in desk units (desk.js). Nothing is lit: the shadows are drawn.
import * as THREE from './vendor/three.module.min.js';
import { DW, DH, ITEMS, arrange } from './desk.js';

const FOV = 30, FLY = .9;   // the seconds of the Desktop's flight to the closing section
const $ = s => document.querySelector(s);
const lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

export function start({ canvas, frame, drawings }) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(FOV, 1, 50, 20000);
  // Drawn in a fixed order instead of by depth: plate, grid, shadows, sheets, the lifted ones, scrim, Dock, Window.
  const sheet = order => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ depthTest: false, transparent: true })); m.renderOrder = order; return m; };
  // A sheet's place: desk units from the Desktop's top left corner, `z` above it.
  const put = (m, x, y, w, h, z, a = 1) => { m.visible = a > .004; m.position.set(x + w / 2 - DW / 2, DH / 2 - y - h / 2, z); m.scale.set(w, h, 1); m.material.opacity = a; };

  const desk = new THREE.Group(), wall = sheet(0), dots = sheet(1), scrim = sheet(6), windowShadow = sheet(8), win = sheet(9);
  const items = ITEMS.map(it => ({ id: it.id, shadow: sheet(2), face: sheet(3) }));
  desk.add(wall, dots, scrim, windowShadow, win, ...items.flatMap(it => [it.shadow, it.face]));
  scene.add(desk);

  // The drawings become textures, again whenever the page hands out new ones (another language, the next minute).
  let drawn;
  function dress(f) {
    drawn = f;
    const tex = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); return t; };
    const wear = (m, c) => { m.material.map?.dispose(); m.material.map = tex(c); m.material.needsUpdate = true; };
    wear(wall, f.wall); wear(dots, f.dots); wear(scrim, f.scrim); wear(win, f.window);
    const shadow = tex(f.shadow);
    for (const it of items) { wear(it.face, f[it.id]); it.shadow.material.map = shadow; it.shadow.material.needsUpdate = true; }
    windowShadow.material.map = shadow; windowShadow.material.needsUpdate = true;
  }

  let W = 1, H = 1;
  function resize() {
    W = canvas.clientWidth; H = canvas.clientHeight;
    renderer.setSize(W, H, false);
    cam.aspect = W / H; cam.position.z = H / 2 / Math.tan(FOV * Math.PI / 360); cam.updateProjectionMatrix();
  }
  addEventListener('resize', resize); resize();

  // A slot's centre and width in world units.
  const box = el => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2 - W / 2, y: H / 2 - (r.top + r.height / 2), w: r.width, top: r.top, bottom: r.bottom }; };
  const slots = Object.fromEntries([...document.querySelectorAll('[data-view]')].map(v => [v.dataset.view, v.querySelector('[data-desk]')])), endEl = $('[data-end]');

  let last = performance.now(), cleared = false, key = '', from, time = 1, cur, lean = 0;
  renderer.setAnimationLoop(now => {
    const dt = Math.min(Math.max(now - last, 0) / 1000, .1); last = now;   // the first frame's time can lie before the start
    const s = frame(dt), here = box(slots[s.view]), end = box(endEl);
    // The Desktop leaves for the closing section just before its place there comes into view.
    const toEnd = end.top < H * .9, to = toEnd ? end : here;
    if (!toEnd && here.bottom < -H * .3) { if (!cleared) { renderer.clear(); cleared = true; } return; }   // between the story and the closing section nothing is on screen
    cleared = false;
    const f = drawings(); if (f !== drawn) dress(f);

    // It stays in its slot as the page moves, and flies when its slot changes.
    if (key !== (toEnd ? 'end' : 'stage')) { key = toEnd ? 'end' : 'stage'; if (cur) { from = cur; time = 0; } }
    time = Math.min(1, time + dt / FLY);
    const e = sstep(0, 1, time);
    cur = e < 1 ? { x: lerp(from.x, to.x, e), y: lerp(from.y, to.y, e), w: lerp(from.w, to.w, e) } : { x: to.x, y: to.y, w: to.w };
    lean += ((toEnd ? .7 : 0) - lean) * (1 - Math.exp(-dt * 6));   // how far the Desktop leans back: face-on while it is read, where the flat picture was; lying on a table in the closing section
    desk.position.set(cur.x, cur.y + Math.sin(e * Math.PI) * 60, 0); desk.scale.setScalar(cur.w / DW);
    desk.rotation.set(-.4 * lean, .3 * lean, .05 * lean);

    const a = arrange(toEnd ? { ...s, open: 0 } : s);   // in the closing section the Desktop stands without the Window
    put(wall, 0, 0, DW, DH, 0); put(dots, 0, 0, DW, DH, .5, s.edit);
    a.items.forEach((it, i) => {
      const { face, shadow } = items[i], up = it.z > 2, dock = it.id === 'dock';
      put(face, it.x, it.y, it.w, it.h, 1 + it.z, it.a); face.renderOrder = dock ? 7 : up ? 5 : 3;
      // a lifted sheet's shadow lies on the Desktop, further off and softer the higher the sheet is
      put(shadow, it.x - it.w * .5 + it.z * .05, it.y - it.h * .5 + it.z * .12, it.w * 2, it.h * 2, .6, up ? Math.min(.7, it.z / 90) * it.a : 0); shadow.renderOrder = up ? 4 : 2;
    });
    put(scrim, 0, 0, DW, DH, 2, a.scrim);
    put(windowShadow, a.window.x - a.window.w * .5, a.window.y - a.window.h * .5 + 14, a.window.w * 2, a.window.h * 2, 3, .8 * a.window.a);
    put(win, a.window.x, a.window.y, a.window.w, a.window.h, 14, a.window.a);
    renderer.render(scene, cam);
  });
}
