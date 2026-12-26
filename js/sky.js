// Rainbow World: the sky, the clouds, the rain, and eight places. A place is built the first time it is shown.
import { THREE, veil, dull, melt, ball, tube, cone, box, pill, bend, rnd, at } from './shapes.js';
const col = h => new THREE.Color(h), smooth = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
// top, middle and edge of the sky | light: color, strength, direction | light of the sky and the ground | two colors of the ground | haze
const P = {
  meadow: { sky: ['#2f8fe6', '#8fd0f7', '#e2f5f4'], sun: ['#fff3d6', 3.1, [-.55, .8, .62]], air: ['#cfe9ff', '#86b36a', 1.5], land: ['#58a945', '#7cc255'], haze: '#cdeaf2' },
  sea: { sky: ['#1b84d8', '#76c8f2', '#def6f4'], sun: ['#fff6df', 3.2, [-.5, .85, .6]], air: ['#d4efff', '#5aa9b8', 1.55], land: ['#f0dba0', '#f7e8bd'], haze: '#c6ecf4' },
  snow: { sky: ['#5f9fdc', '#b6d9f2', '#f4fbff'], sun: ['#fff4e4', 2.7, [-.6, .7, .6]], air: ['#dcecff', '#b9cbe6', 1.6], land: ['#e6f0fb', '#ffffff'], haze: '#e4f1fb' },
  autumn: { sky: ['#4a94d8', '#a9d6ee', '#fdf0d8'], sun: ['#ffe9bd', 3.1, [-.6, .72, .62]], air: ['#d9e8f4', '#b98d4e', 1.45], land: ['#c9a34a', '#dcbf62'], haze: '#efe6cf' },
  desert: { sky: ['#2f86d0', '#9fd2ec', '#fdeccb'], sun: ['#fff0c8', 3.4, [-.5, .85, .6]], air: ['#e2eefa', '#d19a56', 1.5], land: ['#e7b565', '#f3cd86'], haze: '#f7e2bd' },
  sunset: { sky: ['#4a4c9e', '#ef8f7d', '#ffd98f'], sun: ['#ffc58a', 2.9, [-.7, .5, .6]], air: ['#f0b6b4', '#8f7a68', 1.4], land: ['#6d9a4c', '#a4ac5a'], haze: '#f8bd93' },
  town: { sky: ['#3a92e0', '#9bd3f5', '#ecf7f0'], sun: ['#fff2d4', 3.1, [-.55, .8, .62]], air: ['#d3eaff', '#8fb274', 1.5], land: ['#62b04c', '#88c85f'], haze: '#d6edf1' },
  night: { sky: ['#101a4a', '#2c3f86', '#6a7fb8'], sun: ['#bcd0ff', 1.9, [-.5, .75, .65]], air: ['#6d86d0', '#2d4a4e', 1.3], land: ['#2c6350', '#3b7a5a'], haze: '#4a5f9c' },
};
const GRAYSKY = ['#8e9bab', '#b4bec9', '#d3d9de'].map(col);
const U = { top: { value: col('#fff') }, mid: { value: col('#fff') }, low: { value: col('#fff') }, sun: { value: new THREE.Vector3(0, 1, 0) }, glow: { value: 0 }, stars: { value: 0 }, time: { value: 0 } };
const dome = new THREE.Mesh(new THREE.SphereGeometry(420, 40, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: U,
  vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `varying vec3 d; uniform vec3 top, mid, low, sun; uniform float glow, stars, time;
  float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
  void main(){ vec3 n = normalize(d); float y = max(n.y, 0.); vec3 c = mix(low, mid, smoothstep(0., .17, y)); c = mix(c, top, smoothstep(.1, .72, y)); float s = max(dot(n, sun), 0.); c += glow * (pow(s, 6.) * .16 + pow(s, 60.) * .3) * vec3(1., .93, .75);
  if (stars > 0.) { vec2 g = vec2(atan(n.x, -n.z) * 26., n.y * 34.), f = floor(g); float r = h(f); vec2 o = fract(g) - .5 - (vec2(h(f + 7.), h(f + 3.)) - .5) * .7; float k = smoothstep(.11 * r, 0., length(o)) * step(.62, r); c += stars * k * (.65 + .35 * sin(time * (1. + r * 2.) + r * 60.)) * smoothstep(.06, .3, y); }
  gl_FragColor = vec4(c, 1.); #include <colorspace_fragment>
  }`.replace('gl_FragColor = vec4(c, 1.); #include', 'gl_FragColor = vec4(c, 1.);\n#include') }));
dome.renderOrder = -10; dome.frustumCulled = false;

/* ---------- the ground ---------- */
const wave = (x, z, s) => Math.sin(x * .11 + s) * Math.cos(z * .09 + s * 2) + .5 * Math.sin(x * .23 + z * .17 + s);
/** Flat where the games are, soft hills around it, and higher hills at the back. */
export function ground(x, z, kind = 'meadow') {
  const r = Math.hypot(x, z * 1.15); if (kind === 'sea') return z > 3 ? .02 * wave(x * 2, z * 2, 1) + (z - 3) * .012 : -.012 * (3 - z) * 3 - .1;
  return smooth(13, 44, r) * (2.3 + 1.7 * wave(x, z, 2)) + smooth(34, 100, -z + Math.abs(x) * .25) * (9 + 5 * wave(x * .7, z * .4, 5)) * (kind === 'desert' ? .55 : 1);
}
function terrain(kind) {
  const [a, b] = P[kind].land.map(col), g = new THREE.PlaneGeometry(260, 210, 110, 90); g.rotateX(-Math.PI / 2); g.translate(0, 0, -50); const p = g.attributes.position, c = [], q = new THREE.Color(), wet = col('#d8bd7c');
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = ground(x, z, kind); p.setY(i, y); q.lerpColors(a, b, Math.max(0, Math.min(1, .5 + .3 * wave(x * 1.7, z * 1.7, 9) + .22 * Math.sin(x * 1.9 + Math.sin(z * 2.3) * 1.7)))); if (kind === 'sea' && y < 0) q.lerp(wet, .7); c.push(q.r, q.g, q.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, dull(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, envMapIntensity: .25 }))); m.receiveShadow = true; return m;
}
/** Many copies of one small model. spots: [x, z, size, turn, tint] */
function many(parts, spots, kind, o = {}) {
  const g = Array.isArray(parts) ? melt(parts) : parts, m = new THREE.InstancedMesh(g, dull(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, envMapIntensity: .35, side: o.two ? THREE.DoubleSide : THREE.FrontSide })), spots.length), q = new THREE.Color();
  spots.forEach(([x, z, s, a = 0, t], i) => { m.setMatrixAt(i, at(x, ground(x, z, kind) + (o.y ?? 0), z, s, s * (o.tall ?? 1), s, 0, a, 0)); m.setColorAt(i, q.set(t ?? '#ffffff')); }); m.castShadow = !!o.shade; m.receiveShadow = true; m.frustumCulled = false; return m;
}
/** Random spots around the middle that keep the stage free. */
function spread(n, R, { x = 30, z0 = -34, z1 = 9, keep = 9, s = [.8, 1.2], tint } = {}) { const l = []; let k = 0; while (l.length < n && k++ < n * 30) { const a = (R() * 2 - 1) * x, b = z0 + R() * (z1 - z0); if (Math.hypot(a, b * 1.3) < keep) continue; l.push([a, b, s[0] + R() * (s[1] - s[0]), R() * 6.3, tint && tint[R() * tint.length | 0]]); } return l; }
const petal = () => { const l = [[ball(.5), '#ffd23c', [0, .42, 0, .1, .07, .1]], [tube(.018, .024, .42, 5), '#4f9a3d', [0, .2, 0]]]; for (let i = 0; i < 5; i++) { const a = i * 1.2566; l.push([ball(.5), '#ffffff', [Math.cos(a) * .13, .41, Math.sin(a) * .13, .105, .035, .07, 0, -a, .15]]); } return l; };
const blades = () => { const g = new THREE.BufferGeometry(), v = [], n = [], c = [], R = rnd(5), lo = col('#5aa83f'), hi = col('#a5dd68'); for (let i = 0; i < 9; i++) { const a = R() * 6.3, r = R() * .16, x = Math.cos(a) * r, z = Math.sin(a) * r, h = .22 + R() * .2, w = .028, b = R() * 6.3, dx = Math.cos(b) * w, dz = Math.sin(b) * w, tx = x + (R() - .5) * .2, tz = z + (R() - .5) * .2; v.push(x - dx, 0, z - dz, x + dx, 0, z + dz, tx, h, tz); for (let k = 0; k < 3; k++) { n.push(0, 1, .25); const q = k < 2 ? lo : hi; c.push(q.r, q.g, q.b); } } g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g; };
const tree = (a, b) => [[tube(.13, .2, 1.3, 8), '#8a5f3c', [0, .6, 0]], [ball(.8), a, [0, 1.95, 0, .95, .85, .95]], [ball(.8), b, [.52, 1.6, .2, .62, .56, .62]], [ball(.8), a, [-.55, 1.62, .1, .6, .55, .6]], [ball(.8), b, [.05, 2.5, -.05, .6, .55, .6]]];
const pine = (a, top) => [[tube(.12, .16, .6, 7), '#7a5a43', [0, .3, 0]], [cone(.95, 1.2, 12), a, [0, 1.05, 0]], [cone(.75, 1.1, 12), a, [0, 1.75, 0]], [cone(.52, 1, 12), top, [0, 2.4, 0]]];
const FLOWERS = ['#ff6f91', '#ffffff', '#ffd23c', '#b388ff', '#ff9a4a', '#7cc4ff'];
const BUILD = {
  meadow(g, k, R) { g.add(many(blades(), spread(1500, R, { x: 26, z0: -26, z1: 13, keep: 5.2, s: [.8, 1.7] }), k, { two: true }), many(petal(), spread(230, R, { x: 24, z0: -22, z1: 11, keep: 6.4, s: [.8, 1.5], tint: FLOWERS }), k), many(tree('#58ad48', '#7cc75a'), spread(26, R, { x: 46, z0: -52, z1: -9, keep: 19, s: [1.3, 2.3] }), k, { shade: true })); },
  sea(g, k, R) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(420, 260, 1, 1).rotateX(-Math.PI / 2).translate(0, -.09, -129.4), new THREE.ShaderMaterial({ uniforms: { time: U.time, uGray: veil, far: { value: col('#8fdcec') }, near: { value: col('#22a7cf') } }, vertexShader: 'varying vec3 w; void main(){ vec4 p = modelMatrix * vec4(position, 1.); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
      fragmentShader: 'varying vec3 w; uniform float time, uGray; uniform vec3 far, near; void main(){ float d = clamp(-w.z / 120., 0., 1.); float k = sin(w.x * .5 + sin(w.z * .8 + time * .6) * 1.6 + time * .5) * sin(w.z * 1.7 - time * .9 + sin(w.x * .3) * 2.); vec3 c = mix(near, far, d); c += smoothstep(.72, .96, k) * .28 * (1. - d); float e = smoothstep(1.6 + .35 * sin(w.x * .7 + time), .4, abs(w.z - .3)); c = mix(c, vec3(1.), e * .75); float l = dot(c, vec3(.3, .59, .11)); c = mix(c, vec3(.86, .9, .97) * l, uGray); gl_FragColor = vec4(c, 1.);\n#include <colorspace_fragment>\n}' })); g.add(m);
    const boat = [[bend([[-1.5, .5, 0], [-.7, .12, 0], [.7, .12, 0], [1.6, .6, 0]], .34, 16), '#e8503a', [0, 0, 0, 1, 1, 1.4]], [tube(.05, .05, 2.6, 6), '#8a5f3c', [0, 1.5, 0]], [new THREE.CylinderGeometry(.02, 1.15, 2.1, 3, 1).rotateY(0), '#ffffff', [.12, 1.75, 0, 1, 1, .08]]]; const b = many(boat, [[-9, -26, 1.7, .3], [13, -40, 1.6, -.5]], k, { y: .9 }); g.add(b); g.userData.boats = b;
    g.add(many([[ball(.6), '#f2a65a', [0, .06, 0, .2, .07, .2]], ...[0, 1, 2, 3, 4].map(i => [pill(.05, .22), '#f7b267', [Math.cos(i * 1.2566) * .2, .05, Math.sin(i * 1.2566) * .2, 1, 1, 1, 0, -i * 1.2566, 1.5708]])], spread(16, R, { x: 15, z0: 5, z1: 12, keep: 5, s: [.8, 1.3], tint: ['#ffffff', '#ffd9d0', '#ffe9b8'] }), k), many([[tube(.12, .19, 3, 8), '#a87b4c', [0, 1.4, 0, 1, 1, 1, 0, 0, .12]], ...[0, 1, 2, 3, 4, 5].map(i => [ball(.6), i % 2 ? '#4aa352' : '#62b85a', [Math.cos(i * 1.047) * .75 - .18, 2.86, Math.sin(i * 1.047) * .75, .85, .07, .24, 0, -i * 1.047, -.32]])], [[-13, 6.4, 1.35, 0], [14.5, 5.6, 1.5, 2], [-17, 4.4, 1.2, 4]], k, { shade: true }));
  },
  snow(g, k, R) {
    g.add(many(pine('#3f7f68', '#f4faff'), spread(44, R, { x: 46, z0: -52, z1: -3, keep: 15, s: [1.1, 2.1] }), k, { shade: true }), many([[ball(1), '#ffffff', [0, .55, 0, .62]], [ball(1), '#ffffff', [0, 1.4, 0, .45]], [ball(1), '#ffffff', [0, 2.03, 0, .32]], [cone(.07, .36, 8), '#ff8a14', [0, 2.03, .42, 1, 1, 1, 1.57]], [ball(.4), '#26303c', [.12, 2.15, .28, .045]], [ball(.4), '#26303c', [-.12, 2.15, .28, .045]], [new THREE.TorusGeometry(.32, .09, 8, 18), '#e8503a', [0, 1.77, 0, 1, 1, 1, 1.57]]], [[-8.6, -2.5, 1.15, .5], [9.6, -4, 1, -.5]], k, { shade: true }));
    const n = 420, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([(R() - .5) * 60, R() * 26, -36 + R() * 46], i * 3); const s = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(a, 3)), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { time: U.time }, vertexShader: 'uniform float time; void main(){ vec3 p = position; p.y = mod(p.y - time * 1.1, 26.); p.x += sin(time * .7 + position.z) * .7; vec4 v = modelViewMatrix * vec4(p, 1.); gl_PointSize = 220. / -v.z; gl_Position = projectionMatrix * v; }', fragmentShader: 'void main(){ gl_FragColor = vec4(1., 1., 1., .85 * smoothstep(.5, .2, length(gl_PointCoord - .5))); }' })); s.frustumCulled = false; g.add(s);
  },
  autumn(g, k, R) { const T = ['#ffffff', '#ffd8b0', '#ffe9a8', '#ffb9a0']; g.add(many(blades(), spread(900, R, { x: 26, z0: -24, z1: 13, keep: 3.2, s: [.8, 1.5], tint: ['#ffdf9a', '#ffc98a', '#e9e08a'] }), k, { two: true }), many(tree('#e8772e', '#f2a23c'), spread(24, R, { x: 44, z0: -48, z1: -7, keep: 17, s: [1.4, 2.4], tint: T }), k, { shade: true }), many(tree('#d9482f', '#ec6a3a'), spread(16, R, { x: 40, z0: -44, z1: -7, keep: 16, s: [1.3, 2.2], tint: T }), k, { shade: true }), many([[ball(.5), '#ffffff', [0, .03, 0, .16, .02, .1]]], spread(420, R, { x: 22, z0: -18, z1: 11, keep: 3, s: [.8, 1.5], tint: ['#e8772e', '#d9482f', '#f2c14a', '#b8562a'] }), k)); },
  desert(g, k, R) { g.add(many([[pill(.28, 1.7), '#4f9d62', [0, 1.05, 0]], [bend([[0, .9, 0], [.6, .95, 0], [.72, 1.6, 0]], .17, 12), '#58ab6b'], [bend([[0, 1.2, 0], [-.55, 1.25, 0], [-.65, 1.8, 0]], .15, 12), '#58ab6b'], [ball(.5), '#ff7f9e', [0, 2.2, 0, .15, .1, .15]]], [[-9, -5, 1.25, .3], [10.5, -7, 1.4, 2], [-14, -14, 1.5, 1], [16, 1, 1.1, 4], [6, -21, 1.6, 0], [-21, -4, 1.2, 0]], k, { shade: true }), many([[new THREE.ConeGeometry(1, 1.15, 4), '#ecc07c', [0, .57, 0, 1, 1, 1, 0, .785]]], [[-19, -52, 13, .1], [3, -64, 10, .3], [25, -54, 8, 0]], k, { shade: true, y: -1.4 }), many([[ball(.8), '#c9995c', [0, .1, 0, .5, .32, .42]], [ball(.8), '#d8ab6c', [.4, .05, .15, .28, .2, .25]]], spread(26, R, { x: 26, z0: -26, z1: 10, keep: 8, s: [.5, 1.3] }), k, { shade: true })); },
  sunset(g, k, R) { BUILD.meadow(g, k, R); },
  town(g, k, R) {
    const roof = new THREE.CylinderGeometry(1.02, 1.02, 1.9, 3, 1).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2), W = ['#fff4dd', '#ffe1d6', '#dff0ff', '#f3e6ff', '#e6f6dc'], T = ['#e8503a', '#3f86d8', '#f2a23c', '#7a5bc0', '#2f9d7c'];
    for (let i = 0; i < 5; i++) g.add(many([[box(1.6, 1.5, 1.4, .08), W[i], [0, .75, 0]], [roof, T[i], [0, 1.95, 0, 1, .82, 1]], [box(.42, .75, .1, .04), '#8a5f3c', [-.3, .38, .72]], [box(.42, .42, .08, .03), '#7fc4ee', [.38, .88, .72]], [box(.24, .6, .24, .04), '#c9774e', [.45, 2.3, -.1]]], [[-15 + i * 7.4, -15 - (i % 2) * 5, 1.9, -.12 * (i - 2)], [-23 + i * 11, -27 - (i * 7 % 5), 2.1, .1 * (i - 2)]], k, { shade: true }));
    g.add(many(blades(), spread(1000, R, { x: 26, z0: -20, z1: 13, keep: 5.6, s: [.8, 1.6] }), k, { two: true }), many(petal(), spread(120, R, { x: 22, z0: -12, z1: 11, keep: 6.4, s: [.8, 1.4], tint: FLOWERS }), k), many(tree('#4fa045', '#74c054'), spread(16, R, { x: 44, z0: -44, z1: -8, keep: 18, s: [1.2, 1.9] }), k, { shade: true }));
  },
  night(g, k, R) {
    g.add(many(blades(), spread(1300, R, { x: 26, z0: -24, z1: 13, keep: 3.2, s: [.8, 1.6], tint: ['#8fb8c0', '#7fa8c8'] }), k, { two: true }), many(petal(), spread(110, R, { x: 22, z0: -14, z1: 11, keep: 6.4, s: [.8, 1.4], tint: ['#cfd8ff', '#ffe0f2', '#ffffff'] }), k), many(tree('#2b6a58', '#3a8268'), spread(24, R, { x: 44, z0: -48, z1: -9, keep: 18, s: [1.3, 2.3] }), k, { shade: true }));
    const n = 60, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([(R() - .5) * 34, .6 + R() * 3, -16 + R() * 24], i * 3); const s = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(a, 3)), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { time: U.time }, vertexShader: 'uniform float time; varying float k; void main(){ vec3 p = position; p.x += sin(time * .4 + p.z * 3.) * .8; p.y += sin(time * .6 + p.x) * .4; k = .5 + .5 * sin(time * 1.4 + position.x * 9.); vec4 v = modelViewMatrix * vec4(p, 1.); gl_PointSize = 260. / -v.z; gl_Position = projectionMatrix * v; }', fragmentShader: 'varying float k; void main(){ gl_FragColor = vec4(1., .92, .5, k * smoothstep(.5, 0., length(gl_PointCoord - .5))); }' })); s.frustumCulled = false; g.add(s);
  },
};

/* ---------- clouds and rain ---------- */
/** A soft cloud made of balls. Returns a mesh; its material is shared so that all clouds turn gray together. */
const fluff = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, emissive: '#dfe9f6', emissiveIntensity: .3, envMapIntensity: .55 }); fluff.userData.keep = true;
export function cloud(seed = 1, n = 9, mat = fluff) {
  const R = rnd(seed * 97 + 11), l = [[ball(1.2), '#fff', [0, 0, 0, 1, .74, .8]]]; for (let i = 0; i < n; i++) { const x = (i / (n - 1) * 2 - 1) * 1.75, r = .42 + .42 * Math.cos(x * .8) * (.7 + R() * .5); l.push([ball(1.1), '#fff', [x, (R() - .35) * .42 * (1.6 - Math.abs(x) * .7), (R() - .5) * .9, r, r * .86, r]]); }
  const g = melt(l), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < -.42) { p.setY(i, -.42 + (p.getY(i) + .42) * .25); g.attributes.normal.setXYZ(i, 0, -1, 0); } const m = new THREE.Mesh(g, mat); m.castShadow = false; return m;
}
const RAIN = 900; let rainMesh;
function makeRain() {
  const v = new Float32Array(RAIN * 6), e = new Float32Array(RAIN * 2), R = rnd(77); for (let i = 0; i < RAIN; i++) { const x = R() - .5, y = R(), z = R() - .5; v.set([x, y, z, x, y, z], i * 6); e.set([0, 1], i * 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(v, 3)); g.setAttribute('e', new THREE.BufferAttribute(e, 1));
  const m = new THREE.LineSegments(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { time: U.time, size: { value: new THREE.Vector3(34, 20, 30) }, power: { value: 0 } }, vertexShader: 'attribute float e; uniform float time, power; uniform vec3 size; varying float a; void main(){ vec3 p = position; float s = 1. + .3 * fract(p.x * 91.7); p.y = fract(p.y - time * 1.05 * s); a = step(fract(p.z * 57.3), power) * (1. - e * .85); p *= size; p.y += e * .75; p.x += e * .06; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }', fragmentShader: 'varying float a; void main(){ gl_FragColor = vec4(.86, .93, 1., a * .62); }' })); m.frustumCulled = false; m.visible = false; return m;
}

/* ---------- everything together ---------- */
let S0, sun, air, now = 'meadow', cl = [], fogC = col('#fff'), sunMoon, moonMat; const built = {}, tmp = new THREE.Color();
export const sky = {
  /** 0 = all colors, 1 = the land has lost its colors */
  gray: 0, wet: 0, dark: 0,
  build(scene) {
    S0 = scene; scene.add(dome); scene.fog = new THREE.Fog('#fff', 46, 190); sun = new THREE.DirectionalLight('#fff', 3); sun.castShadow = true; sun.shadow.mapSize.set(1536, 1536); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03; sun.shadow.radius = 3; scene.add(sun, sun.target); air = new THREE.HemisphereLight('#fff', '#8a8', 1.4); scene.add(air);
    for (let i = 0; i < 15; i++) { const c = cloud(i + 1, 7 + i % 4), a = -1.5 + i / 14 * 3, d = 78 + (i * 37 % 50); c.position.set(Math.sin(a) * d * 1.15, 19 + (i * 13 % 22), -Math.cos(a) * d * .8 - 14); c.scale.setScalar(5 + (i * 7 % 5)); c.userData.v = .25 + (i % 3) * .15; scene.add(c); cl.push(c); }
    rainMesh = makeRain(); scene.add(rainMesh); moonMat = new THREE.MeshBasicMaterial({ color: '#fdf6d8', fog: false }); sunMoon = new THREE.Mesh(ball(1.6), moonMat); sunMoon.scale.setScalar(9); sunMoon.position.set(66, 74, -150); scene.add(sunMoon); this.show('meadow'); this.focus();
  },
  get place() { return now; },
  show(k) {
    now = k; if (!built[k]) { const g = built[k] = new THREE.Group(); g.add(terrain(k)); BUILD[k](g, k, rnd(k.length * 131 + 7)); S0.add(g); }
    for (const q in built) built[q].visible = q === k; sunMoon.visible = k === 'night'; this.paint();
  },
  paint() {
    const p = P[now], g = this.gray * .92; veil.value = g; [U.top, U.mid, U.low].forEach((u, i) => u.value.set(p.sky[i]).lerp(GRAYSKY[i], g)); U.sun.value.set(...p.sun[2]).normalize(); U.glow.value = (1 - g) * (now === 'night' ? .2 : 1); U.stars.value = now === 'night' ? 1 - g : 0;
    sun.color.set(p.sun[0]).lerp(tmp.set('#e9eef5'), g); sun.intensity = p.sun[1] * (1 - g * .52); air.color.set(p.air[0]).lerp(tmp.set('#dfe6ee'), g); air.groundColor.set(p.air[1]).lerp(tmp.set('#8d949c'), g); air.intensity = p.air[2] * (1 - g * .1);
    S0.fog.color.set(p.haze).lerp(tmp.set('#c4ccd4'), g); fluff.color.set(now === 'sunset' ? '#ffd9cf' : now === 'night' ? '#8b9ad0' : '#ffffff').lerp(tmp.set('#a9b2be'), g); fluff.emissive.set(now === 'night' ? '#26346e' : now === 'sunset' ? '#e08a86' : '#dfe9f6').lerp(tmp.set('#8f99a6'), g);
  },
  /** Where the shadows have to be sharp. */
  focus(x = 0, z = 0, r = 16) { const d = new THREE.Vector3(...P[now].sun[2]).normalize(); sun.target.position.set(x, 0, z); sun.position.copy(sun.target.position).addScaledVector(d, 60); const c = sun.shadow.camera; Object.assign(c, { left: -r, right: r, top: r, bottom: -r, near: 5, far: 130 }); c.updateProjectionMatrix(); },
  rain(x = 0, y = 0, z = -4, w = 34, h = 20, d = 30) { rainMesh.position.set(x, y, z); rainMesh.material.uniforms.size.value.set(w, h, d); },
  rest() { this.gray = 0; this.wet = 0; this.show('meadow'); this.focus(); this.rain(); cl.forEach(c => { c.visible = true; }); },
  clouds(on) { cl.forEach(c => { c.visible = on; }); },
  tick(dt, t) {
    if (!rainMesh) return; U.time.value = t; rainMesh.visible = this.wet > .01; rainMesh.material.uniforms.power.value = this.wet; for (const c of cl) { c.position.x += c.userData.v * dt; if (c.position.x > 130) c.position.x = -130; }
    const b = built.sea?.visible && built.sea.userData.boats; if (b) b.position.y = .12 * Math.sin(t * 1.2);
  },
};
