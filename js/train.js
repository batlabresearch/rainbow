// The tunnel train: look at the colors, keep them in mind while the hill hides them, and think which one comes out: forwards, backwards, or not at all.
import { THREE, define, tween, wait, ease, el, burst, toScreen, look, W, H } from './world.js';
import { sky } from './sky.js';
import { toy, box, tube, ball, ring, cone, dull, melt, rnd, gloss } from './shapes.js';
import { makeThing } from './things.js';
import { makeDrop } from './drop.js';
import { askColor, until } from './ask.js';
import { say } from './voice.js';
import { sfx, ambient } from './sfx.js';
import { S, day, note } from './store.js';
import { BY, IDS, TX, THINGS, shuffle, pick } from './data.js';
import { colors } from './puzzle.js';
import { guide, helpButton, mid } from './guide.js';
const K = .72, STEP = 3.5;                 // the train is built large and made smaller; one car needs 3.5
const wheel = (r = .42) => { const g = new THREE.Group(); g.add(toy([[tube(r, r, .22, 24).rotateX(Math.PI / 2), '#3a4560', [0, 0, 0]], [tube(r * .68, r * .68, .24, 24).rotateX(Math.PI / 2), '#ffffff', [0, 0, 0]], [box(r * 1.3, .1, .26, .03), '#3a4560', [0, 0, 0]], [box(.1, r * 1.3, .26, .03), '#3a4560', [0, 0, 0]], [ball(.7), '#ffc933', [0, 0, .1, .1]]])); return g; };
function car(hex) { const g = new THREE.Group(); g.add(toy([[box(2.9, .34, 1.9, .12), '#ffffff', [0, .62, 0]], [box(2.7, 1.05, .2, .09), hex, [0, 1.2, .8]], [box(2.7, 1.05, .2, .09), hex, [0, 1.2, -.8]], [box(.2, 1.05, 1.7, .09), hex, [1.25, 1.2, 0]], [box(.2, 1.05, 1.7, .09), hex, [-1.25, 1.2, 0]], [box(.7, .12, .2, .05), '#3a4560', [1.75, .62, 0]]])); return g; }
function engine() { const g = new THREE.Group(); g.add(toy([[box(3.3, .36, 1.9, .12), '#3a4560', [.1, .62, 0]], [tube(.74, .74, 1.9, 28).rotateZ(Math.PI / 2), '#ffffff', [.85, 1.5, 0]], [ball(), '#ffffff', [1.8, 1.5, 0, .3, .72, .72]], [box(1.45, .95, 1.75, .14), '#5b7be0', [-.75, 1.25, 0]], ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => [tube(.06, .06, 1.9, 8), '#5b7be0', [-.75 + a * .64, 2.4, b * .76]]), [box(1.85, .2, 2.1, .1), '#ffc933', [-.75, 3.4, 0]], [tube(.27, .19, .75, 20), '#ffc933', [1.25, 2.45, 0]], [ring(.27, .06), '#3a4560', [1.25, 2.82, 0, 1, 1, 1, 1.5708]], [ball(), '#ffc933', [.3, 2.25, 0, .24, .26, .24]], [ball(), '#fff1a8', [2.06, 1.62, 0, .16, .2, .2]], [cone(.55, .5, 4), '#e8322b', [2.05, .5, 0, .8, 1, 1.6, 0, .785, 0]]])); return g; }
/** The hill with a stone gate at each end, hl long to both sides. userData.fade(k): 0 = solid, 1 = like glass. */
function makeHill(hl) {
  const g = new THREE.Group(), R = rnd(31), nu = 46, nv = 22, p = [], c = [], id = [], lo = new THREE.Color('#4c9a3f'), hi = new THREE.Color('#8fce5e'), q = new THREE.Color();
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const u = i / nu * 2 - 1, v = j / nv * Math.PI, f = 1 - .3 * Math.abs(u) ** 5, n = .16 * Math.sin(u * hl * 1.3 + v * 3) + .12 * Math.sin(u * hl * 2.7 - v * 5), r = 1 + n * .32, y = Math.max(0, Math.sin(v)) ** .8 * 4.7 * f * r; p.push(u * hl, y - .05, Math.cos(v) * 3.5 * f * r); q.lerpColors(lo, hi, Math.min(1, y / 4.6 + n * .5)); c.push(q.r, q.g, q.b); }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j; id.push(a, a + 1, a + nv + 1, a + 1, a + nv + 2, a + nv + 1); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); geo.setIndex(id); geo.computeVertexNormals();
  const parts = [], trees = []; for (const s of [-1, 1]) {
    const w = new THREE.Shape([[-2.35, 0], [-2.35, 2.3], [-1.9, 3.3], [-1.05, 3.95], [0, 4.15], [1.05, 3.95], [1.9, 3.3], [2.35, 2.3], [2.35, 0]].map(a => new THREE.Vector2(...a))), h = new THREE.Path(); h.moveTo(-1.35, 0); h.lineTo(-1.35, 1.75); h.absarc(0, 1.75, 1.35, Math.PI, 0, true); h.lineTo(1.35, 0); w.holes.push(h);
    parts.push([new THREE.ExtrudeGeometry(w, { depth: .55, bevelEnabled: false, curveSegments: 20 }).rotateY(Math.PI / 2), '#b9c1cf', [s * hl - .275, 0, 0]]); for (let i = 0; i <= 10; i++) { const a = i / 10 * Math.PI; parts.push([box(.78, .5, .44, .09), i % 2 ? '#e4e8f0' : '#cfd6e2', [s * hl, 1.75 + Math.sin(a) * 1.55, Math.cos(a) * 1.55, 1, 1, 1, Math.PI / 2 - a, 0, 0]]); } for (const z of [-1.55, 1.55]) for (const y of [.35, .98, 1.55]) parts.push([box(.78, .56, .46, .08), y === .98 ? '#e4e8f0' : '#cfd6e2', [s * hl, y - .08, z]]);
  }
  for (let i = 0; i < 7; i++) { const x = (i / 6 * 2 - 1) * (hl - 1.6) + (R() - .5), z = (R() - .5) * 2.6, k = .5 + R() * .35, y = 4.35 * Math.sqrt(Math.max(.1, 1 - (z / 3.5) ** 2)); trees.push([tube(.16, .22, 1.2, 10), '#8a5f3c', [x, y + .4 * k, z, k]], [ball(1.1), '#3f9444', [x, y + 1.5 * k, z, 1.05 * k, 1.1 * k, 1.05 * k]], [ball(1.1), '#5cb552', [x + .3 * k, y + 2 * k, z + .2 * k, .7 * k]]); }
  const soft = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, side: THREE.DoubleSide, forceSinglePass: true }), body = new THREE.Mesh(geo, dull(soft)), stone = new THREE.Mesh(melt(parts), dull(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8 }))), wood = new THREE.Mesh(melt(trees), dull(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8 }))); for (const m of [body, stone, wood]) { m.castShadow = m.receiveShadow = true; g.add(m); }
  const dark = [-1, 1].map(s => { const h = new THREE.Shape(); h.moveTo(-1.35, 0); h.lineTo(-1.35, 1.75); h.absarc(0, 1.75, 1.35, Math.PI, 0, true); h.lineTo(1.35, 0); const m = new THREE.Mesh(new THREE.ShapeGeometry(h, 20).rotateY(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#141a30', side: THREE.DoubleSide })); m.position.x = s * (hl - .2); g.add(m); return m; });
  g.userData.fade = k => { for (const [m, a] of [[body, .8], [wood, .88], [stone, .55], ...dark.map(m => [m, 1])]) { if (m.material.transparent !== k > 0) { m.material.transparent = k > 0; m.material.needsUpdate = true; } m.material.opacity = 1 - a * k; m.material.depthWrite = k < .02; m.castShadow = k < .5 && !dark.includes(m); m.visible = !(dark.includes(m) && k > .98); } };
  return g;
}
// how many cars, and what the child has to think about: which one comes out first, backwards, which one is missing, after the first and the last have changed places, or which one is third
const PLAN = { 1: [3, ['front', 'back', 'gone']], 2: [4, ['front', 'back', 'gone']], 3: [4, ['back', 'swap', 'gone']], 4: [5, ['place', 'swap', 'back']], 5: [5, ['place', 'swap', 'swapback']] };
define('train', ({ stage = S.stage.train, n = PLAN[stage][0], rounds = PLAN[stage][1] }, { root, finish }) => {
  sky.show('town'); sky.focus(0, 0, 22); ambient('meadow', .35);
  const track = [[box(130, .12, .13, .04), '#8f9bb0', [0, .16, .45]], [box(130, .12, .13, .04), '#8f9bb0', [0, .16, -.45]]]; for (let x = -64; x < 65; x += .9) track.push([box(.3, .12, 1.6, .04), '#a87b4c', [x, .06, 0]]); const rails = new THREE.Mesh(melt(track), dull(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8 }))); rails.receiveShadow = true; root.add(rails);
  const row = el(`<ul class="count">${'<li></li>'.repeat(rounds.length)}</ul>`), view = { x: 0, w: 18, s: 0, ask: 0 }; let hl = 6, hill = null, train = null, cars = [], wheels = [], eng = null, driver = null, on = false, idle = 0, line = '', redo = null, v = 0, inside = 0, wrong = 0;
  const cam = () => { const wide = W > H; look(view.x, 2.1, 0, view.w, wide ? 7.4 : 9.5, .3, { s: view.s, t: H * (wide ? .13 : .2), b: H * (wide ? .05 + .25 * view.ask : .05 + .15 * view.ask) }); };
  const go = (to, ms = 1400) => { const a = { ...view }; return tween(ms, k => { for (const i in to) view[i] = a[i] + (to[i] - a[i]) * k; cam(); }); };
  const front = 2.1 * K, rear = i => -(3.9 + i * STEP + 1.5) * K, length = () => front - rear(cars.length - 1), middle = () => -(front + rear(cars.length - 1)) / 2;
  function build(ids) {
    if (train) { train.traverse(q => { if (q.geometry && !q.geometry.userData.keep) q.geometry.dispose(); }); train.removeFromParent(); } train = new THREE.Group(); train.scale.setScalar(K); wheels = []; cars = ids.map((c, i) => { const g = car(BY[c].hex), t = makeThing(pick(THINGS[c])); g.position.x = -(3.9 + i * STEP); t.scale.setScalar(1.15); t.position.set(0, 1.62, 0); t.rotation.y = -.3; g.add(t); g.userData = { c, up: 0, thing: t }; train.add(g); return g; });
    eng = engine(); train.add(eng); driver = makeDrop(day().color); driver.scale.setScalar(.74); driver.position.set(-.75, 1.72, .05); train.add(driver);
    for (const g of [...cars, eng]) for (const x of [-.95, .95]) for (const z of [-1, 1]) { const w = wheel(); w.position.set(x, .64, z * .98); if (z < 0) w.rotation.y = Math.PI; w.userData.flip = z < 0; g.add(w); wheels.push(w); } root.add(train);
  }
  /** The train rolls to x; it starts and stops softly. */
  const drive = (x, ms, e) => { const a = train.position.x; return tween(ms, k => { train.position.x = a + (x - a) * k; }, e); };
  const hop = (g, h = .6) => tween(460, k => { g.userData.up = Math.sin(k * 3.1416) * h; }, ease.line);
  const parade = async (l, gap = 520) => { for (const g of l) { sfx.note(BY[g.userData.c].i, false, .8); hop(g); await wait(gap); } };
  /** The hill turns to glass for a moment: there they are, in their places. */
  async function peek(order) { const old = { ...view }; const said = say(TX.train.peek); await go({ x: 0, w: hl * 2 + 5, s: 0 }, 800); sfx.shimmer(); await tween(500, k => hill.userData.fade(k)); await said; await parade(order, 620); await wait(700); await tween(400, k => hill.userData.fade(1 - k)); hill.userData.fade(0); await go(old, 800); }
  const start = q => { on = true; idle = 0; line = q; };
  /** Which one comes next? One after the other, until all cars are outside. side: 1 = to the right, -1 = backwards to the left. */
  async function outside(side, first) {
    const seq = side > 0 ? cars : [...cars].reverse(), ids = shuffle(cars.map(g => g.userData.c)), at = i => { const g = cars.indexOf(seq[i]); return side > 0 ? hl + .05 - rear(g) : -hl - .05 - (-(3.9 + g * STEP - 1.5) * K); }, B = askColor(ids); B.lock(); view.ask = 1; cam(); redo = () => guide([{ say: line }, { say: TX.train.guide[3], at: () => [...B.box.children].filter(b => !b.disabled).map(mid) }]);
    if (first) await guide([{ say: TX.train.guide[3], at: () => [...B.box.children].map(mid) }]);
    for (const [i, g] of seq.entries()) {
      if (i < seq.length - 1) { const q = i ? TX.train.next : side > 0 ? TX.train.first : TX.train.now; B.open(); start(q); say(q); wrong += await until(B, g.userData.c, () => { start(line); return line; }, async () => { on = false; await peek(seq.slice(i)); }); on = false; B.lock(); } else { redo = null; B.close(); go({ ask: 0 }, 600); }
      sfx.ding(); driver.userData.s.happy = 1; const out = (i + 1) * STEP * K; go({ x: side * (hl + (side > 0 ? 1.4 : -.4) + out / 2), w: Math.max(W > H ? 13 : 10, out + 7) }, 1100); await drive(at(i), 1100); const b = B.find(g.userData.c); b.classList.remove('yes', 'hint'); b.disabled = true; const s = toScreen(g); burst(s.x, s.y, 10); hop(g, .4); if (i === seq.length - 1) await say(TX.name(g.userData.c)); driver.userData.s.happy = 0; await wait(200);
    }
  }
  /** The whole train is in the tunnel: which color is the third one? The answer is counted out behind the glass hill. */
  async function where() {
    const m = cars.length, l = shuffle([2, 3, 4, m].filter((k, i, a) => k <= m && a.indexOf(k) === i)).slice(0, 2), B = askColor(shuffle(cars.map(g => g.userData.c))); view.ask = 1; cam(); await say(TX.train.count);
    for (const k of l) {
      const g = cars[k - 1], show = async () => { const said = say(TX.train.peek); sfx.shimmer(); await tween(500, q => hill.userData.fade(q)); await said; for (let j = 0; j < k; j++) { sfx.note(BY[cars[j].userData.c].i, false, .8); hop(cars[j]); await say(TX.count(j + 1)); } await wait(500); await tween(400, q => hill.userData.fade(1 - q)); hill.userData.fade(0); };
      start(k === m ? TX.train.place.last : TX.train.place[k]); redo = () => guide([{ say: TX.train.count }, { say: line, at: () => [...B.box.children].map(mid) }]); B.open(); say(line); wrong += await until(B, g.userData.c, () => { start(line); return line; }, async () => { on = false; await show(); }); on = false; B.lock(); driver.userData.s.happy = 1; await show(); driver.userData.s.happy = 0; B.find(g.userData.c).classList.remove('yes', 'hint');
    }
    B.close(); redo = null; await go({ ask: 0 }, 500);
  }
  async function play(kind, i) {
    const m = (kind === 'gone' ? n + 1 : n), ids = i7(m); build(ids); const L = length(); hl = L / 2 + .9; if (hill) hill.removeFromParent(); hill = makeHill(hl); root.add(hill); hill.userData.fade(0);
    const stop = -hl - 1.5 - front, seen = () => ({ x: -hl - 1.2 - L / 2, w: L + (W > H ? 5.5 : 3), s: -.3, ask: 0 }); Object.assign(view, seen()); cam(); train.position.x = stop - L - 16; last = train.position.x; sfx.whistle(); await drive(stop, 2700, ease.out);
    if (!i) { on = false; await guide([{ say: TX.train.guide[0] }, { say: TX.train.guide[1], at: () => cars.map(g => toScreen(g.getWorldPosition(new THREE.Vector3()).setY(1.2))) }, { say: TX.train.guide[2] }]); }
    const told = say(TX.train.look); await wait(500); await parade(cars, 640); await wait(900 + 350 * m); await told;
    sfx.whistle(); await wait(500); go({ x: 0, w: hl * 2 + 6, s: 0 }, 3000); await drive(middle(), 3200); inside = 1; await wait(700);
    if (kind.startsWith('swap')) { const said = say(TX.train.swap); await wait(500); sfx.seat(); const [a, b] = [cars[0], cars.at(-1)]; [a.position.x, b.position.x] = [b.position.x, a.position.x]; cars[0] = b; cars[cars.length - 1] = a; wait(900).then(() => sfx.seat()); await said; await wait(500); redo = () => guide([{ say: TX.train.swap }, { say: line }]); }
    if (kind === 'place') { await where(); const Q = length(); go({ x: hl + 1 + Q / 2, w: Q + 6.5, s: .36 }, 2600); inside = 0; sfx.whistle(); await drive(hl + .6 - rear(cars.length - 1), 3000); }
    if (kind === 'front' || kind === 'swap') { await go({ x: hl + 1.6, w: W > H ? 13 : 10, s: .42 }); sfx.whistle(); inside = 0; await drive(hl + .25 + 1.62 * K, 1500); await outside(1, !i); }
    if (kind === 'back' || kind === 'swapback') { inside = 0; sfx.whistle(); const said = say(TX.train.back); await go({ x: -hl - 1.6, w: W > H ? 13 : 10, s: -.42 }); await said; await wait(300); await outside(-1, !i); }
    if (kind === 'gone') {
      const k = Math.random() * m | 0, lost = cars[k]; cars.splice(k, 1); lost.visible = false; cars.forEach((g, j) => { g.position.x = -(3.9 + j * STEP); }); const Q = length(); go({ x: hl + 1 + Q / 2, w: Q + 6.5, s: .36 }, 2600); inside = 0; sfx.whistle(); await drive(hl + .6 - rear(cars.length - 1), 2800); await say(TX.train.gone); lost.position.x = 0;
      const c = lost.userData.c, never = pick(IDS.filter(q => !ids.includes(q))), B = askColor(shuffle([c, never, pick(cars).userData.c])); view.ask = 1; cam(); start(TX.train.which); redo = () => guide([{ say: line, at: () => [...B.box.children].map(mid) }]); say(line);
      wrong += await until(B, c, () => { start(line); return line; }, async () => { on = false; const old = { ...view }, p = lost.position.clone(); root.attach(lost); lost.visible = true; lost.position.set(0, 0, 0); lost.scale.setScalar(K); await peek([lost]); lost.visible = false; train.attach(lost); lost.scale.setScalar(1); lost.position.copy(p); Object.assign(view, old); cam(); });
      on = false; redo = null; B.close(); driver.userData.s.happy = 1; go({ ask: 0 }, 500); const end = -(3.9 + cars.length * STEP); cars.push(lost); lost.visible = true; lost.position.set((-hl - 3 - train.position.x) / K + 3, 0, 0); const a = lost.position.x; sfx.whoosh(); await tween(1500, q => { lost.position.x = a + (end - a) * q; }); sfx.seat(); const s = toScreen(lost); burst(s.x, s.y, 16); hop(lost); await wait(600);
    }
    sfx.yay(); driver.userData.s.happy = 1; row.children[i].classList.add('on'); cars.forEach((g, j) => wait(j * 90).then(() => hop(g, .5))); if (i === rounds.length - 1) await say(TX.train.end); else await wait(700); sfx.whistle(); const bye = i === rounds.length - 1 ? say(TX.train.go) : null, far = /back/.test(kind) ? -1 : 1; await drive(train.position.x + far * (L + 24), 3600, k => k * k); await bye; if (i === rounds.length - 1) { note('train', wrong); finish(); }
  }
  const i7 = m => colors(m); let last = 0, puff = 0;
  (async () => { hl = 6; await wait(250); for (const [i, k] of rounds.entries()) { await play(k, i); if (!i) helpButton(async () => { const f = redo; if (!f || !on) return; on = false; await f(); on = true; idle = 0; }); } })();
  return {
    resize: () => cam(),
    tap(x, y) { const g = cars.find(q => { const s = toScreen(q); return q.visible && Math.abs(q.getWorldPosition(new THREE.Vector3()).x) > hl && Math.hypot(s.x - x, s.y - 30 - y) < 70; }); if (g && !g.userData.up) { sfx.note(BY[g.userData.c].i, false, .7); hop(g); } },
    update(dt, t) {
      if (!train) return; const dx = train.position.x - last; last = train.position.x; wheels.forEach(w => { w.rotation.z -= dx / K / .42 * (w.userData.flip ? -1 : 1); }); v = Math.abs(dx) / Math.max(dt, .001); const e = train.position.x, dark = Math.abs(e) < hl;
      cars.forEach(g => { g.position.y = g.userData.up; g.userData.thing.rotation.z = Math.sin(t * 9 + g.position.x) * .04 * Math.min(1, v); }); if (inside || dark && v > .5) sfx.tunnel(inside ? .35 : .8);
      if ((puff += dt * (.6 + v * .55)) > 1) { puff = 0; if (v > .8) sfx.chug(dark ? .25 : .55, .9 + v * .02); if (!dark) { const p = toy([[ball(.8), '#ffffff', [0, 0, 0, .27]]], { transparent: true, opacity: .85, roughness: 1, clearcoat: 0 }); p.castShadow = false; p.position.set(e + 1.25 * K, 3 * K, 0); root.add(p); tween(1500, k => { p.position.y += dt * 1.3; p.position.x -= dt * .6; p.scale.setScalar(.6 + k * 1.3); p.material.opacity = .85 * (1 - k); }, ease.line).then(() => { p.removeFromParent(); p.geometry.dispose(); p.material.dispose(); }); } }
      driver.userData.tick(dt, t); if (on && (idle += dt) > 15) { idle = 0; say(line); }
    },
  };
});
