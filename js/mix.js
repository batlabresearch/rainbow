// Paint pond: guess what two paints make, pour them in, and stir.
import { THREE, define, camera, tween, wait, ease, el, burst, toScreen, onPlane, look, dragger, W, H } from './world.js';
import { sky, ground } from './sky.js';
import { bead, makeDrop } from './drop.js';
import { melt, dull, ball, rnd } from './shapes.js';
import { askColor } from './ask.js';
import { say } from './voice.js';
import { sfx, ambient } from './sfx.js';
import { BY, TX, shuffle } from './data.js';
import { guide, helpButton, mid } from './guide.js';
const RECIPE = { orange: ['red', 'yellow'], green: ['yellow', 'blue'], purple: ['red', 'blue'] }, R = 3.3;
define('mix', ({ rounds = 3 }, { root, finish }) => {
  sky.show('meadow'); sky.focus(0, 1, 9); ambient('meadow', .35);
  const seed = rnd(12), stones = []; for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283, k = .85 + seed() * .3; stones.push([ball(.8), ['#d8dde8', '#c4ccdb', '#e8ebf2'][i % 3], [Math.cos(a) * (R + .28), .1, Math.sin(a) * (R + .28), .5 * k, .3 * k, .42 * k, 0, -a, 0]]); } const rim = new THREE.Mesh(melt(stones), dull(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .75 }))); rim.castShadow = rim.receiveShadow = true;
  const un = { t: { value: 0 }, a: { value: new THREE.Color('#fff') }, b: { value: new THREE.Color('#fff') }, c: { value: new THREE.Color('#fff') }, ra: { value: 0 }, rb: { value: 0 }, turn: { value: 0 }, mixd: { value: 0 }, water: { value: new THREE.Color('#a8def5') }, poke: { value: new THREE.Vector3(9, 9, 0) } };
  const pond = new THREE.Mesh(new THREE.CircleGeometry(R, 64), new THREE.ShaderMaterial({ uniforms: un, vertexShader: 'varying vec2 p; void main(){ p = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec2 p; uniform float t, ra, rb, turn, mixd; uniform vec3 a, b, c, water, poke;
    float n(vec2 q){ return sin(q.x * 1.7 + sin(q.y * 2.1 + t * .3)) * sin(q.y * 1.9 + sin(q.x * 1.3 - t * .2)); }
    void main(){ float R = ${R.toFixed(2)}, r = length(p); float s = turn * (1. - .62 * r / R) ; float cs = cos(s), sn = sin(s); vec2 q = mat2(cs, -sn, sn, cs) * p; q += .12 * vec2(n(p * 1.3 + t * .2), n(p.yx * 1.4 - t * .2));
      float A = smoothstep(ra * 2.3, ra * 2.3 - .16, length(q - vec2(-1.35, 0.)) + .16 * n(q * 2.)) * step(.01, ra), B = smoothstep(rb * 2.3, rb * 2.3 - .16, length(q - vec2(1.35, 0.)) + .16 * n(q * 2. + 3.)) * step(.01, rb);
      float full = smoothstep(.7, 1., min(ra, rb)); float side = smoothstep(-.22, .22, q.x + .25 * n(q * 1.6)); vec3 k = water; k = mix(k, a, A); k = mix(k, b, B); k = mix(k, mix(a, b, side), full); float edge = full * (1. - abs(side * 2. - 1.)); k = mix(k, c, max(edge * .85, mixd));
      float w = sin(r * 5. - t * 1.5) * .02 + .05 * smoothstep(.35, .9, n(p * 1.6 + vec2(t * .25, 0.))); k += w; float d = length(p - poke.xy); k += poke.z * .12 * sin(d * 9. - t * 14.) * exp(-d * 1.6); k += .3 * smoothstep(.09, .0, abs(length(p - vec2(-1.1, 1.5)) - .5)) * smoothstep(.2, .9, p.y - 1.2) ; k *= 1. - .22 * smoothstep(R - .5, R, r);
      gl_FragColor = vec4(k, 1.);\n#include <colorspace_fragment>
    }` })); pond.rotation.x = -Math.PI / 2; pond.position.y = .1; root.add(rim, pond);
  const cam = () => W > H ? look(0, .3, .1, 14.6, 8.6, .86, { t: H * .13, b: H * .17 }) : look(0, .3, .3, 9.2, 13, .95, { t: 150, b: H * .2 }); cam();
  const spots = () => W > H ? [[-5.9, .9, .6], [5.9, .9, .6]] : [[-2.6, .9, 5.2], [2.6, .9, 5.2]]; let paints = [], phase = 'wait', spin = 0, stirred = 0, ang = null, order = shuffle(Object.keys(RECIPE)).slice(0, rounds), idle = 0, puddle = [], line = '', on = 0;
  const F = new THREE.Plane(new THREE.Vector3(0, 1, 0), -.1), inPond = p => Math.hypot(p.x, p.z + .4) < R + .7;
  const drag = dragger(() => paints.filter(q => !q.userData.used), { r: 95, can: () => phase === 'pour', pick(q) { sfx.squish(); q.userData.up = true; idle = 0; }, drop: q => { q.userData.up = false; const s = toScreen(q), g = onPlane(s.x, s.y, F); if (g && inPond(g)) pour(q); else { sfx.soft(); const a = q.position.clone(); tween(420, k => q.position.lerpVectors(a, q.userData.home, k)); } } });
  const row = el(`<ul class="count">${'<li></li>'.repeat(order.length)}</ul>`);
  async function pour(q) {
    const i = paints.indexOf(q); q.userData.used = true; idle = 0; const a = q.position.clone(), b = new THREE.Vector3(i ? 1.35 : -1.35, .3, 0); await tween(260, k => { q.position.lerpVectors(a, b, k); q.position.y += Math.sin(k * 3.14) * 1.2; }); sfx.splash(); sfx.pour(); q.visible = false; tween(900, k => { un[i ? 'rb' : 'ra'].value = k; }, ease.out); ring(b.x, 0);
    if (paints.some(p => !p.userData.used)) { say(line = TX.mix.more); return; } phase = 'wait'; await wait(800); phase = 'stir'; stirred = spin = 0; say(`${line = TX.mix.stir} ${TX.mix.stirs}`);
  }
  const ring = (x, z) => { un.poke.value.set(x, -z, 1); };
  const intro = () => guide([{ say: TX.mix.guide[0] }, { say: TX.mix.guide[1] }, { say: TX.mix.guide[2], how: 'drag', at: () => { const a = paints[0] ? toScreen(paints[0]) : { x: W * .2, y: H * .5 }, c = toScreen(pond), q = n => ({ x: c.x + Math.cos(n) * W * .07, y: c.y + Math.sin(n) * H * .08 }); return [a, c, q(0), q(1.6), q(3.1), q(4.7), q(6.2)]; } }]);
  async function round(id) {
    const [a, b] = RECIPE[id]; phase = 'wait'; un.ra.value = un.rb.value = un.mixd.value = un.turn.value = 0; un.a.value.set(BY[a].hex); un.b.value.set(BY[b].hex); un.c.value.set(BY[id].hex); un.water.value.set('#a8def5');
    paints = [a, b].map((c, i) => { const q = bead(BY[c].hex, { opacity: 1, transparent: false }); q.userData.home = new THREE.Vector3(...spots()[i]); q.userData.r = 1.4; q.position.copy(q.userData.home); q.scale.setScalar(.01); root.add(q); return q; }); for (const q of paints) { sfx.bloop(paints.indexOf(q) * 3); await tween(380, k => q.scale.setScalar(1.25 * k), ease.back); }
    if (!on) { await intro(); helpButton(async () => { const old = phase; phase = 'wait'; await intro(); phase = old; say(line); }); }
    for (const [i, c] of [a, b].entries()) { const q = paints[i], y = q.position.y; tween(600, k => { q.position.y = y + Math.sin(k * 3.14) * .7; }); await say(TX.this(c)); }
    const wrong = ['green', 'purple', 'orange'].filter(c => c !== id), choice = shuffle([id, ...wrong]); let guess = null; line = TX.mix.ask;
    await new Promise(res => { const A = askColor(choice, async (c, btn) => { A.lock(); guess = c; btn.classList.add('yes'); await say(TX.name(c)); A.close(); res(); }); say(line); });
    phase = 'pour'; idle = 0; say(line = TX.mix.put); await new Promise(r => { round.done = r; });
    phase = 'wait'; sfx.yay(); un.water.value.set(BY[id].hex); const s = toScreen(pond); burst(s.x, s.y, 24); const g = makeDrop(id); g.position.set(0, -2, -.2); g.scale.setScalar(1.15); root.add(g); puddle.push(g); g.userData.s.happy = 1; g.userData.s.talk = true; sfx.splash(.6); await tween(700, k => { g.position.y = -2 + 2.15 * k + Math.sin(k * 3.14) * 1.6; }, ease.line);
    row.children[on++].classList.add('on'); await say(`${TX.is(id)} ${guess === id ? TX.mix.right : TX.mix.other}`); if (on === order.length) return; sfx.hop(.6); await tween(700, k => { g.position.set(5.6 * k * (on % 2 ? 1 : -1), .15 + Math.sin(k * 3.14) * 2.2, -.2 - 3.4 * k); g.scale.setScalar(1.15 - .2 * k); }, ease.line); g.position.y = ground(g.position.x, g.position.z); g.userData.s.happy = 0; g.userData.s.talk = false;
  }
  (async () => { await wait(400); for (const id of order) { await round(id); paints.forEach(q => q.removeFromParent()); } puddle.forEach(g => { g.userData.s.happy = 1; }); sfx.yay(); await say(TX.mix.end); finish(); })();
  function stir(x, y) {
    const q = onPlane(x, y, F); if (!q || !inPond(q)) { ang = null; return; } un.poke.value.set(q.x, -q.z, 1); sfx.stir(x, y); const a = Math.atan2(q.z, q.x), r = Math.hypot(q.x, q.z); let d = ang === null ? 0 : Math.atan2(Math.sin(a - ang), Math.cos(a - ang)); ang = a; if (r < .5) d = Math.sign(spin || 1) * .05; spin += (d * 6 - spin) * .25; stirred += Math.min(.25, Math.abs(d) + .012); idle = 0;
    un.mixd.value = Math.min(1, Math.max(0, stirred / 11) ** 1.4); if (stirred >= 11 && phase === 'stir') { phase = 'wait'; un.mixd.value = 1; round.done(); }
  }
  return {
    hint() { const c = toScreen(pond), q = paints.find(p => !p.userData.used); return phase === 'pour' && q ? { drag: [toScreen(q), c] } : phase === 'stir' ? { stir: c, r: Math.min(W, H) * .13 } : null; },
    resize() { cam(); paints.forEach((q, i) => { q.userData.home.set(...spots()[i]); if (!q.userData.used && drag.held !== q) q.position.copy(q.userData.home); }); },
    down(x, y) { if (phase === 'stir') { ang = null; stir(x, y); } else drag.down(x, y); }, move(x, y) { if (phase === 'stir') stir(x, y); else drag.move(x, y); }, up(x, y) { ang = null; drag.up(x, y); },
    update(dt, t) { un.t.value = t; un.turn.value += spin * dt; spin *= Math.exp(-dt * .9); un.poke.value.z *= Math.exp(-dt * 1.6); paints.forEach((q, i) => { if (!q.userData.used) q.rotation.y = Math.sin(t * 1.2 + i) * .3; }); puddle.forEach(g => g.userData.tick(dt, t)); if (/pour|stir/.test(phase) && !drag.held && (idle += dt) > 11) { idle = 0; say(line); } },
  };
});
