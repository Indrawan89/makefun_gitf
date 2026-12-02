// Mouse and keyboard controls: one click plants, waters, harvests or pulls a
// weed; keys 1-5 pick seeds, W the can, H the hand, Space ends the day.
import { CROP_ORDER, CROPS } from './crops.js';
import {
  endDay,
  harvestBed,
  isRipe,
  plantCrop,
  pullWeed,
  setToast,
  waterBed,
  addPopup,
} from './garden.js';
import { LAYOUT, hitBed, hitSeedCard } from './render.js';
import {
  daySound,
  harvestSound,
  plantSound,
  unlockAudio,
  waterSound,
  weedSound,
  winSound,
  loseSound,
  setMuted,
  isMuted,
} from './audio.js';

function bedCenter(index) {
  const r = LAYOUT.bedRects[index];
  return { x: r.x + r.w / 2, y: r.y + r.h / 2 - 10 };
}

/** What a click on a bed does with the current tool; returns a popup anchor. */
export function clickBed(garden, index) {
  const bed = garden.beds[index];
  if (!bed) return;
  if (bed.weed) {
    pullWeed(garden, index);
    weedSound();
    const c = bedCenter(index);
    addPopup(garden, c.x, c.y - 30, 'Weed pulled!', '', '#d5f5d0', 26);
    return;
  }
  if (isRipe(garden, index)) {
    const result = harvestBed(garden, index);
    if (result) {
      harvestSound();
      const c = bedCenter(index);
      addPopup(garden, c.x, c.y - 40, `+${result.paid}`, result.bonus ? 'SEASON BONUS ×2!' : '', '#ffd23e', 44);
    }
    return;
  }
  if (garden.tool === 'can') {
    if (bed.moisture >= 100) {
      setToast(garden, 'This bed is already soaked.', 1.5);
      return;
    }
    waterBed(garden, index);
    waterSound();
    return;
  }
  if (garden.tool.startsWith('seed:')) {
    const cropId = garden.tool.slice(5);
    if (bed.crop) {
      setToast(garden, 'This bed is already planted.', 1.5);
      return;
    }
    if ((garden.seeds[cropId] || 0) <= 0) {
      setToast(garden, `No ${CROPS[cropId].name} seeds left — finish a day for more.`, 2);
      return;
    }
    if (plantCrop(garden, index, cropId)) {
      plantSound();
      const c = bedCenter(index);
      addPopup(garden, c.x, c.y - 30, `${CROPS[cropId].name} planted!`, '', '#ffffff', 24);
    }
  }
}

function clickEndDay(garden) {
  const wasOver = garden.screen !== 'play';
  endDay(garden);
  if (wasOver) return;
  daySound();
  if (garden.screen === 'over') {
    if (garden.won) winSound();
    else loseSound();
  }
}

/** Wire mouse + keyboard to a canvas for `garden`. Returns a detach function. */
export function attachInput(canvas, garden) {
  function toGameCoords(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * 1280,
      y: ((event.clientY - rect.top) / rect.height) * 720,
    };
  }

  function onMouseMove(event) {
    garden.cursor = toGameCoords(event);
  }

  function onClick(event) {
    unlockAudio();
    const pos = toGameCoords(event);
    if (garden.screen === 'title') {
      garden.screen = 'play';
      garden.tool = 'can';
      setToast(garden, 'Water the dry beds, then harvest the ripe ones!', 3);
      return;
    }
    if (garden.screen === 'over') {
      return;
    }
    const mute = LAYOUT.muteButton;
    if (pos.x >= mute.x && pos.x <= mute.x + mute.w && pos.y >= mute.y && pos.y <= mute.y + mute.h) {
      setMuted(!isMuted());
      return;
    }
    const bed = hitBed(pos.x, pos.y);
    if (bed >= 0) {
      clickBed(garden, bed);
      return;
    }
    const seed = hitSeedCard(pos.x, pos.y);
    if (seed) {
      garden.tool = `seed:${seed}`;
      garden.selectedSeed = seed;
      return;
    }
    const can = LAYOUT.canButton;
    if (pos.x >= can.x && pos.x <= can.x + can.w && pos.y >= can.y && pos.y <= can.y + can.h) {
      garden.tool = 'can';
      return;
    }
    const hand = LAYOUT.handButton;
    if (pos.x >= hand.x && pos.x <= hand.x + hand.w && pos.y >= hand.y && pos.y <= hand.y + hand.h) {
      garden.tool = 'hand';
      return;
    }
    const end = LAYOUT.endDayButton;
    if (pos.x >= end.x && pos.x <= end.x + end.w && pos.y >= end.y && pos.y <= end.y + end.h) {
      clickEndDay(garden);
    }
  }

  function onKey(event) {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    if (garden.screen === 'title' && (key === 'enter' || key === ' ')) {
      garden.screen = 'play';
      garden.tool = 'can';
      return;
    }
    if (garden.screen === 'over' && key === 'r') {
      window.dispatchEvent(new CustomEvent('verdant-restart'));
      return;
    }
    if (garden.screen !== 'play') return;
    if (key >= '1' && key <= '5') {
      const cropId = CROP_ORDER[Number(key) - 1];
      garden.tool = `seed:${cropId}`;
      garden.selectedSeed = cropId;
      return;
    }
    if (key === 'w') garden.tool = 'can';
    else if (key === 'h') garden.tool = 'hand';
    else if (key === 'm') setMuted(!isMuted());
    else if (key === ' ' || key === 'enter') {
      event.preventDefault();
      clickEndDay(garden);
    }
  }

  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('click', onClick);
  window.addEventListener('keydown', onKey);
  return () => {
    canvas.removeEventListener('mousemove', onMouseMove);
    canvas.removeEventListener('click', onClick);
    window.removeEventListener('keydown', onKey);
  };
}
