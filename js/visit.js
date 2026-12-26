// On the gray hill between the games: two colors come back to the rainbow, and the next game waits.
import { define, camera, fit, tween, wait, ease, el, burst, toScreen, THREE, W, H } from './world.js';
import { sky } from './sky.js';
import { troupe } from './cast.js';
import { makeRainbow } from './rainbow.js';
import { say } from './voice.js';
import { sfx, ambient } from './sfx.js';
import { day, order } from './store.js';
import { BY, TX, GAMES, PATTERNS } from './data.js';
import { icon } from './icons.js';
export const NAME = { mix: 'Mix the paint', stack: 'Build a rainbow', song: 'Rain music', train: 'Tunnel train', pop: 'Bubbles', blocks: 'Color blocks', beads: 'A necklace', hide: 'Hide and seek' };

define('visit', ({ mode }, { root, finish }) => {
  const d = day(), n = { hello: 0, back: 1, choose: 2, last: 3 }[mode], list = order(d), old = list.slice(0, Math.max(0, n - 1) * 2), fresh = n ? list.slice(n * 2 - 2, n * 2) : [], g0 = 1 - old.length / 7, g1 = 1 - (old.length + fresh.length) / 7;
  sky.show('meadow'); sky.gray = g0; sky.wet = .1 + .3 * g0; sky.paint(); sky.focus(0, 3, 9); ambient('rain', .4);
  const bow = makeRainbow({ R: 15, w: 5.4, pattern: PATTERNS[d.p][0] }); bow.position.set(0, -1.4, -14); bow.userData.all('pale', 1); old.forEach(c => bow.userData.set('pale', BY[c].i, 0)); root.add(bow);
  const cast = troupe(root), lead = cast.add(d.color, -13, 4, { s: 1.8 }), u = lead.userData; let side = 0;
  const cam = () => { const wide = W > H, k = fit(wide ? 21 : 13, wide ? 13 : 20); camera.position.set(0, 3.6 + k * .05, 3 + k); camera.lookAt(0, wide ? 4.6 : 3.2, 0); camera.updateMatrixWorld(); }; cam();
  const picks = l => { const b = el(`<div class="picks ${l.length > 4 ? 'four six' : l.length > 2 ? 'four' : ''}">${l.map(k => `<button data-k="${k}" aria-label="${NAME[k]}">${icon(k)}</button>`).join('')}</div>`); b.onclick = e => { const q = e.target.closest('button'); if (q) { sfx.yay(); finish(q.dataset.k); } }; };
  const X = () => W > H ? -5.4 : -1.2;
  /** One color flies up as a raindrop friend and becomes a band of the rainbow. */
  async function home(c, i) {
    const g = cast.add(c, X() + 4.6 + i * 1.4, 3.4, { s: .01 }), i7 = BY[c].i; sfx.bloop(i7); g.userData.s.happy = 1; await tween(450, k => g.scale.setScalar(1.35 * k), ease.back); cast.speaker = g; await say(TX.back(c)); g.userData.s.happy = 0;
    const r = 15 - 5.4 * (i7 + .5) / 7, a = g.position.clone(), b = new THREE.Vector3(0, r - 1.4, -13.6); sfx.whoosh(); await tween(900, k => { g.position.lerpVectors(a, b, k); g.position.y += Math.sin(k * Math.PI) * 2.4; g.scale.setScalar(1.35 * (1 - k * .7)); g.rotation.y = k * 6.28; }); g.visible = false;
    sfx.note(i7, false, .8); const s = toScreen(b); burst(s.x, s.y, 14); bow.userData.set('glow', i7, 1.6); tween(900, k => bow.userData.set('pale', i7, 1 - k)); const from = sky.gray, to = from - 1 / 7; tween(900, k => { sky.gray = from + (to - from) * k; sky.wet = .1 + .3 * sky.gray; sky.paint(); });
  }
  (async () => {
    await cast.go(lead, X(), 4, { far: 1.7 }); cast.speaker = lead; u.wave = true; wait(1500).then(() => { u.wave = false; });
    if (mode === 'hello') { await say(`${TX.visit.hello} ${TX.am(d.color)} ${TX.visit.gray} ${TX.visit.help}`); picks([d.games[0]]); return say(TX.visit.start); }
    u.s.happy = 1; sfx.yay(); for (const [i, c] of fresh.entries()) await home(c, i); cast.speaker = lead; await wait(300);
    if (mode === 'last') { await wait(500); return finish(); }
    if (mode === 'back') { picks([d.games[1]]); return say(TX.visit.start); }
    picks(GAMES.filter(k => !d.games.includes(k))); say(TX.visit.choose);
  })();
  return { resize: cam, tap() { sfx.boing(); u.squash = .8; u.s.happy = 1; wait(1200).then(() => { u.s.happy = 0; }); }, update(dt, t) { cast.update(dt, t); bow.userData.tick(dt, t); } };
});
