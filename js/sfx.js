// Sound effects. Sounds of things that move are clips in sound/fx.mp3 (made by tools/fx.py); the little tunes are played live.
import { S } from './store.js';
import { speaker, keepSound } from './hub.js';
let ac, mix, out, fx; const clips = {}, loops = {};
export const ctx = () => ac;
export function unlock() {
  try {
    ac ??= speaker();
    if (!mix) { const c = ac.createDynamicsCompressor(); c.threshold.value = -9; c.ratio.value = 6; c.attack.value = .004; c.connect(ac.destination); mix = ac.createGain(); mix.connect(c); buses(); }
    if (ac.state !== 'running') ac.resume();
  } catch { /* the app works without sound */ }
}
keepSound(ctx, unlock);
function buses() { out = ac.createGain(); out.gain.value = .32; out.connect(mix); fx = ac.createGain(); fx.gain.value = .9; fx.connect(mix); }
document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : ac.resume(); });

/** Loads the clips before the first touch, so every sound starts at once. */
export async function loadSound(o = {}) {
  try {
    const [i, r] = await Promise.all([fetch('sound/fx.json', o), fetch('sound/fx.mp3', o)]); if (!i.ok || !r.ok) return false;
    const idx = await i.json(), all = await r.arrayBuffer(), dec = new OfflineAudioContext(1, 1, 44100);
    await Promise.all(Object.entries(idx).map(async ([n, [at, len, loop]]) => { clips[n] = { b: await dec.decodeAudioData(all.slice(at, at + len)), loop }; })); return true;
  } catch { return o.cache ? false : loadSound({ cache: 'reload' }); }
}
/** While somebody talks, everything else steps back. */
export function duck(on) { if (!mix) return; const t = ac.currentTime, g = mix.gain; g.cancelScheduledValues(t); g.setTargetAtTime(on ? .38 : 1, on ? t : t + .3, on ? .04 : .2); }

function play(n, v = 1, rate = 1, at = 0) {
  if (!ac || !S.sound || !clips[n]) return; window.__fx?.push(n);
  const s = ac.createBufferSource(), g = ac.createGain(); s.fx = true; s.buffer = clips[n].b; s.playbackRate.value = rate * (.96 + Math.random() * .08); g.gain.value = v; s.connect(g).connect(fx); s.start(ac.currentTime + at);
}
/** A rubbing sound that follows the hand: louder and brighter when it moves fast, silent soon after it stops. */
function rubbing(n, v, rate) {
  const c = clips[n]; if (!ac || !S.sound || !c) return; let q = loops[n]; const t = ac.currentTime;
  if (!q) {
    window.__fx?.push(n); const s = ac.createBufferSource(), g = ac.createGain(); s.fx = true; s.buffer = c.b; s.loop = true; s.loopStart = .12; s.loopEnd = .12 + c.loop; g.gain.value = 0; s.connect(g).connect(fx); s.start(t, .12 + Math.random() * c.loop); q = loops[n] = { s, g };
  }
  const k = q.g.gain; k.cancelScheduledValues(t); k.setTargetAtTime(v, t, .025); k.setTargetAtTime(0, t + .1, .06); q.s.playbackRate.setTargetAtTime(rate, t, .06);
}
let px = 0, py = 0, pt = 0, sp = 0;
/** How fast the finger moves, 0 to 1. */
function speed(x, y) { const n = performance.now(), dt = n - pt; if (dt > 120) sp = .25; else if (dt > 3) sp += (Math.min(1, Math.hypot(x - px, y - py) / dt / 1.5) - sp) * .35; else return sp; px = x; py = y; pt = n; return sp; }

function tone(f, at = 0, len = .2, o = {}) {
  if (!ac || !S.sound) return;
  const t = ac.currentTime + at, w = ac.createOscillator(), g = ac.createGain();
  w.type = o.type ?? 'sine'; w.frequency.setValueAtTime(f, t);
  if (o.to) w.frequency.exponentialRampToValueAtTime(o.to, t + len);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(o.v ?? .5, t + .008); g.gain.exponentialRampToValueAtTime(.001, t + len);
  w.connect(g).connect(out); w.start(t); w.stop(t + len + .02);
}
const wood = (f, at, v = .5) => { tone(f, at, .5, { v }); tone(f * 3.93, at, .13, { v: v * .3 }); tone(f * 9.2, at, .04, { v: v * .14 }); };      // a marimba bar
const tine = (f, at, v) => { tone(f, at, 1.5, { v }); tone(f * 2, at, .8, { v: v * .22 }); tone(f * 6.27, at, .16, { v: v * .2 }); };              // a music box
const C = [523.25, 587.33, 659.26, 698.46, 783.99, 880, 987.77, 1046.5];        // do re mi fa sol la ti do: red to purple, and red again
const any = (n, k) => n + (1 + Math.random() * k | 0);
export const sfx = {
  // tunes and buttons
  tap: () => play('tap'),
  soft: () => tone(300, 0, .22, { to: 240, type: 'triangle', v: .3 }),          // "not this one", never a buzzer
  ding: (at = 0) => { tone(988, at, .7); tone(1319, at + .08, .9); tone(2637, at + .08, .3, { v: .12 }); },
  yay: (at = 0) => [0, 2, 4, 7].forEach((n, i) => wood(C[n], at + i * .11)),
  /** The note of a color. bar = a wooden bar, else a little bell. */
  note: (i, bar = true, v = .55) => bar ? wood(C[i], 0, v) : tine(C[i], 0, v * .6),
  boing: () => play('rubber'),
  bloop: (i = 0) => play('bloop', .8, 1 + i * .07),
  whoosh: () => play('fly', .8),
  hop: (v = .35) => play('hop', v),
  drip: (i = 0, v = .8) => play(any('drip', 3), v, 1 + i * .07),
  // paint
  splash: (v = .8) => play('splash', v),
  pour: () => play('pour'),
  stir: (x, y) => { const v = Math.sqrt(speed(x, y)); rubbing('stir', .3 + .8 * v, .8 + .4 * v); },
  // building, train, bubbles
  lift: () => play('lift', .6), snap: () => play('snap', .9), put: () => play('putdown', .8), wobble: () => play('wobbling', .7),
  whistle: () => play('whistle', .8), chug: (v = .8, rate = 1) => play('chug', v, rate), seat: () => play('thud', .6),
  pop: (rate = 1) => play(any('pop', 3), .9, rate), bigpop: () => { play('pop1', 1, .55); play('splash', .5, 1.3); },
  // fireworks: a rocket climbs; a soft thump far away, and the sparks crackle
  rocket: (v = .6) => play('rocket', v), boom: (v = 1) => play(any('boom', 3), v),
  /** Wooden cubes: one is put on another, or the board turns. In the tunnel the train sounds far away. */
  block: (v = .8, rate = 1) => play(any('clack', 3), v, rate), turn: () => play('turnround', .9), tunnel: (v = .8) => rubbing('tunnel', v, 1),
  // beads on a wire: one slides, one knocks on the next
  slide: (v = .6) => play('beadslide', v), bead: (v = .7, rate = 1) => play(any('bead', 3), v, rate),
  // hide and seek: a leaf unfolds, a cloud comes down softly, two clouds glide past each other
  grow: (v = .5) => play('leaf', v), puff: (v = .7) => play('puff', v), glide: (v = .8) => play('glide', v),
  // painting: a wet brush, and a pattern pressed on like a stamp
  brush: (v = .7) => play('brushon', v), brushing: (x, y) => { const v = Math.sqrt(speed(x, y)); rubbing('brush', .25 + .7 * v, .85 + .35 * v); }, stamp: () => play('stamp', .8),
  // the plane, the cloud and the sun, the glass prism
  engine: (v = .4, rate = 1) => rubbing('plane', v, rate), squish: () => play('squish', .7), shimmer: () => play('shimmer', .8),
  crystal: (v = .8) => play('crystal', v), glass: (x, y, big) => { const v = speed(x, y); rubbing('glass', .15 + .7 * v, .84 + .34 * big); },
  sleep: () => { // Twinkle, Twinkle, Little Star, like a music box
    const n = [0, 0, 4, 4, 5, 5, 4, -1, 3, 3, 2, 2, 1, 1, 0, -1, 4, 4, 3, 3, 2, 2, 1, -1, 4, 4, 3, 3, 2, 2, 1, -1, 0, 0, 4, 4, 5, 5, 4, -1, 3, 3, 2, 2, 1, 1, 0];
    n.forEach((k, i) => { if (k >= 0) tine(C[k], i * .46, .16); });
  },
};
/** The land itself: rain, or wind and birds, or the night, very quiet. */
let air = null; export function ambient(n, v = .5) {
  if (!ac || !clips[n] || !S.sound) { if (air) { air.g.gain.setTargetAtTime(0, ac.currentTime, .4); air.s.stop(ac.currentTime + 2); air = null; } return; }
  if (air?.n === n) return; const old = air, s = ac.createBufferSource(), g = ac.createGain(), t = ac.currentTime; s.buffer = clips[n].b; s.loop = true; s.loopStart = .12; s.loopEnd = .12 + clips[n].loop; g.gain.value = 0; s.connect(g).connect(mix); s.start(t, .12); g.gain.setTargetAtTime(v, t, 1.2); air = { n, s, g };
  if (old) { old.g.gain.setTargetAtTime(0, t, .7); old.s.stop(t + 4); }
}
/** Fades everything out when a scene closes. */
export function stopAll() {
  if (!mix) return; const old = [out, fx], q = Object.values(loops); for (const n in loops) delete loops[n];
  old.forEach(o => o.gain.setTargetAtTime(0, ac.currentTime, .05)); buses(); setTimeout(() => { old.forEach(o => o.disconnect()); q.forEach(l => l.s.stop()); }, 400);
}
