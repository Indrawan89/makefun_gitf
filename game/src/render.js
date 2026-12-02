// Everything the player sees: sky and hills per season, soil beds with crops at
// five growth stages, the season calendar, the seed and harvest inventory, the
// watering can in hand, and the big harvest score popups.
import { CROPS, CROP_ORDER, STAGE_NAMES, stageOf } from './crops.js';
import { DAYS_PER_SEASON, GOAL_COINS, SEASONS } from './seasons.js';
import { dayInSeason, seasonOf } from './garden.js';
import { isMuted } from './audio.js';

export const VIEW_W = 1280;
export const VIEW_H = 720;

const BED_W = 384;
const BED_H = 150;
const BED_X = [32, 448, 864];
const BED_Y = [122, 292];

export const LAYOUT = {
  bedRects: BED_X.flatMap((x) => BED_Y.map((y) => ({ x, y, w: BED_W, h: BED_H }))),
  seedCards: CROP_ORDER.map((id, i) => ({ id, x: 32 + i * 160, y: 492, w: 148, h: 208 })),
  canButton: { x: 852, y: 492, w: 140, h: 98 },
  handButton: { x: 1004, y: 492, w: 140, h: 98 },
  endDayButton: { x: 852, y: 602, w: 292, h: 98 },
  muteButton: { x: 1212, y: 12, w: 52, h: 34 },
  titleStart: { x: 440, y: 520, w: 400, h: 64 },
  restartButton: { x: 490, y: 560, w: 300, h: 56 },
};

function inside(rect, x, y) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

export function hitBed(x, y) {
  for (let i = 0; i < LAYOUT.bedRects.length; i += 1) {
    if (inside(LAYOUT.bedRects[i], x, y)) return i;
  }
  return -1;
}

export function hitSeedCard(x, y) {
  for (const card of LAYOUT.seedCards) {
    if (inside(card, x, y)) return card.id;
  }
  return null;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align, weight) {
  ctx.fillStyle = color;
  ctx.font = `${weight || 'bold'} ${size}px system-ui, -apple-system, "Segoe UI", sans-serif`;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function outlineText(ctx, str, x, y, size, color, align) {
  ctx.font = `900 ${size}px system-ui, -apple-system, "Segoe UI", sans-serif`;
  ctx.textAlign = align || 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 6;
  ctx.strokeStyle = 'rgba(20,40,20,0.85)';
  ctx.strokeText(str, x, y);
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function drawLeaf(ctx, x, y, size, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -size / 2, size / 2.4, size / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPlant(ctx, crop, stage, cx, baseY, scale, now) {
  const leaf = crop.leaf;
  if (stage === 0) {
    ctx.fillStyle = '#6b4423';
    for (const dx of [-14, 0, 14]) {
      ctx.beginPath();
      ctx.arc(cx + dx, baseY - 6, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  const sway = Math.sin(now * 1.6 + cx * 0.02) * 2;
  const h = [0, 26, 48, 62, 66][stage] * scale;
  ctx.strokeStyle = '#2f7a33';
  ctx.lineWidth = 5 * scale;
  ctx.beginPath();
  ctx.moveTo(cx, baseY);
  ctx.quadraticCurveTo(cx + sway, baseY - h * 0.6, cx + sway * 1.4, baseY - h);
  ctx.stroke();
  if (stage >= 1) {
    drawLeaf(ctx, cx - 8, baseY - 14, 20 * scale, -0.7, leaf);
    drawLeaf(ctx, cx + 8, baseY - 16, 20 * scale, 0.7, leaf);
  }
  if (stage >= 2) {
    drawLeaf(ctx, cx - 12, baseY - 34, 24 * scale, -0.9, leaf);
    drawLeaf(ctx, cx + 12, baseY - 36, 24 * scale, 0.9, leaf);
  }
  if (stage >= 3) {
    ctx.fillStyle = crop.flower;
    for (const [dx, dy] of [[-10, -h - 4], [10, -h - 8], [0, -h - 14]]) {
      ctx.beginPath();
      ctx.arc(cx + dx + sway, baseY + dy, 7 * scale, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (stage >= 4) {
    const fruits = crop.id === 'pumpkin'
      ? [[-16, -26, 16], [14, -30, 15], [0, -12, 14]]
      : [[-14, -h + 6, 9], [12, -h + 2, 9], [0, -h - 8, 10], [-4, -h + 16, 8]];
    for (const [dx, dy, r] of fruits) {
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.arc(cx + dx + sway * 0.5, baseY + dy, r * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath();
      ctx.arc(cx + dx + sway * 0.5 - r * 0.3, baseY + dy - r * 0.3, r * 0.28 * scale, 0, Math.PI * 2);
      ctx.fill();
    }
    const tw = 0.6 + 0.4 * Math.sin(now * 5);
    ctx.fillStyle = `rgba(255, 215, 0, ${0.5 + 0.5 * tw})`;
    for (const [dx, dy] of [[-34, -h - 18], [30, -h - 26], [36, -h + 8]]) {
      ctx.beginPath();
      ctx.arc(cx + dx, baseY + dy, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawWeed(ctx, x, y, now) {
  ctx.strokeStyle = '#5a6b4a';
  ctx.lineWidth = 4;
  for (const angle of [-0.9, -0.45, 0, 0.45, 0.9]) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.sin(angle) * 22, y - 26 - Math.cos(angle) * 6);
    ctx.stroke();
  }
  ctx.fillStyle = '#c0392b';
  ctx.beginPath();
  ctx.arc(x + 20, y - 34, 9, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, '!', x + 20, y - 34, 13, '#ffffff', 'center', '900');
}

function drawWateringCan(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#3d7ea6';
  roundRect(ctx, -26, -18, 52, 36, 8);
  ctx.fill();
  ctx.fillStyle = '#2f6b8f';
  ctx.beginPath();
  ctx.moveTo(24, -8);
  ctx.lineTo(52, -22);
  ctx.lineTo(52, -14);
  ctx.lineTo(26, 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#7fc4e8';
  ctx.beginPath();
  ctx.arc(56, -20, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2f6b8f';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(-28, 0, 14, Math.PI * 0.5, Math.PI * 1.5);
  ctx.stroke();
  ctx.fillStyle = '#5ec8f2';
  for (const [dx, dy] of [[58, -6], [64, 4], [54, 10]]) {
    ctx.beginPath();
    ctx.arc(dx, dy, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawSeedIcon(ctx, crop, x, y, r) {
  ctx.fillStyle = crop.fruit;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = crop.leaf;
  ctx.beginPath();
  ctx.arc(x - r * 0.3, y - r * 0.5, r * 0.35, 0, Math.PI * 2);
  ctx.fill();
}

function drawBed(ctx, garden, index, now) {
  const rect = LAYOUT.bedRects[index];
  const bed = garden.beds[index];
  const ripe = bed.crop && stageOf(bed.crop.progress) >= 4;
  if (ripe) {
    const pulse = 0.5 + 0.5 * Math.sin(now * 4);
    ctx.strokeStyle = `rgba(255, 210, 62, ${0.6 + 0.4 * pulse})`;
    ctx.lineWidth = 5;
    roundRect(ctx, rect.x - 4, rect.y - 4, rect.w + 8, rect.h + 8, 16);
    ctx.stroke();
  }
  const wet = bed.moisture >= 25;
  ctx.fillStyle = wet ? '#5d3a1e' : '#8a5a33';
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 14);
  ctx.fill();
  ctx.fillStyle = wet ? '#4a2c16' : '#74482a';
  for (let i = 1; i <= 3; i += 1) {
    const fy = rect.y + (rect.h / 4) * i;
    ctx.fillRect(rect.x + 14, fy - 2, rect.w - 28, 4);
  }
  const cx = rect.x + rect.w / 2;
  const baseY = rect.y + rect.h - 34;
  if (bed.crop) {
    const crop = CROPS[bed.crop.type];
    const stage = stageOf(bed.crop.progress);
    drawPlant(ctx, crop, stage, cx, baseY, 1, now);
    text(ctx, `${crop.name} · ${STAGE_NAMES[stage]}`, rect.x + 14, rect.y + 16, 15, '#ffe9c2', 'left', '800');
    if (ripe) {
      const bounce = Math.sin(now * 5) * 4;
      outlineText(ctx, 'READY!', cx, rect.y + 34 + bounce, 22, '#ffd23e', 'center');
    }
  } else {
    text(ctx, bed.weed ? 'Weedy bed' : 'Empty bed', rect.x + 14, rect.y + 16, 15, '#e8d5b5', 'left', '800');
  }
  if (bed.weed) drawWeed(ctx, rect.x + rect.w - 44, rect.y + rect.h - 26, now);
  const barW = rect.w - 28;
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  roundRect(ctx, rect.x + 14, rect.y + rect.h - 22, barW, 10, 5);
  ctx.fill();
  ctx.fillStyle = bed.moisture >= 25 ? '#4db2ff' : '#c98a3d';
  if (bed.moisture > 0) {
    roundRect(ctx, rect.x + 14, rect.y + rect.h - 22, barW * (bed.moisture / 100), 10, 5);
    ctx.fill();
  }
  text(ctx, bed.moisture >= 25 ? '💧 Watered' : '💧 Dry — water me!', rect.x + 14, rect.y + rect.h - 44, 13, '#ffffff', 'left', '700');
}

function drawTopBar(ctx, garden) {
  ctx.fillStyle = '#1d4d2b';
  ctx.fillRect(0, 0, VIEW_W, 58);
  text(ctx, '🌱 VERDANT VALE', 20, 30, 26, '#ffffff', 'left', '900');
  text(ctx, '🪙', 330, 30, 24, '#ffffff', 'left');
  text(ctx, String(garden.coins), 362, 31, 24, '#ffd23e', 'left', '900');
  text(ctx, `SCORE ${garden.score} / ${GOAL_COINS}`, 480, 24, 17, '#cfe8c9', 'left', '800');
  const barX = 480;
  const barW = 300;
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  roundRect(ctx, barX, 36, barW, 12, 6);
  ctx.fill();
  ctx.fillStyle = '#ffd23e';
  roundRect(ctx, barX, 36, barW * Math.min(1, garden.score / GOAL_COINS), 12, 6);
  ctx.fill();
  const season = SEASONS[seasonOf(garden)];
  text(ctx, `Day ${garden.day} · ${season.name} (${dayInSeason(garden)}/5)`, 830, 30, 20, '#ffffff', 'left', '800');
  ctx.fillStyle = '#2c6b3f';
  roundRect(ctx, LAYOUT.muteButton.x, LAYOUT.muteButton.y, LAYOUT.muteButton.w, LAYOUT.muteButton.h, 8);
  ctx.fill();
  text(ctx, isMuted() ? '🔇' : '🔊', LAYOUT.muteButton.x + 26, LAYOUT.muteButton.y + 18, 18, '#ffffff', 'center');
}

function drawCalendar(ctx, garden) {
  const seasonId = ['spring', 'summer', 'autumn', 'winter'][seasonOf(garden)];
  const chipW = 300;
  const gap = 12;
  const x0 = 20;
  SEASONS.forEach((season, i) => {
    const x = x0 + i * (chipW + gap);
    const current = season.id === seasonId;
    ctx.fillStyle = current ? '#fff7d6' : 'rgba(255,255,255,0.75)';
    roundRect(ctx, x, 64, chipW, 38, 10);
    ctx.fill();
    if (current) {
      ctx.strokeStyle = '#e8a800';
      ctx.lineWidth = 3;
      roundRect(ctx, x, 64, chipW, 38, 10);
      ctx.stroke();
    }
    text(ctx, season.name.toUpperCase(), x + 12, 83, 15, '#1d4d2b', 'left', '900');
    for (let d = 0; d < DAYS_PER_SEASON; d += 1) {
      const dx = x + 104 + d * 17;
      const done = current ? d < dayInSeason(garden) : (i < seasonOf(garden) ? true : false);
      ctx.fillStyle = done ? season.accent : 'rgba(0,0,0,0.18)';
      ctx.beginPath();
      ctx.arc(dx, 83, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    const bonus = CROPS[Object.keys(CROPS).find((id) => CROPS[id].season === season.id)];
    if (bonus) {
      drawSeedIcon(ctx, bonus, x + 206, 83, 9);
      text(ctx, `${bonus.short} ×2`, x + 220, 84, 13, '#7a4a00', 'left', '800');
    }
  });
}

function drawBottomBar(ctx, garden, now) {
  ctx.fillStyle = '#1d4d2b';
  ctx.fillRect(0, 470, VIEW_W, 250);
  text(ctx, 'SEEDS — click a packet, then a bed  ·  1-5 keys work too', 32, 484, 13, '#9ed69a', 'left', '700');
  for (const card of LAYOUT.seedCards) {
    const crop = CROPS[card.id];
    const selected = garden.tool === `seed:${card.id}`;
    const count = garden.seeds[card.id] || 0;
    ctx.fillStyle = selected ? '#fff7d6' : '#f2ead8';
    roundRect(ctx, card.x, card.y, card.w, card.h, 12);
    ctx.fill();
    if (selected) {
      ctx.strokeStyle = '#e8a800';
      ctx.lineWidth = 4;
      roundRect(ctx, card.x, card.y, card.w, card.h, 12);
      ctx.stroke();
    }
    drawSeedIcon(ctx, crop, card.x + card.w / 2, card.y + 42, 26);
    text(ctx, crop.name.toUpperCase(), card.x + card.w / 2, card.y + 92, 16, '#1d4d2b', 'center', '900');
    text(ctx, crop.blurb, card.x + card.w / 2, card.y + 114, 11, '#6b5d3f', 'center', '700');
    text(ctx, `${crop.growDays}d · ${crop.value}🪙`, card.x + card.w / 2, card.y + 136, 13, '#1d4d2b', 'center', '800');
    if (crop.season !== 'all') text(ctx, `${crop.seasonName} ×2`, card.x + card.w / 2, card.y + 156, 12, '#b3541e', 'center', '800');
    text(ctx, `x${count}`, card.x + card.w / 2, card.y + 182, 20, count > 0 ? '#1d4d2b' : '#c0392b', 'center', '900');
  }
  const canSelected = garden.tool === 'can';
  ctx.fillStyle = canSelected ? '#fff7d6' : '#dceef7';
  roundRect(ctx, LAYOUT.canButton.x, LAYOUT.canButton.y, LAYOUT.canButton.w, LAYOUT.canButton.h, 12);
  ctx.fill();
  if (canSelected) {
    ctx.strokeStyle = '#e8a800';
    ctx.lineWidth = 4;
    roundRect(ctx, LAYOUT.canButton.x, LAYOUT.canButton.y, LAYOUT.canButton.w, LAYOUT.canButton.h, 12);
    ctx.stroke();
  }
  drawWateringCan(ctx, LAYOUT.canButton.x + 62, LAYOUT.canButton.y + 44, 1);
  text(ctx, 'WATER CAN [W]', LAYOUT.canButton.x + 70, LAYOUT.canButton.y + 82, 12, '#1d4d2b', 'center', '900');
  const handSelected = garden.tool === 'hand';
  ctx.fillStyle = handSelected ? '#fff7d6' : '#f2ead8';
  roundRect(ctx, LAYOUT.handButton.x, LAYOUT.handButton.y, LAYOUT.handButton.w, LAYOUT.handButton.h, 12);
  ctx.fill();
  if (handSelected) {
    ctx.strokeStyle = '#e8a800';
    ctx.lineWidth = 4;
    roundRect(ctx, LAYOUT.handButton.x, LAYOUT.handButton.y, LAYOUT.handButton.w, LAYOUT.handButton.h, 12);
    ctx.stroke();
  }
  text(ctx, '✋', LAYOUT.handButton.x + 70, LAYOUT.handButton.y + 42, 34, '#1d4d2b', 'center');
  text(ctx, 'HAND [H]', LAYOUT.handButton.x + 70, LAYOUT.handButton.y + 82, 12, '#1d4d2b', 'center', '900');
  const pulse = 0.5 + 0.5 * Math.sin(now * 3);
  ctx.fillStyle = `rgb(${Math.round(46 + 20 * pulse)}, ${Math.round(139 + 20 * pulse)}, 87)`;
  roundRect(ctx, LAYOUT.endDayButton.x, LAYOUT.endDayButton.y, LAYOUT.endDayButton.w, LAYOUT.endDayButton.h, 14);
  ctx.fill();
  text(ctx, '☀️  END DAY  [Space]', LAYOUT.endDayButton.x + 146, LAYOUT.endDayButton.y + 40, 22, '#ffffff', 'center', '900');
  text(ctx, 'crops grow · +2 seeds arrive', LAYOUT.endDayButton.x + 146, LAYOUT.endDayButton.y + 70, 13, '#dff5d8', 'center', '700');
  const total = Object.values(garden.harvest).reduce((a, b) => a + b, 0);
  text(ctx, `🧺 Harvest basket: ${total} crops picked`, 852, 714, 14, '#9ed69a', 'left', '700');
}

function drawBackground(ctx, garden, now) {
  const season = SEASONS[seasonOf(garden)];
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, season.skyTop);
  grad.addColorStop(0.55, season.skyBottom);
  grad.addColorStop(0.55, '#8fce6e');
  grad.addColorStop(1, '#6db35a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = season.id === 'winter' ? '#fff8d6' : '#fff3b0';
  ctx.beginPath();
  ctx.arc(1150, 92, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = season.hill;
  ctx.beginPath();
  ctx.ellipse(240, 470, 420, 90, 0, Math.PI, 0);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(1060, 470, 460, 100, 0, Math.PI, 0);
  ctx.fill();
  if (season.id === 'winter') {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 40; i += 1) {
      const sx = (i * 173 + now * 12) % VIEW_W;
      const sy = (i * 97 + now * 30) % 440 + 110;
      ctx.beginPath();
      ctx.arc(sx, sy, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawToolCursor(ctx, garden) {
  const pos = garden.stagedCursor || garden.cursor;
  if (!pos || garden.screen !== 'play') return;
  if (garden.tool === 'can') {
    drawWateringCan(ctx, pos.x + 10, pos.y - 6, 0.9);
  } else if (garden.tool.startsWith('seed:')) {
    const crop = CROPS[garden.tool.slice(5)];
    if (crop) {
      ctx.fillStyle = 'rgba(255,247,214,0.95)';
      roundRect(ctx, pos.x - 8, pos.y - 34, 62, 30, 8);
      ctx.fill();
      drawSeedIcon(ctx, crop, pos.x + 8, pos.y - 19, 9);
      text(ctx, crop.name, pos.x + 22, pos.y - 18, 12, '#1d4d2b', 'left', '800');
    }
  }
}

function drawPopups(ctx, garden) {
  for (const p of garden.popups) {
    const t = p.life / p.maxLife;
    const alpha = Math.min(1, t * 2);
    const rise = (1 - t) * 46;
    ctx.save();
    ctx.globalAlpha = alpha;
    outlineText(ctx, p.text, p.x, p.y - rise, p.size, p.color, 'center');
    if (p.sub) outlineText(ctx, p.sub, p.x, p.y - rise + p.size * 0.75, Math.round(p.size * 0.45), '#ffffff', 'center');
    ctx.restore();
  }
  for (const p of garden.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  if (garden.toastLife > 0 && garden.toast) {
    ctx.fillStyle = 'rgba(20,40,20,0.85)';
    roundRect(ctx, VIEW_W / 2 - 260, 444, 520, 26, 13);
    ctx.fill();
    text(ctx, garden.toast, VIEW_W / 2, 458, 14, '#ffffff', 'center', '700');
  }
}

function drawTitle(ctx, garden, now) {
  ctx.fillStyle = 'rgba(10,30,15,0.45)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  outlineText(ctx, '🌱 VERDANT VALE 🌱', VIEW_W / 2, 190, 64, '#ffffff', 'center');
  outlineText(ctx, 'A Four-Season Garden Game', VIEW_W / 2, 258, 30, '#ffd23e', 'center');
  text(ctx, 'Plant · Water · Harvest — reach 1,500 coins before Winter ends!', VIEW_W / 2, 320, 20, '#ffffff', 'center', '700');
  text(ctx, 'Click a seed packet, then a bed to plant  ·  Watering can keeps crops growing', VIEW_W / 2, 352, 17, '#dff5d8', 'center', '700');
  text(ctx, 'Ripe crops glow gold — click them to harvest  ·  In-season crops pay DOUBLE', VIEW_W / 2, 380, 17, '#dff5d8', 'center', '700');
  const pulse = 0.5 + 0.5 * Math.sin(now * 3);
  ctx.fillStyle = `rgb(${Math.round(46 + 30 * pulse)}, ${Math.round(139 + 30 * pulse)}, 87)`;
  roundRect(ctx, LAYOUT.titleStart.x, LAYOUT.titleStart.y, LAYOUT.titleStart.w, LAYOUT.titleStart.h, 16);
  ctx.fill();
  text(ctx, '▶  CLICK TO START', VIEW_W / 2, 553, 26, '#ffffff', 'center', '900');
  text(ctx, 'Keys: 1-5 seeds · W can · H hand · Space end day · M mute', VIEW_W / 2, 620, 15, '#ffffff', 'center', '700');
}

function drawGameOver(ctx, garden) {
  ctx.fillStyle = 'rgba(10,30,15,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  if (garden.won) {
    outlineText(ctx, '🎉 HARVEST FESTIVAL! 🎉', VIEW_W / 2, 150, 52, '#ffd23e', 'center');
    outlineText(ctx, 'You reached the goal — what a year!', VIEW_W / 2, 210, 24, '#ffffff', 'center');
  } else {
    outlineText(ctx, '🌧️ THE YEAR IS OVER…', VIEW_W / 2, 150, 52, '#ffffff', 'center');
    outlineText(ctx, `So close — you needed ${GOAL_COINS} coins.`, VIEW_W / 2, 210, 24, '#ffd23e', 'center');
  }
  text(ctx, `Final score: ${garden.score} coins  ·  Coins in pocket: ${garden.coins}`, VIEW_W / 2, 280, 22, '#ffffff', 'center', '800');
  const parts = CROP_ORDER.map((id) => `${CROPS[id].name} ${garden.harvest[id] || 0}`).join('   ·   ');
  text(ctx, `Harvested: ${parts}`, VIEW_W / 2, 320, 18, '#dff5d8', 'center', '700');
  ctx.fillStyle = '#2e8b57';
  roundRect(ctx, LAYOUT.restartButton.x, LAYOUT.restartButton.y, LAYOUT.restartButton.w, LAYOUT.restartButton.h, 14);
  ctx.fill();
  text(ctx, '↻  PLAY AGAIN  [R]', VIEW_W / 2, 589, 22, '#ffffff', 'center', '900');
}

/** Draw the whole game for `garden` at time `now` (seconds). */
export function renderGame(ctx, garden, now) {
  drawBackground(ctx, garden, now);
  if (garden.screen === 'title') {
    for (let i = 0; i < garden.beds.length; i += 1) drawBed(ctx, garden, i, now);
    drawTopBar(ctx, garden);
    drawCalendar(ctx, garden);
    drawTitle(ctx, garden, now);
    return;
  }
  for (let i = 0; i < garden.beds.length; i += 1) drawBed(ctx, garden, i, now);
  drawTopBar(ctx, garden);
  drawCalendar(ctx, garden);
  drawBottomBar(ctx, garden, now);
  drawPopups(ctx, garden);
  drawToolCursor(ctx, garden);
  if (garden.screen === 'over') drawGameOver(ctx, garden);
}
