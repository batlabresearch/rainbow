// Makes the questions of the block game. Nothing is drawn here, so tools/t-puzzle.mjs can check thousands of them.
import { IDS, shuffle, pick } from './data.js';
const R = n => Math.random() * n | 0;
const ALIKE = [['red', 'orange'], ['blue', 'indigo'], ['indigo', 'purple']];
/** n colors that a small child can tell apart. More than four: any colors. */
export function colors(n) { const l = []; for (const c of shuffle(IDS)) if (l.length < n && (n > 4 || !ALIKE.some(p => p.includes(c) && l.some(q => p.includes(q))))) l.push(c); return l.length < n ? colors(n) : l; }
/** Three numbers in a row, the right one among them. */
export function numbers(n, top = 7) { const a = Math.max(1, Math.min(top - 2, n - R(3))); return [a, a + 1, a + 2]; }

/* ---------- a row or a wall with a rule and one empty place ---------- */
const UNITS = { 1: ['AB', 'AB', 'AAB', 'ABB'], 2: ['ABC', 'ABC', 'AABB', 'ABB', 'AAB'], 3: ['ABAC', 'AABC', 'ABCB', 'ABCC'] };
const GRID = [[4, 3, 3, (x, y) => (x + y) % 3], [4, 3, 3, (x, y) => (x + 2 * y) % 3], [4, 3, 2, (x, y) => (x + y) % 2], [5, 3, 3, x => Math.abs(x - 2)], [4, 4, 3, (x, y) => Math.min(x, 3 - x, y, 3 - y) ? 0 : (x + y) % 2 + 1], [5, 3, 2, (x, y) => (x + y) % 2], [4, 4, 4, (x, y) => (x >> 1) + 2 * (y >> 1)]];
/** All repeating lengths that fit the row have to give the same color for the empty place. */
export function rule(cells, hole) { const w = cells.length, out = new Set(); for (let p = 1; p <= w / 2; p++) { const m = {}; let ok = true; cells.forEach((c, i) => { if (i !== hole) { m[i % p] ??= c; if (m[i % p] !== c) ok = false; } }); if (ok && m[hole % p]) out.add(m[hole % p]); } return [...out]; }
/** A row that grows: one more of a color every time. `rule` finds no repeating length in it that would give another answer. */
const GROW = [n => [...Array(n)].flatMap((_, i) => [...Array(i + 1).fill(0), 1]), n => [...Array(n)].flatMap((_, i) => [0, ...Array(i + 1).fill(1)]), n => [...Array(n)].flatMap((_, i) => [...Array(n - i).fill(0), 1])];
function growing() { let cells, hole; do { const c = colors(2); cells = pick(GROW)(3).map(i => c[i]); hole = 3 + R(cells.length - 3); } while (rule(cells, hole).some(c => c !== cells[hole])); return { cells, hole }; }
/** A square in which every row and every column has every color once. empty: how many more places are empty; the row and the column of the question together still show all the other colors. */
export function latin(n, empty) {
  const c = colors(n), rows = shuffle([...Array(n).keys()]), cols = shuffle([...Array(n).keys()]), flip = Math.random() < .5, cells = Array.from({ length: n * n }, (_, i) => { const a = rows[i / n | 0], b = cols[i % n]; return c[((flip ? n - a : a) + b) % n]; }), hole = R(n * n), hx = hole % n, hy = hole / n | 0, line = [...cells.keys()].filter(i => i !== hole && (i % n === hx || (i / n | 0) === hy)), blank = [];
  for (const i of shuffle([...cells.keys()].filter(i => i !== hole))) { if (blank.length >= empty) break; const left = line.filter(j => j !== i && !blank.includes(j)).map(j => cells[j]); if (line.includes(i) && new Set(left).size < n - 1) continue; blank.push(i); }
  return { w: n, h: n, cells, hole, blank, rows: true };
}
export function pattern(level) {
  let w, h = 1, cells, hole, more = null;
  if (level === 4) { ({ cells, hole } = growing()); w = cells.length; }
  else if (level > 4) { more = level === 5 ? latin(3, 2) : latin(4, 5); ({ w, h, cells, hole } = more); }
  else if (level < 3 || Math.random() < .4) do { const u = pick(UNITS[level]), k = [...new Set(u)], c = colors(k.length); w = level === 1 ? 2 * u.length + (u.length === 2 ? 2 : 1) + R(2) : Math.min(9, 2 * u.length + 1 + R(3)); cells = Array.from({ length: w }, (_, i) => c[k.indexOf(u[i % u.length])]); hole = level === 1 || Math.random() < .4 ? w - 1 : 1 + R(w - 2); } while (rule(cells, hole).join() !== cells[hole]);
  else { const [gw, gh, n, f] = pick(GRID), c = colors(n); w = gw; h = gh; cells = Array.from({ length: w * h }, (_, i) => c[f(i % w, i / w | 0)]); hole = R(w * h); }
  const right = cells[hole], other = shuffle([...new Set(cells)].filter(c => c !== right)); for (const c of colors(4)) if (other.length < 2 && c !== right && !other.includes(c) && !ALIKE.some(p => p.includes(c) && p.includes(right))) other.push(c); while (other.length < 2) other.push(pick(IDS.filter(c => c !== right && !other.includes(c))));
  return { w, h, cells, hole, right, choices: shuffle([right, ...other.slice(0, 2)]), last: h === 1 && hole === w - 1, blank: more?.blank ?? [], rows: !!more, grow: level === 4 };
}

/* ---------- a necklace ---------- */
const FORMS = ['ball', 'cube', 'star', 'heart'];
/** A bead is written as color:form. Several beads that a child can tell apart. */
const beadsOf = (n, forms = 2) => { const c = colors(n), f = shuffle(FORMS).slice(0, forms); return c.map((q, i) => `${q}:${f[i % forms]}`); };
/** All ways to change one bead so that the whole necklace repeats without a mistake. */
export function repairs(cells) { const out = new Set(), kinds = [...new Set(cells)]; for (let i = 0; i < cells.length; i++) for (const k of kinds) if (k !== cells[i]) { const l = cells.with(i, k); for (let p = 2; p <= l.length / 3; p++) if (l.every((c, j) => c === l[j % p])) out.add(i + ' ' + k); } return [...out]; }
/** kind: next = goes on like this, mirror = the same on both sides, grow = one more every time, wrong = one bead is wrong, keep = from memory.
    cells: all beads from the left; shown: how many are on the string at the start; at: the wrong bead; tray: beads to choose from. */
export function necklace(kind, level, round = 0) {
  const fill = (k, n) => { const l = [...new Set(k)]; for (const q of shuffle(beadsOf(4, 4).concat(beadsOf(4, 4)))) if (l.length < n && !l.some(o => o.split(':')[0] === q.split(':')[0])) l.push(q); return shuffle(l); };
  if (kind === 'next') for (;;) {
    const u = level > 1 ? pick(round ? ['AABC', 'ABCB', 'ABC'] : ['ABC']) : round ? pick(['AAB', 'ABB']) : 'AB', n = u.length * 2 + (u.length < 4 ? 1 : 0) + (u.length === 2 ? 1 : 0); let k, tray;
    if (level > 1) { const [a, b] = colors(2), [f, g] = shuffle(FORMS); tray = shuffle([`${a}:${f}`, `${a}:${g}`, `${b}:${f}`, `${b}:${g}`]); k = shuffle(tray).slice(0, 3); } else { k = beadsOf(2, 1 + round); tray = fill(k, 3); }
    const cells = Array.from({ length: n + 3 }, (_, i) => k['ABC'.indexOf(u[i % u.length])]); if ([0, 1, 2].every(i => rule(cells.slice(0, n + i + 1), n + i).join() === cells[n + i])) return { kind, cells, shown: n, tray };
  }
  if (kind === 'mirror') { const h = round ? 4 : 3, k = beadsOf(round ? 4 : 3, round ? 4 : 3); let left; do left = Array.from({ length: h + 1 }, () => pick(k)); while (left.some((c, i) => i && c === left[i - 1]) || new Set(left).size < k.length - (round ? 1 : 0)); return { kind, cells: [...left, ...left.slice(0, h).reverse()], shown: h + 1, tray: fill(k, 4) }; }
  if (kind === 'grow') { const k = beadsOf(2, 2), g = Math.random() < .5 ? n => [0, ...Array(n).fill(1)] : n => [...Array(n).fill(0), 1]; return { kind, cells: [1, 2, 3, 4].flatMap(g).map(i => k[i]), shown: 9, tray: fill(k, 3) }; }
  if (kind === 'wrong') for (;;) { const u = pick(['ABC', 'AAB', 'ABB', 'ABC']), k = beadsOf(3, 3), good = Array.from({ length: 9 }, (_, i) => k['ABC'.indexOf(u[i % 3])]), at = 1 + R(7), cells = good.with(at, pick(k.filter(q => q !== good[at] && good.includes(q)))), l = repairs(cells); if (l.length === 1 && l[0] === `${at} ${good[at]}`) return { kind, cells, good, at, shown: 9, tray: shuffle(k) }; }
  const k = beadsOf(4, 4), n = 5 + round; let cells; do cells = Array.from({ length: n }, () => pick(k)); while (new Set(cells).size < 3 || cells.some((c, i) => i > 1 && c === cells[i - 1] && c === cells[i - 2])); return { kind: 'keep', cells, shown: 0, tray: shuffle(k) };
}

/* ---------- a wall of mixed colors ---------- */
const PARTS = { 1: [[3, 2], [[2, 4], [3, 3], [1, 5], [4, 2]]], 2: [[3, 3], [[2, 3, 4], [1, 3, 5], [3, 3, 3], [2, 2, 5]]], 3: [[4, 3], [[2, 3, 3, 4], [1, 2, 4, 5], [2, 2, 3, 5], [1, 3, 3, 5]]], 4: [[4, 3], [[2, 3, 3, 4], [1, 2, 4, 5], [2, 2, 3, 5]]], 5: [[4, 2], [[1, 3, 4], [2, 3, 3], [2, 2, 4]]], 6: [[4, 3], [[2, 4, 6], [3, 4, 5], [2, 3, 3, 4], [2, 2, 3, 5]]] };
export function wall(level) {
  const [[w, h], list] = PARTS[level], n = pick(list), c = colors(n.length), cells = shuffle(n.flatMap((k, i) => Array(k).fill(c[i]))), count = Object.fromEntries(c.map((q, i) => [q, n[i]])), top = Math.max(...n);
  return { w, h, cells, colors: c, count, ask: pick(c.filter(q => count[q] > 1 && count[q] < 6 && cells.length - count[q] <= 10)), most: n.filter(q => q === top).length === 1 ? c[n.indexOf(top)] : null };
}

/* ---------- a pile with blocks that cannot be seen ---------- */
/** How much of a block (0 to 1) can be seen from the eye. has(x, y, z): is there a block? The blocks are 1 wide, block 0 0 0 starts at the corner of the pile. */
const ROUGH = [.1, .5, .9], FINE = [.015, .1, .26, .42, .58, .74, .9, .985];
function seen(q, eye, all, E) {
  let sum = 0, max = 0; const [bx, by, bz] = q, K = E.length;
  for (let a = 0; a < 3; a++) for (const s of [0, 1]) {
    const c = [bx + .5, by + .5, bz + .5]; c[a] += s - .5; const v = eye.map((e, i) => e - c[i]), len = Math.hypot(...v), f = v[a] * (s ? 1 : -1) / len; if (f <= 0) continue; max += f; const nb = [bx, by, bz]; nb[a] += s ? 1 : -1; if (all.some(o => o[0] === nb[0] && o[1] === nb[1] && o[2] === nb[2])) continue; let n = 0;
    for (let i = 0; i < K; i++) for (let j = 0; j < K; j++) { const p = [bx, by, bz]; p[a] += s ? 1.0005 : -.0005; p[(a + 1) % 3] += E[i]; p[(a + 2) % 3] += E[j]; if (!all.some(o => o !== q && hit(p, eye, o))) n++; } sum += f * n / K / K;
  } return sum / max;
}
function hit(p, e, o) { let a = 0, b = 1; for (let i = 0; i < 3; i++) { const d = e[i] - p[i]; if (Math.abs(d) < 1e-9) { if (p[i] < o[i] || p[i] > o[i] + 1) return false; continue; } let t = (o[i] - p[i]) / d, u = (o[i] + 1 - p[i]) / d; if (t > u) [t, u] = [u, t]; a = Math.max(a, t); b = Math.min(b, u); if (a >= b - 1e-7) return false; } return true; }
/** Which blocks nobody sees, or null when somebody could not be sure: every block is either clearly seen or not at all, and the top of every column can be seen. eyes: from the middle of the pile. */
export function study(hs, nx, nz, eyes, n = null, E = FINE) {
  const all = [], tall = Math.max(...hs), H = (x, z) => hs[z * nx + x]; for (let z = 0; z < nz; z++) for (let x = 0; x < nx; x++) for (let y = 0; y < H(x, z); y++) all.push([x, y, z]); let hidden = null;
  for (const e of eyes) {
    const eye = [e[0] + nx / 2, e[1], e[2] + nz / 2], k = []; for (const q of all) { const s = seen(q, eye, all, E); if (E === FINE && s > 0 && s < .17) return null; if (!s) { if (q[1] === H(q[0], q[2]) - 1) return null; k.push(q.join()); } }
    if (n !== null && k.length !== n) return null;
    for (let z = 0; z < nz; z++) for (let x = 0; x < nx; x++) if (!H(x, z) && E === FINE && seen([x, 0, z], eye, all, E) < .17) return null;      // an empty place has to look empty
    if (hidden && hidden.join('|') !== k.join('|')) return null; hidden = k;
  } const out = hidden.map(s => s.split(',').map(Number)); return out.every(([x, y, z]) => z < nz - 1 && H(x, z + 1) > y) ? { all, hidden: out, tall } : null;      // the cover stands right in front, not at a slant
}
/** The pile stands turned by ry; the eye looks down by the angle a. */
export const RY = .42, A = .48;
export const eyesOf = ry => [11, 26].map(d => [-Math.cos(A) * d * Math.sin(ry), 1.2 + Math.sin(A) * d, Math.cos(A) * d * Math.cos(ry)]);
const PILES = { 1: [[2, 2, 2], [3, 2, 2]], 2: [[3, 2, 2], [3, 2, 3], [3, 3, 2]], 3: [[3, 3, 3]], 4: [[3, 2, 2], [3, 2, 3], [2, 3, 2]], 5: [[3, 3, 2], [3, 2, 3], [2, 3, 3]], 6: [[3, 3, 3], [3, 3, 2], [4, 2, 3]] };
/** want: [least, most] hidden blocks; most: how many blocks there may be in all. */
export function pile(level, want, ry = RY, most = 16) {
  for (let k = 0, n = want[0] + R(want[1] - want[0] + 1); ; k++) {
    if (k % 400 === 399) n = want[0] + R(want[1] - want[0] + 1); const [nx, nz, top] = pick(PILES[level]), hs = []; for (let z = 0; z < nz; z++) for (let x = 0; x < nx; x++) { const m = z ? Math.min(top, hs[(z - 1) * nx + x]) : top; hs.push(z ? R(m + 1) : 1 + R(top)); }
    if (hs.filter(Boolean).length < nx + 1 || hs.reduce((a, b) => a + b) > most) continue; let may = 0; for (let z = 0; z < nz - 1; z++) for (let x = 0; x < nx; x++) may += Math.max(0, Math.min(hs[z * nx + x] - 1, hs[(z + 1) * nx + x])); if (may < n) continue; const eyes = eyesOf(ry), s = study(hs, nx, nz, eyes.slice(1), n, ROUGH) && study(hs, nx, nz, eyes, n); if (!s) continue;
    const five = shuffle(['red', 'yellow', 'green', 'blue', 'purple', 'orange']).slice(0, 5), col = {}, blocks = s.all.map(([x, y, z]) => { const near = [col[[x - 1, y, z]], col[[x, y - 1, z]], col[[x, y, z - 1]]], c = pick(five.filter(q => !near.includes(q))); col[[x, y, z]] = c; return { x, y, z, c, hidden: s.hidden.some(h => h.join() === [x, y, z].join()) }; });
    return { nx, nz, hs, tall: s.tall, blocks, hidden: n, ry };
  }
}
