// Bubbles: pop only the color that was called; the others fly away. At the end one giant rainbow bubble.
import { THREE, define, camera, fit, tween, wait, ease, el, onPlane, toScreen, pxPer, W, H } from './world.js';
import { sky } from './sky.js';
import { say } from './voice.js';
import { sfx, ambient } from './sfx.js';
import { S, note } from './store.js';
import { BY, IDS, TX, shuffle, pick } from './data.js';
import { PIC } from './things.js';
import { guide, helpButton } from './guide.js';
import { fireworks } from './fireworks.js';
const geo = new THREE.SphereGeometry(1, 40, 28); geo.userData.keep = true;
const skin = (c, film = .2) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { c: { value: new THREE.Color(c) }, t: { value: 0 }, film: { value: film } }, vertexShader: 'varying vec3 n, v; varying vec3 o; uniform float t; void main(){ vec3 p = position; p *= 1. + .02 * sin(t * 2.3 + p.y * 3.) + .015 * sin(t * 3.1 + p.x * 4.); o = p; vec4 q = modelViewMatrix * vec4(p, 1.); n = normalize(normalMatrix * normal); v = normalize(-q.xyz); gl_Position = projectionMatrix * q; }',
  fragmentShader: 'varying vec3 n, v, o; uniform vec3 c; uniform float t, film; void main(){ float d = max(dot(normalize(n), normalize(v)), 0.), f = pow(1. - d, 1.7); vec3 rain = .5 + .5 * cos(6.2832 * (f * 1.6 + o.y * .35 + sin(o.x * 2. + t * .5) * .16 + vec3(0., .33, .67))); vec3 k = mix(c, rain, film * (.35 + .65 * f)); float a = .74 + .26 * f; vec3 h = normalize(n) ; float s = smoothstep(.965, .99, dot(h, normalize(vec3(-.42, .56, .71)))) + .55 * smoothstep(.985, .995, dot(h, normalize(vec3(.45, -.5, .74)))); k = mix(k, vec3(1.), min(1., s)); gl_FragColor = vec4(k, min(1., a + s));\n#include <colorspace_fragment>\n}' });
const SETS = [['red', 'yellow', 'blue', 'green'], ['green', 'orange', 'purple', 'blue'], ['blue', 'orange', 'green', 'purple'], ['yellow', 'purple', 'green', 'red'], ['orange', 'indigo', 'green', 'yellow']];
// what has to be popped: one color; two colors; every color but one; two colors in turn
const PLAN = { 1: ['one', 'one', 'one'], 2: ['one', 'one', 'one'], 3: ['one', 'two', 'two'], 4: ['two', 'not', 'not'], 5: ['not', 'turns', 'turns'] };
define('pop', ({ stage = S.stage.pop, colors = stage > 1 ? 4 : S.level.pop, plan = PLAN[stage], rounds = plan.length }, { root, finish }) => {
  const each = plan.some(k => k !== 'one') ? 6 : 5, kind = i => plan[i] ?? 'one'; let now = 'one', pair = [], turn = 0;
  const ok = c => now === 'one' ? c === want : now === 'two' ? pair.includes(c) : now === 'not' ? c !== want : c === pair[turn % 2], ask = () => now === 'one' ? TX.call(want) : now === 'two' ? `${TX.pop.two} ${TX.name(pair[0])} ${TX.name(pair[1])}` : now === 'not' ? `${TX.pop.not} ${TX.name(want)}` : `${TX.pop.turns} ${TX.name(pair[0])} ${TX.name(pair[1])} ${TX.pop.order}`;
  sky.show('meadow'); sky.focus(0, 0, 12); ambient('meadow', .4); const set = pick(SETS).slice(0, colors), calls = []; while (calls.length < rounds) calls.push(...shuffle(set)); calls.length = rounds; if (calls[2] === calls[1]) calls[2] = calls[0];
  const list = []; let want = calls[0], got = 0, on = false, born = 0, idle = 0, vw = 9, vh = 6, big = null, win = null, fire = null, party = false, wrong = 0, since = 0, all = 0; const Y = 7.6;
  const cam = () => { const k = W > H ? fit(18, 11.4) : fit(11, 18); camera.position.set(0, Y - 4.2, k); camera.lookAt(0, Y, 0); camera.updateMatrixWorld(); vh = Math.tan(camera.fov * Math.PI / 360) * k; vw = vh * W / H; }; cam();
  function make(c) { const m = new THREE.Mesh(geo, skin(BY[c].hex)), r = .92 + Math.random() * .3; let x = 0; for (let i = 0; i < 12; i++) { x = (Math.random() * 2 - 1) * (vw - 1.9); if (list.every(b => b.position.y > Y - vh + 2.6 || Math.abs(b.position.x - x) > 2.2)) break; } m.position.set(x, Y - vh - 1.2, Math.random() * -1.5); m.scale.setScalar(r); m.renderOrder = 3; m.userData = { c, r, v: .95 + Math.random() * .5, w: Math.random() * 6 }; root.add(m); list.push(m); }
  const drop = m => { list.splice(list.indexOf(m), 1); m.removeFromParent(); m.material.dispose(); };
  function burstAt(m, n = 9) { const s = toScreen(m); for (let i = 0; i < n; i++) { const d = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: BY[m.userData.c]?.hex ?? '#fff', transparent: true })); const a = i / n * 6.283, r = m.scale.x, p = m.position.clone(); d.scale.setScalar(.09 * r + .03); root.add(d); tween(480, k => { d.position.set(p.x + Math.cos(a) * r * (1 + k * .7), p.y + Math.sin(a) * r * (1 + k * .7) - k * k * 1.2, p.z); d.material.opacity = 1 - k; }, ease.out).then(() => { d.removeFromParent(); d.material.dispose(); }); } return s; }
  const row = el('<ul class="count"></ul>'), sign = el('<i class="wanted"></i>'), rowOf = () => { row.innerHTML = '<li></li>'.repeat(each); sign.className = `wanted ${now}`; sign.innerHTML = (now === 'one' || now === 'not' ? [want] : pair).map(c => `<img src="${PIC[c]}" alt="">`).join('') + (now === 'not' ? '<svg viewBox="0 0 100 100"><path d="M14 86 86 14" stroke="#e8322b" stroke-width="11" stroke-linecap="round"/></svg>' : now === 'turns' ? '<svg class="arrow" viewBox="0 0 100 40"><path d="M8 20H86M68 6 88 20 68 34" fill="none" stroke="#27306b" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/></svg>' : ''); };
  const intro = () => guide([{ say: TX.pop.guide[0] }, { say: TX.pop.guide[1], at: () => { const m = list.find(b => b.position.y > Y - vh + 1); return [m ? toScreen(m) : { x: W * .5, y: H * .5 }]; } }, { say: TX.pop.guide[2] }]); let help = null; sign.hidden = true;
  (async () => {
    set.forEach(c => make(c)); await wait(1500); await intro(); help = helpButton(async () => { on = false; await intro(); on = true; say(ask()); });
    for (const [i, c] of calls.entries()) { want = c; now = kind(i); pair = [c, pick(set.filter(q => q !== c && !(['blue', 'indigo'].includes(q) && ['blue', 'indigo'].includes(c))))]; turn = 0; got = 0; rowOf(); sign.hidden = false; on = false; if (i && now !== kind(i - 1)) sfx.shimmer(); await say(ask()); on = true; idle = 0; await new Promise(r => { win = r; }); on = false; sfx.ding(); await say(TX.pop.good); if (i < rounds - 1) await wait(300); }
    help.remove(); row.hidden = sign.hidden = true; for (const m of [...list]) { m.userData.v = 5; } await wait(900);
    big = new THREE.Mesh(geo, skin('#ffffff', 1)); big.renderOrder = 4; big.position.set(0, Y - vh - 4, 0); big.scale.setScalar(Math.min(vw, vh) * .56); big.userData = { c: null }; root.add(big); sfx.shimmer(); await tween(2200, k => { big.position.y = Y - vh - 4 + (vh + 3.6) * k; }, ease.out); await say(TX.pop.giant); on = true; idle = 0; say(TX.pop.now); const at = await new Promise(r => { win = r; }); on = false; await show(at); await say(TX.pop.end); note('pop', Math.floor(all / 2)); finish();
  })();
  /** The giant bubble bursts into the seven colors, a rocket of every color follows, and at the end a whole rainbow. A finger that taps the sky sends up one more. */
  async function show(at) {
    const r = Math.min(vw, vh), wide = W > H; fire = fireworks(root); fire.night(true); fire.burst(at, 'rings', r * .95); sfx.yay(); await wait(950); party = true;
    for (const [i, c] of IDS.entries()) { const k = i / 6; fire.shoot(new THREE.Vector3((k * 2 - 1) * vw * (wide ? .74 : .6), Y + vh * (wide ? .12 + .42 * Math.sin(k * Math.PI) : [.1, .5, -.15, .62, .2, .5, .05][i]), 0), r * (wide ? .42 : .5), c, Y - vh); sfx.note(i, false, .8); await wait(400); }
    await wait(1050); fire.burst(new THREE.Vector3(0, Y - vh * (wide ? .5 : .1), 0), 'bow', Math.min(vw * .82, vh * 1.25)); sfx.shimmer(); await wait(1900); party = false; fire.night(false); await wait(500);
  }
  return {
    hint(wrong) { if (!on) return null; if (big) return { tap: toScreen(big) }; const l = list.map(m => [toScreen(m), m]).filter(([s, m]) => s.y > 30 && s.y < H - 30 && ok(m.userData.c) !== !!wrong && !list.some(o => o !== m && o.position.distanceTo(m.position) < 1.9)); return l.length ? { tap: l[0][0] } : null; },
    resize: cam,
    down(x, y) {
      if (big && on) { const s = toScreen(big); if (Math.hypot(s.x - x, s.y - y) < big.scale.x * pxPer(big.position) * 1.1) { sfx.bigpop(); burstAt(big, 26); const at = big.position.clone(); big.visible = false; big = null; win(at); } return; }
      if (party) { const p = onPlane(x, y, new THREE.Plane(new THREE.Vector3(0, 0, 1), 0)); if (p) fire.shoot(p, Math.min(vw, vh) * .34, pick(IDS), Y - vh, true); return; }
      let best = null, bd = 26; for (const m of list) { const s = toScreen(m), d = Math.hypot(s.x - x, s.y - y) - m.scale.x * pxPer(m.position); if (d < bd) { bd = d; best = m; } } if (!best) return; idle = 0;
      if (!ok(best.userData.c) || !on) { best.userData.push = 1; best.userData.vx = Math.sign(best.position.x - (x / W * 2 - 1) * vw || 1) * 1.6; sfx.boing(); if (on) all++; if (on && ++wrong % 2 && since > 2.5) { since = 0; say(now === 'turns' && pair.includes(best.userData.c) ? `${TX.pop.other} ${TX.name(pair[turn % 2])}` : TX.pop.no); } return; }
      sfx.pop(1.15 - best.scale.x * .2); sfx.note(got, true, .3); burstAt(best); drop(best); got++; turn++; const dotE = row.children[got - 1]; dotE.classList.add('on'); if (now !== 'one') { dotE.style.background = dotE.style.borderColor = BY[best.userData.c].hex; } if (got >= each) { on = false; win(); }
    },
    update(dt, t) {
      fire?.update(dt); born -= dt; since += dt; const cap = W > H ? 9 : 7, n = list.filter(b => ok(b.userData.c)).length; if (!big && row.hidden === false && born < 0 && list.length < cap) { born = .75; make(n < 2 ? pick(set.filter(ok)) : now === 'not' && !list.some(b => b.userData.c === want) ? want : now === 'turns' && Math.random() < .5 ? pick(pair) : pick(set)); }
      for (const m of [...list]) { const u = m.userData; m.material.uniforms.t.value = t + u.w; u.push = (u.push ?? 0) * Math.exp(-dt * 2); m.position.y += dt * (u.v + u.push * 1.5); m.position.x += dt * (Math.sin(t * .8 + u.w) * .35 + (u.vx ?? 0)); u.vx = (u.vx ?? 0) * Math.exp(-dt * 1.4); m.position.x = Math.max(-vw + 1.1, Math.min(vw - 1.1, m.position.x)); const q = 1 + .12 * u.push * Math.sin(t * 24); m.scale.set(u.r * q, u.r * (2 - q), u.r); if (m.position.y > Y + vh + 1.4) drop(m); }
      if (big) { big.material.uniforms.t.value = t; big.position.x = Math.sin(t * .7) * .4; } if (on && (idle += dt) > 9) { idle = 0; say(big ? TX.pop.now : now === 'turns' ? TX.name(pair[turn % 2]) : ask()); }
    },
  };
});
