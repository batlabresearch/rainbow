// The big rainbow: seven bands that can grow, glow and fade one by one, with a pattern for every day.
import { THREE } from './shapes.js';
import { COLORS, PATTERNS } from './data.js';
const S = 128, tiles = {};
const heart = (x, a, b, r) => { x.beginPath(); x.moveTo(a, b + r * .9); x.bezierCurveTo(a - r * 1.5, b - r * .1, a - r * .8, b - r * 1.1, a, b - r * .35); x.bezierCurveTo(a + r * .8, b - r * 1.1, a + r * 1.5, b - r * .1, a, b + r * .9); x.fill(); };
const star = (x, a, b, r) => { x.beginPath(); for (let i = 0; i < 10; i++) { const q = i * .6283 - 1.5708, k = i % 2 ? r * .45 : r; x.lineTo(a + Math.cos(q) * k, b + Math.sin(q) * k); } x.closePath(); x.lineJoin = 'round'; x.fill(); };
const DRAW = {
  plain() { }, stars(x) { star(x, 32, 64, 27); star(x, 96, 64, 17); }, dots(x) { for (const [a, r] of [[32, 22], [96, 13]]) { x.beginPath(); x.arc(a, 64, r, 0, 7); x.fill(); } }, hearts(x) { heart(x, 32, 60, 24); heart(x, 96, 62, 15); },
  candy(x) { for (let i = -1; i < 5; i++) { x.beginPath(); x.moveTo(i * 42.67, 128); x.lineTo(i * 42.67 + 21, 128); x.lineTo(i * 42.67 + 63, 0); x.lineTo(i * 42.67 + 42, 0); x.fill(); } },
  waves(x) { x.lineWidth = 15; x.lineCap = 'round'; x.beginPath(); for (let i = -8; i <= 136; i += 4) x.lineTo(i, 64 + 24 * Math.sin(i / 64 * 6.2832)); x.stroke(); },
  flowers(x) { for (const [a, r] of [[32, 13], [96, 8]]) { for (let i = 0; i < 5; i++) { x.beginPath(); x.arc(a + Math.cos(i * 1.2566) * r * 1.15, 64 + Math.sin(i * 1.2566) * r * 1.15, r * .82, 0, 7); x.fill(); } x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.arc(a, 64, r * .62, 0, 7); x.fill(); x.globalCompositeOperation = 'source-over'; } },
  glitter(x) { for (let i = 0; i < 26; i++) { const a = (i * 47.3) % 128, b = 12 + (i * 71.7) % 104, r = 2.5 + (i * 3.7) % 6; x.save(); x.translate(a, b); x.beginPath(); x.moveTo(0, -r * 2); x.quadraticCurveTo(0, 0, r * 2, 0); x.quadraticCurveTo(0, 0, 0, r * 2); x.quadraticCurveTo(0, 0, -r * 2, 0); x.quadraticCurveTo(0, 0, 0, -r * 2); x.fill(); x.restore(); } },
  checks(x) { for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) if ((i + j) % 2) x.fillRect(i * 64, j * 64, 64, 64); },
};
function tile(k) { if (tiles[k]) return tiles[k]; const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'); x.fillStyle = x.strokeStyle = '#fff'; DRAW[k](x); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.userData.keep = true; return tiles[k] = t; }

/** A small picture of a pattern, for a button. */
const pics = {}; export function swatch(k) { return pics[k] ??= (() => { const c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 96); g.addColorStop(0, '#ff9a3c'); g.addColorStop(1, '#f2637e'); x.fillStyle = g; x.fillRect(0, 0, 96, 96); x.globalAlpha = .92; if (k !== 'plain') x.drawImage(tile(k).image, 0, 0, 96, 96); return c.toDataURL(); })(); }
const strength = k => k === 'plain' ? 0 : k === 'candy' || k === 'checks' ? .3 : .55;
/** colors: seven ids from the outside, if it is not the rainbow of nature. R = outer radius, w = width of all seven bands. The arc stands on y = 0 and looks at the camera. */
export function makeRainbow({ R = 10, w = 3.4, pattern = 'plain', soft = 1, colors = null } = {}) {
  const N = 120, v = [], uv = [], ix = []; for (let i = 0; i <= N; i++) { const a = Math.PI * (1 - i / N); for (const k of [0, 1]) { const r = R - w * k; v.push(Math.cos(a) * r, Math.sin(a) * r, 0); uv.push(i / N, k); } if (i < N) { const q = i * 2; ix.push(q, q + 1, q + 2, q + 2, q + 1, q + 3); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
  const n = Math.round(Math.PI * (R - w / 2) / (w / 7) / 1), un = { col: { value: (colors ? colors.map(k => COLORS.find(c => c.id === k)) : COLORS).map(c => new THREE.Color(c.hex)) }, next: { value: COLORS.map(() => new THREE.Color()) }, wet: { value: COLORS.map(() => new THREE.Vector2()) }, grow: { value: new Float32Array(7).fill(1) }, glow: { value: new Float32Array(7) }, pale: { value: new Float32Array(7) }, fade: { value: 1 }, time: { value: 0 }, map: { value: tile(pattern) }, len: { value: n }, amount: { value: strength(pattern) }, soft: { value: soft }, foot: { value: .035 } };
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, fog: false, uniforms: un, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec2 u; uniform vec3 col[7], next[7]; uniform vec2 wet[7]; uniform float grow[7], glow[7], pale[7], fade, time, len, amount, soft, foot; uniform sampler2D map;
    void main(){ float b = clamp(u.y * 7., 0., 6.999); int i = int(b); float f = fract(b), G = 0., W = 0., L = 0.; vec3 c = vec3(0.), nx = vec3(0.);
      for (int k = 0; k < 7; k++) if (k == i) { c = col[k]; G = grow[k]; W = glow[k]; L = pale[k]; } if (f > .5) { for (int k = 1; k < 7; k++) if (k - 1 == i) nx = col[k]; if (i < 6) c = mix(c, nx, smoothstep(.86, 1.14, f) * soft); } else if (i > 0) { for (int k = 0; k < 6; k++) if (k + 1 == i) nx = col[k]; c = mix(c, nx, smoothstep(.14, -.14, f) * soft); }
      if (u.x > wet[i].x && u.x < wet[i].y) { c = next[i]; L = 0.; }          // fresh paint
      c = mix(c, vec3(.78, .83, .88), L); float t = texture2D(map, vec2(u.x * len, f)).a * amount * (1. - L); c = mix(c, min(vec3(1.), c * .55 + .62), t);
      float sheen = .5 + .5 * sin((u.x * 5. - time * .22) * 6.2832); c += (.05 + .07 * sheen * sheen) * (1. - L); c += W * (.28 + .16 * sin(time * 14.));
      float e = smoothstep(0., .012, u.y) * smoothstep(1., .988, u.y); float a = step(u.x, G) * mix(.94, .42, L) * fade * e * smoothstep(0., foot, u.x) * smoothstep(1., 1. - foot, u.x); float tip = smoothstep(.03, 0., G - u.x) * step(.001, G) * step(G, .999); c += tip * .7;
      gl_FragColor = vec4(c, a);\n#include <colorspace_fragment>
    }` }));
  m.renderOrder = 2; const u = m.userData; Object.assign(u, { R, w, u: un, set(k, i, x) { un[k].value[i] = x; }, all(k, x) { un[k].value.fill(x); }, pattern(k) { un.map.value = tile(k); un.amount.value = strength(k); }, tick(dt, t) { un.time.value = t; for (let i = 0; i < 7; i++) un.glow.value[i] *= Math.exp(-dt * 2.4); },
    /** Which band is at this place (in the rainbow's own units), or -1. */
    band(x, y, slack = 0) { const r = Math.hypot(x, y), k = (R - r) / w * 7; return y < -.3 || k < -slack || k > 7 + slack ? -1 : Math.max(0, Math.min(6, Math.floor(k))); } });
  return m;
}
export const patternName = q => PATTERNS[q][0];
