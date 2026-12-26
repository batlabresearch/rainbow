// Fireworks in the colors of the rainbow. Every spark flies on its own path in the shader, with a short glowing tail; nothing is computed per spark while it flies.
import { THREE, camera, renderer, pxPer } from './world.js';
import { IDS } from './data.js';
import { sfx } from './sfx.js';
const TAIL = 6, LIFE = 2.3, UP = .75;
const VS = `attribute vec3 v; attribute vec3 c; attribute vec4 q; uniform float t, px, grav; varying vec3 k; varying float a;
void main(){ float s = max(0., t - q.y * .042), e = (1. - exp(-1.9 * s)) / 1.9; vec3 p = position + v * e; p.y -= grav * (s - e); float f = clamp(s / (${LIFE.toFixed(1)} * q.z), 0., 1.);
  a = (1. - f * f) * pow(.68, q.y) * step(q.y * .042, t + .001); a *= .75 + .25 * sin(s * 34. + q.w * 40.) * step(.45, f); k = mix(vec3(1.), c, smoothstep(0., .1, s)); vec4 m = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * m; gl_PointSize = max(1.5, q.x * px * (1. - .45 * f) * pow(.9, q.y)); }`;
const FS = `varying vec3 k; varying float a; void main(){ float d = length(gl_PointCoord - .5) * 2.; if (d > 1.) discard; float g = pow(1. - d, 1.6), core = smoothstep(.45, 0., d); gl_FragColor = vec4(mix(k, vec3(1.), core * .1), a * min(1., g * 1.7));
#include <colorspace_fragment>
}`;
/** Light needs purer colors than paint. */
const LIGHT = { red: '#ff2418', orange: '#ff7a00', yellow: '#ffdc00', green: '#0fd636', blue: '#109cff', indigo: '#3f3dff', purple: '#b026ff' }, color = id => new THREE.Color(LIGHT[id]);
/** Where the sparks fly: a ball of one color, seven rings one inside the other, or seven arcs like a rainbow. R = how far they come. */
const SHAPES = {
  ball(R, ids) { return [...Array(110)].map((_, i) => { const y = 1 - 2 * (i + .5) / 110, r = Math.sqrt(1 - y * y), a = i * 2.39996, k = R * (.86 + .14 * Math.random()); return [Math.cos(a) * r * k, y * k, Math.sin(a) * r * k * .5, ids[i % ids.length]]; }); },
  rings(R) { return IDS.flatMap((c, i) => { const r = R * (1 - i * .115), n = 40 - i * 4; return [...Array(n)].map((_, j) => { const a = (j + i * .5) / n * 6.2832; return [Math.cos(a) * r, Math.sin(a) * r, 0, c]; }); }); },
  bow(R) { return IDS.flatMap((c, i) => { const r = R * (1 - i * .085), n = 46 - i * 3; return [...Array(n)].map((_, j) => { const a = Math.PI * j / (n - 1); return [Math.cos(a) * r, Math.sin(a) * r, 0, c]; }); }); },
};
export function fireworks(root) {
  const live = [], rise = [], glow = []; let dark = 0, goal = 0;
  const night = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: '#0a1038', transparent: true, opacity: 0, depthTest: false, depthWrite: false })); night.renderOrder = 5; night.frustumCulled = false; root.add(night);
  function points(at, list, grav, size) {
    const n = list.length * TAIL, P = new Float32Array(n * 3), V = new Float32Array(n * 3), C = new Float32Array(n * 3), Q = new Float32Array(n * 4); let o = 0;
    for (const [x, y, z, id] of list) { const c = color(id), l = .8 + .35 * Math.random(), w = Math.random(); for (let j = 0; j < TAIL; j++, o++) { P.set([at.x, at.y, at.z], o * 3); V.set([x * 1.9, y * 1.9, z * 1.9], o * 3); C.set([c.r, c.g, c.b], o * 3); Q.set([size * (.8 + .4 * w), j, l, w], o * 4); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('v', new THREE.BufferAttribute(V, 3)); g.setAttribute('c', new THREE.BufferAttribute(C, 3)); g.setAttribute('q', new THREE.BufferAttribute(Q, 4));
    const m = new THREE.Points(g, new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, px: { value: pxPer(at) * renderer.getPixelRatio() }, grav: { value: grav } } })); m.frustumCulled = false; m.renderOrder = 6; root.add(m); return m;
  }
  const drop = m => { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); };
  const F = {
    /** Bursts at once. */
    burst(at, kind, R, ids = IDS, v = 1) { if (live.length > 11) drop(live.shift()); live.push(points(at, SHAPES[kind](R, ids), kind === 'ball' ? 1.6 : .7, R * (kind === 'ball' ? .13 : .1))); sfx.boom(v); },
    /** A rocket climbs from below and bursts at this place. */
    shoot(at, R, id, low, extra) { if (extra && rise.length + live.length > 9) return; const m = points({ x: 0, y: 0, z: 0 }, [[0, 0, 0, id]], 0, R * .2); m.position.set(at.x * .8, low, at.z); rise.push({ m, at: at.clone(), from: m.position.clone(), s: 0, R, id }); sfx.rocket(.55); },
    night(on) { goal = on ? .74 : 0; },
    update(dt) {
      dark += (goal - dark) * Math.min(1, dt * 4); night.material.opacity = dark; night.visible = dark > .01; night.position.copy(camera.position).add(camera.getWorldDirection(new THREE.Vector3()).multiplyScalar(20)); night.quaternion.copy(camera.quaternion); night.scale.setScalar(80);
      for (const r of [...rise]) { r.s += dt; const k = Math.min(1, r.s / UP), e = 1 - (1 - k) ** 2; r.m.position.lerpVectors(r.from, r.at, e); r.m.material.uniforms.t.value = .1 + r.s * .4; r.tick = (r.tick ?? 0) - dt; if (r.tick < 0) { r.tick = .035; const z = points(r.m.position, [[(Math.random() - .5) * .3, -.4, 0, r.id]], .4, r.R * .11); z.userData.life = .5; z.material.uniforms.t.value = .2; glow.push(z); } if (k === 1) { rise.splice(rise.indexOf(r), 1); drop(r.m); F.burst(r.at, 'ball', r.R, [r.id], .8); } }
      for (const l of [live, glow]) for (const m of [...l]) { const t = m.material.uniforms.t.value += dt; if (t > (m.userData.life ?? LIFE * 1.2)) { l.splice(l.indexOf(m), 1); drop(m); } }
    },
  };
  return F;
}
