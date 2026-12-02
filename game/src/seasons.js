// The four seasons of Verdant Vale. A year is 20 days: 5 days per season.
// Each season rewards one crop with double coins, and each season has its own
// sky, rain chance and calendar colour.
import { CROPS } from './crops.js';

export const SEASONS = [
  {
    id: 'spring',
    name: 'Spring',
    days: 5,
    skyTop: '#8fd3f4',
    skyBottom: '#dff5d8',
    hill: '#7cc46a',
    rainChance: 0.3,
    rainWord: 'Rain!',
    accent: '#ff8fb3',
  },
  {
    id: 'summer',
    name: 'Summer',
    days: 5,
    skyTop: '#4fb3ff',
    skyBottom: '#fff3c4',
    hill: '#4da33c',
    rainChance: 0.1,
    rainWord: 'Rain!',
    accent: '#ffd23e',
  },
  {
    id: 'autumn',
    name: 'Autumn',
    days: 5,
    skyTop: '#f7b267',
    skyBottom: '#ffe8c2',
    hill: '#c98a3d',
    rainChance: 0.25,
    rainWord: 'Rain!',
    accent: '#f5821f',
  },
  {
    id: 'winter',
    name: 'Winter',
    days: 5,
    skyTop: '#a8c6e8',
    skyBottom: '#eef4fb',
    hill: '#dfe9f2',
    rainChance: 0.05,
    rainWord: 'Snow!',
    accent: '#7b5cff',
  },
];

export const DAYS_PER_SEASON = 5;
export const DAYS_PER_YEAR = 20;
export const GOAL_COINS = 1500;

/** Season index (0-3) for a day number (1-20). */
export function seasonIndexOf(day) {
  return Math.min(3, Math.floor((day - 1) / DAYS_PER_SEASON));
}

/** Day inside the current season (1-5). */
export function dayInSeasonOf(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

/** The crop whose value doubles in `seasonId` ('all' crops never double). */
export function seasonCropOf(seasonId) {
  for (const id of Object.keys(CROPS)) {
    if (CROPS[id].season === seasonId) return CROPS[id];
  }
  return null;
}

/** Coins a harvest pays: double when the crop is in season. */
export function harvestValue(crop, seasonId) {
  return crop.season === seasonId ? crop.value * 2 : crop.value;
}
