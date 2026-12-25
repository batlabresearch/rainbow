// One place with its big rainbow, seen from the same point every time, at the end of the day.
import { camera, fit, toScreen, pxPer, THREE, W, H } from './world.js';
import { sky } from './sky.js';
import { makeRainbow } from './rainbow.js';
import { PLACES, PATTERNS } from './data.js';
import { sfx } from './sfx.js';
export function view() { const wide = W > H, k = Math.max(40, fit(wide ? 36 : 32.5, 21)); camera.position.set(0, 4.2, k - 28); camera.lookAt(0, wide ? 6.4 : 7.5, -28); camera.updateMatrixWorld(); }
export function makeBow(p, s) { sky.show(PLACES[s][0]); sky.paint(); sky.focus(0, -4, 22); const b = makeRainbow({ R: 15.5, w: 5.8, pattern: PATTERNS[p][0] }); b.position.set(0, -.6, -28); return b; }
const V = new THREE.Vector3();
/** A finger on the rainbow: every new band rings and lights up. Gives the number of the band or -1. */
export function harp() { let last = -1; return { up() { last = -1; }, at(b, x, y) { const s = toScreen(V.copy(b.position)), k = pxPer(b.position), i = b.userData.band((x - s.x) / k, (s.y - y) / k, .35); if (i >= 0 && i !== last) { sfx.note(i, false, .9); b.userData.set('glow', i, 1.5); } const was = last; last = i; return i !== was ? i : -1; } }; }
