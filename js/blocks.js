// Color blocks: find the rule of a pattern, count the colors, and think about the blocks that nobody can see.
import { THREE, define, tween, wait, ease, el, burst, toScreen, look, dragger, W, H } from './world.js';
import { sky } from './sky.js';
import { toy, box, tube, gloss } from './shapes.js';
import { makeDrop } from './drop.js';
import { askColor, askNumber, until } from './ask.js';
import { say } from './voice.js';
import { sfx, ambient } from './sfx.js';
import { S, day, note } from './store.js';
import { BY, TX } from './data.js';
const half2 = (a, b) => Math.random() < .5 ? a : b;
import { guide, helpButton, mid } from './guide.js';
import { pattern, wall, pile, numbers, RY, A } from './puzzle.js';
let geo, ask; const G = () => geo ??= (() => { const g = box(.985, .985, .985, .05); g.userData.keep = true; return g; })();
/** The empty place: a white block with a question mark. */
const mark = () => ask ??= (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#ffffff'; x.fillRect(0, 0, 256, 256); x.fillStyle = '#5b6bb8'; x.font = '700 190px En, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('?', 128, 138); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.userData.keep = true; return t; })();
/** One wooden cube. u: base = its place; up, out = how far it hops up and comes out; glow. */
function cube(c, x, y, z) { const h = new THREE.Color(BY[c].hex), m = new THREE.Mesh(G(), gloss({ color: h, emissive: h, emissiveIntensity: 0, roughness: .42, clearcoat: .45 })); m.castShadow = m.receiveShadow = true; m.position.set(x, y, z); m.userData = { c, base: m.position.clone(), up: 0, out: 0, glow: 0, r: .8 }; return m; }
const board = (w, d) => { const g = toy([[box(w, .22, d, .1), '#d9a566', [0, -.11, 0]], [box(w - .5, .05, d - .5, .02), '#e9bd82', [0, .01, 0]], [tube(.9, 1.15, .3, 28), '#a87443', [0, -.36, 0]]], { roughness: .6, clearcoat: .2 }); return g; };

// level 1 to 6: stage 1 (age 3) has levels 1 and 2, every later stage has one of its own
const ROUNDS = l => l < 4 ? ['pattern', 'hide', 'count', half2('hide', 'pattern')] : l === 4 ? ['pattern', 'all', 'count', half2('hide', 'pattern')] : ['pattern', 'all', 'away', half2('hide', 'pattern')];
define('blocks', ({ stage: age = S.stage.blocks, level = age === 1 ? S.level.blocks : age + 1, rounds = ROUNDS(level) }, { root, finish }) => {
  sky.show('snow'); sky.focus(0, 1, 11); ambient('meadow', .3);
  const Y = .5, stage = new THREE.Group(), pal = makeDrop(day().color); stage.position.y = Y; root.add(stage, pal); pal.userData.s.talk = true; let list = [], view = null, line = '', on = false, idle = 0, redo = null, taught = {}, half = 3, front = null, wrong = 0;
  const row = el(`<ul class="count">${'<li></li>'.repeat(rounds.length)}</ul>`);
  /** view: width and height of what has to be seen, height of its middle, angle from above, free space for the answers. */
  const cam = () => { if (!view) return; const wide = W > H; look(0, Y + view.y, view.z ?? 0, view.w + (wide ? 1.6 : .7), view.h, view.a, { t: H * (wide ? .15 : .2), b: H * (view.ask ? wide ? .31 : .2 : .04) }); const by = wide && !view.flat; pal.position.set(by ? -(half + 1.75) : view.flat ? -(half - 1.5) : -half + .1, 0, by ? -.4 : view.flat ? -2.7 : -3.9); pal.scale.setScalar(wide ? 1.05 : .95); };
  const add = (c, x, y, z) => { const m = cube(c, x, y, z); stage.add(m); list.push(m); return m; }, clear = () => { list.forEach(m => { m.removeFromParent(); m.material.dispose(); }); list = []; stage.children.slice().forEach(q => { q.removeFromParent(); if (q.geometry !== geo) q.geometry.dispose(); q.material.dispose(); }); };
  const hop = (m, h = .55, ms = 420) => tween(ms, k => { m.userData.up = Math.sin(k * 3.1416) * h; }, ease.line);
  const happy = async n => { pal.userData.s.happy = 1; const s = toScreen(front ?? stage); burst(s.x, s.y, 20); sfx.yay(); tween(620, k => { pal.position.y = Math.abs(Math.sin(k * 6.2832)) * .8; }, ease.line); wait(1700).then(() => { pal.userData.s.happy = 0; }); };
  /** Counts blocks aloud, one after the other. */
  async function tell(l, up = .5, from = 0) { for (const [i, m] of l.entries()) { const u = m.userData; sfx.note(BY[u.c].i); tween(260, k => { u.out = u.free ? 0 : .55 * k; u.glow = .5 * k; }); hop(m, up, 360); await say(TX.count(from + i + 1)); await wait(60); } await wait(350); }
  const calm = l => l.forEach(m => { const u = m.userData, a = u.out, g = u.glow; tween(300, k => { u.out = a * (1 - k); u.glow = g * (1 - k); }); });
  /** The first time a kind of question comes, the hand shows what to do. */
  async function explain(kind, steps) { on = false; await guide(steps); taught[kind] = 1; redo = () => guide(steps); on = true; idle = 0; }
  const start = () => rounds.length && !taught.any ? (taught.any = 1, [{ say: TX.blocks.guide[0] }, { say: TX.blocks.guide[1] }]) : [];
  async function number(n, q, help, top) { line = q; const B = askNumber(numbers(n, top)), at = () => [...B.box.children].map(mid); if (!taught.number) { B.lock(); B.box.classList.remove('wait'); await explain('number', [...start(), { say: q }, { say: TX.blocks.guide[2], at }]); B.open(); } else { on = true; idle = 0; say(q); } redo = () => guide([{ say: q }, { say: TX.blocks.guide[2], at }]); wrong += await until(B, n, () => { on = true; idle = 0; return line; }, async k => { on = false; await help(k); }); on = false; B.close(); }

  /* ---------- the rule of a row ---------- */
  let hole = null, picks = [];
  const drag = dragger(() => picks.filter(m => !m.userData.used), {
    r: 62, can: () => on, pick(m) { idle = 0; sfx.lift(); m.userData.held = true; m.userData.from = toScreen(m); },
    drop(m, x, y) { const u = m.userData, h = toScreen(hole), s = toScreen(m); u.held = false; if (Math.hypot(s.x - u.from.x, s.y - u.from.y) < 16 || Math.hypot(h.x - s.x, h.y - s.y) < Math.max(80, H * .13)) put(m); else { sfx.block(.4); back(m); } },
  });
  const back = m => { const a = m.position.clone(); return tween(380, k => m.position.lerpVectors(a, m.userData.base, k)); };
  let miss = 0, solved = null;
  async function put(m) {
    on = false; const u = m.userData, a = m.position.clone(), b = hole.getWorldPosition(new THREE.Vector3()), right = u.c === hole.userData.right; await tween(300, k => { m.position.lerpVectors(a, b, right ? k : k * .8); m.position.y += Math.sin(k * 3.14) * .5; m.scale.setScalar(1.12 - .12 * k); });
    if (right) { u.used = true; sfx.block(1); hole.visible = false; return solved(m); }
    sfx.soft(); await tween(300, k => { m.rotation.z = Math.sin(k * 12.6) * .16; }, ease.line); m.rotation.z = 0; m.scale.setScalar(1.12); await back(m); miss++; wrong++; await say(TX.blocks.again); await tune(); on = true; idle = 0; if (miss > 1) picks.find(q => q.userData.c === hole.userData.right).userData.wink = 1; say(line);
  }
  /** The row as a little melody: the ear hears the rule, too. */
  async function tune(full) { const near = m => { const w = hole.userData.w, i = m.userData.i, h = hole.userData.i; return i % w === h % w || (i / w | 0) === (h / w | 0); }, l = [...list, hole].filter(m => !hole.userData.w || near(m)).sort((p, q) => p.userData.i - q.userData.i), ms = l.length > 9 ? 190 : 270; for (const m of l) { const u = m.userData; if (m === hole && !full) { hop(m, .3, 300); await wait(ms); continue; } sfx.note(BY[u.c].i); hop(m === hole ? full : m, .5, 380); await wait(ms); } await wait(350); }
  async function playPattern(lv) {
    const q = pattern(lv), rule = q.rows ? [{ say: TX.blocks.rows }] : [], flat = q.h === 1; half = (q.w + 1) / 2; view = { w: q.w + (W > H ? 2.4 : 1), h: flat ? 5.6 : q.h + 3.4, y: flat ? .2 : q.h / 2 - .55, z: 1.1, a: flat ? .72 : .5, flat }; front = stage; cam(); const base = board(q.w + 1, flat ? 1.9 : 2.1); stage.add(base); miss = 0;
    const at = i => [i % q.w - (q.w - 1) / 2, .53 + (q.h - 1 - (i / q.w | 0)), 0]; const plain = []; const order = q.cells.map((c, i) => i).sort((a, b) => (b / q.w | 0) - (a / q.w | 0) || a - b);
    hole = new THREE.Mesh(G(), new THREE.MeshStandardMaterial({ map: mark(), emissive: '#ffffff', emissiveMap: mark(), emissiveIntensity: .25, roughness: .7 })); hole.castShadow = true; hole.position.set(...at(q.hole)); hole.userData = { base: hole.position.clone(), up: 0, out: 0, right: q.right, c: q.right, i: q.hole, w: q.rows ? q.w : 0 }; hole.visible = false; stage.add(hole);
    for (const i of order) { if (i === q.hole) { hole.visible = true; fall(hole); } else if (q.blank.includes(i)) { const m = add(q.cells[i], ...at(i)); m.material.color.set('#dfe5f0'); list.pop(); plain.push(m); fall(m); } else { const m = add(q.cells[i], ...at(i)); m.userData.i = i; fall(m); } await wait(q.w * q.h > 9 ? 90 : 130); } await wait(350);
    picks = q.choices.map((c, i) => { const m = cube(c, 0, 0, 0); m.userData.i = i; m.userData.free = true; root.add(m); return m; }); places(); for (const m of picks) { sfx.bloop(m.userData.i * 2); await tween(260, k => m.scale.setScalar(1.12 * k + .001), ease.back); }
    line = q.last ? TX.blocks.next : TX.blocks.gap; const show = [...rule, { say: line }, { say: TX.blocks.drag, how: 'drag', at: () => [toScreen(new THREE.Vector3(0, .6, picks[0].userData.base.z + .9)), toScreen(hole)] }];
    const done = new Promise(r => { solved = r; }); if (!taught.pattern) await explain('pattern', [...start(), ...show]); else { if (q.rows) await say(TX.blocks.rows); on = true; idle = 0; say(line); } redo = () => guide(show);
    const m = await done; redo = null; stage.attach(m); m.userData.base = hole.userData.base; happy(); await say(q.grow ? `${TX.blocks.found} ${TX.blocks.grow}` : TX.blocks.found); await tune(m); m.removeFromParent(); m.material.dispose(); picks.forEach(p => { if (p !== m) { p.removeFromParent(); p.material.dispose(); } }); picks = [];
  }
  const places = () => picks.forEach((m, i) => { if (m.userData.used) return; m.userData.base.set((i - 1) * 2, .56, 3.2); if (!m.userData.held) m.position.copy(m.userData.base); });
  const fall = (m, h = 3.4, ms = 330) => { const u = m.userData, free = !list.includes(m) && m !== hole; u.up = h; return tween(ms, k => { u.up = h * (1 - k); if (free) m.position.y = u.base.y + u.up; }, t => t * t).then(() => sfx.block(.55)); };

  /* ---------- how many of each color ---------- */
  async function playCount(lv) {
    const q = wall(lv); half = (q.w + 1) / 2; view = { w: q.w + 2.4, h: q.h + 1.3, y: q.h / 2 - .1, a: .3, ask: true }; front = stage; cam(); stage.add(board(q.w + 1, 2.2)); for (let i = q.cells.length - 1; i >= 0; i--) { fall(add(q.cells[i], i % q.w - (q.w - 1) / 2, .53 + (q.h - 1 - (i / q.w | 0)), 0)); await wait(95); } list.reverse(); await wait(400);
    const one = q.colors.map(c => list.find(m => m.userData.c === c)), those = list.filter(m => m.userData.c === q.ask), show = l => async () => { await say(TX.blocks.together); await tell(l); calm(l); await wait(250); };
    await number(q.colors.length, TX.blocks.colors, show(one)); happy(); await tell(one); calm(one); await wait(500);
    await number(q.count[q.ask], `${TX.look(q.ask)} ${TX.blocks.many}`, show(those)); happy(); await tell(those); calm(those); await wait(300);
    if (lv > 2) { const B = askColor(q.colors), top = list.filter(m => m.userData.c === q.most); line = TX.blocks.most; on = true; idle = 0; redo = () => guide([{ say: line }]); say(line); wrong += await until(B, q.most, () => { on = true; idle = 0; return line; }, async () => { on = false; await show(top)(); }); on = false; B.close(); happy(); top.forEach(m => hop(m, .5)); await wait(900); }
  }

  /** One color is taken away, only in the head at first. After the right answer it really goes, and the blocks above come down. */
  async function playAway(lv) {
    const q = wall(lv), X = i => i % q.w - (q.w - 1) / 2, c = q.ask; half = (q.w + 1) / 2; view = { w: q.w + 2.4, h: q.h + 1.3, y: q.h / 2 - .1, a: .3, ask: true }; front = stage; cam(); stage.add(board(q.w + 1, 2.2)); for (let i = q.cells.length - 1; i >= 0; i--) { const m = add(q.cells[i], X(i), .53 + (q.h - 1 - (i / q.w | 0)), 0); m.userData.col = i % q.w; fall(m); await wait(95); } await wait(400);
    const off = list.filter(m => m.userData.c === c), rest = list.filter(m => m.userData.c !== c), glow = async () => { for (const m of off) { m.userData.glow = .5; hop(m, .35, 300); await wait(140); } await wait(300); calm(off); };
    glow(); await say(`${TX.blocks.away} ${TX.name(c)}`); await number(rest.length, TX.blocks.left, async k => { if (k === 1) { const said = say(`${TX.blocks.away} ${TX.name(c)}`); await glow(); await said; await wait(250); } else { await say(TX.blocks.together); await tell(rest, .3); calm(rest); } }, 10);
    happy(); sfx.whoosh(); await Promise.all(off.map((m, i) => wait(i * 90).then(() => tween(800, k => { m.userData.out = 2.2 * k; m.userData.up = 7 * k * k; m.rotation.set(k * 2.4, k * 3, 0); }, ease.line)))); off.forEach(m => { m.visible = false; });
    for (const m of rest) { const y = .53 + rest.filter(o => o.userData.col === m.userData.col && o.userData.base.y < m.userData.base.y).length, d = m.userData.base.y - y; if (d > .1) m.userData.sink = [m.userData.base.y, y]; } const down = rest.filter(m => m.userData.sink); if (down.length) { await tween(420, k => down.forEach(m => { const [a, b] = m.userData.sink; m.userData.base.y = a + (b - a) * k; }), t => t * t); down.forEach(m => { delete m.userData.sink; }); sfx.block(.8); }
    rest.sort((a, b) => b.userData.base.y - a.userData.base.y || a.userData.base.x - b.userData.base.x); await wait(250); await tell(rest, .3); calm(rest); await wait(500);
  }

  /* ---------- blocks that nobody can see ---------- */
  let spin = 0;
  /** all: how many hidden ones there may be is not the question, but how many blocks there are together, with the hidden ones. */
  async function playHide(lv, want, watch, all) {
    const ry = Math.random() < .5 ? RY : -RY, q = pile(lv, want, ry, all); half = Math.max(q.nx, q.nz) / 2 + .7; view = { w: half * 2 + 1.6, h: q.tall + 2.5, y: q.tall / 2 - .15, a: A, ask: true }; front = stage; cam(); stage.rotation.y = ry; stage.add(board(q.nx + 1.3, q.nz + 1.3));
    const put = b => { const m = add(b.c, b.x - (q.nx - 1) / 2, .53 + b.y, b.z - (q.nz - 1) / 2); m.userData.hidden = b.hidden; m.userData.at = b; return m; }, blocks = [...q.blocks].sort((a, b) => a.z - b.z || a.y - b.y || a.x - b.x);
    if (watch) { const said = say(TX.blocks.watch); await wait(1100); for (const b of blocks) { await fall(put(b), 3.6, 420); await wait(180); } await said; } else { sfx.turn(); blocks.forEach(put); await tween(700, k => { stage.scale.setScalar(.2 + .8 * k); stage.rotation.y = ry - 2.6 * (1 - k); }, ease.out); stage.scale.setScalar(1); sfx.block(.8); } await wait(200);
    const inside = list.filter(m => m.userData.hidden).sort((a, b) => a.userData.at.y - b.userData.at.y || a.userData.at.x - b.userData.at.x), others = list.filter(m => !m.userData.hidden), above = others.filter(m => inside.some(h => h.userData.at.x === m.userData.at.x && h.userData.at.z === m.userData.at.z && h.userData.at.y < m.userData.at.y)); inside.forEach(m => { m.userData.free = true; tween(200, k => m.scale.setScalar(1 - .2 * k)); }); await wait(250); const DARK = new THREE.Color('#39406a'), shade = k => inside.forEach(m => { const q = m.material; q.color.copy(DARK).lerp(q.emissive, k); q.clearcoat = .45 * k; q.envMapIntensity = .5 * k; }); shade(0);      // a little smaller and dark, so that no color can be seen through the cracks
    const glass = async on => { others.forEach(m => { m.material.transparent = m.material.needsUpdate = true; m.material.depthWrite = !on; m.castShadow = !on; }); await tween(500, k => others.forEach(m => { m.material.opacity = on ? 1 - .86 * k : .14 + .86 * k; })); if (!on) others.forEach(m => { m.material.transparent = false; m.material.needsUpdate = true; }); };
    /** The blocks in front turn to glass, the pile turns a little, and the hidden ones are counted. */
    async function reveal(word) { sfx.shimmer(); shade(1); const said = say(word), size = (a, b) => tween(400, k => inside.forEach(m => m.scale.setScalar(a + (b - a) * k))); await glass(true); size(.8, 1); sfx.turn(); tween(1500, k => { stage.rotation.y = ry + Math.sign(ry) * .5 * k; }); await said; await tell(inside, .16, all ? others.length : 0); sfx.turn(); calm(list); await tween(900, k => { stage.rotation.y = ry + Math.sign(ry) * .5 * (1 - k); }); size(1, .8); await glass(false); shade(0); }
    if (all) {
      others.sort((a, b) => b.userData.at.y - a.userData.at.y || a.userData.at.z - b.userData.at.z || a.userData.at.x - b.userData.at.x); const count = async w => { await say(TX.blocks.together); await tell(others, .16); calm(others); await reveal(w); };
      await number(q.blocks.length, `${TX.blocks.all} ${taught.all ? '' : TX.blocks.too}`.trim(), async k => { if (k === 1) { above.forEach(m => { m.userData.glow = .45; hop(m, .4, 700); }); await say(TX.blocks.too); await wait(250); calm(above); } else await count(TX.blocks.peek); }, 10); taught.all = 1; happy(); await count(TX.blocks.here); await wait(200); stage.rotation.y = 0; return;
    }
    let n = 0; await number(q.hidden, TX.blocks.hide, async k => { n = k; if (k === 1) { above.forEach(m => { m.userData.glow = .45; hop(m, .4, 700); }); await say(TX.blocks.why); calm(above); } else { await reveal(TX.blocks.peek); line = TX.blocks.so; } });
    happy(); await reveal(TX.blocks.here); await wait(200); stage.rotation.y = 0;
  }

  (async () => {
    pal.userData.s.happy = 1; view = { w: 7, h: 5, y: 1, a: .5 }; cam(); await wait(500); pal.userData.s.happy = 0; let seen = 0, rows = 0;
    for (const [i, k] of rounds.entries()) {
      if (k === 'pattern') await playPattern(rows++ && level < 3 ? level + 1 : level); else if (k === 'count') await playCount(level); else if (k === 'away') await playAway(level); else if (k === 'all') await playHide(level, { 4: [1, 3], 5: [2, 3], 6: [2, 4] }[level] ?? [1, 2], false, { 4: 8, 5: 9 }[level] ?? 10);
      else { const again = seen++; await playHide(Math.min(3, level), { 1: [[1, 1], [1, 2]], 2: [[1, 2], [2, 3]], 3: [[2, 3], [3, 5]], 4: [[2, 3], [3, 5]] }[level]?.[Math.min(1, again)] ?? [3, 5], level === 1 || level === 2 && !again); }
      if (i === 0) helpButton(async () => { const f = redo; if (!f || !on) return; on = false; await f(); on = true; idle = 0; }); row.children[i].classList.add('on'); on = false; redo = null; sfx.whoosh(); await tween(380, k => { stage.position.x = -W / H * 9 * k * k; }, ease.line); clear(); stage.position.x = 0; stage.rotation.y = 0;
    }
    view = { w: 6, h: 4.4, y: 1, a: .4 }; half = -1.75; cam(); pal.userData.s.happy = 1; sfx.yay(); burst(W / 2, H * .5, 30); tween(1500, k => { pal.position.y = Math.abs(Math.sin(k * 9.42)) * .9; }, ease.line); await say(TX.blocks.end); note('blocks', wrong); finish();
  })();
  return {
    hint(wrong) { const m = on && !drag.held && picks.length && picks.find(p => (p.userData.c === hole.userData.right) !== !!wrong); return m ? { drag: [toScreen(m), toScreen(hole)] } : null; },
    resize() { cam(); places(); }, down: (x, y) => drag.down(x, y), move: (x, y) => drag.move(x, y), up: (x, y) => drag.up(x, y),
    tap(x, y) { const s = toScreen(pal); if (Math.hypot(s.x - x, s.y - y) < H * .12) { sfx.boing(); pal.userData.squash = .8; } },
    update(dt, t) {
      pal.userData.tick(dt, t); pal.rotation.y = .28 * (W > H); for (const m of hole && hole.parent ? [...list, hole] : list) { const u = m.userData; m.position.set(u.base.x, u.base.y + u.up, u.base.z + u.out); if (u.glow !== undefined) m.material.emissiveIntensity = u.glow; } if (hole?.parent) hole.scale.setScalar(1 + .035 * Math.sin(t * 4));
      picks.forEach((m, i) => { const u = m.userData; if (u.held || u.used || !on) return; m.rotation.y = Math.sin(t * 1.3 + i) * .22; m.position.y = u.base.y + (u.wink ? Math.abs(Math.sin(t * 4)) * .5 : 0); });
      if (on && !drag.held && (idle += dt) > 15) { idle = 0; say(line); }
    },
  };
});
