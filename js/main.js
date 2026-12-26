// Start screen, moving between scenes, the rainbow of the day, and the time limit.
import './press.js';
import { go, renderer, scene, resize, where, flag, THREE, probe } from './world.js';
import { sky } from './sky.js';
import { drawPictures, PIC, snap } from './things.js';
import { hush, loadVoice, say, talking } from './voice.js';
import { sfx, unlock, loadSound } from './sfx.js';
import { S, save, day, timeUp, players, me, use, finishDay } from './store.js';
import { icon } from './icons.js';
import { openParent, holdButton } from './parent.js';
import { drawList, drawForm, clear, esc } from './players.js';
import { hub, inside, toMarket, marketButton, face } from './hub.js';
import { TX, COLORS } from './data.js';
import './home.js'; import './fly.js'; import './visit.js'; import './mix.js'; import './stack.js'; import './song.js'; import './train.js'; import './pop.js'; import './blocks.js'; import './beads.js'; import './hide.js'; import './own.js'; import './find.js'; import './raise.js'; import './bedtime.js';

const $ = s => document.querySelector(s), start = $('#start'), homeB = $('#home');
$('#start h1').innerHTML = [...'Rainbow'].map((c, i) => `<i style="--c:${i === 5 ? '#5a62e0' : COLORS[i].hex}">${c}</i>`).join('') + ' World';
homeB.innerHTML = icon('home'); homeB.onclick = () => { sfx.tap(); home({ quiet: true }); };
const meB = $('#me'), showMe = () => { meB.hidden = !me; if (me) meB.innerHTML = `<img src="${face(me, PIC[me.pic])}" alt=""><b>${esc(me.name)}</b>`; };
meB.onclick = () => { sfx.tap(); hush(); if (hub) toMarket(); else who(); }; marketButton(() => { unlock(); sfx.tap(); hush(); });

let shown = '';                              // the date the child is playing on
const sleep = again => { const d = day(); shown = d.date; d.asleep = true; save(); setTimeout(() => { if (S.day?.asleep) awake?.release().catch(() => { }); }, 90000); return go('bedtime', { locked: true, again }); };
async function home(o = {}) {
  const d = day(); shown = d.date; if (d.asleep) return sleep(true); if (timeUp() && !(d.step > 0 && d.step < 6)) return sleep(false); if (!awake || awake.released) stayOn();
  const { open } = await go('home', o);
  if (open === 'daily') return daily();
  if (open === 'bedtime') { await go('bedtime'); return home({ quiet: true }); }
  await go(open); home({ quiet: true, painted: open === 'own' });
}

// the flight -> three games, two colors come back after each -> a color at home -> the rainbow, and the day is over
async function daily() {
  const d = day(), next = n => { d.step = n; save(); };
  if (d.step === 0) { await go('fly'); next(1); }
  if (d.step === 1) { const k = await go('visit', { mode: 'hello' }); await go(k); next(2); }
  if (d.step === 2) { const k = await go('visit', { mode: 'back' }); await go(k); next(3); }
  if (d.step === 3) { const k = await go('visit', { mode: 'choose' }); await go(k); next(4); }
  if (d.step === 4) { await go('visit', { mode: 'last' }); await go('find'); next(5); }
  if (d.step === 5) { await go('raise', { p: d.p, s: d.s }); finishDay(); }
  S.after === 'sleep' ? sleep(false) : home();
}

// Every five seconds: count the time, tell the child before it runs out, and end the day between two games, never inside one.
let at = '', here = 0;
function tick() {
  if (document.hidden || !start.hidden || $('#parent').open) return;
  const d = day(), calm = where === 'home' && !flag.guide && !talking; here = where === at ? here + 5 : 0; at = where;
  if (d.date !== shown && (calm || where === 'bedtime')) return home();          // the app stayed open overnight: good morning
  if (where === 'bedtime') return;
  d.used += 5; save(); if (!S.limit || !calm || d.step > 0 && d.step < 6) return; const left = S.limit * 60 - d.used;
  if (left <= 0) { if (here >= 10 && (!flag.play || left <= -60)) sleep(false); }          // a rainbow in the making may take one minute more
  else if (left <= 180 && d.warned !== S.limit) say(TX.bed.soon).then(ok => { if (ok) { d.warned = S.limit; save(); } });     // if something else was said over it, it comes again
}
setInterval(tick, 5000);

function parent() {
  if (!players.length) return; hush();
  openParent({ change: () => { showMe(); if (start.hidden) home({ quiet: true }); else who(); }, list: who, form });
}
$('#gear').innerHTML = icon('gear'); const hint = $('#hint'); let hintT = 0;
holdButton($('#gear'), () => { hint.classList.remove('on'); parent(); }, () => { hint.classList.add('on'); clearTimeout(hintT); hintT = setTimeout(() => hint.classList.remove('on'), 3000); });

/* ---------- who is playing ---------- */
/** Has to be called by a touch: only then the browser allows sound and the full screen. */
function enter(p) {
  unlock(); sfx.yay(); use(p); clear(); showMe(); start.hidden = true; if (!inside) document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => { });
  home();
  try { navigator.storage?.persist?.().catch(() => { }); } catch { /* a locked frame may refuse */ }      // asks Chrome not to clear the child's things on its own
}
/** On the web the market page has already asked who plays. Opened by its own address, the app waits for one touch: only then the browser allows sound. */
function wait() {
  if (!me) return toMarket(); if (inside) { addEventListener('pointerdown', unlock, { once: true, capture: true }); return enter(me); }
  hush(); go('home', { demo: true }); start.hidden = false; clear(); showMe(); start.classList.add('new');
}
/** Back to the start screen. Without an ID there is only the big button. */
function who() {
  if (hub) return wait();
  hush(); go('home', { demo: true }); start.hidden = false; clear(); showMe(); start.classList.toggle('new', !players.length);
  if (players.length) drawList(enter, () => form(null));
}
function form(p) { who(); start.classList.remove('new'); drawForm(p, q => p ? who() : enter(q), who); }

let awake; const stayOn = async () => { try { awake = await navigator.wakeLock?.request('screen'); } catch { /* fine without it */ } };
document.addEventListener('visibilitychange', () => { if (!document.hidden && start.hidden) { unlock(); if (!S.day?.asleep) stayOn(); tick(); } });
document.addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('gesturestart', e => e.preventDefault());

(async () => {
  const bar = $('#start .load i'), part = { v: 0, m: 0 }, step = (k, n) => { part[k] = n; bar.style.width = part.v * 65 + part.m * 35 + '%'; }, breathe = () => new Promise(r => setTimeout(r, 30));
  try {
    const [voice] = await Promise.all([loadVoice(k => step('v', k)), loadSound()]); if (!voice) $('#start p').textContent = '음성 파일을 받지 못했습니다. 인터넷 연결을 확인하고 새로 고쳐 주세요.';
    await document.fonts?.ready; await breathe(); const pm = new THREE.PMREMGenerator(renderer); scene.environment = snap.env = pm.fromScene(room(), .03).texture; pm.dispose(); scene.environmentIntensity = .75; step('m', .3); await breathe(); drawPictures(renderer); step('m', .7); await breathe(); sky.build(scene); step('m', 1); resize(); await breathe();
  } catch (e) { console.error(e); $('#start p').textContent = '3D 화면을 열지 못했습니다. 크롬을 최신 버전으로 바꾼 뒤 다시 열어 주세요.'; return; }
  const b = $('#play'); b.innerHTML = icon('play'); b.onclick = () => { unlock(); if (hub) return enter(me); sfx.yay(); form(null); }; who(); start.classList.add('ready');
})();
/** What shiny things mirror: a bright sky, a soft ground, two big windows. */
function room() {
  const s = new THREE.Scene(), g = new THREE.SphereGeometry(10, 24, 16), p = g.attributes.position, c = [], a = new THREE.Color('#7fb6ee'), b = new THREE.Color('#ffffff'), d = new THREE.Color('#9fb08a'), q = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 10; y > 0 ? q.lerpColors(b, a, Math.min(1, y * 1.5)) : q.lerpColors(b, d, Math.min(1, -y * 4)); c.push(q.r, q.g, q.b); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); s.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  for (const [x, y, z, w, h, k] of [[-5, 5, 5, 3.4, 3, 9], [5.5, 4, 4, 1.6, 2.6, 5]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k, k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); } return s;
}
window.rainbowHelper = { go, home, S, day, tick, players, probe };
