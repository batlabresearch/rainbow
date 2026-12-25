// The last color is not in the tablet: the child looks for it at home.
import { define, camera, fit, tween, wait, el, burst, W, H } from './world.js';
import { sky } from './sky.js';
import { troupe } from './cast.js';
import { say } from './voice.js';
import { sfx, ambient } from './sfx.js';
import { day } from './store.js';
import { BY, TX } from './data.js';
import { icon } from './icons.js';
define('find', (_, { root, finish }) => {
  const c = BY[day().color]; sky.show('meadow'); sky.gray = 1 / 7; sky.wet = 0; sky.paint(); sky.focus(0, 3, 8); ambient('meadow', .35);
  const cast = troupe(root), g = cast.add(c.id, 0, 3, { s: 1.7 }), u = g.userData; cast.speaker = g; let idle = -999, over = false, n = 0;
  const cam = () => { const wide = W > H, k = fit(wide ? 13.5 : 7, wide ? 7 : 12); camera.position.set(wide ? 3 : 0, 3, 3 + k); camera.lookAt(wide ? 3 : 0, wide ? 1.7 : 2.1, 3); camera.updateMatrixWorld(); }; cam();
  el(`<div class="swatch" style="--c:${c.hex}"></div>`); const b = el(`<button class="found off" aria-label="I found it">${icon('check')}</button>`, done);
  async function ask() { u.s.look = 0; await say(`${TX.find.one} ${TX.is(c.id)} ${TX.find.look}`); b.classList.remove('off'); b.classList.add('go'); u.s.look = .5; await say(`${c.hint} ${TX.find.tap}`); idle = 0; }
  async function done() { if (over) return; over = true; b.classList.add('off'); sfx.yay(); burst(W / 2, H * .5, 34); u.s.happy = 1; u.s.look = 0; await say(TX.find.yes); await say(TX.back(c.id)); sfx.whoosh(); await tween(900, k => { g.position.y = k * k * 12; }); finish(); }
  tween(700, k => { g.scale.setScalar(1.7 * (.6 + .4 * k)); }); wait(500).then(ask);
  return { resize: cam, tap() { if (over) return; sfx.boing(); u.squash = .9; u.s.happy = 1; wait(1000).then(() => { if (!over) u.s.happy = 0; }); if (idle > 0) { idle = 0; say(TX.is(c.id)); } }, update(dt, t) { cast.update(dt, t); if (!over && (idle += dt) > 28 && n < 4) { idle = 0; n++; say(n % 2 ? TX.find.idle : `${TX.is(c.id)} ${c.hint}`); } } };
});
