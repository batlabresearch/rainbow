// Parent screen (Korean, never read aloud). Opens by holding the gear.
import { S, save, day, timeUp, setStage, easy, players, me, peek, use, remove, MOST } from './store.js';
import { AGES, ABOUT, FINE } from './stages.js';
import { PIC } from './things.js';
import { BY } from './data.js';
import { esc } from './players.js';
import { sample } from './voice.js';
import { unlock } from './sfx.js';
import { langRows, langTap } from './lang.js';
import { hub, toMarket, face } from './hub.js';
const dlg = document.getElementById('parent');
const seg = (id, list, val) => `<div class="seg" id="${id}" role="group">${list.map(([v, t]) => `<button type="button" data-v="${v}" aria-pressed="${v === val}">${t}</button>`).join('')}</div>`;
/** on: change() after closing, form(player or null) to make or change an ID, list() to choose who plays. */
export function openParent(on) {
  let next = null;
  const draw = () => {
    const d = day(), all = AGES.findIndex((_, i) => Object.keys(ABOUT).every(k => S.stage[k] === i + 1)) + 1;
    dlg.innerHTML = `<div class="sheet"><header><h2>부모 화면</h2><button type="button" id="p-close">닫기</button></header>
    <section><h3>아이디</h3>${hub ? `<div class="ids"><div class="id on"><img src="${face(me, PIC[me.pic])}" alt=""><b>${esc(me.name)}</b><small>무지개를 띄운 날 ${S.visits}일</small><span><button type="button" id="p-market">아이디 바꾸기</button></span></div></div><p>아이디는 Rabbit Market에서 한 번에 만들고 고칩니다. 공룡, 행성, 무지개 앱이 같은 아이디를 씁니다. <strong>아래 설정은 이 아이디에만 적용됩니다.</strong></p>` : `<div class="ids">${players.map((p, i) => `<div class="id ${p === me ? 'on' : ''}"><img src="${PIC[p.pic] ?? ''}" alt=""><b>${esc(p.name)}</b><small>무지개를 띄운 날 ${peek(p).visits}일</small><span>${p === me ? '<em>사용 중</em>' : `<button type="button" data-id="${i}" data-do="use">바꾸기</button>`}<button type="button" data-id="${i}" data-do="edit">고치기</button><button type="button" data-id="${i}" data-do="cut">지우기</button></span></div>`).join('')}</div>
    ${players.length < MOST ? '<button type="button" id="p-new">새 아이디 만들기</button>' : ''}<p>단계, 그린 무지개, 사용 시간이 아이디마다 따로 저장됩니다. 이 기기에만 저장되고 다른 기기로 옮겨지지 않습니다. <strong>아래 설정은 사용 중인 아이디에만 적용됩니다.</strong></p>`}</section>
    <section><h3>하루 사용 시간</h3>${seg('p-limit', [[10, '10분'], [15, '15분'], [20, '20분'], [30, '30분'], [0, '제한 없음']], S.limit)}<p>오늘 ${Math.round(d.used / 60)}분 썼습니다. 시간이 되어도 하던 놀이와 무지개 띄우기까지는 마친 뒤 빗방울들이 잠듭니다.</p>
    <div class="row"><span>오늘의 무지개를 띄운 뒤</span>${seg('p-after', [['sleep', '잠자기'], ['play', '더 놀기']], S.after)}</div><p>잠자기로 두면 무지개가 사라지는 것이 그날 놀이의 끝이 됩니다.</p></section>
    <section><h3>나이별 단계</h3>${seg('p-age', AGES.map((t, i) => [i + 1, t]), all)}<p>나이를 누르면 놀이가 모두 그 단계로 바뀝니다. 놀이마다 따로 고를 수도 있습니다.</p>
    ${Object.entries(ABOUT).map(([k, [name, list]]) => `<div class="game"><div class="row"><span>${name}</span>${seg('s-' + k, list.map((_, i) => [i + 1, `${i + 3}세`]), S.stage[k])}</div><p>${list[S.stage[k] - 1]}</p>${easy(k) ? `<p class="up">최근 세 번을 거의 틀리지 않았습니다. 만 ${S.stage[k] + 3}세 단계로 올려 볼 만합니다.</p>` : ''}${FINE[k] && S.stage[k] === 1 ? `<div class="row fine"><span>${FINE[k][0]}</span>${seg('l-' + k, FINE[k][1].map(n => Array.isArray(n) ? n : [n, n]), S.level[k])}</div>` : ''}</div>`).join('')}</section>
    <section><h3>나만의 무지개</h3><div class="row"><span>${S.own ? `<i class="bow">${S.own.c.map(c => `<u style="background:${BY[c].hex}"></u>`).join('')}</i>홈 화면 하늘에 떠 있습니다` : '아직 없습니다. 홈 화면의 붓 단추로 그립니다'}</span>${S.own ? '<button type="button" id="p-own">지우기</button>' : ''}</div></section>
    <section><h3>언어</h3>${langRows('색 이름을')}</section>
    <section><h3>음성</h3>${[['en', '영어'], ['ko', '한국어'], ['zh', '중국어']].map(([l, t]) => `<div class="row"><span>${t}</span><button type="button" data-l="${l}">들어 보기</button></div>`).join('')}
    <div class="row"><span>효과음</span>${seg('p-sound', [[true, '켜기'], [false, '끄기']], S.sound)}</div></section>
    <section><h3>오늘 다시 하기</h3><div class="row"><span>잠든 빗방울을 깨워 이어서 놀기</span><button type="button" id="p-wake">${d.asleep ? '깨우기' : '깨어 있습니다'}</button></div><div class="row"><span>오늘의 무지개를 처음부터 다시 찾기</span><button type="button" id="p-reset">다시 하기</button></div></section>
    <footer>무지개는 해를 등지고 비 오는 쪽을 볼 때 보입니다. 그래서 놀이에서도 해는 머리 위로 넘어가고 비구름은 앞쪽 하늘로 갑니다. 무지개의 일곱 색은 끊어진 띠가 아니라 이어진 빛을 나눠 부르는 이름이고, 남색을 따로 세지 않는 나라도 있습니다. 홈 화면의 프리즘도 실제처럼 빨강을 가장 적게, 보라를 가장 많이 꺾고, 빛이 곧게 지나가면 색이 갈라지지 않습니다. 색이 벌어지는 폭과 무지개의 크기는 잘 보이도록 실제보다 훨씬 크게 했습니다. 물감 섞기는 어린이 물감을 기준으로 했습니다. 빗방울 이야기에서 빛을 섞을 때는 물감과 반대로 밝아집니다. 그림과 3D, 효과음은 이 앱을 위해 직접 만들었습니다. 글꼴: Quicksand, Jua, LXGW WenKai TC, ZCOOL KuaiLe, Noto Sans KR (OFL). 3D: three.js (MIT). 음성: Qwen3-TTS (영어·한국어와 중국어 설명, Apache 2.0), Matcha-TTS와 Baker 음성 자료 (중국어 이름, 비상업용)로 만든 합성 음성.</footer></div>`;
  };
  draw(); dlg.showModal();
  dlg.onclick = e => {
    const b = e.target.closest('button'); if (!b) return; const g = b.parentElement.id, v = b.dataset.v, y = dlg.scrollTop, again = () => { save(); draw(); dlg.scrollTop = y; };
    if (b.id === 'p-close') return dlg.close();
    if (b.id === 'p-market') { next = toMarket; return dlg.close(); }
    if (b.id === 'p-new') { next = () => on.form(null); return dlg.close(); }
    if (b.dataset.do) {
      const p = players[+b.dataset.id];
      if (b.dataset.do === 'edit') { next = () => on.form(p); return dlg.close(); }
      if (b.dataset.do === 'use') use(p);
      else { if (!b.classList.contains('sure')) { b.classList.add('sure'); b.textContent = '모두 지워집니다. 한 번 더'; return; } remove(p); if (!me) { next = on.list; return dlg.close(); } }
      return again();
    }
    if (langTap(b)) { const y = dlg.scrollTop; draw(); dlg.scrollTop = y; return; }
    if (b.dataset.l) { unlock(); return sample(b.dataset.l); }
    if (b.id === 'p-own') { if (!b.classList.contains('sure')) { b.classList.add('sure'); b.textContent = '지워집니다. 한 번 더'; return; } S.own = null; return again(); }
    if (b.id === 'p-reset') { S.day = null; day(); save(); b.textContent = '처음으로 돌렸습니다'; return; }
    if (b.id === 'p-wake') { const d = day(); if (!d.asleep) return; d.asleep = false; if (timeUp()) d.used = Math.max(0, S.limit * 60 - 300); return again(); }      // five more minutes
    if (g === 'p-limit') { S.limit = +v; if (!timeUp() && day().step < 6) day().asleep = false; } else if (g === 'p-after') S.after = v; else if (g === 'p-sound') S.sound = v === 'true'; else if (g === 'p-age') { for (const k in ABOUT) setStage(k, +v); } else if (g.startsWith('s-')) setStage(g.slice(2), +v); else if (g.startsWith('l-')) S.level[g.slice(2)] = +v; else return;
    again();
  };
  dlg.onclose = () => { dlg.innerHTML = ''; (next ?? on.change)(); };
}
/** A button for parents: keep the finger on it for 1.5 seconds. The ring starts at once and fills fast, then slowly, so that even a short tap shows that one has to go on pressing.
 *  short(): the finger was lifted too early. The ring itself is drawn by common.css, from --fill. */
export function holdButton(b, fn, short) {
  const MS = 1500, full = t => .55 * (1 - Math.exp(-12 * t)) + .45 * t; let timer = 0, from = 0, now = 0, turn = 0;
  const show = v => { now = v; b.style.setProperty('--fill', `${(v * 100).toFixed(1)}%`); b.classList.toggle('gauge', v > 0); };
  const fill = () => { if (!timer) return; show(Math.min(1, full((performance.now() - from) / MS))); turn = requestAnimationFrame(fill); };
  const drain = () => { cancelAnimationFrame(turn); const t0 = performance.now(), v = now, down = () => { if (timer) return; const k = Math.min(1, (performance.now() - t0) / 420); show(v * (1 - k * k)); if (k < 1) turn = requestAnimationFrame(down); }; down(); };
  // The page that opens lies under the finger that is still down: the click that comes when it is lifted belongs to the button, not to the new page (a click beside a dialog closes it).
  const lifted = () => { const eat = e => { e.stopPropagation(); e.preventDefault(); }, up = () => setTimeout(() => removeEventListener('click', eat, true), 80); addEventListener('click', eat, { capture: true, once: true }); for (const t of ['pointerup', 'pointercancel']) addEventListener(t, up, { capture: true, once: true }); };
  const stop = () => { const early = !!timer; clearTimeout(timer); timer = 0; b.classList.remove('held'); return early; };
  b.onpointerdown = () => { stop(); cancelAnimationFrame(turn); b.classList.add('held'); from = performance.now(); timer = setTimeout(() => { stop(); cancelAnimationFrame(turn); show(0); lifted(); fn(); }, MS); show(.06); fill(); };
  b.onpointerup = b.onpointerleave = b.onpointercancel = () => { if (stop()) { drain(); short?.(); } };
  b.onkeydown = e => { if (e.key === 'Enter') fn(); };
}
