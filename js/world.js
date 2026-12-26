// The one 3D canvas, its loop, simple animation, and touch input for the current scene.
import * as THREE from './vendor/three.js';
import { sfx, stopAll } from './sfx.js';
import { hush } from './voice.js';
import { sky } from './sky.js';

const cv = document.getElementById('gl');
export const layer = document.getElementById('layer');
const veil = document.getElementById('veil');
export const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.04;
export const scene = new THREE.Scene(); 
export const camera = new THREE.PerspectiveCamera(36, 1, .2, 900);

/** A soft round light, for smoke, dust and fireflies. */
let dotT;
export function dot() {
  if (dotT) return dotT;
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, '#fff'); g.addColorStop(.25, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  dotT = new THREE.CanvasTexture(c); dotT.userData.keep = true; return dotT;
}

/* ---------- animation ---------- */
let tweens = [];
export const ease = { io: t => t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2, out: t => 1 - (1 - t) ** 3, back: t => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2, line: t => t, hop: t => Math.sin(t * Math.PI) };
/** tween(ms, k => ...) belongs to the scene: when the scene closes it stops and never resolves. */
export const tween = (ms, fn, e = ease.io) => new Promise(res => tweens.push({ t: 0, ms, fn, e, res }));
export const wait = ms => tween(ms, () => { });

/* ---------- scenes ---------- */
const makers = {}; export const define = (name, fn) => { makers[name] = fn; };
let cur = null, nav = 0; export let where = '';
export const flag = { guide: false, step: null, play: false };        // guide: a game is being explained; step: the sentence it is at; play: the child is making a rainbow on the home screen
/** Opens a scene. Resolves when the scene calls finish(result); never resolves if the child leaves early. */
export function go(name, params = {}) {
  const my = ++nav; hush(); stopAll(); veil.classList.add('on');
  return new Promise(res => setTimeout(() => {
    if (my !== nav) return;
    close(); where = name; document.body.dataset.scene = name;
    const root = new THREE.Group(); scene.add(root);
    camera.up.set(0, 1, 0); camera.clearViewOffset(); sky.rest();
    cur = { root, ...makers[name](params, { root, finish: r => { if (my === nav) res(r); } }) };
    resize(); veil.classList.remove('on');
  }, 260));
}
function close() {
  hush(); flag.guide = false; flag.step = null; flag.play = false;              // also silences anything said while the screen was fading
  if (!cur) return; cur.dispose?.(); tweens = []; layer.replaceChildren(); scene.remove(cur.root);
  free(cur.root); cur = null;
}
/** Takes a model out of the scene and gives its memory back. Shared pictures stay. */
export function free(o) {
  o.removeFromParent(); o.traverse(q => { q.userData.skel?.dispose(); if (q.geometry && !q.geometry.userData.keep) q.geometry.dispose(); for (const m of [].concat(q.material ?? [])) { if (m.userData.keep) continue; if (m.map && !m.map.userData.keep) m.map.dispose(); m.dispose(); } });
}

/* ---------- size ---------- */
export let W = 1, H = 1;
export function resize() {
  W = innerWidth; H = innerHeight; renderer.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix(); cur?.resize?.();
}
addEventListener('resize', resize);
/** Camera distance that shows a w × h area. */
export const fit = (w, h) => { const t = Math.tan(camera.fov * Math.PI / 360); return Math.max(h / 2 / t, w / 2 / (t * W / H)); };
/** Looks at a w x h area around (x, y, z), from above by the angle a and from the side by the angle s, and keeps it in the free part of the screen: l, t, r, b = pixels that are taken at the edges. */
export function look(x, y, z, w, h, a, { l = 0, t = 0, r = 0, b = 0, s = 0 } = {}) {
  const fw = Math.max(90, W - l - r), fh = Math.max(90, H - t - b), d = fit(w * W / fw, h * H / fh); camera.position.set(x + Math.sin(s) * Math.cos(a) * d, y + Math.sin(a) * d, z + Math.cos(s) * Math.cos(a) * d); camera.lookAt(x, y, z);
  camera.setViewOffset(W, H, W / 2 - l - fw / 2, H / 2 - t - fh / 2, W, H); camera.updateMatrixWorld();
}
const V = new THREE.Vector3();
export const toScreen = (o, dx = 0) => { V.copy(o.isVector3 ? o : o.getWorldPosition(V)); V.x += dx; V.project(camera); return { x: (V.x + 1) / 2 * W, y: (1 - V.y) / 2 * H, z: V.z }; };
/** How many pixels one unit covers at this point. */
export const pxPer = p => { const d = camera.position.distanceTo(p); return H / (2 * Math.tan(camera.fov * Math.PI / 360) * d); };
const ray = new THREE.Raycaster(), N = new THREE.Vector2();
export function cast(x, y, objs, deep = true) { N.set(x / W * 2 - 1, 1 - y / H * 2); ray.setFromCamera(N, camera); return ray.intersectObjects([].concat(objs), deep)[0]; }
export function onPlane(x, y, plane) { N.set(x / W * 2 - 1, 1 - y / H * 2); ray.setFromCamera(N, camera); return ray.ray.intersectPlane(plane, new THREE.Vector3()); }

/* ---------- touch ---------- */
const pts = new Map(); let gap = 0, travel = 0;
cv.addEventListener('pointerdown', e => {
  try { cv.setPointerCapture(e.pointerId); } catch { /* already lifted */ }
  pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (pts.size === 1) travel = 0; gap = 0;
  if (pts.size === 1) cur?.down?.(e.clientX, e.clientY); else travel = 99;
});
cv.addEventListener('pointermove', e => {
  const p = pts.get(e.pointerId); if (!p) return;
  const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; travel += Math.hypot(dx, dy);
  if (pts.size === 1) cur?.move?.(p.x, p.y, dx, dy);
  else { const [a, b] = [...pts.values()], g = Math.hypot(a.x - b.x, a.y - b.y); if (gap) cur?.pinch?.(gap / g); gap = g; }
});
const lift = e => {
  if (!pts.delete(e.pointerId)) return; gap = 0;
  if (!pts.size) { cur?.up?.(e.clientX, e.clientY); if (e.type === 'pointerup' && travel < 22) cur?.tap?.(e.clientX, e.clientY); }
};
cv.addEventListener('pointerup', lift); cv.addEventListener('pointercancel', lift);
cv.addEventListener('wheel', e => cur?.pinch?.(e.deltaY > 0 ? 1.08 : .92), { passive: true });

/* ---------- loop ---------- */
let prev = 0, time = 0, slow = 0, seen = 0, sharp = renderer.getPixelRatio();
// If the tablet gets hot and slow, draw fewer pixels instead of stuttering.
function watch(ms) {
  if (ms > 200) return; seen++; if (ms > 26) slow++;
  if (seen < 90) return; if (slow > 55 && sharp > 1) { sharp = Math.max(1, sharp - .35); renderer.setPixelRatio(sharp); resize(); } seen = slow = 0;
}
renderer.setAnimationLoop(now => {
  watch(now - prev);
  const dt = Math.min(.05, (now - prev) / 1000 || 0); prev = now;
  for (let i = window.__speed ?? 1; i > 0; i--) frame(dt);          // the tests let the time run faster
  renderer.render(scene, camera);
});
function frame(dt) {
  time += dt;
  for (const w of [...tweens]) {
    w.t += dt * 1000; const k = Math.min(1, w.t / w.ms); w.fn(w.e(k));
    if (k >= 1) { tweens = tweens.filter(z => z !== w); w.res(); }
  }
  cur?.update?.(dt, time); sky.tick(dt, time, camera);
}

/* ---------- little stars that fly out ---------- */
export function burst(x = W / 2, y = H / 2, n = 18) {
  const col = ['#e8322b', '#ff8a14', '#ffd21a', '#2fae4a', '#1e8cf0', '#ffffff', '#9a3fd1'];
  for (let i = 0; i < n; i++) {
    const s = document.createElement('i'); s.className = 'bit'; s.style.cssText = `left:${x}px;top:${y}px;background:${col[i % 7]}`; document.body.append(s);
    const a = Math.random() * 6.28, d = 90 + Math.random() * 190;
    s.animate([{ transform: 'translate(-50%,-50%) scale(0)' }, { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d - 60}px) scale(1.2) rotate(200deg)`, offset: .5 }, { transform: `translate(${Math.cos(a) * d * 1.2}px,${Math.sin(a) * d + 120}px) scale(0) rotate(420deg)` }], { duration: 1100 + Math.random() * 500, easing: 'cubic-bezier(.2,.7,.4,1)' }).onfinish = () => s.remove();
  }
}
/** Makes an element in the scene's layer. */
export function el(html, on) {
  const t = document.createElement('template'); t.innerHTML = html.trim(); const n = t.content.firstElementChild;
  if (on) n.addEventListener('click', e => { sfx.tap(); on(e); });
  layer.append(n); return n;
}
/** The open scene. Its hint() gives the next right move; the tests play with it. */
export const probe = () => cur;
export { THREE };
/** Things that follow the finger. list() gives them; each has .position. o: r (reach in pixels), can(item), pick(item), move(item), drop(item, x, y). They move on a plane that faces the camera. */
export function dragger(list, o = {}) {
  const P = new THREE.Plane(), D = new THREE.Vector3(), off = new THREE.Vector3(); let held = null, touched = 0;
  const near = (x, y) => { let best = null, bd = 1e9; for (const i of list()) { if (o.can && !o.can(i)) continue; const s = toScreen(D.copy(i.position).add(i.userData.mid ?? off.set(0, 0, 0))), r = Math.max(o.r ?? 70, pxPer(i.position) * (i.userData.r ?? 1)), d = Math.hypot(s.x - x, s.y - y); if (d < r && d < bd) { bd = d; best = i; } } return best; };
  const follow = (x, y) => { const q = onPlane(x, y, P); if (q) { held.position.set(q.x - off.x, q.y - off.y, q.z - off.z); o.move?.(held, x, y); } };
  return {
    get held() { return held; }, near,
    down(x, y) { const i = near(x, y); if (!i) return false; held = i; touched++; camera.getWorldDirection(D); P.setFromNormalAndCoplanarPoint(D, i.position); off.copy(i.userData.mid ?? off.set(0, 0, 0)); o.pick?.(i); follow(x, y); return true; },
    move(x, y) { if (held) follow(x, y); },
    up(x, y) { const i = held; held = null; if (i) o.drop?.(i, x, y); return !!i; },
    cancel() { held = null; },
  };
}
