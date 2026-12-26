// The sun and the glass prism of the home screen. A finger turns the prism: the rainbow points to the finger, near the prism it is small, far away it is big.
// As in a real prism, light that goes straight on stays white, red bends the least and purple the most. It only fans out much wider than real glass would do it.
import { THREE, el, dot, toScreen, onPlane, pxPer, tween, ease, flag, W, H } from './world.js';
import { gloss } from './shapes.js';
import { ground } from './sky.js';
import { makeSun } from './raise.js';
import { COLORS, TX } from './data.js';
import { say, talking } from './voice.js';
import { sfx } from './sfx.js';
const FLOOR = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), Z = -3.4, NEAR = 1.8, FAR = 4.5, RAD = Math.PI / 180, ACROSS = 14, ALONG = 56;
const step = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, turn = x => Math.atan2(Math.sin(x), Math.cos(x));
const last = { a: 8 * RAD, g: .55 };        // the rainbow stays the way the child has left it
/** On wide screens the words of the home screen stand between the sun and the name of the child, so that the sun can go up to the edge. */
function says(l) { const e = document.getElementById('say').style, me = document.getElementById('me').getBoundingClientRect(); if (!l) return void e.removeProperty('--from'); e.setProperty('--from', l + 'px'); e.setProperty('--wide', Math.max(W * .4, Math.min(900, (me.width ? me.left : W - 20) - 14 - l)) + 'px'); }
let known = false;                          // the prism has been explained since the app was opened
const ARROWS = '<svg viewBox="0 0 100 100"><path d="M62 14A58 58 0 0 1 62 86" fill="none" stroke="#27306b" stroke-width="11" stroke-linecap="round"/><path d="M42 24 60 11 72 30M42 76 60 89 72 70" fill="none" stroke="#27306b" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/><circle cx="40" cy="50" r="15" fill="#ffc933"/></svg>';

const HEAD = 'attribute float see; varying vec2 u; varying float v; void main(){ u = uv; v = see; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
const light = (uniforms, fragmentShader) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, uniforms, vertexShader: HEAD, fragmentShader });
/** A strip of points that is drawn again whenever the light moves. */
function sheet(nx, ny) {
  const g = new THREE.BufferGeometry(), uv = [], ix = []; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { uv.push(i / nx, j / ny); if (i < nx && j < ny) { const q = j * (nx + 1) + i; ix.push(q, q + 1, q + nx + 1, q + nx + 1, q + 1, q + nx + 2); } }
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(uv.length / 2 * 3), 3)); g.setAttribute('see', new THREE.BufferAttribute(new Float32Array(uv.length / 2).fill(1), 1)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); return g;
}
function glass() {
  const g = new THREE.CylinderGeometry(1, 1, 1.5, 3, 1).toNonIndexed(); g.rotateX(Math.PI / 2); g.computeVertexNormals(); const o = new THREE.Group(), p = [], face = (side, opacity) => { const m = new THREE.Mesh(g, gloss({ color: '#e9f6ff', transparent: true, opacity, side, roughness: .04, clearcoat: 1, clearcoatRoughness: .03, envMapIntensity: 1.5, depthWrite: false })); m.renderOrder = side === THREE.BackSide ? 4 : 6; o.add(m); };
  face(THREE.BackSide, .3); face(THREE.FrontSide, .42); for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + i * Math.PI * 2 / 3; p.push([Math.cos(a), Math.sin(a)]); }
  const bar = new THREE.CylinderGeometry(.045, .045, 1, 8), white = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .95, fog: false }), dotG = new THREE.SphereGeometry(.045, 8, 6), A = new THREE.Vector3(), B = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const edge = (a, b) => { const m = new THREE.Mesh(bar, white); A.set(...a); B.set(...b); m.position.copy(A).add(B).multiplyScalar(.5); m.scale.y = A.distanceTo(B); m.quaternion.setFromUnitVectors(up, B.sub(A).normalize()); m.renderOrder = 7; o.add(m); const d = new THREE.Mesh(dotG, white); d.position.copy(A); d.renderOrder = 7; o.add(d); };
  for (let i = 0; i < 3; i++) { const [a, b] = p[i], [c, d] = p[(i + 1) % 3]; edge([a, b, .75], [c, d, .75]); edge([c, d, -.75], [a, b, -.75]); edge([a, b, .75], [a, b, -.75]); } return o;
}

/** list() gives the raindrops: the rainbow on the grass makes them jump. */
export function makePrism(root, list) {
  const P = new THREE.Vector3(), Q = new THREE.Vector3(), V = new THREE.Vector3(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -Z), sun = makeSun(), body = new THREE.Group(), core = glass(); body.add(core); body.rotation.set(.3, -.42, 0);
  const uf = { col: { value: COLORS.map(c => new THREE.Color(c.hex)) }, glow: { value: new Float32Array(7) }, white: { value: 0 }, power: { value: 1 }, time: { value: 0 } }, ub = { power: { value: 1 }, time: uf.time };
  const fan = new THREE.Mesh(sheet(ACROSS, ALONG), light(uf, `varying vec2 u; varying float v; uniform vec3 col[7]; uniform float glow[7], white, power, time;
    void main(){ float b = clamp(u.x * 7., 0., 6.999), f = fract(b); int i = int(b); vec3 c = col[i]; c = f > .5 ? mix(c, col[min(i + 1, 6)], smoothstep(.76, 1.24, f)) : mix(c, col[max(i - 1, 0)], smoothstep(.24, -.24, f)); float W = glow[i];
      float run = .5 + .5 * sin(u.y * 26. - time * 5.); c += .1 * run * run * (1. - u.y) + W * (.3 + .12 * sin(time * 14.)); c = mix(c, vec3(1., .98, .86), max(white, .75 * smoothstep(.09, 0., u.y)));
      float e = smoothstep(0., .035, u.x) * smoothstep(1., .965, u.x), a = power * v * e * mix(.93, .8, u.y) * smoothstep(1., .62, u.y); gl_FragColor = vec4(c, a);\n#include <colorspace_fragment>
    }`)), beam = new THREE.Mesh(sheet(1, 1), light(ub, `varying vec2 u; uniform float power, time; varying float v; void main(){ float d = abs(u.x * 2. - 1.), run = .5 + .5 * sin(u.y * 14. - time * 5.); gl_FragColor = vec4(1., .97, .78, power * smoothstep(1., .35, d) * (.78 + .16 * run));\n#include <colorspace_fragment>\n}`));
  fan.frustumCulled = beam.frustumCulled = false; fan.renderOrder = 3; beam.renderOrder = 5; const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot(), color: '#fff0b0', transparent: true, opacity: .8, depthWrite: false, fog: false })); halo.renderOrder = 2; root.add(fan, beam, halo, sun, body);
  const knob = el(`<i class="knob${known ? '' : ' call-me'}">${ARROWS}</i>`), lit = new Set();
  let K = 1, inA = 0, a = last.a, g = last.g, ta = a, tg = g, show = 1, goal = 1, held = false, used = false, moved = 0, active = 0, spin = 0, wink = 0, mute = false, told = '', strong = 1, wide = 0, len = 1, side = 1, dirty = true, da = 0, dk = 1;
  const arm = q => NEAR + (FAR - NEAR) * q, at = (x, q, o = V) => o.set(P.x + Math.cos(x) * arm(q) * K, P.y + Math.sin(x) * arm(q) * K, Z);
  /** Where the middle of the round handle is on the screen: never under the edge. */
  const handle = (x = a, q = g) => { const s = toScreen(at(x, q)); return { x: Math.max(46, Math.min(W - 46, s.x)), y: Math.max(46, Math.min(H - 46, s.y)) }; };
  function talk(key) { if (mute) return; mute = true; told = key; say(key === 'first' ? `${TX.prism.here} ${TX.prism.why}` : key === 'size' ? `${TX.prism.far} ${TX.prism.near}` : TX.prism[key]).then(() => { mute = false; }); }
  function aim(x, y) { const q = onPlane(x, y, plane); if (!q) return; const dx = q.x - P.x, dy = q.y - P.y, d = Math.hypot(dx, dy) / K * dk; if (d < .8) return; ta = turn(Math.atan2(dy, dx) + da); tg = Math.max(0, Math.min(1, (d - NEAR) / (FAR - NEAR))); }

  const first = () => { if (!known) { known = true; talk('first'); } };
  function draw() {          // the light: a fan from the prism that is folded where it meets the ground, so that it lies on the grass
    const d = turn(a - inA), f = Math.abs(d); side = d < 0 ? -1 : 1; const open = step(3 * RAD, 24 * RAD, f) * (1 - step(140 * RAD, 172 * RAD, f)); strong = 1 - step(150 * RAD, 174 * RAD, f); wide = (12 + 52 * g) * RAD * open; len = (4.6 + 21 * g * g + 5 * g) * K * (.4 + .6 * show); uf.white.value = 1 - step(.04, .5, open); uf.power.value = strong * show; ub.power.value = show;
    const p = fan.geometry.attributes.position, m = fan.geometry.attributes.see, w = .34 * K; let n = 0;
    for (let j = 0; j <= ALONG; j++) for (let i = 0; i <= ACROSS; i++) { const u = (i / ACROSS - .5) * side, r = (j / ALONG) ** 1.35 * len, q = a + u * wide, x = P.x + Math.cos(q) * r - Math.sin(a) * u * w, y = P.y + Math.sin(q) * r + Math.cos(a) * u * w; const z = Z - Math.min(0, y), far = Math.hypot(x, z * 1.15); p.setXYZ(n, x, y < 0 ? ground(x, z) + .07 + .3 * step(12, 20, far) : y, z); m.setX(n++, y < 0 ? 1 - step(14, 20, far) : 1); }
    p.needsUpdate = m.needsUpdate = true; const b = beam.geometry.attributes.position, nx = -Math.sin(inA) * w * .5, ny = Math.cos(inA) * w * .5, sx = sun.position.x + Math.cos(inA) * K * .8, sy = sun.position.y + Math.sin(inA) * K * .8; b.setXYZ(0, sx - nx * 1.25, sy - ny * 1.25, Z); b.setXYZ(1, sx + nx * 1.25, sy + ny * 1.25, Z); b.setXYZ(2, P.x - nx, P.y - ny, Z); b.setXYZ(3, P.x + nx, P.y + ny, Z); b.needsUpdate = true;
  }
  /** Is this place in the light? x, y on the sheet of light. Gives the number of the band or -1. */
  function band(x, y, slack = 0) { x -= P.x; y -= P.y; const r = Math.hypot(x, y); if (r < K || r > len * .8 || strong < .5) return -1; const u = turn(Math.atan2(y, x) - a) * side / Math.max(wide, .02) + .5, s = slack / r / Math.max(wide, .02); return u < -s || u > 1 + s ? -1 : Math.max(0, Math.min(6, Math.floor(u * 7))); }
  /** The color of the rainbow under a finger, in the air or on the grass, or -1. */
  function under(x, y) { const q = onPlane(x, y, plane); let i = q && q.y >= 0 ? band(q.x, q.y) : -1; if (i < 0) { const f = onPlane(x, y, FLOOR); if (f && f.z > Z) i = band(f.x, Z - f.z); } return i; }
  const close = (x, y) => { const c = toScreen(P), h = handle(), r = K * pxPer(P); return Math.hypot(x - c.x, y - c.y) < Math.max(62, r * 1.25) || Math.hypot(x - h.x, y - h.y) < Math.max(58, r * .8); };
  function shine(dt) {       // raindrops in the light on the grass are happy
    for (const o of list()) { const x = o.position.x, i = band(x, Z - o.position.z, .5), u = o.userData; if (i < 0) { lit.delete(o); continue; } if (lit.has(o)) continue; lit.add(o); if (active <= 0) continue; u.s.happy = 1; u.squash = .8; sfx.note(COLORS.findIndex(c => c.id === u.id), false, .8); tween(1300, () => { }).then(() => { u.s.happy = 0; }); }
  }
  return {
    get held() { return held; }, get busy() { return active > 0; }, handle,
    /** Puts the sun and the prism where they are free on this screen. The camera has to look straight ahead. */
    place() {
      // As high as there is room: the sun stands right beside the calling raindrop, on upright screens also under the words, and the prism under the words. t-high.mjs measures the gaps.
      const wide = W > H, m = Math.min(W, H), u = Math.max(60, Math.min(92, m * .105)), k = Math.max(42, Math.min(88, m * .094)), x = 24 + u * 1.75 + (wide ? 14 : 8) + k, y = wide ? 14 + k : (W < 600 ? 122 : 114) + k;
      const s = onPlane(x, y, plane), p = onPlane(W * (wide ? .43 : W < 600 ? .56 : .58), wide ? Math.max(H * .31, 98 + k * 1.2) : y + k * (W < 600 ? 2.8 : 2.35), plane); P.copy(p); K = k / pxPer(P); says(wide ? x + k + 16 : 0);
      sun.position.copy(s); halo.position.set(s.x, s.y, Z - 1.2); inA = Math.atan2(p.y - s.y, p.x - s.x); body.position.copy(P); dirty = true;
    },
    down(x, y) {
      if (goal < 1) return false; da = 0; dk = 1;
      if (!close(x, y)) { if (under(x, y) < 0) return false; const q = onPlane(x, y, plane), d = Math.hypot(q.x - P.x, q.y - P.y) / K; da = turn(a - Math.atan2(q.y - P.y, q.x - P.x)); dk = arm(g) / d; }          // a finger can also take the rainbow itself and move it
      held = true; used = !da; moved = 0; active = 2; if (used) sfx.crystal(.6); knob.classList.remove('call-me'); if (used) first(); return true;
    },
    move(x, y, dx, dy) { if (!held) return; moved += Math.hypot(dx, dy); if (moved < 14) return; active = 2; first(); aim(x, y); sfx.glass(x, y, tg); },
    up() {
      if (!held) return; held = false; active = 4; if (moved < 22) return; used = false;
      const now = Math.abs(turn(ta - inA)) < 9 * RAD ? ['none'] : [tg > .8 && 'big', tg < .14 && 'small', Math.sin(ta) > .62 && 'up', Math.sin(ta) < -.55 && 'down'].filter(k => k && k !== told); if (told === 'first') talk('size'); else if (now.length) talk(now[0]);
    },
    /** A short tap on the prism spins it, and the rainbow jumps to another place. True if the last touch was the prism's. */
    tap(x, y) {
      if (used) { used = false; const l = [70, 40, 8, -40, -75, -120, 120].map(d => d * RAD).filter(d => Math.abs(turn(d - ta)) > .5 && Math.abs(turn(d - inA)) > .5 && Math.abs(turn(d - inA)) < 2.4); ta = l[Math.random() * l.length | 0] ?? 0; tg = .2 + Math.random() * .8; active = 4; sfx.crystal(1); tween(900, k => { spin = k * Math.PI * 2 / 3 * 2; }, ease.out).then(() => { spin = 0; }); return true; }
      if (goal < 1) return false; const s = toScreen(sun); if (Math.hypot(s.x - x, s.y - y) < K * pxPer(sun.position) * 1.5) { wink = 1; sfx.ding(); return true; } return false;
    },
    /** A finger on the rainbow itself: the color rings and lights up. */
    ring(x, y) { const i = goal < 1 ? -1 : under(x, y); if (i < 0) return false; sfx.note(i, false, .9); uf.glow.value[i] = 1; active = 4; return true; },
    hide(on) { goal = on ? 0 : 1; held = false; },
    update(dt, t) {
      const hand = flag.step?.prism && document.querySelector('.shield .hand.on'); if (hand) { da = 0; dk = 1; const r = hand.getBoundingClientRect(); aim(r.x, r.y); active = 1; }          // while the hand shows how, the prism follows it
      const k = 1 - Math.exp(-dt * 11), oa = a, og = g, os = show; a += turn(ta - a) * k; a = turn(a); g += (tg - g) * k; show += (goal - show) * (1 - Math.exp(-dt * 7)); if (Math.abs(goal - show) < .004) show = goal; last.a = ta; last.g = tg; active -= dt; wink = Math.max(0, wink - dt * 1.2); flag.play = active > 0; uf.time.value = t; for (let i = 0; i < 7; i++) uf.glow.value[i] *= Math.exp(-dt * 2.4);
      const on = show > .02; for (const o of [fan, beam, halo, sun, body]) o.visible = on; if (on && (dirty || Math.abs(turn(a - oa)) > 1e-5 || Math.abs(g - og) > 1e-5 || show !== os)) { draw(); dirty = false; }
      sun.scale.setScalar(K * .82 * show * (1 + .025 * Math.sin(t * 2.4) + .22 * Math.sin(wink * Math.PI))); halo.scale.setScalar(K * 5.4 * show * (1 + .05 * Math.sin(t * 1.7))); sun.rotation.z = Math.sin(t * .6) * .12 + wink * wink * 6.283; body.scale.setScalar(K * (.3 + .7 * show) * (held ? 1.06 : 1)); core.rotation.z = a - 20 * RAD + spin; body.rotation.y = -.5 + .42 * g; body.rotation.x = .3 + .05 * Math.sin(t * 1.3);
      const h = handle(), c = toScreen(P); knob.classList.toggle('off', goal < 1 || strong < .1); knob.classList.toggle('held', held); knob.style.transform = `translate(${h.x}px,${h.y}px) rotate(${Math.atan2(h.y - c.y, h.x - c.x)}rad)`; if (goal === 1) shine(dt);
    },
  };
}
