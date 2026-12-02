// The five crops of Verdant Vale. Each has its own schedule, value and season:
// planting the right crop in the right season pays double, so every season the
// player faces a real choice between a quick small crop and a slow big one.
export const CROPS = {
  radish: {
    id: 'radish',
    name: 'Radish',
    short: 'RADISH',
    growDays: 2,
    value: 40,
    season: 'spring',
    seasonName: 'Spring',
    leaf: '#3f9e4d',
    fruit: '#e14b6a',
    flower: '#f7a8b8',
    blurb: 'Fast & cheap',
  },
  tomato: {
    id: 'tomato',
    name: 'Tomato',
    short: 'TOMATO',
    growDays: 3,
    value: 70,
    season: 'summer',
    seasonName: 'Summer',
    leaf: '#2f8f3a',
    fruit: '#ef3b2c',
    flower: '#ffd23e',
    blurb: 'Summer classic',
  },
  corn: {
    id: 'corn',
    name: 'Corn',
    short: 'CORN',
    growDays: 4,
    value: 90,
    season: 'all',
    seasonName: 'Any season',
    leaf: '#4da33c',
    fruit: '#f5c542',
    flower: '#fff3b0',
    blurb: 'Steady, any season',
  },
  berry: {
    id: 'berry',
    name: 'Frost Berry',
    short: 'BERRY',
    growDays: 4,
    value: 110,
    season: 'winter',
    seasonName: 'Winter',
    leaf: '#2e7d6b',
    fruit: '#7b5cff',
    flower: '#c9b8ff',
    blurb: 'Winter treasure',
  },
  pumpkin: {
    id: 'pumpkin',
    name: 'Pumpkin',
    short: 'PUMPKIN',
    growDays: 5,
    value: 150,
    season: 'autumn',
    seasonName: 'Autumn',
    leaf: '#3c8a2f',
    fruit: '#f5821f',
    flower: '#ffb347',
    blurb: 'Slow but rich',
  },
};

export const CROP_ORDER = ['radish', 'tomato', 'corn', 'berry', 'pumpkin'];

/** The four growth stages a crop passes through, by progress 0..1. */
export const STAGE_NAMES = ['Seed', 'Sprout', 'Growing', 'Blooming', 'Ripe'];

/** Stage index (0-4) for a crop at `progress` (0..1); 4 means ready to harvest. */
export function stageOf(progress) {
  if (progress >= 1) return 4;
  if (progress >= 0.75) return 3;
  if (progress >= 0.45) return 2;
  if (progress > 0) return 1;
  return 0;
}
