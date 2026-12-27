/* Lets robot players play many games, to see whether skill is rewarded. Run: npm run balance */
const { newGame, step, score, robotFence, addFence } = require('../rules.js');
const kinds = {
  'does nothing': null,
  'random lines': [.9, g => addFence(g, g.rnd() * 400, 120 + g.rnd() * 460, g.rnd() * 400, 120 + g.rnd() * 460)],
  'beginner': [1.6, g => robotFence(g, 1.6)],
  'average': [1.1, g => robotFence(g, .7)],
  'expert': [.6, g => robotFence(g, .15)]
};
const N = 300, dt = 1 / 60;
for (const [name, k] of Object.entries(kinds)) {
  let s = 0, c = 0, f = 0, best = 0, secs = 0, w = 0;
  for (let i = 0; i < N; i++) {
    const g = newGame(); let t = 0;
    while (!g.over) { t += dt; secs += dt; if (k && t >= k[0]) { t = 0; k[1](g); } step(g, dt); g.events.length = 0; }
    s += score(g); c += g.saved; w += g.wolves; f += g.floor; best = Math.max(best, score(g));
  }
  console.log(name.padEnd(13), 'score', (s / N).toFixed(1).padStart(6), '| cows', (c / N).toFixed(1).padStart(5), '| floor', (f / N).toFixed(1), '| wolves', (w / N).toFixed(1), '| best', best, '| real seconds', (secs / N).toFixed(0));
}
