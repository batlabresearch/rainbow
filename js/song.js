// Rain music: the drops play a little song on colored bars, the child plays it after them. At the end: a whole song with the light.
import { THREE, define, camera, fit, tween, wait, ease, el, burst, toScreen, cast, W, H } from './world.js';
import { sky, cloud } from './sky.js';
import { bead } from './drop.js';
import { gloss, ball, melt, tube } from './shapes.js';
import { say } from './voice.js';
import { sfx, ambient } from './sfx.js';
import { S, note } from './store.js';
import { COLORS, TX } from './data.js';
import { guide, helpButton } from './guide.js';
const TUNE = [0, 0, 4, 4, 5, 5, 4, 3, 3, 2, 2, 1, 1, 0], LONG = [6, 13];
// notes in every round; backwards from stage 4 on
const PLAN = { 1: [2, 2, 2], 2: [3, 3, 3], 3: [4, 4, 4], 4: [2, 3, 3], 5: [3, 4, 4] };
define('song', ({ stage = S.stage.song, plan = PLAN[stage], back = stage > 3, tune = true }, { root, finish }) => {
  const n = Math.max(...plan), rounds = plan.length; let heard = [], wrong = 0;      // heard: the song as it was played; want: what the child has to play
  sky.show('meadow'); sky.gray = .28; sky.wet = .06; sky.paint(); sky.focus(0, 1, 10); ambient('rain', .22);
  const use = n > 3 ? [0, 1, 2, 4, 6] : [0, 2, 4, 6], bars = [], drops = []; let phase = 'wait', want = [], at = 0, idle = 0, good = 0;
  function build(ids) {
    bars.splice(0).forEach(b => b.removeFromParent()); const N = ids.length, wide = W > H, gap = wide ? Math.min(3.3, 17 / N) : 9.4 / N, w = gap * .84;
    ids.forEach((id, k) => { const l = 5.6 - id * .42, g = new THREE.Group(), m = new THREE.Mesh(new THREE.RoundedBoxGeometry(w, .5, l, 5, .2), gloss({ color: COLORS[id].hex, emissive: COLORS[id].hex, emissiveIntensity: .06 })); m.castShadow = m.receiveShadow = true; const pins = new THREE.Mesh(melt([[ball(.8), '#f2f5fb', [0, .27, l * .36, .12, .07, .12]], [ball(.8), '#f2f5fb', [0, .27, -l * .36, .12, .07, .12]], [tube(.1, .1, .5, 8), '#a9774b', [0, -.35, l * .36]], [tube(.1, .1, .5, 8), '#a9774b', [0, -.35, -l * .36]]]), gloss({ vertexColors: true })); g.add(m, pins); g.position.set((k - (N - 1) / 2) * gap, .75, 1); g.scale.setScalar(.01); root.add(g); g.userData = { id, m, y: 0, hot: 0, w }; bars.push(g); wait(k * 90).then(() => { sfx.note(id, true, .3); tween(420, q => g.scale.setScalar(q), ease.back); }); });
  }
  const pufs = [0, 1, 2].map(i => { const c = cloud(i + 50, 9, new THREE.MeshStandardMaterial({ color: '#e6ecf6', roughness: 1, emissive: '#c4cfe2', emissiveIntensity: .4 })); c.scale.set(1.9, 1.15, 1.2); c.position.set((i - 1) * 6, 7.6 + (i % 2) * .5, -1.5); root.add(c); return c; });
  const cam = () => { const wide = W > H, k = wide ? fit(17, 10.6) : fit(11, 17); camera.position.set(0, 3.4 + k * .3, 1 + k * .95); camera.lookAt(0, wide ? 3.2 : 3.2, 0); camera.updateMatrixWorld(); }; cam();
  /** One drop falls on a bar and plays it. */
  async function fall(id, loud = .6) { const b = bars.find(q => q.userData.id === id), d = bead(COLORS[id].hex, { opacity: 1, transparent: false }); d.scale.setScalar(.5); root.add(d); await tween(430, k => d.position.set(b.position.x, 7.6 - 6.2 * k * k, 1), ease.line); d.removeFromParent(); ring(b, loud); }
  function ring(b, v = .6) { const u = b.userData; sfx.note(u.id, true, v); sfx.drip(u.id, .25); u.y = 1; u.hot = 1; for (let i = 0; i < 4; i++) { const s = bead(COLORS[u.id].hex); s.scale.setScalar(.13); const a = Math.random() * 6.3; root.add(s); tween(520, k => s.position.set(b.position.x + Math.cos(a) * k * 1.2, 1.2 + Math.sin(k * 3.14) * 1.3, 1 + Math.sin(a) * k), ease.line).then(() => s.removeFromParent()); } }
  async function listen(slow = 1) { phase = 'wait'; await say(TX.song.listen); await wait(250); for (const id of heard) { await fall(id); await wait(420 * slow); } await wait(200); at = 0; idle = 0; phase = 'play'; say(back ? TX.song.now : TX.turn); }
  const make = l => { const r = []; while (r.length < l) { const q = use[Math.random() * use.length | 0]; if (q !== r.at(-1)) r.push(q); } return r; };
  const intro = () => guide([{ say: TX.song.guide[0] }, { say: TX.song.guide[1] }, ...(back ? [{ say: TX.song.back[0] }] : []), { say: back ? TX.song.back[1] : TX.song.guide[2], at: () => (back ? [bars[2], bars[0]] : [bars[0], bars[2]]).filter(Boolean).map(b => toScreen(b)) }]);
  const row = el(`<ul class="count">${'<li></li>'.repeat(rounds)}</ul>`); let win = null, help = null;
  (async () => {
    build(use); await wait(900); await intro(); help = helpButton(async () => { const p = phase; phase = 'wait'; await intro(); if (want.length && p === 'play' && !phase.startsWith('t')) listen(1.3); else phase = p; });
    for (let r = 0; r < rounds; r++) { let q; do q = make(plan[r]); while (q.join() === heard.join() || back && q.join() === [...q].reverse().join()); heard = q; want = back ? [...q].reverse() : q; const p = new Promise(res => { win = res; }); if (r) await say(TX.song.more); listen(); await p; row.children[r].classList.add('on'); sfx.ding(); burst(W / 2, H * .45, 18); await wait(250); await say(TX.song.good[r % 3]); }
    if (tune) { row.hidden = true; help.remove(); phase = 'wait'; build([0, 1, 2, 3, 4, 5, 6]); await wait(1300); await say(TX.song.all); want = TUNE; at = 0; idle = 0; phase = 'tune'; await new Promise(res => { win = res; }); await wait(700); } phase = 'free'; sfx.yay(); burst(W / 2, H * .4, 34); await say(TX.song.end); note('song', wrong); finish();
  })();
  async function hit(b) {
    ring(b); if (phase === 'tune') { idle = 0; if (b.userData.id === want[at]) { at++; if (at === want.length) { phase = 'wait'; win(); } } return; }
    if (phase !== 'play') return; idle = 0; if (b.userData.id === want[at]) { at++; if (at === want.length) { phase = 'wait'; win(); } return; } phase = 'wait'; wrong++; await wait(500); await say(back ? `${TX.song.again} ${TX.song.why}` : TX.song.again); listen(1.35);
  }
  const under = (x, y) => { const h = cast(x, y, bars.map(b => b.userData.m), false); if (h) return bars.find(b => b.userData.m === h.object); let best = null, bd = 70; for (const b of bars) { const s = toScreen(b), d = Math.hypot(s.x - x, (s.y - y) * .5); if (d < bd) { bd = d; best = b; } } return best; };
  return {
    hint(wrong) { if (!/play|tune/.test(phase)) return null; const b = bars.find(q => (q.userData.id === want[at]) !== !!wrong); return { tap: toScreen(b) }; },
    resize: cam, down(x, y) { if (phase === 'wait') return; const b = under(x, y); if (b) hit(b); },
    update(dt, t) { idle += dt; for (const b of bars) { const u = b.userData; u.y *= Math.exp(-dt * 9); u.hot *= Math.exp(-dt * 3.2); const lit = phase === 'tune' && want[at] === u.id || phase === 'play' && idle > 7 && want[at] === u.id; b.position.y = .75 - u.y * .22; u.m.material.emissiveIntensity = .06 + u.hot * .55 + (lit ? .4 + .25 * Math.sin(t * 7) : 0); if (b.scale.x > .99) b.scale.setScalar(lit ? 1.03 + .03 * Math.sin(t * 7) : 1); } pufs.forEach((c, i) => { c.position.y = 7.6 + (i % 2) * .5 + .15 * Math.sin(t + i * 2); }); },
  };
});
