// A necklace: beads slide along a wire. Which one comes next, which one belongs on the other side, which one is wrong, and what was it like? At the end a necklace of one's own for a raindrop.
import { THREE, define, tween, wait, ease, el, burst, toScreen, cast, dragger, look, W, H } from './world.js';
import { sky } from './sky.js';
import { gloss, toy, box, tube, ball } from './shapes.js';
import { makeDrop } from './drop.js';
import { necklace } from './puzzle.js';
import { say } from './voice.js';
import { sfx, ambient } from './sfx.js';
import { S, day, note } from './store.js';
import { BY, IDS, TX, shuffle, pick } from './data.js';
import { icon } from './icons.js';
import { guide, helpButton } from './guide.js';
const PLAN = { 1: ['next', 'next'], 2: ['next', 'next'], 3: ['mirror', 'mirror'], 4: ['grow', 'wrong', 'wrong'], 5: ['keep', 'keep'] }, FORMS = ['ball', 'cube', 'star', 'heart'];

/* ---------- the beads ---------- */
const forms = {}, skins = {}, keep = o => { o.userData.keep = true; return o; };
function plate(draw, d) { const s = new THREE.Shape(); draw(s); const b = .13, g = new THREE.ExtrudeGeometry(s, { depth: d - b * 2, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelOffset: -b, bevelSegments: 4, curveSegments: 14 }); return g.translate(0, 0, -d / 2 + b); }
const form = k => forms[k] ??= keep({
  ball: () => new THREE.SphereGeometry(.62, 36, 24), cube: () => box(1.06, 1.06, 1.06, .16),
  star: () => plate(s => { for (let i = 0; i <= 10; i++) { const a = i * .6283 + 1.5708, r = i % 2 ? .42 : .8; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } }, .62),
  heart: () => plate(s => { s.moveTo(0, -.68); s.bezierCurveTo(-1.05, .02, -.72, .82, -.1, .48); s.quadraticCurveTo(0, .4, .1, .48); s.bezierCurveTo(.72, .82, 1.05, .02, 0, -.68); }, .62),
}[k]());
const skin = c => skins[c] ??= keep(gloss({ color: BY[c].hex, roughness: .26, clearcoat: .9, clearcoatRoughness: .1, envMapIntensity: .7 }));
/** k = 'red:star'. Every bead has a skin of its own only while it glows. */
function make(k) { const [c, f] = k.split(':'), m = new THREE.Mesh(form(f), skin(c)); m.castShadow = m.receiveShadow = true; m.rotation.order = 'ZXY'; Object.assign(m.userData, { k, c, r: .95, spin: 0, up: 0, glow: 0 }); return m; }

define('beads', ({ stage = S.stage.beads, plan = PLAN[stage], free = true }, { root, finish }) => {
  sky.show('sea'); sky.focus(0, 1, 11); ambient('meadow', .3);
  const pal = makeDrop(day().color), u = pal.userData; pal.position.set(0, .16, -1.5); pal.scale.setScalar(1.08); root.add(pal); u.s.talk = true;
  let wire = null, frame = null, L = 1, X = 6, table = [], st = 1, sc = 1, d0 = 0, n = 9, string = [], tray = [], ghosts = [], q = null, line = '', on = false, tap = null, idle = 0, sway = 0, wrong = 0, close = 0, taught = {}, redo = null, want = null, put = null, full = null;
  const row = el(`<ul class="count">${'<li></li>'.repeat(plan.length + (free ? 1 : 0))}</ul>`), wide = () => W > H, V = new THREE.Vector3();

  /* ---------- the wire between two posts: a gentle curve on a wide screen, a deep one on an upright screen ---------- */
  function build() {
    const Y = wide() ? 4.9 : 7.3, sag = wide() ? 1.55 : 3.9; X = wide() ? 6.9 : 3.35; const f = x => Y - sag * (1 - (x / X) ** 2), pts = []; table = []; L = 0;
    for (let i = 0; i <= 120; i++) { const x = -X + 2 * X * i / 120, y = f(x); if (i) L += Math.hypot(x - table[i - 1][1], y - table[i - 1][2]); table.push([L, x, y]); if (i % 4 === 0) pts.push(new THREE.Vector3(x, y, 0)); }
    [wire, frame].forEach(o => { if (o) { o.removeFromParent(); o.geometry.dispose(); o.material.dispose(); } }); wire = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 90, .055, 10), new THREE.MeshStandardMaterial({ color: '#e8b23c', roughness: .28, metalness: .75 })); wire.castShadow = true; root.add(wire);
    const post = x => [[tube(.17, .2, Y + .1, 20), '#c98f4e', [x, Y / 2, 0]], [ball(1.4), '#e8322b', [x, Y + .2, 0, .34]], [tube(.42, .5, .2, 24), '#a87443', [x, .22, 0]]], w = X * 2 + 1.9, D = wide() ? 6.2 : 7.8, z = wide() ? .9 : 1.7; frame = toy([[box(w, .26, D, .1), '#d9a566', [0, 0, z]], [box(w - .6, .05, D - .6, .02), '#e9bd82', [0, .14, z]], ...post(-X), ...post(X)], { roughness: .55, clearcoat: .25 }); root.add(frame);
  }
  /** The place on the wire after the length d. */
  function on1(d, m) { d = Math.max(0, Math.min(L, d)); let i = 1; while (i < 120 && table[i][0] < d) i++; const [a, x0, y0] = table[i - 1], [b, x1, y1] = table[i], k = (d - a) / (b - a || 1); m.position.set(x0 + (x1 - x0) * k, y0 + (y1 - y0) * k, 0); m.rotation.z = Math.atan2(y1 - y0, x1 - x0); return m; }
  const slot = i => d0 + i * st, spot = i => on1(slot(i), new THREE.Object3D()).position, size = k => { n = k; st = Math.min(1.36, (L - 1.1) / n); sc = st / 1.36; d0 = (L - (n - 1) * st) / 2; };
  const wear = () => string.forEach((m, i) => { if (m && !m.userData.busy) { on1(m.userData.d ??= slot(i), m); m.scale.setScalar(sc); } });
  const homes = () => { const l = tray.length, per = wide() ? l : l > 4 ? Math.ceil(l / 2) : l, gap = wide() ? l > 5 ? 1.72 : 2.1 : Math.min(2.1, 6.6 / per); tray.forEach((m, i) => { const r = i / per | 0, k = Math.min(per, l - r * per); m.userData.home = V.clone().set((i % per - (k - 1) / 2) * gap, .92, l > per ? 1.8 + r * 2.35 : wide() ? 2.7 : 3.2); }); };
  const side = () => wide() ? Math.min(90, W * .06) : 0;
  function cam() {
    const w = X * 2 + (wide() ? 2.4 : 1.5), a = wide() ? .2 : .36; if (!close) return look(0, wide() ? 2.35 : 3.55, 0, w, wide() ? 7.2 : 11, a, { l: side(), r: side(), t: H * (wide() ? .13 : .17), b: H * .02 });
    const k = close, m = (p, z) => p + (z - p) * k; look(0, m(wide() ? 2.35 : 3.55, 1.25), m(0, -1.5), m(w, 3.6), m(wide() ? 7.2 : 10.6, 3.4), a, { l: side(), r: side(), t: H * (wide() ? .13 : .17), b: H * m(.02, .06) });
  }
  function resize() { build(); size(n); string.forEach((m, i) => { if (m) m.userData.d = slot(i); }); ghosts.forEach((g, i) => { if (g) { on1(slot(g.userData.i), g); g.scale.setScalar(sc * .8); } }); homes(); tray.forEach(m => { if (drag.held !== m) m.position.copy(m.userData.home); }); cam(); }

  /* ---------- moving the beads ---------- */
  /** A glowing bead gets a skin of its own, so that the others of its color stay as they are. */
  function light(m, k) { const own = m.material !== skin(m.userData.c); if (k > .01 && !own) { m.material = skin(m.userData.c).clone(); m.material.userData = {}; m.material.emissive.set(BY[m.userData.c].hex); } else if (k <= .01 && own) { m.material.dispose(); m.material = skin(m.userData.c); } if (k > .01) m.material.emissiveIntensity = k; }
  const flash = (m, ms = 420) => tween(ms, k => { m.userData.up = Math.sin(k * 3.1416) * .32; light(m, k < 1 ? .55 * Math.sin(k * 3.1416) : 0); }, ease.line);
  /** Every bead on the wire once, with its note: the ear hears the pattern too. */
  async function tune(l = string.filter(Boolean), ms = 250) { for (const m of l) { sfx.note(BY[m.userData.c].i, true, .5); flash(m); await wait(ms); } await wait(220); }
  /** A bead goes over the right end of the wire, slides down and knocks on the last one. */
  async function slide(m, i, quick = 1) {
    const v = m.userData, a = m.position.clone(), z = m.scale.x, e = on1(L - .12, new THREE.Object3D()); v.busy = true; await tween(260 / quick, k => { m.position.lerpVectors(a, e.position, k); m.scale.setScalar(z + (sc - z) * k); m.rotation.z = e.rotation.z * k; });
    const from = L - .12, to = slot(i); sfx.slide(.5); await tween((230 + (from - to) * 42) / quick, k => { v.d = from + (to - from) * k; on1(v.d, m); m.rotation.x = -(from - v.d) * 1.1; }, t => t * t * .6 + t * .4); m.rotation.x = 0; sfx.bead(.8, 1.1 - sc * .15); v.busy = false; v.d = to; const l = string.filter(b => b && b !== m && !b.userData.busy); tween(240, k => { const p = -Math.sin(k * 3.1416) * .07 * (1 - k * .5); l.forEach(b => { b.userData.push = p; }); }, ease.line);
  }
  async function back(m) { const v = m.userData, a = m.position.clone(), z = m.scale.x, r = m.rotation.z; v.busy = true; await tween(380, k => { m.position.lerpVectors(a, v.home, k); m.position.y += Math.sin(k * 3.14) * .5; m.scale.setScalar(z + (1 - z) * k); m.rotation.z = r * (1 - k); m.rotation.x = 0; }); v.busy = false; }
  /** Everything slides off the wire. */
  async function empty() { const l = string.filter(Boolean).reverse(); if (l.length) sfx.slide(.7); await Promise.all(l.map((m, i) => wait(i * 55).then(() => { const v = m.userData, a = v.d; v.busy = true; return tween(420, k => { v.d = a + (L - a) * k; on1(v.d, m); if (k > .8) m.scale.setScalar(sc * (1 - (k - .8) * 5) + .001); }, t => t * t); }))); l.forEach(drop1); string = []; ghosts.forEach(g => g?.removeFromParent()); ghosts = []; }
  const drop1 = m => { light(m, 0); m.removeFromParent(); };
  const glass = keep(new THREE.MeshPhysicalMaterial({ color: '#ffffff', transparent: true, opacity: .42, roughness: .15, depthWrite: false }));
  /** A place that waits for a bead. */
  function ghost(i) { const g = new THREE.Mesh(form('ball'), glass); g.userData.i = i; on1(slot(i), g); g.scale.setScalar(sc * .8); g.renderOrder = 1; root.add(g); ghosts[i] = g; return g; }
  const unghost = i => { ghosts[i]?.removeFromParent(); ghosts[i] = null; };
  async function offer(kinds) { tray.forEach(drop1); tray = kinds.map(k => { const m = make(k); m.scale.setScalar(.01); root.add(m); return m; }); homes(); for (const m of tray) { m.position.copy(m.userData.home); sfx.bead(.4, 1.25); await tween(170, k => m.scale.setScalar(Math.max(.01, k)), ease.back); } }
  /** The tray never runs out: where a bead was taken, the same one grows again. */
  function again(m) { const i = tray.indexOf(m), o = make(m.userData.k); o.userData.home = m.userData.home; o.position.copy(m.userData.home); o.scale.setScalar(.01); root.add(o); tray[i] = o; tween(320, k => o.scale.setScalar(Math.max(.01, k)), ease.back); }
  const drag = dragger(() => tray, { r: 58, can: m => on && !!put && !m.userData.busy, pick(m) { sfx.lift(); idle = 0; m.userData.wink = 0; m.scale.setScalar(1.06); }, drop(m, x, y) { const low = Math.min(...tray.map(o => toScreen(V.copy(o.userData.home)).y)), mid = toScreen(V.set(0, table[60][2], 0)).y; if (y > low - (low - mid) * .42) return back(m); put(m); } });
  const happy = async () => { u.s.happy = 1; sfx.yay(); sway = 1; const s = toScreen(V.set(0, table[60][2], 0)); burst(s.x, s.y, 22); wait(1700).then(() => { u.s.happy = 0; }); };

  /* ---------- the questions ---------- */
  const goal = () => q.good?.[q.at] ?? q.cells[string.length], hole = () => q.good ? q.at : string.length;
  const need = () => { const g = goal(); return tray.find(m => m.userData.k === g); };
  const hand = () => { const m = need() ?? tray[0], i = q ? hole() : string.length; return m ? [toScreen(m.position), toScreen(spot(Math.min(n - 1, i)))] : []; };
  /** Waits until the right bead is on the wire. A wrong one is really tried and comes back. */
  const ask = () => new Promise(res => {
    let miss = 0; put = async m => {
      const i = hole(), g = goal(), ok = m.userData.k === g; on = false; if (ok) again(m); const [c, f] = g.split(':'), gap = !!q.good;
      if (gap) { const a = m.position.clone(), e = on1(slot(i), new THREE.Object3D()), z = m.scale.x; m.userData.busy = true; await tween(320, k => { m.position.lerpVectors(a, e.position, k); m.rotation.z = e.rotation.z * k; m.scale.setScalar(z + (sc - z) * k); }); m.userData.busy = false; m.userData.d = slot(i); sfx.bead(.8); } else await slide(m, i);
      if (ok) { string[i] = m; unghost(i); sfx.note(BY[c].i); flash(m); idle = 0; on = true; return res(); }
      wrong++; miss++; sfx.soft(); await tween(420, k => { m.rotation.x = Math.sin(k * 19) * .3 * (1 - k); }, ease.line); if (!gap) { sfx.slide(.4); const v = m.userData, a = v.d; v.busy = true; await tween(420, k => { v.d = a + (L - a) * k; on1(v.d, m); }, t => t * t); } await back(m);
      await say(TX.beads.again); await clue(); if (miss > 1) need().userData.wink = 1; on = true; idle = 0; say(line);
    };
  });
  /** Shows once more what one needs to know. */
  async function clue() {
    if (q.kind === 'keep') { const l = q.cells.map((k, i) => { if (i < string.length) return string[i]; const m = make(k); on1(slot(i), m); m.scale.setScalar(sc); m.userData.d = slot(i); m.userData.show = 1; root.add(m); return m; }), shown = l.slice(string.length); sfx.shimmer(); await tune(l, 330); await wait(700); await tween(320, k => shown.forEach(m => m.scale.setScalar(sc * (1 - k) + .001))); shown.forEach(drop1); return; }
    if (q.kind === 'mirror') { const c = (q.cells.length - 1) / 2; for (let d = 0; d <= c; d++) { const l = [string[c - d], string[c + d]].filter(Boolean); sfx.note(BY[(l[0] ?? l[1]).userData.c].i); l.forEach(m => flash(m, 460)); const g = ghosts[c + d]; if (g) tween(460, k => g.scale.setScalar(sc * (.8 + .35 * Math.sin(k * 3.14))), ease.line); await wait(360); } return; }
    await tune();
  }
  const first = steps => taught.any ? steps : (taught.any = 1, [{ say: TX.beads.guide[0] }, ...steps]);
  /** The first time a kind of question comes, the hand shows what to do. */
  async function explain(kind, steps) { redo = async () => { on = false; await guide(steps); if (q?.kind === 'keep') await clue(); on = true; idle = 0; }; if (taught[kind]) return; taught[kind] = 1; on = false; await guide(first(steps)); }
  async function round(kind, i) {
    q = necklace(kind, stage, i); await empty(); size(q.cells.length); const show = kind === 'keep' ? q.cells : q.cells.slice(0, q.shown); line = kind === 'mirror' ? TX.beads.here : kind === 'keep' ? TX.beads.same : TX.beads.next;
    for (const [j, k] of show.entries()) { const m = make(k), e = on1(L - .12, new THREE.Object3D()); m.position.copy(e.position).add(V.set(.8, 1.6, .4)); m.scale.setScalar(sc); root.add(m); string[j] = m; const p = slide(m, j, 1.7); j === show.length - 1 ? await p : await wait(150); } await wait(200);
    if (kind === 'wrong') await find(); else if (kind === 'keep') await hideAll(); else { for (let j = q.shown; j < q.cells.length; j++) ghost(j); await offer(q.tray); }
    const steps = { next: [{ say: TX.beads.guide[1] }, { say: TX.beads.guide[2], how: 'drag', at: hand }], mirror: [{ say: TX.beads.both }, { say: TX.beads.here, how: 'drag', at: hand }], grow: [{ say: TX.beads.guide[1] }, { say: TX.blocks.grow }, { say: TX.beads.guide[2], how: 'drag', at: hand }], wrong: [{ say: TX.beads.change, how: 'drag', at: hand }], keep: [{ say: TX.beads.same, how: 'drag', at: hand }] }[kind];
    if (kind === 'wrong') { line = TX.beads.change; redo = async () => { on = false; await guide(steps); on = true; }; } else { if (kind !== 'keep') await clue(); await explain(kind, steps); } on = true; idle = 0; say(line);
    if (kind === 'wrong') await ask(); else while (string.length < q.cells.length) { await ask(); if (string.length < q.cells.length && !['keep'].includes(kind)) await wait(60); }
    on = false; put = null; await wait(260); happy(); await tune(undefined, 150); await say(TX.beads.nice); q = null; row.children[i0++].classList.add('on'); await offer([]);
  }
  /** One bead breaks the pattern. It falls off when it is found. */
  async function find() {
    line = TX.beads.wrong; await tune(); const steps = [{ say: TX.beads.guide[1] }, { say: TX.beads.wrong, at: () => string.filter((_, i) => i % 3 === 1).map(m => toScreen(m.position)) }]; await explain('wrong', steps); redo = async () => { on = false; await guide(steps); on = true; }; on = true; idle = 0; say(line); let miss = 0;
    await new Promise(res => { tap = async m => { const i = string.indexOf(m); if (i < 0 || !on) return; idle = 0; if (i === q.at) { tap = null; on = false; sfx.ding(); string[i] = null; m.userData.busy = true; const a = m.position.clone(), z = m.scale.x; sfx.lift(); await tween(300, k => { m.position.z = 1.3 * k; m.scale.setScalar(z * (1 + .25 * k)); }); await say(TX.yes); await tween(520, k => { m.position.y = a.y + (.9 - a.y) * k; m.rotation.x = k * 3; }, t => t * t); sfx.bead(.7, .9); await tween(240, k => { m.position.y = .9 + Math.sin(k * 3.14) * .35; m.scale.setScalar(z * 1.25 * (1 - k) + .001); }, ease.line); drop1(m); ghost(i); return res(); }
      on = false; wrong++; miss++; sfx.bead(.6); await tween(420, k => { m.rotation.x = Math.sin(k * 19) * .3 * (1 - k); }, ease.line); await say(TX.beads.right); await tune(); if (miss > 1) string[q.at].userData.wink = 1; on = true; idle = 0; }; });
    await offer(q.tray);
  }
  /** The necklace is remembered: one look, then the beads slide off and only their places are left. */
  async function hideAll() {
    taught.any ? await say(TX.beads.keep) : await guide(first([{ say: TX.beads.keep }])); await tune(undefined, 480); await wait(1100); const l = q.cells.length; const old = string; sfx.slide(.7); await Promise.all([...old].reverse().map((m, i) => wait(i * 70).then(() => { const v = m.userData, a = v.d; v.busy = true; return tween(460, k => { v.d = a + (L - a) * k; on1(v.d, m); if (k > .8) m.scale.setScalar(sc * (1 - (k - .8) * 5) + .001); }, t => t * t); }))); old.forEach(drop1); string = []; for (let j = 0; j < l; j++) ghost(j); await offer(q.tray);
  }

  /* ---------- a necklace for the raindrop ---------- */
  async function present() {
    await empty(); q = null; size(9); const c = shuffle(IDS), l = shuffle([...FORMS, ...FORMS]); await offer(c.map((k, i) => `${k}:${l[i]}`)); line = TX.beads.free; const steps = [{ say: TX.beads.free, how: 'drag', at: hand }]; redo = async () => { on = false; await guide([...steps, ...(ok ? [{ say: TX.beads.ready }] : [])]); on = true; }; let ok = null, busy = Promise.resolve(); say(line); on = true; idle = 0;
    await new Promise(res => {
      const end = () => { if (!on && !ok) return; on = false; put = null; ok?.classList.add('off'); busy.then(res); };
      put = m => { const i = string.length; if (i >= 9) return back(m); again(m); string.push(m); m.userData.busy = true; busy = Promise.all([busy, slide(m, i).then(() => { sfx.note(BY[m.userData.c].i); flash(m); })]); idle = 0; if (i === 2) { ok = el(`<button class="found side go" aria-label="Ready">${icon('check')}</button>`, end); say(line = TX.beads.ready); } if (i === 8) busy.then(end); };
    });
    on = false; await offer([]); const l2 = string, k = l2.length, b = u.body, rad = y => Math.sqrt(Math.max(.05, 1 - ((y - .82) / .82) ** 2)) * .86, tilt = a => .93 - .45 * Math.cos(a), sp = Math.min(.42, 3.3 / k), z = Math.min(.3, sp * .78);
    const cord = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 40 }, (_, i) => { const a = i / 40 * 6.2832, y = tilt(a), r = rad(y) + .05; return new THREE.Vector3(Math.sin(a) * r, y, Math.cos(a) * r); }), true), 80, .028, 8, true), wire.material.clone()); cord.visible = false; b.add(cord);
    sfx.whoosh(); tween(1300, t => { close = t; cam(); }); await Promise.all(l2.map((m, i) => wait(i * 70).then(async () => { const v = m.userData; v.busy = true; light(m, 0); const a = (i - (k - 1) / 2) * sp, y = tilt(a), r = rad(y) + z * .42, to = V.clone().set(Math.sin(a) * r, y, Math.cos(a) * r); b.attach(m); const p = m.position.clone(), s = m.scale.x, rz = m.rotation.z; m.rotation.order = 'YXZ'; await tween(820, t => { m.position.lerpVectors(p, to, t); m.position.z += Math.sin(t * 3.14) * 1.4; m.scale.setScalar(s + (z - s) * t); m.rotation.set(-.25 * t, a * t, rz * (1 - t)); }); sfx.bead(.5, 1.3); })));
    cord.visible = true; string = []; full = true; u.s.happy = 1; sfx.yay(); const s = toScreen(V.set(0, 1.4, -1.5)); burst(s.x, s.y, 30); tween(900, t => { pal.position.y = .16 + Math.abs(Math.sin(t * 9.42)) * .5; }, ease.line); await wait(500); u.s.happy = 0; await say(TX.beads.love); u.s.happy = 1; await wait(900); row.children[i0]?.classList.add('on');
  }
  let i0 = 0; build(); size(9); cam(); (async () => { await wait(450); const h = helpButton(() => { if (on && redo) redo(); }); for (const [i, k] of plan.entries()) await round(k, plan.slice(0, i).filter(p => p === k).length); if (free) await present(); h.remove(); note('beads', wrong); finish(); })();
  return {
    resize, down: (x, y) => drag.down(x, y), move: (x, y) => drag.move(x, y), up: (x, y) => drag.up(x, y),
    tap(x, y) { if (tap && on) { let best = null, d = 60; for (const m of string) { if (!m) continue; const s = toScreen(m.position), e = Math.hypot(s.x - x, s.y - y); if (e < d) { d = e; best = m; } } if (best) return tap(best); } if (cast(x, y, pal)) { sfx.boing(); u.squash = .7; } },
    hint(bad) { if (!on || drag.held) return null; if (tap) { const m = string[bad ? (q.at + 1) % n : q.at]; return m && { tap: toScreen(m.position) }; } if (!put) return null; const m = q ? bad ? tray.find(o => o.userData.k !== goal()) : need() : pick(tray); return m && !m.userData.busy ? { drag: [toScreen(m.position), toScreen(spot(Math.min(n - 1, q ? hole() : string.length)))] } : null; },
    update(dt, t) {
      u.s.look = Math.sin(t * .5) * .35; u.tick(dt, t); sway *= Math.exp(-dt * 1.1); if (!full) wear();
      string.forEach((m, i) => { if (!m || full) return; const v = m.userData; if (v.push && !v.busy) on1(v.d + v.push * (i / n), m); if (!v.busy) { m.position.y += v.up + Math.sin(t * 5 + i * .55) * .1 * sway; m.position.z = Math.sin(t * 4 + i * .4) * .16 * sway; if (v.wink) light(m, .25 + .25 * Math.sin(t * 6)); } });
      tray.forEach((m, i) => { const v = m.userData; if (drag.held === m || v.busy) return; m.rotation.y = Math.sin(t * .9 + i) * .35; m.position.y = v.home.y + (v.wink ? Math.abs(Math.sin(t * 4.5)) * .55 : 0); }); const g = ghosts[q ? hole() : 0]; if (g && on) g.scale.setScalar(sc * (.84 + .08 * Math.sin(t * 5)));
      if (on && (idle += dt) > 15) { idle = 0; say(line); }
    },
    dispose() { glass.dispose(); string.concat(tray).forEach(m => { if (m && m.material !== skin(m.userData.c)) m.material.dispose(); }); },
  };
});
