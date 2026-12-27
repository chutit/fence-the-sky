/* Fence the Sky: game rules only. No drawing, no sound, no page.
   Everything here can be tested with plain Node: npm test */
const RULES = {
  w: 400, h: 600,          // field size
  time: 60,                // seconds per game
  fenceMax: 3,             // fences alive at once
  fenceLife: 6,            // seconds a fence lasts
  fenceLen: 170,           // longest fence
  r: 11,                   // cow radius
  lamp: 4,                 // seconds a collar stays gold after touching a fence
  gate: { x1: 145, x2: 255, bottom: 90 },
  lift: 1.4,               // seconds of flying up between floors (clock is stopped)
  stormR: 34,
  perCow: 10, perFloor: 50, perWolf: 20,
  gifted: 3,               // a present gives this many special fences
  giftLen: 220,            // special fences may be longer
  fear: 65                 // cows run from a wolf that is this close
};
const cowsOn = floor => Math.min(12, 2 + floor);
const speedOn = floor => Math.min(140, 78 + 7 * floor);
const stormsOn = floor => floor < 5 ? 0 : floor < 7 ? 1 : 2;
/* one new thing on every floor, so there is always a reason to see the next one */
const NEWS = [null, 'arc', 'wolf', 'fly', 'dog', 'storm'];
const guestsOn = floor => floor < 2 ? [] : floor === 2 ? ['wolf'] : floor === 3 ? ['fly', 'wolf'] : floor === 4 ? ['dog', 'wolf'] : ['dog', 'fly', 'wolf', 'wolf'].slice(floor % 2 ? 1 : 0, 4);

function fillFloor(g, rnd) {
  g.cows = Array.from({ length: cowsOn(g.floor) }, () => {
    const a = rnd() * Math.PI * 2, s = speedOn(g.floor);
    return { x: 40 + rnd() * 320, y: 260 + rnd() * 300, vx: Math.cos(a) * s, vy: Math.sin(a) * s, lamp: 0, in: false };
  });
  g.storms = Array.from({ length: stormsOn(g.floor) }, (_, i) => ({ x: 60 + rnd() * 280, y: 250 + i * 150, vx: (i % 2 ? -1 : 1) * 38 }));
  g.fences = []; g.gift = null; g.giftIn = 4;
  g.guests = guestsOn(g.floor).map(kind => { const a = rnd() * 6.28; return { kind, x: 60 + rnd() * 280, y: 480 + rnd() * 80, vx: Math.cos(a) * 60, vy: Math.sin(a) * 60, rest: 2, flee: false }; });
}
function newGame(rnd = Math.random) {
  const g = { floor: 1, saved: 0, wolves: 0, special: null, uses: 0, left: RULES.time, lifting: 0, over: false, events: [], rnd };
  fillFloor(g, rnd);
  return g;
}
function addFence(g, x1, y1, x2, y2) {
  if (g.over || g.lifting > 0) return false;
  const d = Math.hypot(x2 - x1, y2 - y1), gift = g.gift;
  if (gift && Math.hypot(...Object.values(minus(nearestOn([{ x: x1, y: y1 }, { x: x2, y: y2 }], gift.x, gift.y), gift))) < 26) {
    g.special = gift.kind; g.uses = RULES.gifted; g.gift = null; g.giftIn = 9; g.events.push({ name: 'gift', x: gift.x, y: gift.y });
    return true;                             // this stroke picked up the present, the next ones use it
  }
  if (d < 20) return false;
  g.fences.push({ pts: shape(g.special, x1, y1, x2, y2), kind: g.special, life: RULES.fenceLife });
  if (g.special && --g.uses <= 0) g.special = null;
  if (g.fences.length > RULES.fenceMax) g.fences.shift();
  g.events.push({ name: 'fence' });
  return true;
}
const minus = (a, b) => ({ x: a.x - b.x, y: a.y - b.y });
/* A stroke becomes a fence: straight, or bulging away from the gate so that it throws cows back towards it */
function shape(kind, x1, y1, x2, y2) {
  const d = Math.hypot(x2 - x1, y2 - y1) || 1, k = Math.min(1, (kind ? RULES.giftLen : RULES.fenceLen) / d);
  const a = { x: x1, y: y1 }, b = { x: x1 + (x2 - x1) * k, y: y1 + (y2 - y1) * k };
  if (!kind) return [a, b];
  const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2; let nx = -(b.y - a.y), ny = b.x - a.x;
  if (nx * (200 - mx) + ny * (80 - my) > 0) { nx = -nx; ny = -ny; }   // point away from the gate
  const n = kind === 'arc' ? 8 : 2, deep = kind === 'arc' ? .3 : .42;
  return Array.from({ length: n + 1 }, (_, i) => { const t = i / n, h = 4 * t * (1 - t) * deep; return { x: a.x + (b.x - a.x) * t + nx * h, y: a.y + (b.y - a.y) * t + ny * h }; });
}
/* nearest point of a chain of lines to (x, y) */
function nearestOn(pts, x, y) {
  let best = null, far = 1e9;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], dx = pts[i].x - a.x, dy = pts[i].y - a.y;
    const k = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1)));
    const p = { x: a.x + k * dx, y: a.y + k * dy }, d = Math.hypot(p.x - x, p.y - y);
    if (d < far) { far = d; best = p; }
  }
  return best;
}
function bounce(g, c, f) {
  const p = nearestOn(f.pts, c.x, c.y);
  let nx = c.x - p.x, ny = c.y - p.y;
  const d = Math.hypot(nx, ny);
  if (d >= RULES.r || d === 0) return;
  nx /= d; ny /= d;
  if (f.kind === 'bent') {                   // bounce as if the two pieces were one straight fence, so the player can aim
    const a = f.pts[0], b = f.pts[2], L = Math.hypot(b.x - a.x, b.y - a.y) || 1, sx = -(b.y - a.y) / L, sy = (b.x - a.x) / L, side = sx * nx + sy * ny < 0 ? -1 : 1;
    const hit = (c.vx * sx + c.vy * sy) * side; if (hit < 0) { c.vx -= 2 * hit * sx * side; c.vy -= 2 * hit * sy * side; }
  }
  const into = f.kind === 'bent' ? 0 : c.vx * nx + c.vy * ny;
  if (into < 0) { c.vx -= 2 * into * nx; c.vy -= 2 * into * ny; }
  c.x += nx * (RULES.r - d); c.y += ny * (RULES.r - d);
  c.lamp = RULES.lamp * (f.kind === 'bent' ? 2 : 1);   // touching a fence turns the collar gold, a two-piece fence for twice as long
  if (f.kind === 'arc' && c.y > RULES.gate.bottom + 20) steer(c, 200 - c.x, 70 - c.y, Math.hypot(c.vx, c.vy), 1);   // an arc throws the cow at the gate
  g.events.push({ name: 'touch', x: c.x, y: c.y });
}
function moveCow(g, c, dt) {
  const b = RULES.r, q = RULES.gate;
  c.x += c.vx * dt; c.y += c.vy * dt;
  if (c.in) {
    if (c.x < q.x1 + b) { c.x = q.x1 + b; c.vx = Math.abs(c.vx); }
    if (c.x > q.x2 - b) { c.x = q.x2 - b; c.vx = -Math.abs(c.vx); }
    if (c.y < b) { c.y = b; c.vy = Math.abs(c.vy); }
    if (c.y > q.bottom - b) { c.y = q.bottom - b; c.vy = -Math.abs(c.vy); }
    return;
  }
  c.lamp = Math.max(0, c.lamp - dt);
  if (c.x < b) { c.x = b; c.vx = Math.abs(c.vx); }
  if (c.x > RULES.w - b) { c.x = RULES.w - b; c.vx = -Math.abs(c.vx); }
  if (c.y > RULES.h - b) { c.y = RULES.h - b; c.vy = -Math.abs(c.vy); }
  if (c.y < q.bottom + b) {
    if (c.x > q.x1 && c.x < q.x2 && c.lamp > 0) {   // the gate opens for gold collars only
      c.in = true; g.saved++;
      c.y = q.bottom - b; c.x = Math.max(q.x1 + b, Math.min(q.x2 - b, c.x));
      c.vx *= .4; c.vy *= .4;
      g.events.push({ name: 'home', x: c.x, y: q.bottom });
      return;
    }
    c.y = q.bottom + b; c.vy = Math.abs(c.vy);
  }
  for (const f of g.fences) bounce(g, c, f);
}
/* turns c towards a direction, keeping it at the speed v */
function steer(c, dx, dy, v, k) {
  const d = Math.hypot(dx, dy) || 1; c.vx += (dx / d * v - c.vx) * k; c.vy += (dy / d * v - c.vy) * k;
  const s = Math.hypot(c.vx, c.vy) || 1; c.vx *= v / s; c.vy *= v / s;
}
/* Guests. Wolf: cows near it run away and lose their gold; a fence chases it off.
   Firefly: a cow it touches turns gold. Dog: sends one cow at a time towards the gate. */
function moveGuests(g, dt) {
  const out = g.cows.filter(c => !c.in), s = speedOn(g.floor);
  for (const w of g.guests) {
    w.rest = Math.max(0, w.rest - dt);
    let near = null, far = 1e9;
    for (const c of out) { const d = Math.hypot(c.x - w.x, c.y - w.y); if (d < far && !(w.kind === 'fly' && c.lamp > 1)) { far = d; near = c; } }
    if (w.flee) steer(w, w.x < 200 ? -1 : 1, .3, 260, 1);
    else if (near && !w.rest) steer(w, near.x - w.x, near.y - w.y, w.kind === 'wolf' ? 45 : w.kind === 'dog' ? 120 : 75, 2 * dt);
    w.x += w.vx * dt; w.y += w.vy * dt;
    if (w.flee) { if (w.x < -40 || w.x > RULES.w + 40) w.gone = true; continue; }
    if (w.x < 14 || w.x > RULES.w - 14) { w.x = Math.max(14, Math.min(RULES.w - 14, w.x)); w.vx *= -1; }
    if (w.y < 125 || w.y > RULES.h - 14) { w.y = Math.max(125, Math.min(RULES.h - 14, w.y)); w.vy *= -1; }
    if (w.kind === 'wolf') {
      for (const c of out) { const dx = c.x - w.x, dy = c.y - w.y; if (Math.hypot(dx, dy) < RULES.fear) { steer(c, dx, dy, s * 1.15, 4 * dt); c.lamp = Math.max(0, c.lamp - 3 * dt); } }
      if (g.fences.some(f => { const p = nearestOn(f.pts, w.x, w.y); return Math.hypot(p.x - w.x, p.y - w.y) < 18; })) { w.flee = true; g.wolves++; g.events.push({ name: 'chase', x: w.x, y: w.y }); }
    } else if (near && !w.rest && far < (w.kind === 'dog' ? 40 : 22)) {
      near.lamp = RULES.lamp; w.rest = w.kind === 'dog' ? 5 : 2.5;
      if (w.kind === 'dog') steer(near, 200 - near.x, 70 - near.y, s, 1);
      g.events.push({ name: w.kind === 'dog' ? 'bark' : 'glow', x: near.x, y: near.y });
    }
  }
  g.guests = g.guests.filter(w => !w.gone);
}
function moveGift(g, dt) {
  if (g.gift || g.special) return;
  g.giftIn -= dt;
  if (g.giftIn <= 0) g.gift = { x: 60 + g.rnd() * 280, y: 200 + g.rnd() * 300, kind: g.floor === 1 ? 'arc' : g.floor === 2 ? 'bent' : g.rnd() < .5 ? 'arc' : 'bent' };
}
function moveStorms(g, dt) {
  for (const s of g.storms) {
    s.x += s.vx * dt;
    if (s.x < 40) s.vx = Math.abs(s.vx);
    if (s.x > RULES.w - 40) s.vx = -Math.abs(s.vx);
    g.fences = g.fences.filter(f => {
      const p = nearestOn(f.pts, s.x, s.y), hit = Math.hypot(p.x - s.x, p.y - s.y) < RULES.stormR;
      if (hit) g.events.push({ name: 'zap', x: p.x, y: p.y });
      return !hit;
    });
  }
}
function step(g, dt) {
  if (g.over) return;
  if (g.lifting > 0) {                       // flying up: clock stopped, then the next floor
    g.lifting = Math.max(0, g.lifting - dt);
    if (g.lifting === 0) { g.floor++; fillFloor(g, g.rnd); }
    return;
  }
  g.left = Math.max(0, g.left - dt);
  g.fences.forEach(f => f.life -= dt);
  g.fences = g.fences.filter(f => f.life > 0);
  moveStorms(g, dt); moveGift(g, dt); moveGuests(g, dt);
  g.cows.forEach(c => moveCow(g, c, dt));
  if (g.cows.every(c => c.in)) { g.lifting = RULES.lift; g.fences = []; g.gift = null; g.events.push({ name: 'floor' }); }
  if (g.left <= 0) { g.over = true; g.lifting = 0; }
}
const floorsDone = g => g.floor - 1 + (g.cows.every(c => c.in) ? 1 : 0);
const score = g => g.saved * RULES.perCow + floorsDone(g) * RULES.perFloor + g.wolves * RULES.perWolf;

/* A simple robot player: used by the demo on the title screen and by the balance test.
   It picks a cow, guesses where it will be, and turns it towards the gate. */
function robotFence(g, wobble = 0) {
  const w = g.guests.find(w => w.kind === 'wolf' && !w.flee && !w.rest);
  if (g.gift && g.rnd() < .5) return addFence(g, g.gift.x - 30, g.gift.y, g.gift.x + 30, g.gift.y);
  if (w && g.rnd() < .3) return addFence(g, w.x - 30, w.y + w.vy * .2 + 12, w.x + 30, w.y + w.vy * .2 + 12);
  const ready = g.cows.filter(c => !c.in && c.lamp < 1 && c.y > 150);
  if (!ready.length) return false;
  const c = ready[Math.floor(g.rnd() * ready.length)], v = Math.hypot(c.vx, c.vy);
  const x = c.x + c.vx * .35, y = c.y + c.vy * .35;
  if (x < 25 || x > RULES.w - 25 || y > RULES.h - 25 || y < 130) return false;
  const tx = 200 - x, ty = 80 - y, t = Math.hypot(tx, ty);
  const a = Math.atan2(ty / t - c.vy / v, tx / t - c.vx / v) + Math.PI / 2 + (g.rnd() - .5) * wobble;
  return addFence(g, x - Math.cos(a) * 45, y - Math.sin(a) * 45, x + Math.cos(a) * 45, y + Math.sin(a) * 45);
}
if (typeof module !== 'undefined') module.exports = { RULES, NEWS, guestsOn, shape, nearestOn, cowsOn, speedOn, stormsOn, newGame, addFence, step, score, floorsDone, robotFence };
