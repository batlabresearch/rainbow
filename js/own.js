// A rainbow of one's own: choose a paint, slide along a band, choose a pattern. It stays in the sky over Rainbow World.
import { THREE, define, tween, wait, ease, el, burst, toScreen, pxPer, look, W, H } from './world.js';
import { sky } from './sky.js';
import { makeRainbow, swatch } from './rainbow.js';
import { PIC } from './things.js';
import { say } from './voice.js';
import { sfx, ambient } from './sfx.js';
import { S, save } from './store.js';
import { BY, IDS, TX, PATTERNS, pick } from './data.js';
import { icon } from './icons.js';
import { guide, helpButton, mid } from './guide.js';
const R = 15.5, w = 9.9;

define('own', (_, { root, finish }) => {
  sky.show('meadow'); sky.focus(0, -4, 22); ambient('meadow', .45);
  const mine = S.own ? [...S.own.c] : Array(7).fill(null); let p = S.own?.p ?? 'plain', cur = pick(IDS), on = false, idle = 0, brush = null, ready = null, line = TX.own.guide[1], busy = 0, over = false;
  const bow = makeRainbow({ R, w, pattern: p, colors: mine.map(c => c ?? 'red') }), u = bow.userData; bow.position.set(0, -.6, -28); bow.material.depthTest = false; mine.forEach((c, i) => u.set('pale', i, c ? 0 : 1)); root.add(bow);
  const box = el(`<div class="paint"><div class="tiles" hidden>${PATTERNS.map(([k]) => `<button data-p="${k}" aria-label="${k}"><img src="${swatch(k)}" alt=""></button>`).join('')}</div><div class="colors">${IDS.map(c => `<button data-c="${c}" aria-label="${BY[c].en}" style="--c:${BY[c].hex}"><img src="${PIC[c]}" alt=""></button>`).join('')}</div></div>`), tiles = box.querySelector('.tiles');
  const mark = () => box.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.c === cur || b.dataset.p === p)));
  const cam = () => { const r = box.getBoundingClientRect(); look(0, R / 2 - .5, -28, R * 2 + (W > H ? 3 : 1.2), R + .6, .02, { l: W > H ? 60 : 0, r: W > H ? 60 : 0, t: H * (W > H ? .14 : .2), b: Math.max(H * .16, H - r.top) + H * .03 }); };
  box.onclick = e => { const b = e.target.closest('button'); if (!b || over) return; idle = 0; if (b.dataset.c) { cur = b.dataset.c; sfx.squish(); mark(); if (on) say(TX.name(cur)); } else { p = b.dataset.p; u.pattern(p); sfx.stamp(); u.all('glow', .7); mark(); } };

  /** Where the finger is: the band, and how far along it from the left (0 to 1). */
  const V = new THREE.Vector3(), spot = (x, y) => { const s = toScreen(V.copy(bow.position)), k = pxPer(bow.position), a = (x - s.x) / k, b = (s.y - y) / k; return { i: u.band(a, Math.max(-.2, b), .4), t: Math.max(0, Math.min(1, 1 - Math.atan2(Math.max(0, b), a) / Math.PI)) }; };
  const point = (i, t) => { const r = R - w * (i + .5) / 7, a = Math.PI * (1 - t); return toScreen(V.set(Math.cos(a) * r, Math.sin(a) * r, 0).add(bow.position)); };
  function wet(q, a, b) { q.a = Math.min(q.a, a); q.b = Math.max(q.b, b); u.u.wet.value[q.i].set(q.a - .001, q.b + .001); }
  /** The paint runs on to both ends of the band by itself. */
  async function fill(q) {
    busy++; const a = q.a, b = q.b, rest = 1 - (b - a); if (rest > .05) { sfx.brush(.7); await tween(260 + rest * 620, k => wet(q, a * (1 - k), b + (1 - b) * k), ease.out); }
    u.u.col.value[q.i].copy(u.u.next.value[q.i]); u.set('pale', q.i, 0); u.u.wet.value[q.i].set(0, 0); u.set('glow', q.i, 1); sfx.note(BY[q.c].i, false, .8); mine[q.i] = q.c; busy--; idle = 0; if (!ready && mine.every(Boolean)) whole();
  }
  async function whole() {
    const first = tiles.hidden; tiles.hidden = false; ready = el(`<button class="found side go" aria-label="Ready">${icon('check')}</button>`, end); cam(); mark(); if (!first) return; sfx.yay(); const s = point(0, .5); burst(s.x, s.y, 26); line = `${TX.own.pattern} ${TX.own.ready}`; if (on) say(line);
  }
  async function end() {
    if (over || busy || brush) return; over = true; on = false; S.own = { c: [...mine], p }; save(); help?.remove(); ready.classList.add('off'); box.classList.add('off'); sfx.yay(); for (let i = 0; i < 7; i++) wait(i * 110).then(() => { sfx.note(BY[mine[i]].i, false, .7); u.set('glow', i, 1.3); }); const s = point(0, .5); burst(s.x, s.y, 34); await say(TX.own.done); await say(TX.own.stay); finish();
  }
  const free = () => mine.findIndex(c => !c), hand = () => { const i = Math.max(0, free()); return [.12, .3, .5, .7, .88].map(t => point(i, t)); };
  const intro = () => guide([{ say: TX.own.guide[0] }, { say: TX.own.guide[1], how: 'drag', at: () => [mid(box.querySelector(`[data-c="${cur}"]`)), ...hand()] }, { say: TX.own.guide[2] }, ...(tiles.hidden ? [] : [{ say: TX.own.pattern, at: () => [mid(tiles.children[1]), mid(tiles.children[3])] }, { say: TX.own.ready, at: () => [mid(ready)] }])]);
  let help = null; mark(); if (mine.every(Boolean)) { tiles.hidden = false; whole(); } cam(); (async () => { await wait(450); await intro(); help = helpButton(async () => { if (!on) return; on = false; await intro(); on = !over; }); on = true; idle = 0; })();
  return {
    resize: cam,
    down(x, y) { if (!on || over) return; const { i, t } = spot(x, y); if (i < 0) return; idle = 0; brush = { i, a: t, b: t, c: cur }; u.u.next.value[i].set(BY[cur].hex); wet(brush, t - .02, t + .02); sfx.brushing(x, y); },
    move(x, y) { if (!brush) return; const { t } = spot(x, y); sfx.brushing(x, y); idle = 0; wet(brush, Math.max(0, t - .02), Math.min(1, t + .02)); if (brush.b - brush.a > .93) { fill(brush); brush = null; } },
    up() { if (brush) { fill(brush); brush = null; } },
    hint() { if (!on || over || busy) return null; const i = free(); return i < 0 ? null : { drag: [point(i, .1), point(i, .3)] }; },
    update(dt, t) { u.tick(dt, t); if (on && !brush && (idle += dt) > 16) { idle = 0; say(line); } },
  };
});
