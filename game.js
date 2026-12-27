/* Fence the Sky: drawing, touch, sound, scores. The rules live in rules.js. */
{
const $ = id => document.getElementById(id), cv = $('c'), g = cv.getContext('2d');
RULES.time = +BOOTH.seconds || 60;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const TEXT = {
  en: { title: 'Fence the Sky', h1: 'Draw a fence with your finger', h2: 'A cow that hits it turns gold for 4 seconds', h3: 'The gate opens for gold cows only', go: 'Play', again: 'Play again', save: 'Save my name',
    cows: 'cows', floor: 'Floor', pts: 'points', cowsX: n => `${n} cows × 10`, floorsX: n => `${n} floors × 50`, wolvesX: n => `${n} wolves × 20`, fresh: 'New', news: { arc: 'Swipe over a present to get new fences', wolf: 'Wolf! Draw a fence in its way: +20', fly: 'A firefly turns cows gold', dog: 'The dog sends cows to the gate', storm: 'Storm clouds burn your fences' }, got: { arc: 'Curved fence: throws cows at the gate', bent: 'Two-piece fence: gold lasts twice as long' }, ask: 'You are in the top 5. Your 3 letters:', best: 'Top 5 on this screen', none: 'No scores yet. Be the first.',
    pause: 'Paused', resume: 'Tap to go on. Swipe back again to leave.', hint: 'Draw a line in front of a cow', fences: 'fences', son: 'Sound on', soff: 'Sound off', other: 'Tiếng Việt', prize: 'You won a prize! Show this screen to our team.', tell: 'What annoyed you? One line in the comments and I will fix it.', brag: 'Copy my score', done: 'Copied', say: (p, f) => `I got ${p} points and reached floor ${f} in Fence the Sky. Can you beat that?`, names: ['Meadow', 'Cloud deck', 'Sunset', 'Night sky', 'Space'],
    staff: 'Today at this booth', played: 'Games finished', avg: 'Average score', top: 'Best score', won: 'Prizes won', shut: 'Close' },
  vi: { title: 'Rào Ảo', h1: 'Kéo ngón tay để vẽ rào', h2: 'Bò chạm rào thì đèn vàng sáng 4 giây', h3: 'Cổng chỉ mở cho bò đèn vàng', go: 'Chơi', again: 'Chơi lại', save: 'Lưu tên',
    cows: 'con', floor: 'Tầng', pts: 'điểm', cowsX: n => `${n} con × 10`, floorsX: n => `${n} tầng × 50`, wolvesX: n => `${n} con sói × 20`, fresh: 'Mới', news: { arc: 'Quét tay qua hộp quà để lụm rào mới', wolf: 'Sói! Vẽ rào chặn đường để đuổi: +20', fly: 'Đom đóm chạm bò nào, bò đó sáng vàng', dog: 'Chó chăn bò lùa bò về phía cổng', storm: 'Mây giông sẽ đốt rào' }, got: { arc: 'Rào vòng cung: bật bò thẳng về cổng', bent: 'Rào 2 khúc: bò sáng vàng lâu gấp đôi' }, ask: 'Bạn vào top 5. Chọn 3 chữ tên bạn:', best: 'Top 5 trên máy này', none: 'Chưa ai có điểm. Bạn mở hàng nhé.',
    pause: 'Tạm dừng', resume: 'Chạm để chơi tiếp. Vuốt lùi lần nữa để thoát.', hint: 'Vẽ một nét chắn trước đầu con bò', fences: 'rào', son: 'Tiếng: bật', soff: 'Tiếng: tắt', other: 'English', prize: 'Bạn có quà! Đưa màn hình này cho nhân viên.', tell: 'Chỗ nào làm bạn khó chịu? Để lại một câu bình luận, tôi sửa.', brag: 'Chép điểm để khoe', done: 'Đã chép', say: (p, f) => `Tôi được ${p} điểm, lên tầng ${f} trong game Rào Ảo. Bạn hơn được không?`, names: ['Đồng cỏ', 'Tầng mây', 'Hoàng hôn', 'Trời đêm', 'Vũ trụ'],
    staff: 'Hôm nay tại gian hàng', played: 'Số lượt chơi xong', avg: 'Điểm trung bình', top: 'Điểm cao nhất', won: 'Số quà đã trao', shut: 'Đóng' }
};
/* body colour, two field stripes, wall colour, for each floor */
const LOOK = [['#1f5a43', '#2f6b4f', '#347457', '#17382d'], ['#4f94b8', '#7db9d6', '#8cc4de', '#2d6684'], ['#b4553f', '#d97a52', '#e2885c', '#7c3040'], ['#141d47', '#1f2b61', '#24326d', '#0d1433'], ['#0a0a1c', '#15132f', '#1a1739', '#05050f']];
const look = f => LOOK[Math.min(f, 5) - 1];

/* ---------- things remembered on this device ---------- */
let mem = {};
const load = (k, d) => { try { return JSON.parse(localStorage.getItem('fts-' + k)) ?? d; } catch { return mem[k] ?? d; } };
const save = (k, v) => { mem[k] = v; try { localStorage.setItem('fts-' + k, JSON.stringify(v)); } catch {} };
let lang = load('lang', BOOTH.lang || ((navigator.language || '').startsWith('vi') ? 'vi' : 'en')), sound = load('sound', true), top5 = load('top5', []);
let G = newGame(), mode = 'title', drag = null, drew = false, bits = [], idle = 0, paused = false, demoT = 0, mine = -1, abc = load('abc', [0, 0, 0]), audio = null, lastTouch = 0, lastSec = 0;
const T = () => TEXT[lang];
/* today's numbers for the booth staff, kept on this device and started again each day */
const today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
const dayStats = () => { const s = load('stats', null); return s && s.day === today() ? s : { day: today(), games: 0, total: 0, best: 0, prizes: 0 }; };
function countGame(p) {
  const s = dayStats(); s.games++; s.total += p; s.best = Math.max(s.best, p);
  if (BOOTH.prizeAt > 0 && p >= BOOTH.prizeAt) s.prizes++;
  save('stats', s);
}

/* ---------- sound: every note is made here, no audio files ---------- */
function beep(hz, len = .1, kind = 'triangle', wait = 0) {
  if (!sound || !audio || mode === 'title') return;
  const o = audio.createOscillator(), n = audio.createGain(), t = audio.currentTime + wait;
  o.type = kind; o.frequency.value = hz; n.gain.setValueAtTime(.15, t); n.gain.exponentialRampToValueAtTime(.001, t + len);
  o.connect(n).connect(audio.destination); o.start(t); o.stop(t + len);
}
function burst(x, y, col, n) { if (!calm) for (let i = 0; i < n; i++) bits.push({ x, y, vx: (Math.random() - .5) * 200, vy: (Math.random() - .7) * 180, s: .7, col }); }
let floats = [], said = null, saidFor = 0, floorAge = 0, lastFloor = 1;
const tell = s => { said = s; saidFor = 3.2; };
function react() {
  for (const e of G.events) {
    if (e.name === 'fence') beep(300, .09);
    if (e.name === 'touch' && audio && audio.currentTime - lastTouch > .07) { lastTouch = audio.currentTime; beep(620, .05, 'square'); }
    if (e.name === 'home') { const n = G.cows.filter(c => c.in).length; beep(440 + n * 45, .2); beep(660 + n * 45, .25, 'triangle', .08); burst(e.x, e.y, '#ffc94d', 14); }
    if (e.name === 'gift') { [587, 740, 880].forEach((f, i) => beep(f, .14, 'triangle', i * .07)); burst(e.x, e.y, '#ffd95e', 18); tell(T().got[G.special]); }
    if (e.name === 'chase') { [420, 300, 200].forEach((f, i) => beep(f, .14, 'sawtooth', i * .09)); burst(e.x, e.y, '#c9cede', 14); floats.push({ x: Math.max(50, Math.min(350, e.x)), y: e.y, s: 1.1, t: `+${RULES.perWolf}` }); }
    if (e.name === 'glow') { beep(1175, .12, 'sine'); burst(e.x, e.y, '#ffe98a', 8); }
    if (e.name === 'bark') { beep(260, .07, 'square'); beep(230, .09, 'square', .12); }
    if (e.name === 'zap') { beep(140, .25, 'sawtooth'); burst(e.x, e.y, '#6ff0ff', 10); }
    if (e.name === 'floor') [523, 659, 784, 1047].forEach((f, i) => beep(f, .25, 'triangle', i * .1));
  }
  G.events.length = 0;
  const s = Math.ceil(G.left); if (s !== lastSec) { lastSec = s; if (s <= 5 && s > 0) beep(880, .06, 'square'); }
}

/* ---------- touch ---------- */
const at = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * RULES.w / r.width, y: (e.clientY - r.top) * RULES.h / r.height }; };
/* A finger may start a fence anywhere on the page, also in the empty strip beside the field. */
const inField = p => ({ x: Math.max(0, Math.min(RULES.w, p.x)), y: Math.max(RULES.gate.bottom, Math.min(RULES.h, p.y)) });
const finish = e => { if (!drag || e.pointerId !== drag.id) return; if (addFence(G, drag.a.x, drag.a.y, drag.b.x, drag.b.y)) drew = true; drag = null; };
addEventListener('pointerdown', e => {
  if (mode !== 'play' || drag) return;
  if (paused) { paused = false; arm(); return; }
  arm(); const p = inField(at(e)); drag = { id: e.pointerId, a: p, b: p };
});
addEventListener('pointermove', e => { if (drag && e.pointerId === drag.id) drag.b = at(e); });
addEventListener('pointerup', finish);
addEventListener('pointercancel', finish);   // the phone took the finger away: keep the line drawn so far
/* Phones read a swipe from the screen edge as "go back". Three locks against that:
   1. style.css keeps the field 24px away from both edges;
   2. a touch that starts a fence, or starts near an edge, is not handed to the browser;
   3. if "back" still happens, the first one only pauses the game. The second one leaves, as usual. */
const EDGE = 32;
document.addEventListener('touchstart', e => {
  if (e.target.closest?.('button')) return;
  const x = e.touches[0].clientX;
  if (e.cancelable && (mode === 'play' || x < EDGE || x > innerWidth - EDGE)) e.preventDefault();
}, { passive: false });
let armed = false;
function arm() { if (!armed) try { history.pushState({ fence: 1 }, ''); armed = true; } catch {} }
addEventListener('popstate', () => { armed = false; if (mode === 'play') { paused = true; drag = null; } });
addEventListener('pointerdown', () => { idle = 0; }, true);
addEventListener('keydown', () => { idle = 0; }, true);

/* ---------- drawing ---------- */
const line = (x1, y1, x2, y2, col, w) => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
const box = (x, y, w, h, r, col) => { g.fillStyle = col; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
const dot = (x, y, r, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
const words = (s, x, y, size, col = '#fff') => { g.textAlign = 'center'; g.fillStyle = col; g.font = `800 ${size}px "Baloo 2",system-ui,sans-serif`; g.fillText(s, x, y); };
const puff = (x, y, s, col) => { dot(x, y, 18 * s, col); dot(x + 20 * s, y + 4 * s, 14 * s, col); dot(x - 20 * s, y + 5 * s, 13 * s, col); box(x - 33 * s, y + 3 * s, 67 * s, 15 * s, 8 * s, col); };
/* fixed scatter, so the ground does not flicker */
const spots = Array.from({ length: 46 }, (_, i) => ({ x: (i * 149) % 400, y: 100 + (i * 263) % 500, s: .5 + (i * 7 % 10) / 10 }));
function ground(floor) {
  const [, a, b, wall] = look(floor), q = RULES.gate, k = Math.min(floor, 5);
  for (let i = 0; i < 10; i++) { g.fillStyle = i % 2 ? a : b; g.fillRect(0, i * 60, 400, 60.5); }
  if (k === 1) spots.forEach(s => { line(s.x, s.y, s.x - 3, s.y - 6, '#4b9470', 2); line(s.x, s.y, s.x + 3, s.y - 6, '#4b9470', 2); });
  if (k === 2) spots.slice(0, 9).forEach(s => puff(s.x, s.y, s.s, 'rgba(255,255,255,.38)'));
  if (k === 3) { dot(330, 500, 74, 'rgba(255,217,94,.5)'); dot(330, 500, 54, 'rgba(255,233,160,.6)'); spots.slice(0, 7).forEach(s => puff(s.x, s.y, s.s, 'rgba(255,214,190,.34)')); }
  if (k >= 4) spots.forEach(s => dot(s.x, s.y, s.s * 1.7, 'rgba(255,255,255,.75)'));
  if (k === 4) { dot(70, 500, 44, '#efe6c0'); dot(88, 488, 40, a); }
  if (k === 5) { dot(310, 480, 56, '#7a4fd0'); dot(296, 466, 42, '#9067e0'); g.save(); g.translate(310, 480); g.rotate(-.35); g.strokeStyle = '#ffc94d'; g.lineWidth = 7; g.beginPath(); g.ellipse(0, 0, 88, 20, 0, 0, 7); g.stroke(); g.restore(); }
  g.fillStyle = wall; g.fillRect(0, 0, 400, q.bottom);
  g.fillStyle = '#8a6a35'; g.fillRect(q.x1, 0, q.x2 - q.x1, q.bottom);
  for (let i = 0; i < 9; i++) line(q.x1 + 10 + i * 12, 14 + (i * 29) % 60, q.x1 + 15 + i * 12, 20 + (i * 29) % 60, '#c9a45c', 2);
  const w = '#eef4f4';
  line(0, q.bottom, q.x1, q.bottom, w, 6); line(q.x2, q.bottom, 400, q.bottom, w, 6); line(q.x1, 2, q.x1, q.bottom, w, 4); line(q.x2, 2, q.x2, q.bottom, w, 4);
  g.setLineDash([9, 11]); line(q.x1 + 8, q.bottom, q.x2 - 8, q.bottom, '#ffc94d', 5); g.setLineDash([]);
}
function sign() { if (BOOTH.brand) { box(140, 20, 120, 30, 6, '#fff'); g.textAlign = 'center'; g.fillStyle = '#17223f'; g.font = '800 17px "Baloo 2",system-ui,sans-serif'; g.fillText(BOOTH.brand, 200, 41, 110); } }
const INK = { arc: '#ff9ff0', bent: '#c6ff6b' };
function chain(pts, col, w) { g.strokeStyle = col; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)); g.stroke(); }
function fence(pts, kind, a) { const col = INK[kind] || '#6ff0ff'; g.globalAlpha = a * .28; chain(pts, col, 15); g.globalAlpha = a; chain(pts, col, 5); for (const p of kind === 'bent' ? pts : [pts[0], pts[pts.length - 1]]) dot(p.x, p.y, 5, '#fff'); g.globalAlpha = 1; }
const icon = (kind, x, y, w) => chain((kind === 'arc' ? [0, .15, .32, .5, .68, .85, 1] : [0, .5, 1]).map(t => ({ x: x - w + 2 * w * t, y: y - w * .4 + 4 * t * (1 - t) * w * .8 })), INK[kind], 5);
function gift(p, now) {
  const y = p.y + (calm ? 0 : Math.sin(now / 250) * 3);
  g.globalAlpha = .28; dot(p.x, y, 27, '#ffd95e'); g.globalAlpha = 1;
  box(p.x - 16, y - 10, 32, 24, 4, '#d8344f'); box(p.x - 18, y - 14, 36, 9, 3, '#f0506a'); box(p.x - 3, y - 14, 6, 28, 0, '#ffd95e');
  dot(p.x - 6, y - 17, 5, '#ffd95e'); dot(p.x + 6, y - 17, 5, '#ffd95e'); icon(p.kind, p.x, y - 34, 16);
}
function guest(w, now) {
  const leg = calm ? 0 : Math.sin(now / 60 + w.x) * 2.5;
  g.save(); g.translate(w.x, w.y);
  if (w.kind === 'fly') {
    const k = calm ? 1 : .8 + Math.sin(now / 130) * .2; g.globalAlpha = .3; dot(0, 0, 20 * k, '#ffe34d'); g.globalAlpha = .55; dot(0, 0, 12 * k, '#ffe34d'); g.globalAlpha = 1;
    const f = calm ? 0 : Math.sin(now / 25) * 3; g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.ellipse(-7, -5 + f, 8, 4, .5, 0, 7); g.ellipse(7, -5 - f, 8, 4, -.5, 0, 7); g.fill(); dot(0, 0, 5, '#fff3a6'); dot(0, -6, 4, '#3a2f16'); g.restore(); return;
  }
  g.scale(1.25, 1.25); g.globalAlpha = .25; dot(2, 5, 16, '#050a14'); g.globalAlpha = 1;
  if (w.kind === 'wolf' && !w.flee) { g.globalAlpha = .5; g.strokeStyle = '#ff4d4d'; g.lineWidth = 2; g.setLineDash([5, 7]); g.beginPath(); g.arc(0, 0, RULES.fear * .55, 0, 7); g.stroke(); g.setLineDash([]); g.globalAlpha = 1; }
  g.rotate(Math.atan2(w.vy, w.vx));
  const wolf = w.kind === 'wolf', fur = wolf ? '#8c93ab' : '#c97a34', dark = wolf ? '#4c5370' : '#7d431a', wag = calm ? 0 : Math.sin(now / 80) * (wolf ? 3 : 7);
  for (const [x, y] of [[-9, -9], [-9, 9], [5, -9], [5, 9]]) box(x - 3 + (y < 0 ? leg : -leg), y - 2.5, 8, 5, 2, dark);
  line(-14, 0, -25, wag, fur, wolf ? 9 : 5); if (wolf) dot(-27, wag, 4, '#fff');
  if (wolf && !w.flee) { box(-15, -10, 25, 20, 7, '#f4f1e6'); box(-12, -8, 8, 7, 3, '#8b93a6'); box(-1, 1, 7, 7, 3, '#8b93a6'); }   // wearing a cow
  else box(-15, -9, 25, 18, 8, fur);
  g.fillStyle = dark; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(6, s * 4); g.lineTo(4, s * 14); g.lineTo(14, s * 7); g.fill(); }
  box(6, -8, 14, 16, 6, fur); box(16, -4, 9, 8, 3, wolf ? '#d7dbe8' : '#f3dcc0'); dot(25, 0, 2.4, '#1a1a24');
  if (wolf) { const r = calm || Math.sin(now / 140) > -.3 ? 3 : 1.6; dot(13, -4.5, r, '#ff2d2d'); dot(13, 4.5, r, '#ff2d2d'); } else { dot(13, -4, 2, '#1a1a24'); dot(13, 4, 2, '#1a1a24'); line(5, -7, 5, 7, '#e8475f', 3); }
  g.restore();
}
function cow(c, now) {
  const gold = c.in || c.lamp > 0, leg = calm ? 0 : Math.sin(now / 70 + c.x) * 2.5;
  g.save(); g.translate(c.x, c.y); g.globalAlpha = .25; dot(2, 5, 14, '#050a14'); g.globalAlpha = 1;
  if (!c.in && c.lamp > 0) { g.strokeStyle = '#ffc94d'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 18, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, c.lamp / RULES.lamp)); g.stroke(); }
  g.rotate(Math.atan2(c.vy, c.vx));
  for (const [x, y] of [[-9, -9], [-9, 9], [4, -9], [4, 9]]) box(x - 3 + (y < 0 ? leg : -leg), y - 2.5, 7, 5, 2, '#27304a');
  box(-14, -9, 24, 18, 7, '#f4f1e6'); box(-12, -8, 8, 7, 3, '#8b93a6'); box(-1, 1, 7, 7, 3, '#8b93a6');
  box(7, -10, 4, 6, 2, '#c9b48e'); box(7, 4, 4, 6, 2, '#c9b48e'); box(7, -6, 11, 12, 4, '#27304a'); box(14, -4, 5, 8, 3, '#e8a9a0');
  dot(11, -3, 1.6, '#fff'); dot(11, 3, 1.6, '#fff'); dot(-3, 0, 4.6, gold ? '#ffc94d' : '#6ff0ff'); g.restore();
}
function storm(s, now) {
  puff(s.x, s.y + 6, 1.15, 'rgba(5,8,20,.3)'); puff(s.x, s.y, 1.1, '#5a6078'); puff(s.x - 3, s.y - 4, .85, '#7b8199');
  if (calm || Math.sin(now / 160 + s.y) > .1) { g.fillStyle = '#ffd95e'; g.beginPath(); g.moveTo(s.x + 3, s.y + 8); g.lineTo(s.x - 9, s.y + 26); g.lineTo(s.x - 1, s.y + 25); g.lineTo(s.x - 6, s.y + 41); g.lineTo(s.x + 11, s.y + 20); g.lineTo(s.x + 3, s.y + 21); g.lineTo(s.x + 9, s.y + 8); g.fill(); }
}
const put = (id, s) => { if ($(id).textContent !== s) $(id).textContent = s; };
function draw(now, dt) {
  g.setTransform(2, 0, 0, 2, 0, 0);
  const up = G.lifting > 0 ? 1 - G.lifting / RULES.lift : 0, k = calm ? (up > .5 ? 1 : 0) : up * up * (3 - 2 * up);
  if (G.lifting > 0) { g.save(); g.translate(0, k * 600); ground(G.floor); G.cows.forEach(c => cow(c, now)); g.translate(0, -600); ground(G.floor + 1); g.restore(); }
  else {
    ground(G.floor);
    for (const f of G.fences) fence(f.pts, f.kind, Math.min(1, .3 + f.life / RULES.fenceLife));
    if (drag) fence(shape(G.special, drag.a.x, drag.a.y, drag.b.x, drag.b.y), G.special, .6);
    if (G.gift) gift(G.gift, now);
    G.cows.forEach(c => cow(c, now)); G.guests.forEach(w => guest(w, now)); sign(); G.storms.forEach(s => storm(s, now));
    words(`${T().floor} ${G.floor}`, 72, 46, 26); words(T().names[Math.min(G.floor, 5) - 1], 72, 68, 16);
    for (let i = 0; i < RULES.fenceMax; i++) { const f = G.fences[i]; box(286 + i * 30, 34, 22, 14, 3, 'rgba(0,0,0,.4)'); if (f) box(286 + i * 30, 34, 22 * f.life / RULES.fenceLife, 14, 3, '#6ff0ff'); }
    if (G.special) { icon(G.special, 308, 67, 15); words(`× ${G.uses}`, 346, 70, 18, INK[G.special]); } else words(`${G.fences.length}/${RULES.fenceMax} ${T().fences}`, 328, 68, 16);
  }
  bits = bits.filter(b => (b.s -= dt) > 0);
  for (const b of bits) { b.x += b.vx * dt; b.y += b.vy * dt; g.globalAlpha = b.s / .7; dot(b.x, b.y, 3.5, b.col); } g.globalAlpha = 1;
  floats = floats.filter(f => (f.s -= dt) > 0);
  for (const f of floats) { f.y -= 45 * dt; g.globalAlpha = Math.min(1, f.s * 2); g.font = '800 34px "Baloo 2",system-ui,sans-serif'; g.textAlign = 'center'; g.lineJoin = 'round'; g.strokeStyle = '#101a3a'; g.lineWidth = 8; g.strokeText(f.t, f.x, f.y); words(f.t, f.x, f.y, 34, '#ffd95e'); } g.globalAlpha = 1;
  if (mode === 'play') {
    if (G.floor !== lastFloor) { lastFloor = G.floor; floorAge = 0; }
    if (!paused) { floorAge += dt; saidFor -= dt; }
    const fresh = NEWS[G.floor], tip = !drew ? T().hint : saidFor > 0 ? said : fresh === 'arc' ? (G.gift ? T().news.arc : '') : fresh && floorAge < 6 ? T().news[fresh] : '';
    if (tip && !G.lifting) { box(22, 548, 356, 36, 10, 'rgba(8,12,30,.85)'); words(tip, 200, 572, 16.5); }
  }
  if (G.lifting > 0) { const n = G.floor + 1, fresh = NEWS[n]; box(24, 250, 352, fresh ? 142 : 104, 18, 'rgba(8,12,30,.86)'); if (fresh) words(`${T().fresh}: ${T().news[fresh]}`, 200, 372, 16, '#6ff0ff'); words(`${T().floor} ${n}`, 200, 300, 44, '#ffd95e'); words(T().names[Math.min(n, 5) - 1], 200, 334, 24); }
  if (paused) { box(20, 262, 360, 100, 18, 'rgba(8,12,30,.92)'); words(T().pause, 200, 306, 36, '#ffd95e'); words(T().resume, 200, 339, 15); }
  put('cows', `${G.cows.filter(c => c.in).length}/${G.cows.length} ${T().cows}`); put('clock', `${Math.ceil(G.left)}s`); put('points', `${score(G)} ${T().pts}`);
  $('clock').className = G.left <= 10 ? 'low' : '';
  document.body.style.setProperty('--sky', look(G.floor + (up > .5 ? 1 : 0))[0]);
}

/* ---------- screens: title (with robot demo), play, name, end ---------- */
const LET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
function board() {
  $('best').replaceChildren(...[null, ...top5].map((r, i) => { const li = document.createElement('li'); if (!r) { li.textContent = top5.length ? T().best : T().none; return li; } if (i - 1 === mine) li.className = 'me'; for (const s of [`${i}. ${r.n}`, r.p]) { const e = document.createElement('span'); e.textContent = s; li.append(e); } return li; }));
}
function screen() {
  document.documentElement.lang = lang; document.body.className = mode; const t = T(), end = mode === 'end', name = mode === 'name';
  $('sheet').hidden = mode === 'play'; $('how').hidden = mode !== 'title'; $('sum').hidden = !(end || name); $('name').hidden = !name; $('best').hidden = name || (mode === 'title' && !top5.length);
  put('head', end || name ? `${score(G)} ${t.pts}` : t.title); put('h1', t.h1); put('h2', t.h2); put('h3', t.h3);
  put('a1', t.cowsX(G.saved)); put('b1', String(G.saved * RULES.perCow)); put('a2', t.floorsX(floorsDone(G))); put('b2', `+ ${floorsDone(G) * RULES.perFloor}`); put('a3', t.wolvesX(G.wolves)); put('b3', `+ ${G.wolves * RULES.perWolf}`);
  put('ask', t.ask); put('ver', BOOTH.version || ''); $('ver').hidden = mode !== 'title'; put('tell', t.tell); $('tell').hidden = !(end && BOOTH.ask); put('brag', t.brag); $('brag').hidden = !end; put('brand', BOOTH.brand); $('brand').hidden = !BOOTH.brand || mode !== 'title'; put('prize', t.prize); $('prize').hidden = !((end || name) && BOOTH.prizeAt > 0 && score(G) >= BOOTH.prizeAt); put('go', name ? t.save : end ? t.again : t.go); put('snd', sound ? t.son : t.soff); put('lang', t.other); board(); staff();
  $('letters').innerHTML = abc.map((n, i) => `<div><button type="button" data-i="${i}" data-d="1" aria-label="Letter ${i + 1} next">▲</button><b>${LET[n]}</b><button type="button" data-i="${i}" data-d="-1" aria-label="Letter ${i + 1} back">▼</button></div>`).join('');
}
function staff() {
  const t = T(), s = dayStats(); if (mode !== 'title') $('staff').hidden = true;
  put('staffHead', t.staff); put('st1', t.played); put('st2', t.avg); put('st3', t.top); put('st4', t.won); put('shut', t.shut);
  put('sn1', String(s.games)); put('sn2', String(s.games ? Math.round(s.total / s.games) : 0)); put('sn3', String(s.best)); put('sn4', String(s.prizes));
}
function start() {
  try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); } catch {}
  G = newGame(); mode = 'play'; paused = false; arm(); drew = false; bits = []; floats = []; saidFor = 0; lastFloor = 1; floorAge = 0; drag = null; mine = -1; screen();
}
function title() { G = newGame(); mode = 'title'; mine = -1; bits = []; screen(); }
$('letters').onclick = e => { const b = e.target.closest('button'); if (!b) return; const i = +b.dataset.i; abc[i] = (abc[i] + +b.dataset.d + 26) % 26; $('letters').querySelectorAll('b')[i].textContent = LET[abc[i]]; };
$('go').onclick = () => {
  if (mode !== 'name') return start();
  const r = { n: abc.map(i => LET[i]).join(''), p: score(G) }; save('abc', abc);
  top5 = [...top5, r].sort((a, b) => b.p - a.p).slice(0, 5); mine = top5.indexOf(r); save('top5', top5); mode = 'end'; screen();
};
$('brag').onclick = async () => { const s = T().say(score(G), G.floor) + (BOOTH.link ? ' ' + BOOTH.link : ''); try { await navigator.clipboard.writeText(s); put('brag', T().done); } catch { put('tell', s); $('tell').hidden = false; } };
$('snd').onclick = () => { sound = !sound; save('sound', sound); screen(); };
$('lang').onclick = () => { lang = lang === 'en' ? 'vi' : 'en'; save('lang', lang); screen(); };
/* booth staff: hold the "Top 5" line for 3 seconds to clear the board */
let hold; $('best').onpointerdown = e => { if (e.target.closest('li') === $('best').firstChild) hold = setTimeout(() => { top5 = []; mine = -1; save('top5', top5); screen(); }, 3000); };
$('best').onpointerup = $('best').onpointerleave = () => clearTimeout(hold);
/* booth staff: hold the version label for 3 seconds to see today's numbers */
let peek; $('ver').onpointerdown = () => { clearTimeout(peek); peek = setTimeout(() => { if (mode !== 'title') return; staff(); $('staff').hidden = false; }, 3000); };
$('ver').onpointerup = $('ver').onpointerleave = $('ver').onpointercancel = () => clearTimeout(peek);
$('ver').oncontextmenu = e => e.preventDefault();
$('shut').onclick = () => { $('staff').hidden = true; };

let prev = 0;
function loop(now) {
  const dt = Math.min(.03, (now - prev) / 1000 || 0); prev = now;
  if (mode === 'title') { demoT += dt; if (demoT > .8) { demoT = 0; robotFence(G, .2); } step(G, dt); react(); if (G.over) G = newGame(); }
  if (mode === 'play' && !paused) {
    step(G, dt); react();
    if (G.over) { drag = null; const p = score(G); countGame(p); mode = p > 0 && (top5.length < 5 || p > top5[top5.length - 1].p) ? 'name' : 'end'; [392, 494, 588].forEach((f, i) => beep(f, .3, 'triangle', i * .13)); idle = 0; screen(); }
  }
  if (mode === 'name' || mode === 'end') { idle += dt; if (idle > 30) title(); }   // nobody there: back to the demo
  draw(now, dt); requestAnimationFrame(loop);
}
document.documentElement.style.setProperty('--accent', BOOTH.accent);
screen(); document.fonts?.ready.then(() => requestAnimationFrame(loop));
}
