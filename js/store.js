// Everything is saved on this device only.
import { GAMES, IDS, PATTERNS, PLACES, colorOf } from './data.js';
import { useLang } from './lang.js';
const BASE = 'rainbow-helper-v1', LIST = 'rainbow-helper-players';
const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
const fresh = () => ({
  v: 1, limit: 15, sound: true, after: 'sleep',        // what comes after the rainbow of the day: 'sleep' or 'play'
  level: { stack: 5, pop: 3, blocks: 2 },              // small steps inside stage 1: arches, colors at the same time, how hard the questions are
  stage: { blocks: 1, beads: 1, hide: 1, mix: 1, train: 1, song: 1, stack: 1, pop: 1, talk: 1 },        // 1 = age 3 ... 5 = age 7, chosen by the parent
  tries: {},               // game -> mistakes in the last plays of this stage
  own: null,               // the rainbow the child has painted: {c: seven colors from the outside, p: pattern}
  visits: 0,               // finished days; decides the games, the pattern and the place
  day: null,
});
const today = d => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;

/** Everything of the child who is playing now. The object stays the same when somebody else plays; only what is in it changes. */
export const S = fresh();
function load(k) { const o = read(BASE + k); for (const q in S) delete S[q]; Object.assign(S, fresh()); if (o && o.v === 1) Object.assign(S, o, { level: { ...S.level, ...o.level }, stage: { ...S.stage, ...o.stage }, tries: { ...o.tries } }); if (S.own && !(S.own.c?.length === 7 && S.own.c.every(c => IDS.includes(c)) && PATTERNS.some(q => q[0] === S.own.p))) S.own = null; if (o && !o.stage) older(k, o.level ?? {}); else if (!o) older(k, {}); }
/** Before there were stages, a number stood for every game. It becomes the stage that is just as hard; everything else starts with the age that the market page knows. */
function older(k, l) {
  const a = [].concat(read('helper-kids')?.list ?? []).find(q => q?.app?.rainbow === k)?.age, n = a >= 1 && a <= 5 ? a : 1; for (const g in S.stage) S.stage[g] = n; const at = (g, v) => { S.stage[g] = Math.max(S.stage[g], v); };
  if (l.stack > 5) at('stack', 2); if (l.song > 2) at('song', l.song - 1); if (l.pop > 3) at('pop', 2); if (l.train > 3) at('train', 2); if (l.blocks > 2) at('blocks', 2); S.level = { stack: Math.min(5, S.level.stack), pop: Math.min(3, S.level.pop), blocks: Math.min(2, S.level.blocks) };
}
/** The IDs on this device: {k, name, pic}. k is the end of the key their things are saved under. */
const saved = read(LIST);
export const players = (Array.isArray(saved?.list) ? saved.list : []).filter(p => typeof p?.k === 'string' && typeof p.name === 'string' && typeof p.pic === 'string');
export let me = players.find(p => p.k === saved.last) ?? players[0] ?? null;
load(me?.k ?? ' '); useLang('rainbow', me?.k);
const keep = () => write(LIST, { list: players, last: me?.k ?? '' });
export const MOST = 7;
export const peek = p => p === me ? S : { ...fresh(), ...read(BASE + p.k) };       // a look at somebody's things without changing who plays
export function use(p) { if (p !== me) { me = p; load(p.k); } keep(); useLang('rainbow', p.k); }
export function add(name, pic) { const p = { k: '.' + Date.now().toString(36), name, pic }; players.push(p); me = null; use(p); save(); return p; }
export function rename(p, name, pic) { p.name = name; p.pic = pic; keep(); }
/** Takes an ID away together with everything that was saved for it. */
export function remove(p) { players.splice(players.indexOf(p), 1); try { localStorage.removeItem(BASE + p.k); } catch { /* nothing was saved */ } if (p === me) { me = null; load(' '); } keep(); }
export const save = () => !me || write(BASE + me.k, S);

/** step: 0 the flight, 1 first game, 2 second game, 3 the child chooses, 4 the color at home, 5 the rainbow, 6 finished */
export function day() {
  const now = new Date(), t = today(now);
  if (S.day?.date !== t) {
    const v = S.visits, n = GAMES.length; S.day = { date: t, color: colorOf(now), games: [GAMES[v % n], GAMES[(v + [3, 2, 4][(v / n | 0) % 3]) % n]], p: v % PATTERNS.length, s: v % PLACES.length, step: 0, used: 0, asleep: false }; save();
  }
  return S.day;
}
/** The colors that come back after the games, two at a time; the color of the day comes last. */
export const order = d => [...IDS.filter(c => c !== d.color), d.color];
export const back = d => order(d).slice(0, d.step >= 5 ? 7 : Math.max(0, d.step - 1) * 2);
/** The day is over, once. */
export function finishDay() { const d = day(); if (d.step >= 6) return; S.visits++; d.step = 6; save(); }
/** Remembers how a game went. The parent screen uses it to say when the next stage may fit; the app never changes a stage by itself. */
export function note(game, miss) { const l = S.tries[game] ??= []; l.push(miss); while (l.length > 5) l.shift(); save(); }
export const easy = game => { const l = (S.tries[game] ?? []).slice(-3); return S.stage[game] < 5 && l.length === 3 && l.every(m => m < 2); };
export function setStage(game, n) { if (S.stage[game] === n) return; S.stage[game] = n; delete S.tries[game]; save(); }
export const timeUp = () => S.limit > 0 && day().used >= S.limit * 60;
