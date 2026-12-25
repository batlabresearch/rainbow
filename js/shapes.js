// Small helpers to build models: colored parts melted into one shape, soft shiny materials, and the gray veil of a land without colors.
import * as THREE from './vendor/three.js';
export { THREE };
/** Shared by everything that belongs to the land: 1 = all gray, 0 = all colors. */
export const veil = { value: 0 };
const GRAY = 'float lum = dot(gl_FragColor.rgb, vec3(.3, .59, .11)); gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(.86, .9, .97) * lum * 1.02 + .07, uGray);';
export function dull(m) { m.onBeforeCompile = s => { s.uniforms.uGray = veil; s.fragmentShader = 'uniform float uGray;\n' + s.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n' + GRAY); }; m.customProgramCacheKey = () => 'dull'; return m; }

/** Melts parts into one geometry with colors. part: [geometry, color, matrix or [x, y, z, sx, sy, sz, rx, ry, rz]] */
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Color();
export const at = (x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(A.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), B.set(sx, sy, sz));
export function melt(parts) {
  const p = [], n = [], c = [], N = new THREE.Matrix3();
  for (const [g0, col, m0] of parts) {
    const g = g0.index ? g0.toNonIndexed() : g0, m = m0 ? (Array.isArray(m0) ? at(...m0) : m0) : M.identity(), P = g.attributes.position, O = g.attributes.normal, K = g.attributes.color; N.getNormalMatrix(m); if (col) C.set(col);
    const flip = m.determinant() < 0;
    for (let i = 0; i < P.count; i++) { const j = flip ? i - i % 3 + [0, 2, 1][i % 3] : i; A.fromBufferAttribute(P, j).applyMatrix4(m); B.fromBufferAttribute(O, j).applyMatrix3(N).normalize(); p.push(A.x, A.y, A.z); n.push(B.x, B.y, B.z); col ? c.push(C.r, C.g, C.b) : c.push(K.getX(j), K.getY(j), K.getZ(j)); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g;
}
export const ball = (s = 1) => new THREE.SphereGeometry(1, 18 * s | 0, 12 * s | 0), tube = (r1, r2, h, n = 14) => new THREE.CylinderGeometry(r1, r2, h, n), cone = (r, h, n = 14) => new THREE.ConeGeometry(r, h, n), box = (w, h, d, r = .1) => new THREE.RoundedBoxGeometry(w, h, d, 3, r), pill = (r, l) => new THREE.CapsuleGeometry(r, l, 6, 14), ring = (r, t, a = 6.2832) => new THREE.TorusGeometry(r, t, 10, 28, a);
export const lathe = (pts, n = 28) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), n);
export const bend = (pts, r, n = 24) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), n, r, 10);
/** A shiny toy surface. */
export const gloss = (o = {}) => new THREE.MeshPhysicalMaterial({ roughness: .34, clearcoat: .7, clearcoatRoughness: .18, envMapIntensity: .5, ...o });
export const toy = (parts, o = {}) => { const m = new THREE.Mesh(melt(parts), gloss({ vertexColors: true, ...o })); m.castShadow = m.receiveShadow = true; return m; };
export const rnd = seed => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
