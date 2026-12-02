// Screenshot scenes behind ?shot=cover|plant|harvest|winter&seed=N. Each scene
// plays the real rules forward from a fresh garden — planting, watering and
// ending days with the same functions a player uses — then freezes on a frame
// that shows the game at its best. Same seed, same frame, every time.
import { createGarden, endDay, harvestBed, plantCrop, pullWeed, waterBed, addPopup, setToast } from './garden.js';
import { LAYOUT } from './render.js';

function waterAll(garden) {
  for (let i = 0; i < garden.beds.length; i += 1) waterBed(garden, i);
}

/** Play like a careful gardener: water everything, pull every weed, end the day. */
function tendDays(garden, count) {
  for (let i = 0; i < count; i += 1) {
    waterAll(garden);
    for (let b = 0; b < garden.beds.length; b += 1) pullWeed(garden, b);
    endDay(garden);
  }
}

/** Stage `name` on a fresh garden and return it, screen set to play. */
export function stageShot(name, seed) {
  const garden = createGarden(seed || 1);
  garden.screen = 'play';
  if (name === 'plant') {
    garden.tool = 'seed:radish';
    garden.selectedSeed = 'radish';
    garden.stagedCursor = { x: 640, y: 200 };
    setToast(garden, 'Plant your first seed — click a bed!', 999);
    return garden;
  }
  if (name === 'harvest') {
    // Autumn, day 15: every bed ripe, bonus popup from a real pumpkin harvest.
    // Beds 0, 1, 3 already hold the opening crops, so the pumpkins go in the
    // empty beds 2, 4 and 5.
    garden.day = 10;
    plantCrop(garden, 2, 'pumpkin');
    plantCrop(garden, 4, 'berry');
    plantCrop(garden, 5, 'corn');
    tendDays(garden, 5);
    const result = harvestBed(garden, 2);
    const rect = LAYOUT.bedRects[2];
    if (result) {
      addPopup(garden, rect.x + rect.w / 2, rect.y + 20, `+${result.paid}`, result.bonus ? 'SEASON BONUS ×2!' : '', '#ffd23e', 46);
    }
    garden.tool = 'can';
    garden.stagedCursor = { x: LAYOUT.bedRects[4].x + 190, y: LAYOUT.bedRects[4].y + 60 };
    garden.popups.forEach((p) => { p.life = 999; p.maxLife = 999; });
    return garden;
  }
  if (name === 'winter') {
    // Winter, day 19: frost berries ripe, goal bar nearly full, snow falling.
    // Beds 0, 1, 3 already hold the opening crops, so the berries go in the
    // empty beds 2 and 4 and a radish in bed 5.
    garden.day = 15;
    garden.seeds.berry = 2;
    plantCrop(garden, 2, 'berry');
    plantCrop(garden, 4, 'berry');
    plantCrop(garden, 5, 'radish');
    tendDays(garden, 4);
    garden.day = 19;
    garden.score = 1350;
    garden.coins = 1410;
    garden.tool = 'can';
    garden.stagedCursor = { x: LAYOUT.bedRects[0].x + 190, y: LAYOUT.bedRects[0].y + 60 };
    setToast(garden, 'Winter — Frost Berries pay double!', 999);
    return garden;
  }
  // Cover (default): Summer, day 7 — beds at every stage, can in hand, a real
  // harvest popup, full inventory and the season calendar on screen. Water is
  // given bed by bed, day by day: one watering keeps a bed growing for three
  // days (moisture 100 -> 65 -> 30 -> 0), so the stages spread out instead of
  // all ripening together. Final frame: radish seed, tomato ripe, corn
  // blooming, corn sprout, berry growing, tomato seed.
  const waterBeds = (list) => { for (const i of list) waterBed(garden, i); };
  waterBeds([0, 1]);
  endDay(garden); // day 2: radish ripe, tomato 0.63
  plantCrop(garden, 2, 'corn');
  waterBeds([2]);
  endDay(garden); // day 3: tomato 0.97, corn 0.25
  endDay(garden); // day 4: tomato ripe, corn 0.5
  endDay(garden); // day 5: corn 0.75
  plantCrop(garden, 4, 'berry');
  waterBeds([4]);
  endDay(garden); // day 6: berry 0.25
  endDay(garden); // day 7: berry 0.5
  plantCrop(garden, 5, 'tomato');
  const result = harvestBed(garden, 0);
  const rect = LAYOUT.bedRects[0];
  if (result) {
    addPopup(garden, rect.x + rect.w / 2, rect.y + 10, `+${result.paid}`, result.bonus ? 'SEASON BONUS ×2!' : '', '#ffd23e', 46);
  }
  plantCrop(garden, 0, 'radish');
  garden.tool = 'can';
  garden.stagedCursor = { x: LAYOUT.bedRects[1].x + 200, y: LAYOUT.bedRects[1].y + 70 };
  garden.popups.forEach((p) => { p.life = 999; p.maxLife = 999; });
  return garden;
}
