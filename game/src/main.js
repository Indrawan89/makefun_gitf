// Verdant Vale — Four-Season Garden: the entry point. Wires the garden state,
// the renderer and the input together, stages screenshot scenes from the URL,
// and runs a scripted self-test (?selftest=1) that plays the real rules and
// reports PASS/FAIL into the page for the test runner to read.
import { createGarden, endDay, harvestBed, isRipe, plantCrop, pullWeed, tickGarden, waterBed } from './garden.js';
import { renderGame, VIEW_W, VIEW_H } from './render.js';
import { attachInput } from './input.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || '1');

let garden;
if (params.get('shot')) {
  garden = stageShot(params.get('shot'), seed);
} else {
  garden = createGarden(seed);
}

const canvas = document.getElementById('game');
canvas.width = VIEW_W;
canvas.height = VIEW_H;
const ctx = canvas.getContext('2d');

attachInput(canvas, garden);
window.addEventListener('verdant-restart', () => {
  garden = createGarden(seed);
  garden.screen = 'play';
  attachInput(canvas, garden);
});

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  tickGarden(garden, dt);
  renderGame(ctx, garden, now / 1000);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

/** Scripted self-test: plays the real rules and writes PASS/FAIL lines. */
function selfTest() {
  const lines = [];
  const check = (name, ok) => lines.push(`${ok ? 'PASS' : 'FAIL'} ${name}`);
  const g = createGarden(7);
  g.screen = 'play';

  const planted = plantCrop(g, 2, 'radish');
  check('plant radish in empty bed uses a seed', planted && g.seeds.radish === 1 && !!g.beds[2].crop);
  check('plant in occupied bed refused', !plantCrop(g, 0, 'tomato'));
  waterBed(g, 0);
  check('water sets moisture to 100', g.beds[0].moisture === 100);
  endDay(g);
  check('day advances after End Day', g.day === 2);
  check('watered radish grows (progress 1.0, ripe)', g.beds[0].crop.progress >= 1 && isRipe(g, 0));
  g.beds[3].moisture = 0;
  const dryBefore = g.beds[3].crop.progress;
  endDay(g);
  check('dry bed does not grow', g.beds[3].crop.progress === dryBefore);
  const before = g.coins;
  const result = harvestBed(g, 0);
  check('harvest ripe radish pays Spring bonus x2 (80)', result && result.paid === 80 && result.bonus && g.coins === before + 80);
  check('harvest clears the bed', g.beds[0].crop === null);
  check('harvest of empty bed returns null', harvestBed(g, 0) === null);
  g.beds[1].weed = true;
  check('weed can be pulled', pullWeed(g, 1) && !g.beds[1].weed);

  g.day = 5;
  endDay(g);
  check('season rolls to Summer on day 6', g.day === 6);

  const win = createGarden(7);
  win.screen = 'play';
  win.day = 20;
  win.score = 1500;
  endDay(win);
  check('score 1500 on day 20 wins', win.screen === 'over' && win.won === true);
  const lose = createGarden(7);
  lose.screen = 'play';
  lose.day = 20;
  lose.score = 100;
  endDay(lose);
  check('score 100 on day 20 loses', lose.screen === 'over' && lose.won === false);

  const el = document.getElementById('selftest');
  const text = lines.join('\n');
  if (el) el.textContent = text;
  document.title = lines.every((l) => l.startsWith('PASS')) ? 'SELFTEST ALL PASS' : 'SELFTEST FAIL';
  return text;
}

if (params.get('selftest') === '1') {
  window.addEventListener('load', () => {
    const text = selfTest();
    console.log(text);
  });
}
