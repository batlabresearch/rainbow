// Makes the questions of the block game. Nothing is drawn here, so tools/t-puzzle.mjs can check thousands of them.
import { IDS, shuffle, pick } from './data.js';
const R = n => Math.random() * n | 0;
const ALIKE = [['red', 'orange'], ['blue', 'indigo'], ['indigo', 'purple']];
/** n colors that a small child can tell apart. More than four: any colors. */
export function colors(n) { const l = []; for (const c of shuffle(IDS)) if (l.length < n && (n > 4 || !ALIKE.some(p => p.includes(c) && l.some(q => p.includes(q))))) l.push(c); return l.length < n ? colors(n) : l; }
/** Three numbers in a row, the right one among them. */
export function numbers(n) { const a = Math.max(1, Math.min(5, n - R(3))); return [a, a + 1, a + 2]; }

/* ---------- a row or a wall with a rule and one empty place ---------- */
const UNITS = { 1: ['AB', 'AB', 'AAB', 'ABB'], 2: ['ABC', 'ABC', 'AABB', 'ABB', 'AAB'], 3: ['ABAC', 'AABC', 'ABCB', 'ABCC'] };
const GRID = [[4, 3, 3, (x, y) => (x + y) % 3], [4, 3, 3, (x, y) => (x + 2 * y) % 3], [4, 3, 2, (x, y) => (x + y) % 2], [5, 3, 3, x => Math.abs(x - 2)], [4, 4, 3, (x, y) => Math.min(x, 3 - x, y, 3 - y) ? 0 : (x + y) % 2 + 1], [5, 3, 2, (x, y) => (x + y) % 2], [4, 4, 4, (x, y) => (x >> 1) + 2 * (y >> 1)]];
/** All repeating lengths that fit the row have to give the same color for the empty place. */
export function rule(cells, hole) { const w = cells.length, out = new Set(); for (let p = 1; p <= w / 2; p++) { const m = {}; let ok = true; cells.forEach((c, i) => { if (i !== hole) { m[i % p] ??= c; if (m[i % p] !== c) ok = false; } }); if (ok && m[hole % p]) out.add(m[hole % p]); } return [...out]; }
export function pattern(level) {
  let w, h = 1, cells, hole;
  if (level < 3 || Math.random() < .4) do { const u = pick(UNITS[level]), k = [...new Set(u)], c = colors(k.length); w = level === 1 ? 2 * u.length + (u.length === 2 ? 2 : 1) + R(2) : Math.min(9, 2 * u.length + 1 + R(3)); cells = Array.from({ length: w }, (_, i) => c[k.indexOf(u[i % u.length])]); hole = level === 1 || Math.random() < .4 ? w - 1 : 1 + R(w - 2); } while (rule(cells, hole).join() !== cells[hole]);
  else { const [gw, gh, n, f] = pick(GRID), c = colors(n); w = gw; h = gh; cells = Array.from({ length: w * h }, (_, i) => c[f(i % w, i / w | 0)]); hole = R(w * h); }
  const right = cells[hole], more = shuffle([...new Set(cells)].filter(c => c !== right)); for (const c of colors(4)) if (more.length < 2 && c !== right && !more.includes(c) && !ALIKE.some(p => p.includes(c) && p.includes(right))) more.push(c); while (more.length < 2) more.push(pick(IDS.filter(c => c !== right && !more.includes(c))));
  return { w, h, cells, hole, right, choices: shuffle([right, ...more.slice(0, 2)]), last: h === 1 && hole === w - 1 };
}

/* ---------- a wall of mixed colors ---------- */
const PARTS = { 1: [[3, 2], [[2, 4], [3, 3], [1, 5], [4, 2]]], 2: [[3, 3], [[2, 3, 4], [1, 3, 5], [3, 3, 3], [2, 2, 5]]], 3: [[4, 3], [[2, 3, 3, 4], [1, 2, 4, 5], [2, 2, 3, 5], [1, 3, 3, 5]]] };
export function wall(level) {
  const [[w, h], list] = PARTS[level], n = pick(list), c = colors(n.length), cells = shuffle(n.flatMap((k, i) => Array(k).fill(c[i]))), count = Object.fromEntries(c.map((q, i) => [q, n[i]])), top = Math.max(...n);
  return { w, h, cells, colors: c, count, ask: pick(c.filter(q => count[q] > 1 && count[q] < 6)), most: n.filter(q => q === top).length === 1 ? c[n.indexOf(top)] : null };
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
const PILES = { 1: [[2, 2, 2], [3, 2, 2]], 2: [[3, 2, 2], [3, 2, 3], [3, 3, 2]], 3: [[3, 3, 3]] };
/** want: [least, most] hidden blocks. */
export function pile(level, want, ry = RY) {
  for (let k = 0, n = want[0] + R(want[1] - want[0] + 1); ; k++) {
    if (k % 400 === 399) n = want[0] + R(want[1] - want[0] + 1); const [nx, nz, top] = pick(PILES[level]), hs = []; for (let z = 0; z < nz; z++) for (let x = 0; x < nx; x++) { const m = z ? Math.min(top, hs[(z - 1) * nx + x]) : top; hs.push(z ? R(m + 1) : 1 + R(top)); }
    if (hs.filter(Boolean).length < nx + 1 || hs.reduce((a, b) => a + b) > 16) continue; let may = 0; for (let z = 0; z < nz - 1; z++) for (let x = 0; x < nx; x++) may += Math.max(0, Math.min(hs[z * nx + x] - 1, hs[(z + 1) * nx + x])); if (may < n) continue; const eyes = eyesOf(ry), s = study(hs, nx, nz, eyes.slice(1), n, ROUGH) && study(hs, nx, nz, eyes, n); if (!s) continue;
    const five = shuffle(['red', 'yellow', 'green', 'blue', 'purple', 'orange']).slice(0, 5), col = {}, blocks = s.all.map(([x, y, z]) => { const near = [col[[x - 1, y, z]], col[[x, y - 1, z]], col[[x, y, z - 1]]], c = pick(five.filter(q => !near.includes(q))); col[[x, y, z]] = c; return { x, y, z, c, hidden: s.hidden.some(h => h.join() === [x, y, z].join()) }; });
    return { nx, nz, hs, tall: s.tall, blocks, hidden: n, ry };
  }
}
