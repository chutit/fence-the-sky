const test = require('node:test'), is = require('node:assert');
const { RULES, newGame, addFence, step, score, cowsOn } = require('../rules.js');
const play = (g, s, each) => { for (let t = 0; t < s && !g.over; t += 1 / 60) { each && each(g); step(g, 1 / 60); } };

test('doing nothing for a whole game scores 0', () => {
  for (let i = 0; i < 50; i++) { const g = newGame(); play(g, 70); is.equal(g.over, true); is.equal(score(g), 0); }
});
test('the gate stays shut for a cow without a gold collar', () => {
  const g = newGame(); Object.assign(g.cows[0], { x: 200, y: 110, vx: 0, vy: -90, lamp: 0 }); play(g, .3);
  is.equal(g.cows[0].in, false); is.ok(g.cows[0].vy > 0);
});
test('the gate opens for a cow with a gold collar', () => {
  const g = newGame(); Object.assign(g.cows[0], { x: 200, y: 110, vx: 0, vy: -90, lamp: 2 }); play(g, .3);
  is.equal(g.cows[0].in, true); is.equal(g.saved, 1); is.equal(score(g), 10);
});
test('a flat fence turns a falling cow around and lights its collar', () => {
  const g = newGame(); g.cows.forEach(c => { c.x = 380; c.y = 590; });
  Object.assign(g.cows[0], { x: 200, y: 300, vx: 0, vy: 90 }); addFence(g, 150, 330, 250, 330); play(g, .5);
  is.ok(g.cows[0].vy < 0); is.ok(g.cows[0].lamp > 3);
});
test('only three fences at a time, and none longer than the limit', () => {
  const g = newGame(); for (let i = 0; i < 5; i++) addFence(g, 10, 200 + i, 390, 200 + i);
  is.equal(g.fences.length, 3);
  g.fences.forEach(f => is.ok(Math.hypot(f.pts[1].x - f.pts[0].x, f.pts[1].y - f.pts[0].y) <= RULES.fenceLen + 1e-9));
});
test('a storm burns a fence that it touches', () => {
  const g = newGame(); g.storms = [{ x: 200, y: 300, vx: 0 }]; addFence(g, 160, 300, 240, 300); step(g, 1 / 60);
  is.equal(g.fences.length, 0);
});
test('clearing floor 1 gives 3 cows x 10 + 50, stops the clock, then opens floor 2', () => {
  const g = newGame(); g.cows.forEach(c => Object.assign(c, { x: 200, y: 95, vx: 0, vy: -90, lamp: 2 })); play(g, .2);
  is.equal(score(g), 80); is.ok(g.lifting > 0); const left = g.left; play(g, 1); is.equal(g.left, left);
  play(g, .6); is.equal(g.floor, 2); is.equal(g.cows.length, cowsOn(2)); is.equal(score(g), 80);
});
const alone = (kind, floor = 2) => { const g = newGame(); g.floor = floor; g.cows.forEach((c, i) => Object.assign(c, { x: 20 + i * 180, y: 588, vx: 0, vy: 0, lamp: 0 })); g.guests = [{ kind, x: 200, y: 300, vx: 0, vy: 0, rest: 0, flee: false }]; g.giftIn = 99; return g; };
test('floor 1 has cows only, and every later floor brings a guest', () => {
  is.equal(newGame().guests.length, 0); const { guestsOn } = require('../rules.js'); for (let f = 2; f < 12; f++) is.ok(guestsOn(f).length > 0);
});
test('a present gives three special fences, then plain ones again', () => {
  const g = newGame(); g.gift = { x: 200, y: 400, kind: 'arc' }; is.equal(addFence(g, 170, 400, 230, 400), true);
  is.equal(g.fences.length, 0); is.equal(g.special, 'arc'); for (let i = 0; i < 4; i++) addFence(g, 60, 480 + i * 5, 200, 480 + i * 5);
  is.equal(g.special, null); is.deepEqual(g.fences.map(f => f.kind), ['arc', 'arc', null]);
});
test('special fences bulge away from the gate', () => {
  const { shape } = require('../rules.js'); for (const k of ['arc', 'bent']) { const p = shape(k, 120, 300, 280, 300); is.ok(p[p.length >> 1].y > 320); }
});
test('a wolf takes the gold off a cow; a fence chases the wolf off for 20 points', () => {
  const g = alone('wolf'); Object.assign(g.cows[0], { x: 230, y: 300, lamp: 4 }); play(g, 1); is.ok(g.cows[0].lamp < 1.5);
  const w = g.guests[0]; addFence(g, w.x - 30, w.y, w.x + 30, w.y); play(g, 2); is.equal(g.wolves, 1); is.equal(g.guests.length, 0); is.equal(score(g), 20 + g.saved * 10 + (g.floor - 1) * 50);
});
test('a firefly turns a cow gold; a dog sends a cow up towards the gate', () => {
  let g = alone('fly', 3); Object.assign(g.cows[0], { x: 210, y: 300 }); step(g, 1 / 60); is.ok(g.cows[0].lamp > 3);
  g = alone('dog', 4); Object.assign(g.cows[0], { x: 210, y: 300 }); step(g, 1 / 60); is.ok(g.cows[0].lamp > 3 && g.cows[0].vy < -50);
});
