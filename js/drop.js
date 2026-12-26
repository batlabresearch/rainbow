// The raindrop friends: a glossy drop with a face, hands and feet. They hop, blink, talk and sleep.
import { THREE, gloss, lathe, ball, bend, pill } from './shapes.js';
import { BY } from './data.js';
import { talking } from './voice.js';
const share = {}; const once = (k, f) => share[k] ??= (() => { const o = f(); o.userData.keep = true; return o; })();
/** The body: round below, a soft tip above that leans a little. */
const body = () => once('body', () => { const p = [], A = .82; for (let i = 0; i <= 20; i++) { const a = -Math.PI / 2 + i / 20 * (Math.PI / 2 + .72); p.push([Math.max(.0001, Math.cos(a) * .86), A + Math.sin(a) * A]); } const [r0, y0] = p.at(-1); for (let i = 1; i <= 12; i++) { const t = i / 12, u = 1 - t; p.push([Math.max(.0001, u * u * r0 + 2 * u * t * .16 + t * t * .035 * u), u * u * y0 + 2 * u * t * 1.72 + t * t * 2.12]); } const g = lathe(p, 48).rotateY(Math.PI), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const y = q.getY(i), k = Math.max(0, (y - 1.3) / .8); q.setX(i, q.getX(i) + .2 * k * k); } g.computeVertexNormals(); return g; });
const mats = {}; const skin = (id, hex) => mats[hex ?? id] ??= (() => { const c = new THREE.Color(hex ?? BY[id].hex), m = gloss({ color: c, roughness: .2, clearcoat: 1, clearcoatRoughness: .06, envMapIntensity: 1, emissive: c, emissiveIntensity: id === 'indigo' ? .2 : .1 }); m.userData.keep = true; return m; })();
const flat = (k, c, o) => once(k, () => new THREE.MeshStandardMaterial({ color: c, roughness: .35, ...o }));


/** A friend. hex: another shade than the color itself. u = userData: s = what it should do now {sleep, happy, look, talk}. */
export function makeDrop(id, hex) {
  const g = new THREE.Group(), b = new THREE.Group(), m = new THREE.Mesh(body(), skin(id, hex)); m.castShadow = true; m.receiveShadow = true; b.add(m); g.add(b);
  const dark = flat('eye', '#18202e', { roughness: .15 }), white = flat('white', '#ffffff', { emissive: '#ffffff', emissiveIntensity: .35 }), pink = flat('pink', '#ff8fa6', { transparent: true, opacity: .75 }), sph = once('ball', () => ball()), face = new THREE.Group(), eyes = [];
  for (const s of [-1, 1]) {
    const w = new THREE.Mesh(sph, white), e = new THREE.Mesh(sph, dark), h = new THREE.Mesh(sph, white), eye = new THREE.Group(); w.scale.set(.155, .185, .06); e.scale.set(.1, .13, .05); e.position.set(0, -.005, .035); h.scale.setScalar(.034); h.position.set(.035, .05, .085); eye.add(w, e, h); eye.position.set(s * .27, .97, .745); eye.rotation.set(-.12, s * .32, 0); face.add(eye); eyes.push(eye);
    const lid = new THREE.Mesh(once('lid', () => bend([[-.12, .02, 0], [0, -.05, .02], [.12, .02, 0]], .02, 10)), dark); lid.position.set(s * .27, .96, .79); lid.rotation.y = s * .36; lid.visible = false; face.add(lid); eye.userData.lid = lid;
    const c = new THREE.Mesh(sph, pink); c.scale.set(.1, .07, .03); c.position.set(s * .5, .74, .675); c.rotation.y = s * .64; face.add(c);
  }
  const smile = new THREE.Mesh(once('smile', () => bend([[-.14, .04, -.02], [-.07, -.035, .01], [0, -.06, .02], [.07, -.035, .01], [.14, .04, -.02]], .024, 14)), dark); smile.position.set(0, .72, .82); face.add(smile);
  const open = new THREE.Group(), half = once('half', () => new THREE.SphereGeometry(1, 20, 10, 0, 6.2832, 1.5, 1.6416)), hole = new THREE.Mesh(half, flat('mouth', '#7a1f33')), ton = new THREE.Mesh(sph, flat('tongue', '#ff7d92')); hole.scale.set(.16, .19, .06); hole.position.y = .05; ton.scale.set(.085, .05, .03); ton.position.set(0, -.085, .035); open.add(hole, ton); open.position.set(0, .7, .81); open.visible = false; face.add(open); b.add(face);
  const hands = [-1, 1].map(s => { const a = new THREE.Group(), q = new THREE.Mesh(once('arm', () => pill(.1, .2)), skin(id, hex)); q.position.y = -.14; q.castShadow = true; a.add(q); a.position.set(s * .82, .72, .1); a.rotation.z = s * .5; b.add(a); return a; });
  const feet = [-1, 1].map(s => { const f = new THREE.Mesh(sph, skin(id, hex)); f.scale.set(.2, .11, .27); f.position.set(s * .3, .06, .16); f.castShadow = true; g.add(f); return f; }); b.position.y = .08;
  const u = g.userData; Object.assign(u, { id, r: .95, mid: new THREE.Vector3(0, .9, 0), s: { sleep: 0, happy: 0, look: 0, up: 0, talk: false }, hop: 0, squash: 0, ph: Math.random() * 6, blink: 1 + Math.random() * 3, body: b, face, goal: null });
  let nap = 0, joy = 0, turn = 0, tilt = 0, mouth = 0;
  u.tick = (dt, t) => {
    const s = u.s; nap += (s.sleep - nap) * Math.min(1, dt * 2.5); joy += (s.happy - joy) * Math.min(1, dt * 6); turn += (s.look - turn) * Math.min(1, dt * 6); tilt += (s.up - tilt) * Math.min(1, dt * 6); face.rotation.y = turn * .5; face.rotation.x = -tilt * .22; face.position.z = -.02 * Math.abs(turn);
    if ((u.blink -= dt) < -.13) u.blink = 1.8 + Math.random() * 3.6; const shut = nap > .5 || u.blink < 0; eyes.forEach(e => { e.visible = !shut; e.userData.lid.visible = shut; });
    const q = 1 + .025 * Math.sin(t * (nap > .5 ? 1.5 : 2.6) + u.ph) - u.squash * .3 + (u.hop > 0 ? .07 : 0); b.scale.set(2 - q > 0 ? 1 / Math.sqrt(q) : 1, q, 1 / Math.sqrt(q)); u.squash *= Math.exp(-dt * 9);
    b.rotation.z = (joy > .1 ? .1 * Math.sin(t * 9 + u.ph) * joy : .025 * Math.sin(t * 1.3 + u.ph)) + nap * .16; b.rotation.x = 0;
    const talkNow = s.talk && talking; mouth += ((talkNow ? .45 + .55 * Math.abs(Math.sin(t * 13 + u.ph) * Math.sin(t * 7.3)) : joy > .5 ? .8 : 0) - mouth) * Math.min(1, dt * 18); open.visible = mouth > .15 && nap < .5; smile.visible = !open.visible; open.scale.set(1, .35 + mouth * .9, 1);
    hands.forEach((a, i) => { const d = i ? 1 : -1; a.rotation.z = d * (.5 + joy * (1.5 + .35 * Math.sin(t * 11 + i)) + (u.wave && i ? 1.7 + .4 * Math.sin(t * 9) : 0) - nap * .25 + .06 * Math.sin(t * 1.9 + u.ph)); });
    feet.forEach((f, i) => { f.position.y = .06 - (u.hop > 0 ? .06 * Math.sin(u.hop * Math.PI) : 0); f.rotation.x = u.hop > 0 ? .5 * Math.sin(u.hop * Math.PI) : 0; });
    if (u.goal) step(dt);
  };
  // walking is a row of small hops
  function step(dt) {
    const w = u.goal, p = g.position; w.t += dt / .36; const k = Math.min(1, w.t); u.hop = k; p.x = w.x0 + (w.x1 - w.x0) * k; p.z = w.z0 + (w.z1 - w.z0) * k; p.y = (w.y0 ?? 0) + (w.y1 - w.y0) * k + Math.sin(k * Math.PI) * w.h;
    if (k >= 1) { u.hop = 0; u.squash = .6; w.land?.(); w.n++; if (w.n >= w.all) { u.goal = null; w.done(); } else w.next(); }
  }
  /** Hops to x, z. f gives the height of the ground; far = length of one hop. */
  u.go = (x, z, { f = () => 0, far = 1.2, h = .55, face: turnTo = true, land } = {}) => new Promise(done => {
    const X = g.position.x, Z = g.position.z, l = Math.hypot(x - X, z - Z), all = Math.max(1, Math.round(l / far)); if (turnTo && l > .3) g.rotation.y = Math.atan2(x - X, z - Z) * .55;
    const w = u.goal = { n: 0, all, h, land, done: () => { if (turnTo) g.rotation.y *= .2; done(); }, next() { const a = w.n / all, c = (w.n + 1) / all; w.t = 0; w.x0 = X + (x - X) * a; w.z0 = Z + (z - Z) * a; w.x1 = X + (x - X) * c; w.z1 = Z + (z - Z) * c; w.y0 = f(w.x0, w.z0); w.y1 = f(w.x1, w.z1); } }; w.next();
  });
  return g;
}
/** A plain raindrop without a face, like glass; its middle is at 0. */
export function bead(c, o = {}) { const g = new THREE.Group(), m = new THREE.Mesh(body(), gloss({ color: c, roughness: .08, clearcoat: 1, transparent: true, opacity: .86, emissive: c, emissiveIntensity: .22, ...o })); m.position.y = -.85; g.add(m); return g; }
