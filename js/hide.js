// Color hide and seek: one flower or balloon has a slightly different shade; and raindrops hide under clouds that change places.
import { THREE, define, tween, wait, ease, el, burst, toScreen, pxPer, look, W, H } from './world.js';
import { sky, cloud, ground } from './sky.js';
import { gloss, melt, ball, tube, pill, lathe, cone, bend } from './shapes.js';
import { makeDrop } from './drop.js';
import { colors } from './puzzle.js';
import { say } from './voice.js';
import { sfx, ambient } from './sfx.js';
import { S, note } from './store.js';
import { BY, IDS, TX, shuffle, pick } from './data.js';
import { guide, helpButton } from './guide.js';
// n: how many there are, step: how much lighter or darker the odd one is, odd: how many odd ones | drops and clouds, how often two clouds change places
const PLAN = {
  1: { n: 8, step: 19, odd: 1, seek: [[2, 3, 0], [3, 3, 0]] }, 2: { n: 12, step: 15, odd: 1, seek: [[3, 4, 0], [4, 4, 0]] }, 3: { n: 16, step: 12, odd: 1, seek: [[3, 3, 1], [3, 4, 2]] }, 4: { n: 20, step: 9.5, odd: 1, seek: [[3, 4, 2], [4, 4, 3]] }, 5: { n: 24, step: 8, odd: 2, seek: [[4, 4, 3], [4, 4, 4]] },
};

/* ---------- a shade that is a little lighter or darker, as the eye sees it (CIE Lab) ---------- */
const f = t => t > .008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116, g = t => t ** 3 > .008856 ? t ** 3 : (t - 16 / 116) / 7.787;
export function lab(c) { const { r, g: q, b } = c, X = f((.4124 * r + .3576 * q + .1805 * b) / .9505), Y = f(.2126 * r + .7152 * q + .0722 * b), Z = f((.0193 * r + .1192 * q + .9505 * b) / 1.089); return [116 * Y - 16, 500 * (X - Y), 200 * (Y - Z)]; }
function unlab([l, a, b]) { const y = (l + 16) / 116, X = .9505 * g(y + a / 500), Y = g(y), Z = 1.089 * g(y - b / 200), k = v => Math.max(0, Math.min(1, v)); return new THREE.Color(k(3.2406 * X - 1.5372 * Y - .4986 * Z), k(-.9689 * X + 1.8758 * Y + .0415 * Z), k(.0557 * X - .204 * Y + 1.057 * Z)); }
/** step > 0: lighter. */
export const shift = (id, step) => { const [l, a, b] = lab(new THREE.Color(BY[id].hex)), k = 1 - Math.abs(step) * .006; return unlab([l + step, a * k, b * k]); };

// In the light of the scene some colors change less than others. These factors [darker, lighter] make every step look equally large on the screen (measured by tools/t-shade.mjs); 0 = cannot be seen well, not used.
const EYE = { flower: { red: [1, .66], orange: [.97, .72], yellow: [1.27, 0], green: [.74, .87], blue: [1.28, .93], indigo: [0, .9], purple: [.86, .6] }, balloon: { red: [1.2, .8], orange: [0, .71], yellow: [0, 0], green: [.69, 1.03], blue: [1.28, .85], indigo: [0, .96], purple: [1.1, .8] } };
const once = {}, keep = (k, fn) => once[k] ??= (() => { const o = fn(); o.userData.keep = true; return o; })();
const green = () => keep('green', () => gloss({ vertexColors: true, roughness: .5, clearcoat: .3 }));
const MAKE = {
  // seen from above: the head looks at the child
  flower: mat => { const o = new THREE.Group(), head = new THREE.Mesh(keep('petals', () => melt([...Array(6)].map((_, i) => { const a = i / 6 * 6.2832; return [ball(1.3), '#fff', [Math.cos(a) * .56, 0, Math.sin(a) * .56, .44, .15, .33, 0, -a, .16]]; }))), mat), rest = new THREE.Mesh(keep('stem', () => melt([[ball(1.2), '#ffd95a', [0, .1, 0, .3, .17, .3]], [tube(.06, .08, 1.1, 10), '#3f9a45', [0, -.6, 0]], [ball(), '#4fae4e', [.42, -.85, .3, .42, .05, .18, 0, -.6, .3]], [ball(), '#4fae4e', [-.42, -.9, .25, .42, .05, .18, 0, .5, -.3]]])), green()); head.castShadow = rest.castShadow = head.receiveShadow = true; o.add(head, rest); return o; },
  balloon: mat => { const o = new THREE.Group(), b = new THREE.Mesh(keep('balloon', () => { const p = []; for (let i = 0; i <= 26; i++) { const a = -Math.PI / 2 + i / 26 * Math.PI, s = Math.sin(a); p.push([Math.max(.0001, Math.cos(a) * .78 * (1 + .1 * s)), s * .92 + (s < 0 ? s * s * -.12 : 0)]); } return melt([[lathe(p, 36), '#fff'], [cone(.12, .16, 14), '#fff', [0, -1.08, 0]]]); }), mat), rest = new THREE.Mesh(keep('cord', () => bend([[0, -1.1, 0], [.07, -1.45, 0], [-.05, -1.8, 0], [.03, -2.15, 0]], .02, 20)), keep('white', () => new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .6 }))); o.add(b, rest); return o; },
};

define('hide', ({ stage = S.stage.hide, plan = PLAN[stage], rounds = ['flower', 0, 'balloon', 1] }, { root, finish }) => {
  sky.show('meadow'); sky.focus(0, 0, 13); ambient('meadow', .5);
  let list = [], clouds = [], drops = [], cam = () => { }, place = () => { }, line = '', on = false, idle = 0, tap = null, redo = null, wrong = 0, taught = {}, target = null, t0 = 0; const wide = () => W > H, V = new THREE.Vector3();
  const row = el(`<ul class="count">${'<li></li>'.repeat(rounds.length)}</ul>`), box = new THREE.Group(); root.add(box);
  const mats = [], clear = () => { box.children.slice().forEach(o => { if (o.userData.body) { o.removeFromParent(); return; } o.removeFromParent(); }); mats.splice(0).forEach(m => m.dispose()); list = []; clouds = []; drops = []; target = null; };
  const at = o => toScreen(V.copy(o.position).add(o.userData.mid ?? V.clone().set(0, 0, 0)));

  /* ---------- one is a little different ---------- */
  let last = null;
  async function odd(kind) {
    clear(); const id = last = plan.color ?? pick(IDS.filter(c => c !== last && EYE[kind][c].some(Boolean))), e = EYE[kind][id], dir = plan.dir ?? pick([-1, 1].filter(d => e[d > 0 ? 1 : 0])), step = plan.step * dir * e[dir > 0 ? 1 : 0], look2 = c => { const m = gloss({ color: c, roughness: kind === 'balloon' ? .3 : .55, clearcoat: kind === 'balloon' ? .6 : .15, envMapIntensity: .45 }); mats.push(m); return m; }, same = look2(new THREE.Color(BY[id].hex)), other = look2(shift(id, step)), n = plan.n, spots = shuffle([...Array(n).keys()]).slice(0, plan.odd), left = new Set();
    for (let i = 0; i < n; i++) { const o = MAKE[kind](spots.includes(i) ? other : same); Object.assign(o.userData, { i, odd: spots.includes(i), ph: Math.random() * 6, ry: Math.random() * 1.05, s: 0, up: 0, jx: Math.random() - .5, jz: Math.random() - .5 }); if (o.userData.odd) left.add(o); box.add(o); list.push(o); }
    const flower = kind === 'flower'; place = () => {
      const free = W / (H * (wide() ? .8 : .7)), gx = flower ? 2.3 : 2.05, gy = flower ? 2.3 : 2.9; let c = 1, best = 1e9; for (let k = 2; k <= n; k++) { const r = Math.ceil(n / k), e = Math.abs(Math.log(k * gx / (r * gy * (flower ? .86 : 1)) / free)) + (k * r - n) * .06; if (e < best) { best = e; c = k; } } const r = Math.ceil(n / c), w = c * gx, h = r * gy;
      list.forEach((o, i) => { const y = i / c | 0, m = Math.min(c, n - y * c), x = (i % c - (m - 1) / 2) * gx + o.userData.jx * .34 + (m === c && r > 1 ? (y % 2 ? .25 : -.25) : 0), z = (y - (r - 1) / 2) * gy + o.userData.jz * .3; if (flower) o.position.set(x, ground(x, z) + 1.15, z); else o.position.set(x, 9 + (r - 1) / 2 * gy - y * gy + o.userData.jz * .3, 0); o.userData.y = o.position.y; });
      cam = () => flower ? look(0, 1.1, 0, w + .6, (h + .4) * .86, .98, { l: W * .05, r: W * .03, t: H * (wide() ? .15 : .17), b: H * .03 }) : look(0, 8.75, 0, w + .6, h + .3, .03, { l: W * .05, r: W * .03, t: H * (wide() ? .15 : .17), b: H * .03 }); cam();
    }; place(); sfx.bloop(2); await Promise.all(list.map((o, i) => wait(i * 40).then(() => { if (i % 3 === 0) sfx.grow(.35); return tween(520, k => { o.userData.s = k; }, ease.back); })));
    target = () => [...left]; line = plan.odd > 1 ? TX.hide.two : TX.hide.odd; const show = () => list.filter((_, i) => i % Math.ceil(n / 3) === 1).map(at), steps = [{ say: TX.hide.guide[1] }, { say: line }, { say: TX.hide.guide[2], at: show }]; redo = () => guide(steps); if (!taught.odd) { taught.odd = 1; await guide([...(taught.any ? [] : [{ say: TX.hide.guide[0] }]), ...steps]); taught.any = 1; } else say(line); on = true; idle = 0;
    let miss = 0; await new Promise(res => { tap = async o => {
      idle = 0; if (o.userData.odd) {
        if (!left.delete(o)) return; o.userData.wink = 0; sfx.ding(); tween(600, k => { o.userData.up = Math.sin(k * 3.14) * .5; }, ease.line); const s = at(o); burst(s.x, s.y, 12); if (left.size) { say(TX.mix.more); return; } on = false; tap = null; return res();
      }
      on = false; miss++; wrong++; sfx.soft(); tween(520, k => { o.rotation.z = Math.sin(k * 19) * .22 * (1 - k); }, ease.line); await say(TX.hide.same); if (miss > 1) left.forEach(q => { q.userData.wink = 1; }); on = true; idle = 0;
    }; });
    // the odd one and one of the others side by side, large: now the difference is easy to see
    const a = list.find(o => o.userData.odd), b = list.filter(o => !o.userData.odd).sort((p, q) => p.position.distanceTo(a.position) - q.position.distanceTo(a.position))[0], mid = list.reduce((v, o) => v.add(o.position), new THREE.Vector3()).divideScalar(n), front = flower ? new THREE.Vector3(0, 2.6, 1.6) : new THREE.Vector3(0, .3, 4), gap = wide() ? 1.9 : 1.3;
    sfx.yay(); for (const [o, sx] of [[a, -1], [b, 1]]) { const p = o.position.clone(), to = mid.clone().add(front).add(new THREE.Vector3(sx * gap, 0, 0)), ry = o.rotation.y; o.userData.free = true; tween(800, k => { o.position.lerpVectors(p, to, k); o.scale.setScalar(1 + k * (wide() ? .9 : .4)); o.rotation.y = ry * (1 - k); }); } list.forEach(o => { if (o !== a && o !== b) { const y = o.userData.s; tween(500, k => { o.userData.s = y * (1 - k * .45); }); } }); await wait(800); await say(step > 0 ? TX.hide.light : TX.hide.dark); await say(TX.hide.sharp); await Promise.all(list.map((o, i) => wait(i * 15).then(() => { const s = o.scale.x; o.userData.free = true; return tween(320, k => o.scale.setScalar(s * (1 - k) + .001)); })));
  }

  /* ---------- who is under which cloud? ---------- */
  const spotsOf = n => wide() ? [...Array(n)].map((_, i) => [(i - (n - 1) / 2) * (n > 3 ? 4.9 : 5.2), 0]) : n > 3 ? [[-2.35, -2.5], [2.35, -2.5], [-2.35, 2.5], [2.35, 2.5]] : [[-2.35, -2.3], [2.35, -2.3], [0, 2.5]];
  async function seek([nd, nc, swaps], again) {
    clear(); const ids = nd > 3 ? shuffle(IDS.filter(c => c !== 'indigo')).slice(0, nd) : colors(nd), over = stage > 1; let tint; do tint = shuffle(IDS).slice(0, nc); while (over && ids.some((c, i) => c === tint[i]));
    const seats = shuffle([...Array(nc).keys()]).slice(0, nd); clouds = [...Array(nc)].map((_, i) => { const m = new THREE.MeshStandardMaterial({ color: new THREE.Color('#ffffff').lerp(new THREE.Color(BY[tint[i]].hex), over ? .5 : 0), roughness: 1, emissive: over ? new THREE.Color(BY[tint[i]].hex) : new THREE.Color('#dfe9f6'), emissiveIntensity: over ? .12 : .3, envMapIntensity: .5 }); mats.push(m); const o = cloud(20 + i * 7, 10, m); o.castShadow = true; Object.assign(o.userData, { i, seat: i, up: 9, sh: 0, ph: i * 1.7 }); box.add(o); return o; });
    // a cloud never hides a raindrop of its own color, or the color would give it away
    ids.forEach((c, i) => { let s = seats[i]; const d = makeDrop(c); Object.assign(d.userData, { c, seat: s, cloud: clouds[s], out: false }); box.add(d); drops.push(d); }); if (over) for (let k = 0; k < 40 && drops.some(d => tint[d.userData.seat] === d.userData.c); k++) { const q = shuffle([...Array(nc).keys()]).slice(0, nd); drops.forEach((d, i) => { d.userData.seat = q[i]; d.userData.cloud = clouds[q[i]]; }); }
    const pos = i => { const [x, z] = spotsOf(nc)[i]; return [x, z]; }; let moving = false; place = () => { if (!moving) clouds.forEach(o => { [o.userData.x, o.userData.z] = pos(o.userData.seat); }); const s = wide() ? 1 : .8; drops.forEach(d => { const o = d.userData.cloud; if (!d.userData.goal) { d.position.x = o.userData.x; d.position.z = o.userData.z; d.position.y = ground(d.position.x, d.position.z); } d.scale.setScalar(s * (d.userData.k ?? 1)); }); cam = () => look(0, wide() ? 1.7 : 1.5, 0, wide() ? nc * (nc > 3 ? 4.9 : 5.2) + .8 : 9.6, wide() ? 5.6 : 10.4, wide() ? .16 : .5, { t: H * (wide() ? .2 : .2), b: H * .05 }); cam(); }; place();
    for (const d of drops) { d.userData.k = .01; d.scale.setScalar(.01); } for (const [i, d] of drops.entries()) { sfx.bloop(BY[d.userData.c].i); await tween(300, k => { d.userData.k = Math.max(.01, k); d.scale.setScalar((wide() ? 1 : .8) * Math.max(.01, k)); }, ease.back); d.userData.s.happy = 1; } await wait(500);
    const steps = [{ say: TX.hide.watch }, ...(swaps ? [{ say: TX.hide.swap }] : [])]; if (!taught.any) { taught.any = 1; await say(TX.hide.guide[0]); } const said = say(TX.hide.watch); await wait(700); drops.forEach(d => { d.userData.s.happy = 0; });
    for (const o of shuffle(clouds)) { const d = drops.find(q => q.userData.cloud === o); if (d) sfx.note(BY[d.userData.c].i); sfx.puff(.6); tween(950, k => { o.userData.up = 9 * (1 - k); }, ease.out).then(() => { o.userData.sh = 1; if (d) d.visible = false; }); await wait(620); } await said; await wait(500);
    if (swaps) { const moved = say(TX.hide.swap); await wait(1500); let was = ''; moving = true; for (let i = 0; i < swaps; i++) { let a, b; do [a, b] = shuffle(clouds); while ([a, b].map(o => o.userData.i).sort().join() === was || !drops.some(d => [a, b].includes(d.userData.cloud))); was = [a, b].map(o => o.userData.i).sort().join(); const A = a.userData, B = b.userData, [ax, az, bx, bz] = [A.x, A.z, B.x, B.z], nx = bz - az, nz = ax - bx, l = Math.hypot(nx, nz), r = Math.min(2.4, l * .4); sfx.glide(.8); await tween(stage > 4 ? 1150 : stage > 3 ? 1300 : 1600, k => { const s = Math.sin(k * 3.1416) * r; A.x = ax + (bx - ax) * k + nx / l * s; A.z = az + (bz - az) * k + nz / l * s; B.x = bx + (ax - bx) * k - nx / l * s; B.z = bz + (az - bz) * k - nz / l * s; }); [A.seat, B.seat] = [B.seat, A.seat]; await wait(260); } moving = false; place(); await moved; }
    const all = shuffle(drops); redo = null; for (const d of all) {
      const u = d.userData, me = u.cloud; let miss = 0; line = TX.hide.where(u.c); target = () => [me]; if (!taught.seek) { taught.seek = 1; await guide([{ say: line }, { say: TX.hide.guide[2], at: () => clouds.filter(o => !o.userData.gone).map(at) }]); } else say(line); redo = () => guide([{ say: line }, { say: TX.hide.guide[2], at: () => clouds.filter(o => !o.userData.gone).map(at) }]); on = true; idle = 0;
      await new Promise(res => { tap = async o => {
        if (!on || o.userData.gone) return; on = false; idle = 0; const v = o.userData, who = drops.find(q => q.userData.cloud === o && !q.userData.out); v.wink = 0; sfx.puff(.7); if (who) { place(); who.visible = true; who.position.y = ground(who.position.x, who.position.z); } const right = who === d;
        if (right) { v.gone = true; u.out = true; tween(1300, k => { v.up = 11 * k; }, ease.io).then(() => { o.visible = false; }); await wait(350); sfx.ding(); u.s.happy = 1; u.s.talk = true; const s = at(d); burst(s.x, s.y, 16); const y = d.position.y; tween(700, k => { d.position.y = y + Math.abs(Math.sin(k * 6.2832)) * .7; }, ease.line); sfx.note(BY[u.c].i); await say(TX.hide.me); u.s.happy = 0; u.s.talk = false; tap = null; return res(); }
        miss++; wrong++; await tween(620, k => { v.up = 2.7 * k; }, ease.out); if (who) { who.userData.s.talk = true; who.userData.wave = true; await say(TX.am(who.userData.c)); who.userData.s.talk = false; who.userData.wave = false; } else { sfx.soft(); await wait(700); } sfx.puff(.5); await tween(620, k => { v.up = 2.7 * (1 - k); }); if (who) who.visible = false; if (miss > 1) me.userData.wink = 1; on = true; idle = 0; say(line);
      }; });
    }
    on = false; redo = null; drops.forEach(d => { d.userData.s.happy = 1; }); sfx.yay(); await wait(900); if (!again) { drops.forEach(d => { d.userData.s.happy = 0; }); await wait(200); await Promise.all(drops.map((d, i) => wait(i * 90).then(() => tween(350, k => d.scale.setScalar((wide() ? 1 : .8) * (1 - k) + .001))))); }
  }

  (async () => { await wait(350); const h = helpButton(async () => { if (!on || !redo) return; on = false; await redo(); on = true; idle = 0; }); for (const [i, k] of rounds.entries()) { typeof k === 'number' ? await seek(plan.seek[k], i === rounds.length - 1) : await odd(k); row.children[i].classList.add('on'); } h.remove(); await say(TX.hide.end); note('hide', wrong); finish(); })();
  return {
    resize() { place(); cam(); },
    tap(x, y) { if (!on || !tap) return; let best = null, d = 1e9; for (const o of clouds.length ? clouds : list) { if (o.userData.gone) continue; const s = at(o), e = Math.hypot(s.x - x, s.y - y); if (e < d) { d = e; best = o; } } if (best && d < Math.max(70, W * (clouds.length ? .16 : .09))) tap(best); },
    hint(bad) { if (!on || !tap) return null; const good = target(), o = bad ? (clouds.length ? clouds : list).find(q => !good.includes(q) && !q.userData.gone) : good[0]; return o ? { tap: at(o) } : null; },
    update(dt, t) {
      list.forEach(o => { const u = o.userData; if (u.free) return; const w = u.wink ? .16 * Math.abs(Math.sin(t * 5)) : 0; o.scale.setScalar(Math.max(.001, u.s) * (1 + w)); o.rotation.y = u.ry; if (clouds.length) return; o.position.y = u.y + u.up + Math.sin(t * 1.3 + u.ph) * .05; });
      clouds.forEach(o => { const u = o.userData, s = wide() ? 1 : .86, j = u.wink ? Math.sin(t * 16) * .09 * (Math.sin(t * 2.4) > 0 ? 1 : 0) : 0; o.scale.set(1.12 * s, 1.72 * s, 1.15 * s); o.position.set(u.x + j, ground(u.x, u.z) + (1.12 + u.up) * s + Math.sin(t * 1.4 + u.ph) * .05, u.z + .25); });
      drops.forEach(d => d.userData.tick(dt, t)); if (on && (idle += dt) > 15) { idle = 0; say(line); }
    },
    places: () => list.map(o => ({ ...at(o), odd: o.userData.odd, px: pxPer(o.position) })),          // for the tests
    dispose() { mats.forEach(m => m.dispose()); },
  };
});
