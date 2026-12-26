// Build a rainbow: arches from the biggest to the smallest. Then one flies away: which one is missing?
import { THREE, define, camera, fit, tween, wait, ease, el, burst, toScreen, cast, dragger, W, H } from './world.js';
import { sky, cloud } from './sky.js';
import { gloss } from './shapes.js';
import { askColor } from './ask.js';
import { say } from './voice.js';
import { sfx, ambient } from './sfx.js';
import { S, note } from './store.js';
import { BY, TX, shuffle, pick } from './data.js';
import { guide, helpButton } from './guide.js';
const SETS = { 4: ['red', 'yellow', 'green', 'blue'], 5: ['red', 'orange', 'yellow', 'green', 'blue'], 7: ['red', 'orange', 'yellow', 'green', 'blue', 'indigo', 'purple'] };
/** Half a ring with round edges, like a wooden toy. */
function arch(ro, ri, d = 1.3) { const s = new THREE.Shape(); s.absarc(0, 0, ro, 0, Math.PI, false); s.lineTo(-ri, 0); s.absarc(0, 0, ri, Math.PI, 0, true); s.closePath(); const b = .09, g = new THREE.ExtrudeGeometry(s, { depth: d - b * 2, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelOffset: -b, bevelSegments: 4, curveSegments: 40 }); g.translate(0, 0, -d / 2 + b); return g; }
// what happens after the rainbow is built: one color flies away, two at once, or two change places. Stage 5 builds the second rainbow, with its colors in the other order.
const PLAN = { 1: ['one', 'one'], 2: ['one', 'one'], 3: ['one', 'two', 'two'], 4: ['two', 'swap', 'swap'], 5: ['swap', 'swap'] };
const arcs = (r, d, w) => SETS[7].map((c, i) => `<path d="M${50 - r - i * d} 56A${r + i * d} ${r + i * d} 0 0 1 ${50 + r + i * d} 56" fill="none" stroke="${BY[c].hex}" stroke-width="${w}"/>`).join('');
/** For the edge of the screen: the rainbow as it should be, and the two rainbows one above the other. */
const SMALLBOW = `<svg viewBox="0 0 100 58">${arcs(46, -5, 5.4)}</svg>`, TWOBOWS = `<svg viewBox="0 0 100 58">${arcs(26, -2.8, 3)}${arcs(32, 2.6, 2.8)}</svg>`;
define('stack', ({ stage = S.stage.stack, n = stage > 1 ? 7 : S.level.stack, plan = PLAN[stage], other = stage > 4 }, { root, finish }) => {
  sky.show('meadow'); sky.focus(0, 1, 12); ambient('meadow', .35); const set = other ? [...SETS[7]].reverse() : SETS[n] ?? SETS[5]; let wrong = 0, taps = null, goals = new Set(), sign = null; const w = n > 5 ? .64 : n > 4 ? .82 : .95, R0 = n > 5 ? 5.4 : 5.1, Y = .75;
  const base = cloud(5, 11, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, emissive: '#dfe9f6', emissiveIntensity: .3 })); base.scale.set(3.5, 1.35, 1.5); base.position.set(0, .05, 0); base.receiveShadow = true; root.add(base);
  const parts = set.map((c, i) => { const ro = R0 - i * w, m = new THREE.Mesh(arch(ro, ro - w + .03), gloss({ color: BY[c].hex, roughness: .42, clearcoat: .45 })); m.castShadow = m.receiveShadow = true; const ghost = new THREE.Mesh(m.geometry, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .26, depthWrite: false })); ghost.position.set(0, Y, 0); ghost.scale.set(1, 1, .2); root.add(m, ghost); Object.assign(m.userData, { c, i, ghost, ro, r: ro * .62, mid: new THREE.Vector3(0, ro * .5, 0), small: 1 }); return m; });
  const SMALL = n > 5 ? .4 : .45, wide = () => W > H; let next = 0, on = false, idle = 0, step = 0, ask = null; const mix = shuffle(parts.map((_, i) => i));
  /** Where the arches wait: in two columns beside the cloud, or under it on an upright screen. */
  function place() { const l = mix.filter(i => i !== parts.length); if (wide()) { const col = [[], []]; l.forEach((i, k) => col[k % 2].push(i)); col.forEach((q, side) => { const h = q.map(i => parts[i].userData.ro * SMALL + .6), all = h.reduce((a, b) => a + b, 0); let y = 4.15 + all / 2; q.forEach((i, k) => { y -= h[k]; const x = side ? 9 : -9; parts[i].userData.home = new THREE.Vector3(x, Math.max(.15, y), 1.6); }); }); } else l.forEach((i, k) => { parts[i].userData.home = new THREE.Vector3((k % 2 ? 1 : -1) * 3.1, -3.4 - (k >> 1) * 2.75, 2.2); }); }
  place(); parts.forEach(m => { m.position.copy(m.userData.home); m.scale.setScalar(SMALL); m.rotation.z = (Math.random() - .5) * .16; });
  // on an upright screen the arches wait in front of a plain green slope
  const slope = new THREE.Mesh(new THREE.PlaneGeometry(90, 40).translate(0, -19.9, -1.6), new THREE.MeshBasicMaterial({ color: '#86dc62', toneMapped: false, fog: false })); root.add(slope);
  const cam = () => { slope.visible = !wide(); const k = wide() ? fit(25.5, 13) : fit(13.4, 24); camera.position.set(0, wide() ? 4.4 : 1.2, k); camera.lookAt(0, wide() ? 3.4 : -.9, 0); camera.updateMatrixWorld(); }; cam();
  const grow = (m, to, ms = 220) => { const a = m.scale.x, r = m.rotation.z; tween(ms, k => { m.scale.setScalar(a + (to - a) * k); m.rotation.z = r * (1 - k); }); };
  const drag = dragger(() => parts.filter(m => !m.userData.done), {
    r: 60, can: () => on && step === 0, pick(m) { sfx.lift(); idle = 0; m.position.z = 2.4; const o = m.userData.mid; o.y = m.userData.ro * .5; grow(m, 1); },
    drop(m) { const p = m.position, u = m.userData, close = Math.abs(p.x) < 3.3 && p.y > -2.6 && p.y < 5.2; if (!close) return back(m); if (u.i !== next) { on = false; wrong++; sfx.wobble(); const a = p.clone(); (async () => { await tween(260, k => { m.position.set(a.x * (1 - k), a.y + (Y + .4 - a.y) * k, 1.7); }); await tween(700, k => { m.rotation.z = Math.sin(k * 25) * .07 * (1 - k); }, ease.line); back(m); on = true; })(); return say(`${TX.stack.small} ${TX.stack.big}`); } put(m); },
  });
  function back(m) { const a = m.position.clone(); grow(m, SMALL); tween(420, k => m.position.lerpVectors(a, m.userData.home, k)); }
  async function put(m) {
    const u = m.userData, a = m.position.clone(); u.done = true; next++; idle = 0; await tween(260, k => m.position.set(a.x * (1 - k), a.y + (Y - a.y) * k, a.z * (1 - k))); sfx.snap(); sfx.note(BY[u.c].i); u.ghost.visible = false; const s = toScreen(new THREE.Vector3(0, Y + u.ro, 0)); burst(s.x, s.y, 8); tween(400, k => { m.scale.setScalar(1 + .05 * Math.sin(k * 3.14)); }, ease.line);
    if (next < parts.length) return say(`${TX.name(u.c)} ${TX.stack.next}`); on = false; await say(TX.name(u.c)); end();
  }
  async function end() {
    step = 1; sfx.yay(); burst(W / 2, H * .4, 34); parts.forEach((m, i) => wait(i * 110).then(() => { sfx.note(BY[m.userData.c].i); tween(500, k => { m.position.y = Y + Math.sin(k * 3.14) * .7; }, ease.line); })); await say(TX.stack.done); help?.remove();
    const veil = cloud(9, 12, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, emissive: '#e4edf8', emissiveIntensity: .5 })); veil.scale.set(5.2, 5.6, 1.4); root.add(veil); let was = null;
    for (const kind of plan) {
      if (kind === 'swap') { await swap(); continue; } if (kind === 'two') { await two(); continue; }
      veil.position.set(-30, 2.6, 3.6); sfx.whoosh(); await tween(1100, k => { veil.position.x = -30 + 30 * k; }, ease.out); const list = parts.filter(m => m !== was), m = was = pick(list), i = m.userData.i; m.visible = false; m.userData.ghost.visible = true; await wait(350); sfx.whoosh(); await tween(1100, k => { veil.position.x = 30 * k * k; }, ease.line);
      await say(TX.stack.gone); await wait(250); const other = shuffle(set.filter(c => c !== m.userData.c)).slice(0, 2); let miss = 0;
      await new Promise(res => { ask = askColor(shuffle([m.userData.c, ...other]), async (c, b) => { if (c !== m.userData.c) { ask.nope(b); miss++; wrong++; if (miss > 1) ask.find(m.userData.c).classList.add('hint'); return say(`${TX.name(c)} ${TX.stack.no}`); } ask.lock(); b.classList.add('yes'); sfx.ding(); m.visible = true; m.position.set(0, 9, 0); ask.close(); tween(700, k => { m.position.y = 9 + (Y - 9) * k; }, ease.back).then(() => { m.userData.ghost.visible = false; sfx.snap(); sfx.note(BY[c].i); }); await say(`${TX.yes} ${TX.is(c)}`); res(); }); say(TX.stack.which); });
    }
    veil.visible = false; sfx.yay(); burst(W / 2, H * .4, 34); await say(TX.hooray); note('stack', wrong); finish();
    /** The cloud comes, does something behind itself, and goes on. */
    async function pass(fn) { veil.visible = true; veil.position.set(-30, 2.6, 3.6); sfx.whoosh(); await tween(1100, k => { veil.position.x = -30 + 30 * k; }, ease.out); fn(); await wait(350); sfx.whoosh(); await tween(1100, k => { veil.position.x = 30 * k * k; }, ease.line); }
    /** Two colors are missing at the same time. */
    async function two() {
      const [a, b] = shuffle(parts), left = new Set([a, b]); was = a; await pass(() => { for (const m of left) { m.visible = false; m.userData.ghost.visible = true; } }); await say(TX.stack.two); await wait(250); let miss = 0;
      await new Promise(res => { ask = askColor(shuffle([a, b, ...shuffle(parts.filter(m => m !== a && m !== b)).slice(0, 2)]).map(m => m.userData.c), async (c, btn) => {
        const m = [...left].find(q => q.userData.c === c); if (!m) { ask.nope(btn); miss++; wrong++; if (miss > 1) left.forEach(q => ask.find(q.userData.c).classList.add('hint')); return say(`${TX.name(c)} ${TX.stack.no}`); }
        left.delete(m); btn.classList.remove('hint'); btn.classList.add('yes'); btn.disabled = true; sfx.ding(); m.visible = true; m.position.set(0, 9, 0); const last = !left.size; if (last) { ask.lock(); ask.close(); } tween(700, k => { m.position.y = 9 + (Y - 9) * k; }, ease.back).then(() => { m.userData.ghost.visible = false; sfx.snap(); sfx.note(BY[c].i); });
        const said = await say(last ? `${TX.yes} ${TX.is(c)}` : `${TX.is(c)} ${TX.mix.more}`); if (last) res(said);
      }); say(TX.stack.both); });
    }
    /** Two colors have changed places. The little rainbow at the edge shows the order of the first rainbow. */
    async function swap() {
      let i, j; do { i = Math.random() * 7 | 0; j = Math.random() * 7 | 0; } while (Math.abs(i - j) < (stage > 4 ? 1 : 2) || [i, j].sort().join() === was); was = [i, j].sort().join(); const pair = [parts[i], parts[j]], hue = m => new THREE.Color(BY[m.userData.c].hex), paint = k => { const [a, b] = pair.map(hue); pair[0].material.color.lerpColors(a, b, k); pair[1].material.color.lerpColors(b, a, k); }, seen = m => m === pair[0] ? pair[1].userData.c : m === pair[1] ? pair[0].userData.c : m.userData.c;
      sign ??= el('<i class="wanted small"></i>'); sign.innerHTML = SMALLBOW; await pass(() => paint(1)); await say(TX.stack.moved); const left = goals = new Set(pair); let miss = 0, busy = false; line = TX.stack.tap; say(line); idle = 0;
      await new Promise(res => { taps = async m => {
        if (busy) return; idle = 0; const c = seen(m), good = left.has(m); sfx.note(BY[c].i); tween(480, k => { m.position.z = Math.sin(k * 3.14) * .8; }, ease.line); if (!good) { busy = true; miss++; wrong++; if (miss > 1) left.forEach(q => { q.userData.wink = 1; }); await say(`${TX.name(c)} ${pair.includes(m) ? TX.mix.more : TX.stack.no}`); busy = false; return; }
        left.delete(m); m.userData.wink = 0; m.material.emissive = hue(m); m.material.emissiveIntensity = .35; const s = toScreen(new THREE.Vector3(0, Y + m.userData.ro, 0)); burst(s.x, s.y, 10); if (left.size) { say(`${TX.name(c)} ${TX.mix.more}`); return; } busy = true; taps = null; await say(TX.name(c)); res(); }; }); pair.forEach(m => { m.material.emissiveIntensity = 0; m.userData.wink = 0; }); sfx.shimmer(); await tween(900, k => paint(1 - k)); pair.forEach(m => sfx.note(BY[m.userData.c].i)); sfx.snap(); await say(TX.stack.back);
    }
  }
  if (other) sign = el(`<i class="wanted small">${TWOBOWS}</i>`); let line = ''; const intro = () => guide([...(other ? TX.stack.second.map(t => ({ say: t })) : [{ say: TX.stack.guide[0] }]), { say: TX.stack.guide[1], at: () => [toScreen(new THREE.Vector3().copy(parts[next].position).add(new THREE.Vector3(0, parts[next].userData.ro * SMALL * .8, 0)))] }, { say: TX.stack.guide[2], how: 'drag', at: () => { const m = parts[next]; return [toScreen(new THREE.Vector3().copy(m.position).add(new THREE.Vector3(0, m.userData.ro * SMALL * .8, 0))), toScreen(new THREE.Vector3(0, Y + m.userData.ro * .8, 0))]; } }]);
  let help = null; (async () => { await wait(500); await intro(); help = helpButton(async () => { on = false; await intro(); on = true; }); on = true; say(TX.turn); })();
  const top = (m, k) => toScreen(new THREE.Vector3(m.position.x, m.position.y + m.userData.ro * k * m.scale.x, m.position.z));
  return {
    hint(wrong) { if (taps) { const m = wrong ? parts.find(q => !goals.has(q) && q.material.emissiveIntensity < .1) : [...goals][0]; return !m ? null : { tap: toScreen(new THREE.Vector3(0, Y + m.userData.ro - w / 2, .7)) }; } const m = on && step === 0 && !drag.held && parts.filter(q => !q.userData.done)[wrong ? 1 : 0]; return m ? { drag: [top(m, .8), toScreen(new THREE.Vector3(0, Y + m.userData.ro * .5, 0))] } : null; },
    resize() { place(); parts.forEach(m => { if (!m.userData.done && drag.held !== m) m.position.copy(m.userData.home); }); cam(); },
    down: (x, y) => drag.down(x, y), move: (x, y) => drag.move(x, y), up: (x, y) => drag.up(x, y),
    tap(x, y) { if (!taps) return; const h = cast(x, y, parts, false); if (h) taps(h.object); },
    update(dt, t) { if (taps && (idle += dt) > 15) { idle = 0; say(line); } parts.forEach(m => { const u = m.userData; if (u.wink) m.material.emissiveIntensity = .16 + .16 * Math.sin(t * 6); if (!u.done && m !== drag.held && on && u.i === next && idle > 8) m.rotation.z = Math.sin(t * 9) * .05; u.ghost.material.opacity = u.i === next && step === 0 ? .6 + .2 * Math.sin(t * 4) : .24; }); if (on && step === 0 && !drag.held && (idle += dt) > 15) { idle = 7; say(TX.stack.big); } },
  };
});
