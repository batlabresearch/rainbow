// Who is playing: raindrops to tap on the start screen, and the form that makes or changes an ID. The form is for the parent, so it is in Korean.
import { S, save, players, me, add, rename, setStage, MOST } from './store.js';
import { AGES } from './stages.js';
import { COLORS, TX } from './data.js';
import { PIC } from './things.js';
import { say } from './voice.js';
import { sfx, unlock } from './sfx.js';
import { icon } from './icons.js';
import { holdButton } from './parent.js';

const box = document.getElementById('players');
export const esc = t => t.replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`);
export const clear = () => { box.replaceChildren(); };

/** enter(player): somebody wants to play. more(): the parent held the plus sign. */
export function drawList(enter, more) {
  const n = players.length, all = n + (n < MOST);
  box.innerHTML = `<div class="wholist ${all > 3 ? 'many' : ''}" style="--n:${all > 5 ? Math.ceil(all / 2) : all}">${players.map((p, i) => `<button class="who ${p === me ? 'last' : ''}" data-i="${i}"><span><img src="${PIC[p.pic] ?? ''}" alt=""><i>${icon('play')}</i></span><b>${esc(p.name)}</b></button>`).join('')}${n < MOST ? `<button class="who plus" aria-label="새 아이디 만들기. 1.5초 동안 누르세요"><span>${icon('plus')}</span><b>새 아이디</b><small>꾹 누르기</small></button>` : ''}</div>`;
  box.querySelectorAll('[data-i]').forEach(b => { b.onclick = () => enter(players[+b.dataset.i]); });
  const plus = box.querySelector('.plus'); if (plus) holdButton(plus, more);
}

/** player: the ID to change, or null for a new one. done(player), cancel(). */
export function drawForm(player, done, cancel) {
  const taken = new Set(players.filter(p => p !== player).map(p => p.pic)); let pic = player?.pic ?? '', age = 1;
  box.innerHTML = `<div class="join" lang="ko"><h2>${player ? '아이디 고치기' : '아이디 만들기'}</h2>
    <input id="j-name" maxlength="10" placeholder="이름이나 별명 (10자까지)" aria-label="아이디" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done">
    <h3>내 빗방울 고르기</h3><div class="pics">${COLORS.map(c => `<button type="button" data-p="${c.id}" aria-label="${c.ko}" ${taken.has(c.id) ? 'disabled' : ''}><img src="${PIC[c.id]}" alt=""></button>`).join('')}</div>
    ${player ? '' : `<h3>나이</h3><div class="ages">${AGES.map((t, i) => `<button type="button" data-a="${i + 1}">${t}</button>`).join('')}</div><p>놀이와 빗방울 이야기가 나이에 맞게 바뀝니다. 부모 화면에서 언제든, 놀이마다 따로 바꿀 수 있습니다. 이름과 기록은 이 기기에만 저장됩니다.</p>`}
    <p class="no" role="alert"></p><footer>${player || players.length ? '<button type="button" class="stop">취소</button>' : ''}<button type="button" class="go">${player ? '저장' : '시작하기'}</button></footer></div>`;
  const f = box.firstElementChild, name = f.querySelector('#j-name'), no = f.querySelector('.no'); name.value = player?.name ?? '';
  const mark = () => { f.querySelectorAll('[data-p]').forEach(b => b.setAttribute('aria-pressed', b.dataset.p === pic)); f.querySelectorAll('[data-a]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.a === age)); };
  const stop = t => { no.textContent = t; sfx.soft(); no.scrollIntoView({ block: 'nearest' }); };
  function ok() {
    const n = name.value.replace(/\s+/g, ' ').trim(); if (!n) { stop('아이디를 써 주세요.'); return name.focus(); }
    if (players.some(p => p !== player && p.name.toLowerCase() === n.toLowerCase())) { stop('이미 있는 아이디입니다. 다른 이름을 써 주세요.'); return name.focus(); }
    if (!pic) return stop('빗방울을 하나 골라 주세요.');
    if (player) { rename(player, n, pic); return done(player); }
    const p = add(n, pic); for (const k in S.stage) setStage(k, age); save(); done(p);
  }
  f.onclick = e => {
    const b = e.target.closest('button'); if (!b) return; unlock(); no.textContent = '';
    if (b.dataset.p) { pic = b.dataset.p; mark(); sfx.tap(); say(TX.name(pic)); } else if (b.dataset.a) { age = +b.dataset.a; mark(); sfx.tap(); } else if (b.className === 'stop') cancel(); else ok();
  };
  name.onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) name.blur(); }; name.oninput = () => { no.textContent = ''; }; mark();
}
