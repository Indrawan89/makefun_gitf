// The garden's state and rules: beds, moisture, weeds, days, seasons, coins.
// Every action the player (and the screenshot stager) can take lives here, so
// a staged screenshot is a real game played forward, never a drawn fake.
import { CROPS, stageOf } from './crops.js';
import {
  DAYS_PER_YEAR,
  GOAL_COINS,
  dayInSeasonOf,
  harvestValue,
  seasonIndexOf,
  seasonCropOf,
} from './seasons.js';
import { mulberry32, pickWeighted } from './random.js';

export const BED_COUNT = 6;
export const MOISTURE_GROW_MIN = 25;
export const MOISTURE_DECAY = 35;
export const WEED_CHANCE = 0.25;
export const START_COINS = 40;

/** A fresh garden. `seed` drives rain, weeds and seed deliveries. */
export function createGarden(seed) {
  const garden = {
    seed,
    rng: mulberry32(seed),
    screen: 'title',
    day: 1,
    coins: START_COINS,
    score: 0,
    seeds: { radish: 3, tomato: 2, corn: 2, berry: 1, pumpkin: 1 },
    harvest: { radish: 0, tomato: 0, corn: 0, berry: 0, pumpkin: 0 },
    tool: 'can',
    selectedSeed: 'radish',
    beds: [],
    popups: [],
    particles: [],
    toast: '',
    toastLife: 0,
    won: false,
    rained: false,
    cursor: null,
    stagedCursor: null,
  };
  for (let i = 0; i < BED_COUNT; i += 1) {
    garden.beds.push({ crop: null, moisture: 40, weed: false });
  }
  // Opening garden: three beds already growing at different stages, so the
  // first ten seconds already show the game working.
  plantCrop(garden, 0, 'radish');
  garden.beds[0].crop.progress = 0.55;
  garden.beds[0].moisture = 80;
  plantCrop(garden, 1, 'tomato');
  garden.beds[1].crop.progress = 0.3;
  garden.beds[1].moisture = 60;
  plantCrop(garden, 3, 'corn');
  garden.beds[3].crop.progress = 0.05;
  garden.beds[3].moisture = 30;
  return garden;
}

export function seasonOf(garden) {
  return seasonIndexOf(garden.day);
}

export function dayInSeason(garden) {
  return dayInSeasonOf(garden.day);
}

export function seasonCrop(garden) {
  return seasonCropOf(['spring', 'summer', 'autumn', 'winter'][seasonOf(garden)]);
}

export function addPopup(garden, x, y, text, sub, color, size) {
  garden.popups.push({ x, y, text, sub: sub || '', color: color || '#ffffff', size: size || 34, life: 1.6, maxLife: 1.6 });
}

export function setToast(garden, text, seconds) {
  garden.toast = text;
  garden.toastLife = seconds || 2.5;
}

/** Plant `cropId` in bed `index`. Returns true when it worked. */
export function plantCrop(garden, index, cropId) {
  const bed = garden.beds[index];
  if (!bed || bed.crop || bed.weed) return false;
  if ((garden.seeds[cropId] || 0) <= 0) return false;
  garden.seeds[cropId] -= 1;
  bed.crop = { type: cropId, progress: 0 };
  return true;
}

/** Water bed `index` to full moisture. Returns true when it worked. */
export function waterBed(garden, index) {
  const bed = garden.beds[index];
  if (!bed) return false;
  bed.moisture = 100;
  for (let i = 0; i < 10; i += 1) {
    garden.particles.push({
      x: 40 + garden.rng() * 300,
      y: 20 + garden.rng() * 40,
      vx: (garden.rng() - 0.5) * 30,
      vy: 60 + garden.rng() * 60,
      life: 0.7,
      maxLife: 0.7,
      color: '#5ec8f2',
      size: 3 + garden.rng() * 3,
    });
  }
  return true;
}

/** Pull the weed off bed `index`. Returns true when a weed was there. */
export function pullWeed(garden, index) {
  const bed = garden.beds[index];
  if (!bed || !bed.weed) return false;
  bed.weed = false;
  return true;
}

/**
 * Harvest a ripe bed. Pays coins (double in season), counts the harvest and
 * sometimes returns a seed. Returns { paid, bonus } or null when not ripe.
 */
export function harvestBed(garden, index) {
  const bed = garden.beds[index];
  if (!bed || !bed.crop) return null;
  if (stageOf(bed.crop.progress) < 4) return null;
  const crop = CROPS[bed.crop.type];
  const seasonId = ['spring', 'summer', 'autumn', 'winter'][seasonOf(garden)];
  const paid = harvestValue(crop, seasonId);
  const bonus = crop.season === seasonId;
  garden.coins += paid;
  garden.score += paid;
  garden.harvest[bed.crop.type] += 1;
  bed.crop = null;
  bed.moisture = Math.max(20, bed.moisture - 20);
  if ((crop.id === 'pumpkin' || crop.id === 'berry') && garden.rng() < 0.5) {
    garden.seeds[crop.id] += 1;
  }
  return { paid, bonus };
}

/** Is the crop in bed `index` ripe and ready to harvest? */
export function isRipe(garden, index) {
  const bed = garden.beds[index];
  return !!bed && !!bed.crop && stageOf(bed.crop.progress) >= 4;
}

/**
 * End the day: watered crops grow (weeds halve growth), moisture dries out,
 * rain may soak every bed, a weed may sprout, seeds are delivered, and the
 * year ends on day 20 with a win or a loss.
 */
export function endDay(garden) {
  if (garden.screen !== 'play') return;
  const seasonId = ['spring', 'summer', 'autumn', 'winter'][seasonOf(garden)];
  const rainChances = { spring: 0.3, summer: 0.1, autumn: 0.25, winter: 0.05 };
  garden.rained = garden.rng() < rainChances[seasonId];
  for (const bed of garden.beds) {
    if (garden.rained) bed.moisture = 100;
    if (bed.crop) {
      if (bed.moisture >= MOISTURE_GROW_MIN) {
        let step = 1 / CROPS[bed.crop.type].growDays;
        if (bed.weed) step *= 0.5;
        bed.crop.progress = Math.min(1, bed.crop.progress + step);
      }
    }
    if (!garden.rained) bed.moisture = Math.max(0, bed.moisture - MOISTURE_DECAY);
  }
  if (garden.rng() < WEED_CHANCE) {
    const free = garden.beds.map((b, i) => i).filter((i) => !garden.beds[i].weed);
    if (free.length > 0 && garden.beds.filter((b) => b.weed).length < 2) {
      garden.beds[free[Math.floor(garden.rng() * free.length)]].weed = true;
    }
  }
  const bonusCrop = seasonCrop(garden);
  const delivery = pickWeighted(
    garden.rng,
    ['radish', 'tomato', 'corn', 'berry', 'pumpkin'],
    ['radish', 'tomato', 'corn', 'berry', 'pumpkin'].map((id) => (bonusCrop && id === bonusCrop.id ? 3 : 1)),
  );
  garden.seeds[delivery] += 1;
  const second = pickWeighted(garden.rng, ['radish', 'tomato', 'corn', 'berry', 'pumpkin'], [1, 1, 1, 1, 1]);
  garden.seeds[second] += 1;
  garden.day += 1;
  if (garden.day > DAYS_PER_YEAR) {
    garden.day = DAYS_PER_YEAR;
    garden.screen = 'over';
    garden.won = garden.score >= GOAL_COINS;
  }
  if (garden.rained) setToast(garden, seasonId === 'winter' ? 'Snow! Every bed is soaked.' : 'Rain! Every bed is soaked.', 2.5);
}

/** Advance the garden's animations (popups, particles, toasts) by `dt` seconds. */
export function tickGarden(garden, dt) {
  for (const p of garden.popups) p.life -= dt;
  garden.popups = garden.popups.filter((p) => p.life > 0);
  for (const p of garden.particles) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
  garden.particles = garden.particles.filter((p) => p.life > 0);
  if (garden.toastLife > 0) garden.toastLife -= dt;
}
