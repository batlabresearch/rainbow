// Home: Rainbow World. Gray and rainy until the rainbow of the day is back. Drag to look around, tap a raindrop to visit it. The sun and the prism make rainbows of any size and direction.
import { THREE, define, camera, fit, tween, wait, el, toScreen, pxPer, W, H } from './world.js';
import { sky } from './sky.js';
import { troupe } from './cast.js';
import { makeRainbow } from './rainbow.js';
import { makePrism } from './prism.js';
import { PIC } from './things.js';
import { say, hush } from './voice.js';
import { sfx, ambient } from './sfx.js';
import { S, day, back, me } from './store.js';
import { COLORS, BY, TX, IDS, PATTERNS, TALK } from './data.js';
import { icon } from './icons.js';
import { guide, mid } from './guide.js';
const taught = new Set();         // who has heard the explanation since the app was opened
const SPOT = [[-9.6, -1.4], [-6.2, 2.6], [-2.9, -1.8], [.3, 2.2], [3.4, -1.6], [6.5, 2.7], [9.8, -1]];
const SCENES = [['mix', 'Mix the paint'], ['stack', 'Build a rainbow'], ['song', 'Rain music'], ['train', 'Tunnel train'], ['pop', 'Bubbles'], ['blocks', 'Color blocks'], ['beads', 'A necklace'], ['hide', 'Hide and seek'], ['own', 'Your own rainbow'], ['bedtime', 'Good night']];

define('home', ({ quiet = false, demo = false, painted = false }, { root, finish }) => {
  const d = day(), has = demo ? IDS : back(d), done = demo || d.step >= 6; sky.show('meadow'); sky.gray = done ? 0 : 1 - has.length / 7; sky.wet = done ? 0 : .16 + .3 * sky.gray; sky.paint(); sky.focus(0, 0, 15); ambient(done ? 'meadow' : 'rain', done ? .5 : .4);
  const bow = makeRainbow({ R: 25, w: 7.6, pattern: demo ? 'plain' : PATTERNS[d.p][0], soft: .8 }); bow.position.set(0, -2.5, -34); bow.userData.all('pale', 1); has.forEach(c => bow.userData.set('pale', BY[c].i, 0)); root.add(bow);
  // the child's own rainbow stands inside the big one, always in its colors
  const own = !demo && S.own ? makeRainbow({ R: 16.3, w: 5.1, pattern: S.own.p, soft: .5, colors: S.own.c }) : null; if (own) { own.position.copy(bow.position); own.position.z += .3; root.add(own); }
  const cast = troupe(root), all = cast.list; COLORS.forEach((c, i) => { const g = cast.add(c.id, ...SPOT[i], { s: 1.25, ry: -SPOT[i][0] * .03 }); g.userData.rest = 2 + Math.random() * 6; g.userData.s.happy = 0; });

  const prism = demo ? null : makePrism(root, () => all);
  let az = 0, vaz = 0, foc = null, f = 0, fact = 0, ringT = 0; const A = new THREE.Vector3(), B = new THREE.Vector3(), LA = new THREE.Vector3(), LB = new THREE.Vector3(), V = new THREE.Vector3();
  function cam() {
    const wide = W > H, q = fit(wide ? 27 : 22, wide ? 14.5 : 19); LA.set(0, wide ? 4.1 : 4.5, -2); A.set(Math.sin(az) * q, 4.2 + q * .1, Math.cos(az) * q - 2);
    if (foc) { const p = foc.position; LB.set(p.x, p.y + 1.35, p.z); B.set(p.x * .9, p.y + 2.1, p.z + fit(wide ? 6.4 : 4.2, 4.6)); }
    camera.position.lerpVectors(A, B, foc ? f : 0); camera.lookAt(LA.lerp(LB, foc ? f : 0)); camera.updateMatrixWorld();
  }
  const dock = demo ? null : el(`<nav class="dock">${SCENES.map(([k, t]) => `<button data-k="${k}" aria-label="${t}">${icon(k === 'bedtime' ? 'moon' : k)}</button>`).join('')}</nav>`);
  if (dock) dock.onclick = e => { const b = e.target.closest('button'); if (b) { sfx.tap(); finish({ open: b.dataset.k }); } };
  let call = null; if (!done) call = el(`<button class="call" aria-label="${BY[d.color].en} is calling"><img src="${PIC[d.color]}" alt=""><i>${icon('play')}</i></button>`, () => finish({ open: 'daily' }));
  const backB = el(`<button class="round back" hidden aria-label="Back">${icon('back')}</button>`, leave);

  async function focus(g) {
    if (foc) return; foc = g; document.body.classList.add('near'); prism.hide(true); fact = 0; vaz = 0; const u = g.userData; u.goal = null; g.position.y = cast.f(g.position.x, g.position.z); u.hop = 0; dock.classList.add('off'); call?.classList.add('off'); backB.hidden = false; cast.speaker = g; g.rotation.y = 0;
    for (const o of all) if (o !== g && o.position.z > g.position.z - .5 && Math.abs(o.position.x - g.position.x) < 3.4) o.visible = false;
    sfx.whoosh(); tween(900, k => { f = k; }); sky.focus(g.position.x, g.position.z, 6); u.s.happy = 1; wait(1100).then(() => { u.s.happy = 0; }); await wait(700); if (foc !== g) return; if (await say(`${TX.visit.hello} ${TX.am(u.id)}`) && foc === g) tell();
  }
  function tell() { if (foc) { const id = foc.userData.id, k = S.stage.talk, l = k > 1 ? [TALK[k][id], TALK[k].all[(IDS.indexOf(id) + S.visits) % TALK[k].all.length], ...(k > 2 ? [TALK[k - 1][id]] : []), ...BY[id].facts] : BY[id].facts; say(l[fact++ % l.length]); } }
  function leave() { const g = foc; if (!g || backB.hidden) return; hush(); document.body.classList.remove('near'); backB.hidden = true; dock.classList.remove('off'); call?.classList.remove('off'); sky.focus(0, 0, 15); prism.hide(false); all.forEach(o => { o.visible = true; }); cast.speaker = null; tween(800, k => { f = 1 - k; }).then(() => { g.userData.rest = 2; foc = null; }); }
  const place = () => { if (!prism) return cam(); const a = az, g = foc; az = 0; foc = null; cam(); prism.place(); az = a; foc = g; cam(); }; place();

  const p = g => toScreen(V.copy(g.position).setY(g.position.y + 1.2)), first = [{ say: TX.home.hi }, ...(done ? [] : [{ say: TX.home.gray }]), { say: TX.home.look, how: 'drag', at: () => [{ x: W * .65, y: H * .55 }, { x: W * .35, y: H * .55 }] }, { say: TX.home.tap, at: () => [all[3], all[5]].map(p) }];
  const turn = { say: TX.prism.turn, how: 'drag', prism: true, at: () => [[8, .5], [40, .75], [68, .45], [20, .15], [-20, .6], [-52, .35], [8, .55]].map(([d, g]) => prism.handle(d * Math.PI / 180, g)) };
  if (!demo) {
    if (painted && own) { for (let i = 0; i < 7; i++) wait(700 + i * 130).then(() => { own.userData.set('glow', i, 1.4); sfx.note(BY[S.own.c[i]].i, false, .7); }); wait(1000).then(() => { if (!foc) say(TX.own.here); }); }
    else if (done && !quiet) { all.forEach((g, i) => wait(300 + i * 120).then(() => { g.userData.s.happy = 1; })); wait(3200).then(() => all.forEach(g => { g.userData.s.happy = 0; })); const first = !taught.has(me?.k); taught.add(me?.k); wait(700).then(() => foc || say(TX.home.sunny).then(ok => { if (ok && first && !foc && !prism.held) guide([turn]); })); }
    else if (!taught.has(me?.k)) { taught.add(me?.k); wait(700).then(() => { if (!foc) guide([...first, turn, ...(call ? [{ say: `${TX.home.call} ${TX.is(d.color)}` }, { say: TX.home.help, at: () => [mid(call)] }] : [{ say: TX.home.play, at: () => [...dock.children].slice(0, 8).map(mid) }])]); }); }
    else if (call && !quiet) wait(900).then(() => { if (!foc) say(`${TX.home.call} ${TX.is(d.color)} ${TX.home.help}`); });
  }
  /** What a raindrop does when nobody visits it: hop to another place, jump, look around. */
  function live(g, dt) {
    const u = g.userData; if (g === foc || u.goal || (u.rest -= dt) > 0) return; const r = Math.random(); u.rest = 2 + Math.random() * 6;
    if (r < .25) { u.s.look = Math.random() * 1.6 - .8; return; } if (r < .4) { u.s.happy = 1; wait(1200).then(() => { u.s.happy = 0; }); return; }
    for (let i = 0; i < 10; i++) { const x = (Math.random() * 2 - 1) * 11, z = -3 + Math.random() * 6.6; if (all.some(o => o !== g && Math.hypot(o.position.x - x, o.position.z - z) < 2.7 || o.userData.goal)) continue; cast.go(g, x, z).then(() => { u.rest = 2 + Math.random() * 6; }); return; }
  }
  return {
    resize: place, dispose() { document.body.classList.remove('near'); },
    down(x, y) { if (!demo && !foc) prism.down(x, y); },
    up() { prism?.up(); },
    move(x, y, dx, dy) { if (demo || foc) return; if (prism.held) return prism.move(x, y, dx, dy); vaz = -dx * .0022; az = Math.max(-.55, Math.min(.55, az + vaz)); },
    tap(x, y) {
      if (demo) return; if (foc) { if (f > .95) { const u = foc.userData; u.s.happy = 1; u.squash = .8; wait(1200).then(() => { u.s.happy = 0; }); sfx.boing(); tell(); } return; }
      if (prism.tap(x, y)) return; let best = null, bd = 34; for (const g of all) { const s = p(g), q = Math.hypot(s.x - x, s.y - y) - pxPer(g.position) * 1.35; if (q < bd) { bd = q; best = g; } }
      if (best) return focus(best); if (prism.ring(x, y)) return; const s = toScreen(V.set(0, 0, 0).add(bow.position)), k = pxPer(bow.position), j = own ? own.userData.band((x - s.x) / k, (s.y - y) / k) : -1, i = bow.userData.band((x - s.x) / k, (s.y - y) / k); if (j >= 0) { sfx.note(BY[S.own.c[j]].i, false); own.userData.set('glow', j, 1); } else if (i >= 0) { sfx.note(i, false); bow.userData.set('glow', i, 1); }
    },
    update(dt, t) { if (!foc) { vaz *= .92; az = Math.max(-.55, Math.min(.55, az + vaz * .6)); if (demo) az = Math.sin(t * .1) * .12; } all.forEach(g => live(g, dt)); cast.update(dt, t); bow.userData.tick(dt, t); own?.userData.tick(dt, t); cam(); if (prism) { prism.update(dt, t); for (const b of [bow, own]) if (b) { const F = b.userData.u.fade; F.value += ((prism.busy ? .22 : 1) - F.value) * (1 - Math.exp(-dt * 3)); } }          // while the child makes a rainbow, the big one steps back
      if (call && !foc && (ringT += dt) > 14) { ringT = 0; sfx.ding(); } },
  };
});
