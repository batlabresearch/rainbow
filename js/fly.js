// The flight to the rainbow: the plane follows the finger and catches five raindrops.
import { THREE, define, camera, fit, tween, wait, ease, el, onPlane, toScreen, burst, W, H } from './world.js';
import { sky, cloud } from './sky.js';
import { makePlane } from './things.js';
import { bead } from './drop.js';
import { say } from './voice.js';
import { sfx, ambient } from './sfx.js';
import { day } from './store.js';
import { TX } from './data.js';
import { icon } from './icons.js';
import { guide, helpButton } from './guide.js';
define('fly', ({ n = 5 }, { root, finish }) => {
  sky.show('meadow'); sky.gray = 1; sky.wet = .22; sky.paint(); sky.rain(0, 14, -4, 40, 24, 24); ambient('rain', .3); const id = day().color, Y = 15, plane = makePlane(id), P = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0); plane.rotation.y = -.28; root.add(plane); sky.focus(0, 0, 12);
  let vw = 10, vh = 6, aim = new THREE.Vector3(-4, Y, 0), pos = new THREE.Vector3(-14, Y, 0), v = 0, on = false, got = 0, idle = 0, over = false, last = pos.y;
  const cam = () => { const wide = W > H, k = fit(wide ? 21 : 14, wide ? 12 : 17); camera.position.set(0, Y + .6, k); camera.lookAt(0, Y, 0); camera.updateMatrixWorld(); const t = Math.tan(camera.fov * Math.PI / 360) * k; vh = t; vw = t * W / H; }; cam();
  const puffs = Array.from({ length: 11 }, (_, i) => { const c = cloud(i + 30, 8); c.scale.setScalar(1 + i % 4 * .6); c.position.set(-26 + i * 5.4, Y - 7 + (i * 5 % 13), -5 - (i * 7 % 16)); root.add(c); return c; });
  const beads = Array.from({ length: n }, (_, i) => { const b = bead('#8fd2ff'); b.scale.setScalar(.95); b.userData.wait = true; b.position.set(99, Y, 0); root.add(b); return b; });
  const row = el(`<ul class="count drops">${`<li>${icon('drop')}</li>`.repeat(n)}</ul>`);
  const lane = i => Y + [1.6, -2, .3, 2.6, -1.4][i % 5] * Math.min(1, vh / 6), next = () => { const i = beads.findIndex(b => b.userData.wait); if (i < 0) return; const b = beads[i]; b.userData.wait = false; b.position.set(vw + 2, lane(i), 0); };
  const show = () => guide([{ say: TX.fly.guide[0] }, { say: TX.fly.guide[1], how: 'drag', at: () => { const p = toScreen(plane); return [p, { x: p.x + W * .12, y: p.y - H * .2 }, { x: p.x + W * .06, y: p.y + H * .15 }]; } }, { say: TX.fly.guide[2] }]);
  const help = async () => { on = false; await show(); on = true; };
  (async () => { await tween(1500, k => { pos.x = -14 + 9.5 * k; aim.copy(pos); }, ease.out); await show(); helpButton(help); on = true; say(TX.turn); next(); })();
  async function take(b) {
    got++; idle = 0; row.children[got - 1].classList.add('on'); sfx.drip(got); const s = toScreen(b); burst(s.x, s.y, 7); b.visible = false; b.userData.done = true; const u = plane.userData.pilot.userData; u.s.happy = 1; wait(900).then(() => { u.s.happy = 0; }); const told = say(TX.count(got)); if (got < n) return wait(500).then(next);
    over = true; await told; sfx.yay(); await say(TX.fly.end); sfx.whoosh(); await tween(1300, k => { pos.x = aim.x + (vw + 5 - aim.x) * k * k; pos.y += k * .05; }, ease.line); finish();
  }
  const to = (x, y) => { const q = onPlane(x, y, P); if (q) aim.set(Math.max(-vw + 2.5, Math.min(vw * .45, q.x)), Math.max(Y - vh + 1.4, Math.min(Y + vh - 1.6, q.y)), 0); };
  return {
    hint() { const b = on && !over && beads.find(q => !q.userData.wait && !q.userData.done); return b ? { drag: [toScreen(plane), toScreen(new THREE.Vector3(Math.min(vw * .4, b.position.x), b.position.y, 0))] } : null; },
    resize: cam, down: (x, y) => { idle = 0; if (on && !over) to(x, y); }, move: (x, y) => { idle = 0; if (on && !over) to(x, y); },
    update(dt, t) {
      if (on && !over) { pos.x += (aim.x - pos.x) * Math.min(1, dt * 5); pos.y += (aim.y - pos.y) * Math.min(1, dt * 5); }
      const vy = (pos.y - last) / Math.max(dt, .001); last = pos.y; v += (Math.max(-1, Math.min(1, vy * .07)) - v) * Math.min(1, dt * 6); plane.position.set(pos.x, pos.y + .14 * Math.sin(t * 1.9), 0); plane.rotation.z = v * .5; plane.rotation.x = .06 * Math.sin(t * 1.3); plane.userData.prop.rotation.x += dt * 24; plane.userData.pilot.userData.tick(dt, t); plane.userData.pilot.userData.s.talk = false; sfx.engine(.26, 1 + Math.abs(v) * .25);
      for (const c of puffs) { c.position.x -= dt * (3.4 + c.position.z * .11); if (c.position.x < -30) c.position.x = 30; }
      for (const b of beads) if (!b.userData.wait && !b.userData.done) { b.position.x -= dt * (on ? 2.7 : 0); b.position.y += Math.sin(t * 2 + b.id) * dt * .3; b.rotation.y = t; if (b.position.distanceTo(plane.position) < 1.75 && on) take(b); else if (b.position.x < -vw - 1.5) { b.position.x = vw + 2; b.position.y = Math.max(Y - vh + 1.8, Math.min(Y + vh - 2.2, pos.y + (Math.random() - .5) * 3)); } }     // a missed one comes round again, closer
      if (on && !over && (idle += dt) > 12) { idle = 0; say(TX.fly.idle); }
    },
  };
});
