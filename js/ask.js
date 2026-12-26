// Answers to tap: raindrop friends in different colors, or numbers with as many little blocks. The voice always says what was tapped.
import { el } from './world.js';
import { PIC } from './things.js';
import { BY, NUM, TX } from './data.js';
import { say } from './voice.js';
import { sfx } from './sfx.js';
function box(list, html, name, cls) {
  let locked = false; const e = el(`<div class="ask ${cls}">${list.map(v => `<button data-c="${v}" aria-label="${name(v)}">${html(v)}</button>`).join('')}</div>`), find = v => e.querySelector(`[data-c="${v}"]`);
  const A = { on: null, box: e, find, lock() { locked = true; e.classList.add('wait'); }, open() { locked = false; e.classList.remove('wait'); }, nope(b) { sfx.soft(); b.classList.remove('nope'); void b.offsetWidth; b.classList.add('nope'); }, close() { e.classList.add('off'); setTimeout(() => e.remove(), 400); } };
  e.onclick = q => { const b = q.target.closest('button'); if (!b || locked || b.disabled) return; sfx.tap(); A.on?.(b.dataset.c, b); }; return A;
}
/** ids: the colors; on(id, button): one was tapped. */
export function askColor(ids, on) { const A = box(ids, c => `<img src="${PIC[c]}" alt="">`, c => BY[c].en, ids.length > 3 ? 'many' : ''); A.box.style.setProperty('--n', ids.length); A.on = on; return A; }
/** Numbers to choose from. Under each number stand as many blocks, for children who cannot read numbers yet. */
export function askNumber(list) { return box(list, n => `<b>${n}</b><i>${'<u></u>'.repeat(n)}</i>`, n => NUM[n], 'num'); }
/** Waits until the right answer was tapped. line: what to say again; help(n): explains after the n-th wrong answer. From the second one on the right button moves. Gives the number of wrong answers. */
export const until = (A, right, line, help) => new Promise(res => {
  let miss = 0; right = String(right); if (window.__fast) window.__right = right;
  A.on = async (v, b) => {
    A.lock(); const word = BY[v] ? TX.name(v) : TX.count(+v);
    if (v === right) { A.find(right).classList.remove('hint'); b.classList.add('yes'); await say(word); return res(miss); }
    A.nope(b); await say(word); await help(++miss); if (miss > 1) A.find(right).classList.add('hint'); A.open(); say(line());
  };
});
