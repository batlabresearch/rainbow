// The end of every day looks the same: night comes, the raindrops close their eyes to a lullaby, and the light goes down.
import { THREE, define, camera, fit, tween, wait, el, toScreen, W, H } from './world.js';
import { sky } from './sky.js';
import { troupe } from './cast.js';
import { say } from './voice.js';
import { sfx, ambient } from './sfx.js';
import { S } from './store.js';
import { COLORS, OFFSCREEN, TX } from './data.js';
import { icon } from './icons.js';
const BED = [[-7.6, 1.6], [-5, 4], [-2.6, 1.3], [0, 3.7], [2.7, 1.2], [5.1, 3.9], [7.7, 1.5]];
define('bedtime', ({ locked = false, again = false }, { root, finish }) => {
  sky.show('night'); sky.focus(0, 2, 12); ambient('night', .5); const cast = troupe(root, 'night'), list = COLORS.map((c, i) => { const wide = W > H, g = cast.add(c.id, BED[i][0] * (wide ? 1 : .5), wide ? BED[i][1] : BED[i][1] * 2.2 - 2, { s: 1.25, ry: -BED[i][0] * .05 }); if (again) { g.userData.s.sleep = 1; for (let k = 0; k < 40; k++) g.userData.tick(.1, k * .1); } return g; });
  const cam = () => { const wide = W > H, d = fit(wide ? 21 : 11.5, wide ? 10.5 : 17); camera.position.set(0, 2.6 + d * .12, 3 + d); camera.lookAt(0, wide ? 3.1 : 3, 0); camera.updateMatrixWorld(); }; cam();
  let asleep = again; const dusk = el(`<div class="dusk${again ? ' soon' : ''}"></div>`);      // the whole screen gets dark slowly with the lullaby, never black
  const nap = () => { list.forEach((g, i) => wait(again ? 0 : i * 380).then(() => { g.userData.s.sleep = 1; })); asleep = true; dusk.offsetWidth; dusk.classList.add('on'); };
  if (!locked) el(`<button class="round wake" aria-label="Wake up">${icon('sun')}</button>`, () => finish('wake'));
  (async () => {
    if (again) { nap(); await say(TX.bed.hush); return; }
    await wait(700); await say(TX.bed.night); nap(); await wait(2600); sfx.sleep(); await wait(23000);
    await say(`${OFFSCREEN[S.visits % OFFSCREEN.length]} ${TX.bed.bye}`);
  })();
  const V = new THREE.Vector3(), head = g => toScreen(V.copy(g.position).setY(g.position.y + 1.6));
  return {
    resize: cam,
    tap(x, y) { const [d, g] = list.map(q => { const s = head(q); return [Math.hypot(s.x - x, s.y + 30 - y), q]; }).sort((a, b) => a[0] - b[0])[0]; if (d > 120) return; sfx.soft(); const u = g.userData; u.s.sleep = .25; u.squash = .5; wait(1600).then(() => { if (asleep) u.s.sleep = 1; }); },
    update(dt, t) { cast.update(dt, t); for (const g of list) if (asleep && g.userData.s.sleep === 1 && Math.random() < dt * .13) { const s = head(g), z = el(`<b class="zz" style="left:${s.x + 26}px;top:${s.y - 50}px">z</b>`); setTimeout(() => z.remove(), 3000); } },
  };
});
