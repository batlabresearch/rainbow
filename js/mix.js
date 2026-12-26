// Paint pond: guess what two paints make, pour them in, and stir.
import { THREE, define, camera, tween, wait, ease, el, burst, toScreen, onPlane, look, dragger, W, H } from './world.js';
import { sky, ground } from './sky.js';
import { bead, makeDrop } from './drop.js';
import { melt, dull, ball, rnd } from './shapes.js';
import { askColor } from './ask.js';
import { say } from './voice.js';
import { sfx, ambient } from './sfx.js';
import { S, note } from './store.js';
import { PIC } from './things.js';
import { BY, TX, shuffle, pick } from './data.js';
import { guide, helpButton, mid } from './guide.js';
const RECIPE = { orange: ['red', 'yellow'], green: ['yellow', 'blue'], purple: ['red', 'blue'] }, R = 3.3;
const made = (a, b) => a === b ? a : Object.keys(RECIPE).find(k => RECIPE[k].includes(a) && RECIPE[k].includes(b));
/** The shade of a paint made of two others. k: how much of it is the second one; half and half gives the color itself. */
function shade(id, k) { const [a, b] = RECIPE[id].map(c => new THREE.Color(BY[c].hex)), m = new THREE.Color(BY[id].hex); return k < .5 ? a.lerp(m, k * 2) : m.lerp(b, k * 2 - 1); }
const css = c => '#' + c.getHexString();
/** Drops of the two paints on a card: [2, 1] = two of the first, one of the second. */
const dots = (id, [m, n]) => `<span class="dots">${[...Array(m).fill(0), ...Array(n).fill(1)].map(i => `<svg viewBox="0 0 40 52"><path d="M20 2C28 17 38 25 38 34A18 17 0 0 1 2 34C2 25 12 17 20 2Z" fill="${BY[RECIPE[id][i]].hex}"/></svg>`).join('')}</span>`;
// stage 1: guess what two paints make. 2: one paint is in the pond, which one is missing? 3: which two paints make this color? 4: two drops of one paint. 5: how many drops of each?
define('mix', ({ stage = S.stage.mix, rounds = 3 }, { root, finish }) => {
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
  const spots = n => W > H ? { 1: [[-5.9, .9, .6]], 2: [[-5.9, .9, .6], [5.9, .9, .6]], 3: [[-5.9, .9, -.9], [-5.9, .9, 2.3], [5.9, .9, .6]], 4: [[-5.9, .9, -.9], [-5.9, .9, 2.3], [5.9, .9, -.9], [5.9, .9, 2.3]] }[n] : { 1: [[0, .9, 5.4]], 2: [[-2.6, .9, 5.2], [2.6, .9, 5.2]], 3: [[-3, .9, 5.2], [0, .9, 5.6], [3, .9, 5.2]], 4: [[-3.3, .9, 5.1], [-1.15, .9, 5.6], [1.15, .9, 5.6], [3.3, .9, 5.1]] }[n]; let need = 2, inside = [], wrong = 0, sign = null, paints = [], phase = 'wait', spin = 0, stirred = 0, ang = null, order = shuffle(Object.keys(RECIPE)).slice(0, rounds), idle = 0, puddle = [], line = '', on = 0;
  const F = new THREE.Plane(new THREE.Vector3(0, 1, 0), -.1), inPond = p => Math.hypot(p.x, p.z + .4) < R + .7;
  const drag = dragger(() => paints.filter(q => !q.userData.used), { r: 95, can: () => phase === 'pour', pick(q) { sfx.squish(); q.userData.up = true; idle = 0; }, drop: q => { q.userData.up = false; const s = toScreen(q), g = onPlane(s.x, s.y, F); if (g && inPond(g)) pour(q); else { sfx.soft(); const a = q.position.clone(); tween(420, k => q.position.lerpVectors(a, q.userData.home, k)); } } });
  const row = el(`<ul class="count">${'<li></li>'.repeat(order.length)}</ul>`);
  async function pour(q) {
    const c = q.userData.c; q.userData.used = true; idle = 0; inside.push(c); if (inside.length === 1 || !sideOf(c)) side(c); const i = sideOf(c) - 1, all = paints.filter(p => p.userData.c === c && p.userData.twin).length + 1, part = Math.min(1, un[i ? 'rb' : 'ra'].value + (stage > 3 ? 1 / all : 1)), from = un[i ? 'rb' : 'ra'].value; if (inside.length >= need) phase = 'wait'; const a = q.position.clone(), b = new THREE.Vector3(i ? 1.35 : -1.35, .3, 0); await tween(260, k => { q.position.lerpVectors(a, b, k); q.position.y += Math.sin(k * 3.14) * 1.2; }); sfx.splash(); sfx.pour(); q.visible = false; tween(900, k => { un[i ? 'rb' : 'ra'].value = from + (part - from) * k; }, ease.out); ring(b.x, 0);
    if (inside.length < need) { say(line = TX.mix.more); return; } if (stage < 4) un.c.value.set(BY[made(...inside)].hex); if (inside[0] === inside.at(-1) && stage < 4) { un.b.value.copy(un.a.value); if (un.rb.value < 1) tween(700, k => { un.rb.value = k; }, ease.out); } await wait(800); phase = 'stir'; stirred = spin = 0; say(`${line = TX.mix.stir} ${TX.mix.stirs}`);
  }
  /** Which half of the pond belongs to a paint: 1 = left, 2 = right, 0 = none yet. */
  const halves = [null, null], sideOf = c => halves.indexOf(c) + 1, side = c => { const i = halves[0] === null ? 0 : 1; halves[i] = c; un[i ? 'b' : 'a'].value.set(BY[c].hex); };
  const ring = (x, z) => { un.poke.value.set(x, -z, 1); };
  const turnHand = () => { const a = paints[0] ? toScreen(paints[0]) : { x: W * .2, y: H * .5 }, c = toScreen(pond), q = n => ({ x: c.x + Math.cos(n) * W * .07, y: c.y + Math.sin(n) * H * .08 }); return [a, c, q(0), q(1.6), q(3.1), q(4.7), q(6.2)]; };
  let ask = ''; const intro = () => guide([{ say: TX.mix.guide[0] }, stage === 1 || stage === 4 ? { say: TX.mix.guide[1] } : { say: ask }, { say: TX.mix.guide[2], how: 'drag', at: turnHand }]);
  const helps = () => helpButton(async () => { const old = phase; if (old === 'wait' && !document.querySelector('.ask')) return; phase = 'wait'; await intro(); phase = old; say(line); });
  /** An empty pond. first: a paint that is already in it. */
  function empty() { phase = 'wait'; halves[0] = halves[1] = null; inside = []; un.ra.value = un.rb.value = un.mixd.value = un.turn.value = 0; un.water.value.set('#a8def5'); }
  /** The drops of paint come up beside the pond. */
  async function offer(l) {
    paints.forEach(q => q.removeFromParent()); const at = spots(l.length); paints = l.map((c, i) => { const q = bead(BY[c].hex, { opacity: 1, transparent: false }); Object.assign(q.userData, { c, home: new THREE.Vector3(...at[i]), r: 1.4 }); q.position.copy(q.userData.home); q.scale.setScalar(.01); root.add(q); return q; }); paints.forEach(q => { q.userData.twin = paints.some(o => o !== q && o.userData.c === q.userData.c); });
    for (const q of paints) { sfx.bloop(paints.indexOf(q) * 3); await tween(380, k => q.scale.setScalar(1.25 * k), ease.back); }
  }
  /** The child pours and stirs; it is over when everything is mixed. */
  async function work(first) { phase = 'pour'; idle = 0; say(line = first); await new Promise(r => { round.done = r; }); phase = 'wait'; }
  /** A raindrop in the new color jumps out of the pond. It stays on the meadow. */
  async function born(id, hex) {
    sfx.yay(); un.water.value.set(hex ?? BY[id].hex); const s = toScreen(pond); burst(s.x, s.y, 24); const g = makeDrop(id, hex); g.position.set(0, -2, -.2); g.scale.setScalar(1.15); root.add(g); puddle.push(g); g.userData.s.happy = 1; g.userData.s.talk = true; sfx.splash(.6); await tween(700, k => { g.position.y = -2 + 2.15 * k + Math.sin(k * 3.14) * 1.6; }, ease.line); row.children[on++].classList.add('on'); return g;
  }
  async function away(g) { if (on === order.length) return; sfx.hop(.6); await tween(700, k => { g.position.set(5.6 * k * (on % 2 ? 1 : -1), .15 + Math.sin(k * 3.14) * 2.2, -.2 - 3.4 * k); g.scale.setScalar(1.15 - .2 * k); }, ease.line); g.position.y = ground(g.position.x, g.position.z); g.userData.s.happy = 0; g.userData.s.talk = false; }
  const want = html => { sign ??= el('<i class="wanted"></i>'); sign.hidden = !html; sign.innerHTML = html ?? ''; }, blob = c => `<i class="blob" style="background:${css(c)}"></i>`;

  /** Stage 1: what do these two make? */
  async function guess(id) {
    const [a, b] = RECIPE[id]; empty(); un.c.value.set(BY[id].hex); need = 2; await offer([a, b]); if (!on) { await intro(); helps(); }
    for (const q of paints) { const y = q.position.y; tween(600, k => { q.position.y = y + Math.sin(k * 3.14) * .7; }); await say(TX.this(q.userData.c)); }
    const choice = shuffle(Object.keys(RECIPE)); let mine = null; line = TX.mix.ask;
    await new Promise(res => { const A = askColor(choice, async (c, btn) => { A.lock(); mine = c; btn.classList.add('yes'); await say(TX.name(c)); A.close(); res(); }); say(line); });
    await work(TX.mix.put); const g = await born(id); if (mine !== id) wrong++; await say(`${TX.is(id)} ${mine === id ? TX.mix.right : TX.mix.other}`); await away(g);
  }
  /** Stages 2 and 3: a color is wanted, and the child finds the paints. A wrong mixture is really mixed, and one sees what comes out. */
  async function find(id) {
    want(`<img src="${PIC[id]}" alt="">`); const have = stage === 2 ? pick(RECIPE[id]) : null; ask = stage === 2 ? TX.mix.one : TX.mix.two;
    for (let k = 0; ; k++) {
      empty(); need = 2; if (have) { inside.push(have); side(have); un.ra.value = 0; sfx.pour(); await tween(900, q => { un.ra.value = q; }, ease.out); } await offer(shuffle(['red', 'yellow', 'blue'])); if (k > 1) paints.forEach(q => { q.userData.wink = RECIPE[id].includes(q.userData.c) && !inside.includes(q.userData.c); }); if (!on && !k) { const said = say(TX.mix.want(id)); await wait(window.__fast ? 100 : 3600); await said; await intro(); helps(); } else await say(TX.mix.want(id));
      await work(ask); const c = made(...inside); if (c === id) break;
      wrong++; un.water.value.set(BY[c].hex); sfx.soft(); await say(`${TX.is(c)} ${TX.mix.no}`); await tween(700, q => { un.water.value.set(BY[c].hex).lerp(new THREE.Color('#a8def5'), q); un.mixd.value = 1 - q; un.ra.value = un.rb.value = 1 - q; });
    }
    paints.forEach(q => { q.visible = false; }); const g = await born(id); want(null); await say(`${TX.is(id)} ${pick(TX.song.good)}`); await away(g);
  }
  const SHADES = [[2, 1], [1, 1], [1, 2]], share = ([m, n]) => n / (m + n);
  const cards = (list, html, right, on2) => { if (window.__fast) window.__right = String(list.findIndex(v => share(v) === share(right))); const e = el(`<div class="ask cards">${list.map((v, i) => `<button data-c="${i}">${html(v)}</button>`).join('')}</div>`); e.onclick = q => { const b = q.target.closest('button'); if (b && !e.classList.contains('wait')) { sfx.tap(); on2(list[+b.dataset.c], b, e); } }; return e; }, bye = e => { e.classList.add('off'); setTimeout(() => e.remove(), 400); };
  /** Stage 4: two drops of one paint and one of the other. Which shade will it be? */
  async function more(id, i) {
    const r = i === 1 ? (more.last = more.last[0] > 1 ? [1, 2] : [2, 1]) : (more.last = pick([[2, 1], [1, 2]])), [a, b] = RECIPE[id], color = shade(id, share(r)); empty(); un.c.value.copy(color); need = 3; ask = TX.mix.ask; await offer([...Array(r[0]).fill(a), ...Array(r[1]).fill(b)]); if (!on) { await intro(); helps(); }
    paints.filter(q => q.userData.twin).forEach(q => { const y = q.position.y; tween(700, k => { q.position.y = y + Math.sin(k * 3.14) * .8; }); }); await say(TX.mix.drops); line = TX.mix.ask; let mine = null;
    await new Promise(res => { cards(shuffle(SHADES), v => blob(shade(id, share(v))), r, async (v, btn, e) => { mine = v; e.classList.add('wait'); btn.classList.add('yes'); want(blob(shade(id, share(v)))); await wait(700); bye(e); res(); }); say(line); });
    await work(TX.mix.put); const g = await born(id, css(color)), ok = share(mine) === share(r); if (!ok) wrong++; await say(ok ? TX.mix.right : TX.mix.other); if (!ok || i === 0) await say(TX.mix.near); want(null); await away(g);
  }
  /** Stage 5: this shade is wanted. How many drops of each paint? The child tries it out and compares. */
  async function recipe(id, i) {
    const all = i < 2 ? [[1, 1], [2, 1], [1, 2]] : [[1, 1], [2, 1], [1, 2], [3, 1], [1, 3]], r = pick(all.filter(v => share(v) !== recipe.last)), target = shade(id, share(r)), list = all.length > 3 ? shuffle([r, ...shuffle(all.filter(v => v !== r)).slice(0, 2)]) : all; recipe.last = share(r); want(blob(target)); ask = TX.mix.many; line = TX.mix.many;
    for (let k = 0; ; k++) {
      empty(); paints.forEach(q => q.removeFromParent()); paints = []; await say(k ? TX.mix.off : TX.mix.this); let mine = null; const choose = new Promise(res => { cards(list, v => dots(id, v), r, async (v, btn, e) => { mine = v; e.classList.add('wait'); btn.classList.add('yes'); await wait(500); bye(e); res(); }).children[list.indexOf(r)].classList.toggle('hint', k > 1); }); if (!on && !k) { await intro(); helps(); } say(line); await choose;
      const color = shade(id, share(mine)), [a, b] = RECIPE[id]; un.c.value.copy(color); need = mine[0] + mine[1]; await offer([...Array(mine[0]).fill(a), ...Array(mine[1]).fill(b)]); await work(TX.mix.put);
      if (mine === r) { const g = await born(id, css(color)); await say(TX.mix.same); if (!i) await say(TX.mix.near); want(null); await away(g); return; }
      wrong++; un.water.value.copy(color); sfx.soft(); sign.classList.add('pair'); sign.innerHTML = blob(target) + blob(color); await wait(1400); await tween(700, q => { un.water.value.copy(color).lerp(new THREE.Color('#a8def5'), q); un.mixd.value = 1 - q; un.ra.value = un.rb.value = 1 - q; }); sign.classList.remove('pair'); want(blob(target));
    }
  }
  const round = { done: null }, kind = [guess, find, find, more, recipe][stage - 1];
  (async () => { await wait(400); for (const [i, id] of order.entries()) { await kind(id, i); paints.forEach(q => q.removeFromParent()); } puddle.forEach(g => { g.userData.s.happy = 1; }); sfx.yay(); await say(TX.mix.end); note('mix', wrong); finish(); })();
  function stir(x, y) {
    const q = onPlane(x, y, F); if (!q || !inPond(q)) { ang = null; return; } un.poke.value.set(q.x, -q.z, 1); sfx.stir(x, y); const a = Math.atan2(q.z, q.x), r = Math.hypot(q.x, q.z); let d = ang === null ? 0 : Math.atan2(Math.sin(a - ang), Math.cos(a - ang)); ang = a; if (r < .5) d = Math.sign(spin || 1) * .05; spin += (d * 6 - spin) * .25; stirred += Math.min(.25, Math.abs(d) + .012); idle = 0;
    un.mixd.value = Math.min(1, Math.max(0, stirred / 11) ** 1.4); if (stirred >= 11 && phase === 'stir') { phase = 'wait'; un.mixd.value = 1; round.done(); }
  }
  return {
    hint() { const c = toScreen(pond), q = shuffle(paints).find(p => !p.userData.used); return phase === 'pour' && q ? { drag: [toScreen(q), c] } : phase === 'stir' ? { stir: c, r: Math.min(W, H) * .13 } : null; },
    resize() { cam(); const at = spots(paints.length || 1); paints.forEach((q, i) => { q.userData.home.set(...at[i]); if (!q.userData.used && drag.held !== q) q.position.copy(q.userData.home); }); },
    down(x, y) { if (phase === 'stir') { ang = null; stir(x, y); } else drag.down(x, y); }, move(x, y) { if (phase === 'stir') stir(x, y); else drag.move(x, y); }, up(x, y) { ang = null; drag.up(x, y); },
    update(dt, t) { un.t.value = t; un.turn.value += spin * dt; spin *= Math.exp(-dt * .9); un.poke.value.z *= Math.exp(-dt * 1.6); paints.forEach((q, i) => { if (q.userData.used) return; q.rotation.y = Math.sin(t * 1.2 + i) * .3; if (q.userData.wink && phase === 'pour' && drag.held !== q) q.position.y = q.userData.home.y + Math.abs(Math.sin(t * 4)) * .6; }); puddle.forEach(g => g.userData.tick(dt, t)); if (/pour|stir/.test(phase) && !drag.held && (idle += dt) > 11) { idle = 0; say(line); } },
  };
});
