// The end of the day: rain in front of us, the sun behind us, and the rainbow to touch. Then it fades, always in the same calm way.
import { THREE, define, camera, tween, wait, ease, el, burst, toScreen, onPlane, W, H } from './world.js';
import { sky, cloud } from './sky.js';
import { view, makeBow, harp } from './bow.js';
import { ball, cone, melt, gloss } from './shapes.js';
import { say } from './voice.js';
import { sfx, ambient } from './sfx.js';
import { TX, PLACES, PATTERNS } from './data.js';
import { guide } from './guide.js';
export function makeSun() { const l = [[ball(1.4), '#ffd23c', [0, 0, 0, 1]]]; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; l.push([cone(.2, .55, 10), i % 2 ? '#ffb01f' : '#ff9d1f', [Math.cos(a) * 1.42, Math.sin(a) * 1.42, 0, 1, 1, .6, 0, 0, a - 1.5708]]); } for (const s of [-1, 1]) l.push([ball(.7), '#4a2b10', [s * .3, .16, .94, .075, .11, .05]], [ball(.7), '#ff9d5c', [s * .55, -.12, .82, .13, .08, .04]]); const m = new THREE.Mesh(melt(l), gloss({ vertexColors: true, emissive: '#ffb300', emissiveIntensity: .35 })); return m; }
define('raise', ({ p = 0, s = 0 }, { root, finish }) => {
  sky.gray = 1; const bow = makeBow(p, s), F = bow.userData; F.all('grow', 0); bow.visible = false; root.add(bow); view(); ambient('rain', .12);
  const puff = cloud(3, 10, new THREE.MeshStandardMaterial({ color: '#8f9bb4', roughness: 1, emissive: '#8f9bb4', emissiveIntensity: .3 })), sun = makeSun(), P = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), at = new THREE.Vector3(); puff.scale.setScalar(1.5); sun.scale.setScalar(1.25); sun.visible = false; root.add(puff, sun);
  const here = (o, fx, fy) => { const q = onPlane(W * fx, H * fy, P); o.position.copy(q); }, target = el('<i class="ringat"></i>'), place = (fx, fy) => { target.style.left = fx * 100 + '%'; target.style.top = fy * 100 + '%'; };
  let mode = 'wait', held = false, touches = 0, first = 0, idle = 0, low = .8; const hand = harp(); target.hidden = true;
  const size = () => W > H ? 1 : .62, aim = () => { P.constant = 12 - camera.position.z; puff.scale.setScalar(1.5 * size()); }; aim(); here(puff, -.2, .5);
  const near = (o, x, y) => { const q = toScreen(o); return Math.hypot(q.x - x, q.y - y) < Math.max(110, H * .2); };
  (async () => {
    await tween(1100, k => here(puff, -.2 + .4 * k, .62), ease.out); await guide([{ say: TX.raise.all }, { say: TX.raise.need }, { say: TX.raise.cloud, how: 'drag', at: () => [toScreen(puff), { x: W * .5, y: H * .3 }] }]); place(.5, .3); target.hidden = false; mode = 'cloud';
  })();
  async function rained() {
    mode = 'wait'; target.hidden = true; sfx.squish(); const a = puff.position.clone(), b = new THREE.Vector3(0, 13.5, -40); await tween(1100, k => { puff.position.lerpVectors(a, b, k); const q = 1.5 * size() * (1 - k); puff.scale.set(q + 8.5 * k, q + 4.1 * k, q + 4.5 * k); }); sky.rain(0, .5, -42, 46, 15, 8); ambient('rain', .5); tween(900, k => { sky.wet = k; }); await wait(1200);
    here(sun, .5, 1.25); sun.visible = true; sfx.ding(); await tween(800, k => here(sun, .5, 1.25 - (1.25 - low) * k), ease.back); await guide([{ say: TX.raise.sun, how: 'drag', at: () => [toScreen(sun), { x: W * .5, y: H * .16 }] }]); mode = 'sun';
  }
  async function shine() {
    mode = 'wait'; sfx.whoosh(); const a = sun.position.clone(), g = sky.gray; await tween(1000, k => { sun.position.set(a.x * (1 - k), a.y + 9 * k, a.z + 5 * k); sky.gray = g * (1 - k); sky.paint(); }); sun.visible = false; ambient('meadow', .4); sfx.shimmer(); bow.visible = true; tween(5000, k => { sky.wet = 1 - .75 * k; });
    for (let i = 0; i < 7; i++) { tween(1500, k => F.set('grow', i, k), ease.out); wait(500).then(() => sfx.note(i, false, .7)); await wait(330); } await wait(1300); for (let i = 0; i < 7; i++) F.set('grow', i, 1.01);
    await say(`${TX.raise.wow} ${TX.raise.why}`); mode = 'touch'; await guide([{ say: TX.raise.touch, how: 'rub', at: () => { const c = toScreen(at.set(0, 14.6, -28)), d = toScreen(at.set(0, 9.6, -28)); return [c, d, { x: c.x + W * .06, y: c.y + 6 }, { x: d.x + W * .05, y: d.y }]; } }]); first = 1;
  }
  async function calm() {
    mode = 'free'; burst(W / 2, H * .4, 30); sfx.yay(); await say(TX.raise.touched); await wait(2600); await say(`${TX.raise.today} ${PLACES[s][1]} ${PATTERNS[p][1]}`); await wait(2600);
    const told = say(TX.raise.bye); tween(9000, k => { sky.wet = .25 * (1 - k); }, ease.line); for (let i = 0; i < 7; i++) { sfx.note(6 - i, false, .45); tween(3600, k => F.set('pale', i, 0)); await wait(900); } await tween(5200, k => { F.u.fade.value = 1 - k; }, ease.line); await told; await wait(700); finish();
  }
  const hit = (x, y) => { if (hand.at(bow, x, y) >= 0) { touches++; idle = 0; } };
  return {
    hint() { return mode === 'cloud' ? { drag: [toScreen(puff), { x: W * .5, y: H * .3 }] } : mode === 'sun' ? { drag: [toScreen(sun), { x: W * .5, y: H * .15 }] } : mode === 'touch' && first ? { drag: [toScreen(at.set(0, 15.2, -28)), toScreen(at.set(0, 9, -28))] } : null; },
    resize() { view(); if (mode === 'cloud') { aim(); here(puff, .2, .62); } else P.constant = 12 - camera.position.z; if (mode === 'sun') here(sun, .5, low); },
    down(x, y) { if (mode === 'cloud' && near(puff, x, y) || mode === 'sun' && near(sun, x, y)) { held = true; idle = 0; sfx.squish(); } else if (mode === 'touch' || mode === 'free') hit(x, y); },
    move(x, y) { if (held) { const o = mode === 'cloud' ? puff : sun; here(o, x / W, y / H); if (mode === 'sun') { sky.gray = Math.max(.25, Math.min(1, (y / H - .1) / .7)); sky.paint(); if (y < H * .27) { held = false; shine(); } } else if (Math.hypot(x - W * .5, y - H * .3) < H * .13) { held = false; rained(); } } else if (mode === 'touch' || mode === 'free') hit(x, y); },
    up(x, y) { hand.up(); if (!held) return; held = false; if (mode === 'cloud' && y < H * .52) return rained(); if (mode === 'sun') { if (y < H * .5) return shine(); const g = sky.gray, f = toScreen(sun); tween(500, k => { here(sun, f.x / W + (.5 - f.x / W) * k, f.y / H + (low - f.y / H) * k); sky.gray = g + (1 - g) * k; sky.paint(); }); } },
    update(dt, t) {
      F.tick(dt, t); idle += dt; sun.rotation.z = Math.sin(t * .8) * .12; if (!held && mode === 'cloud') puff.position.y += Math.sin(t * 2) * dt * .3; if (!held && mode === 'sun') sun.scale.setScalar((1.25 + .05 * Math.sin(t * 4)) * size()); target.style.scale = 1 + .08 * Math.sin(t * 4);
      if (idle > 14 && !held) { if (mode === 'cloud') { idle = 0; say(TX.raise.cloud); } if (mode === 'sun') { idle = 0; say(TX.raise.sun); } }
      if (mode === 'touch' && first) { first += dt; if (touches >= 16 && first > 6 || first > 32) calm(); }
    },
  };
});
