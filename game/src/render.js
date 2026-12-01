// Semua gambar KEBUN SENJA di satu kanvas 2D: langit senja, 12 bedeng, tanaman
// di empat tahap tumbuh, toko benih, inventory panen, kalender musim, dan
// layar judul/akhir. Bedeng tetap jadi hero: panel-panel tipis di pinggir.
import { CANVAS_WIDTH, CANVAS_HEIGHT, HUD_HEIGHT, SHOP_X, SHOP_Y, SHOP_WIDTH, GARDEN_X, GARDEN_Y, GARDEN_WIDTH, GARDEN_HEIGHT, SIDE_X, SIDE_Y, SIDE_WIDTH, FOOTER_Y, BED_COLS, BED_ROWS, TARGET_COINS, TOTAL_DAYS } from './config.js';
import { CROPS, STAGE_NAMES, growthStage, daysNeeded, isReady } from './crops.js';
import { MOISTURE_NAMES, MOISTURE_COLORS } from './soil.js';
import { seasonForDay, dayInSeason, SEASONS } from './seasons.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_END = 'end';

const BED_GAP = 12;
export const BED_WIDTH = (GARDEN_WIDTH - (BED_COLS - 1) * BED_GAP) / BED_COLS;
export const BED_HEIGHT = (GARDEN_HEIGHT - (BED_ROWS - 1) * BED_GAP) / BED_ROWS;

/** Posisi dan ukuran bedeng ke-`index` (0..11). */
export function bedRect(index) {
  const col = index % BED_COLS;
  const row = Math.floor(index / BED_COLS);
  return {
    x: GARDEN_X + col * (BED_WIDTH + BED_GAP),
    y: GARDEN_Y + row * (BED_HEIGHT + BED_GAP),
    width: BED_WIDTH,
    height: BED_HEIGHT,
  };
}

/** Bedeng di bawah titik (x, y), atau -1. */
export function bedAt(x, y) {
  for (let index = 0; index < BED_COLS * BED_ROWS; index += 1) {
    const rect = bedRect(index);
    if (x >= rect.x && x < rect.x + rect.width && y >= rect.y && y < rect.y + rect.height) return index;
  }
  return -1;
}

/** Kotak tombol AKHIRI HARI di panel kanan (dipakai gambar + klik). */
export function endDayButtonRect() {
  const calY = SIDE_Y + 44 + CROPS.length * 26 + 12;
  const buttonY = calY + 16 + 4 * (18 + 2) + 18;
  return { x: SIDE_X + 10, y: buttonY, width: SIDE_WIDTH - 20, height: 44 };
}

/** Pecah `value` jadi baris-baris yang muat dalam `maxWidth` (font aktif). */
function wrapLines(ctx, value, maxWidth) {
  const words = value.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line === '' ? word : `${line} ${word}`;
    if (ctx.measureText(trial).width > maxWidth && line !== '') {
      lines.push(line);
      line = word;
    } else {
      line = trial;
    }
  }
  if (line !== '') lines.push(line);
  return lines;
}

function roundRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

function text(ctx, value, x, y, size, color, align = 'left', bold = false) {
  ctx.fillStyle = color;
  ctx.font = `${bold ? 'bold ' : ''}${size}px Verdana, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(value, x, y);
}

function drawSky(ctx, season) {
  const gradient = ctx.createLinearGradient(0, 0, 0, HUD_HEIGHT + 8);
  gradient.addColorStop(0, season.sky);
  gradient.addColorStop(1, '#ffd9a0');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, CANVAS_WIDTH, HUD_HEIGHT);
  // Matahari senja di pojok kanan atas.
  ctx.fillStyle = '#fff3b0';
  ctx.beginPath();
  ctx.arc(CANVAS_WIDTH - 52, 30, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 243, 176, 0.35)';
  ctx.beginPath();
  ctx.arc(CANVAS_WIDTH - 52, 30, 30, 0, Math.PI * 2);
  ctx.fill();
}

function drawHud(ctx, state) {
  const season = seasonForDay(state.day);
  drawSky(ctx, season);
  text(ctx, 'KEBUN SENJA', 18, 30, 26, '#5b2a1a', 'left', true);
  text(ctx, `Hari ${state.day}/${TOTAL_DAYS}  ·  ${season.name} (${dayInSeason(state.day)}/7)`, 300, 22, 17, '#5b2a1a', 'left', true);
  text(ctx, `Berkah: ${season.blessed.map((id) => CROPS.find((c) => c.id === id).name).join(' + ')}  ·  Kutuk: ${CROPS.find((c) => c.id === season.cursed[0]).name}`, 300, 44, 13, '#7a3b22');
  // Koin + target.
  text(ctx, `🪙 ${state.coins}`, 860, 24, 22, '#5b2a1a', 'left', true);
  text(ctx, `Target ${TARGET_COINS}`, 860, 46, 12, '#7a3b22');
  const progress = Math.min(1, state.coins / TARGET_COINS);
  ctx.fillStyle = 'rgba(91, 42, 26, 0.35)';
  roundRect(ctx, 980, 16, 220, 16, 8);
  ctx.fill();
  ctx.fillStyle = '#ffd43b';
  roundRect(ctx, 980, 16, 220 * progress, 16, 8);
  ctx.fill();
  text(ctx, `${Math.round(progress * 100)}%`, 1090, 24, 12, '#5b2a1a', 'center', true);
}

function drawShop(ctx, state) {
  const panelHeight = 560;
  ctx.fillStyle = '#fff8ec';
  roundRect(ctx, SHOP_X, SHOP_Y, SHOP_WIDTH, panelHeight, 10);
  ctx.fill();
  ctx.strokeStyle = '#d9a066';
  ctx.lineWidth = 2;
  roundRect(ctx, SHOP_X, SHOP_Y, SHOP_WIDTH, panelHeight, 10);
  ctx.stroke();
  text(ctx, 'TOKO BENIH', SHOP_X + 14, SHOP_Y + 20, 15, '#5b2a1a', 'left', true);
  text(ctx, 'klik untuk beli', SHOP_X + 14, SHOP_Y + 40, 11, '#9c6644');
  let y = SHOP_Y + 62;
  CROPS.forEach((crop, index) => {
    const owned = state.seedsOwned[crop.id] ?? 0;
    const selected = state.selectedSeed === crop.id;
    const rowY = y + index * 52;
    if (selected) {
      ctx.fillStyle = '#ffe8cc';
      roundRect(ctx, SHOP_X + 6, rowY - 4, SHOP_WIDTH - 12, 48, 8);
      ctx.fill();
    }
    // Ikon tanaman kecil.
    ctx.fillStyle = crop.leaf;
    ctx.beginPath();
    ctx.arc(SHOP_X + 24, rowY + 18, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(SHOP_X + 28, rowY + 22, 6, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, `${index + 1}. ${crop.name}`, SHOP_X + 42, rowY + 10, 14, '#3d2b1f', 'left', true);
    text(ctx, `${crop.days} hari · 🪙${crop.seedPrice} → 🪙${crop.sellPrice}`, SHOP_X + 42, rowY + 28, 11, '#7a5a3a');
    text(ctx, `x${owned}`, SHOP_X + SHOP_WIDTH - 14, rowY + 18, 15, '#5b2a1a', 'right', true);
  });
  // Tombol alat.
  const toolsY = SHOP_Y + 62 + CROPS.length * 52 + 8;
  text(ctx, 'ALAT', SHOP_X + 14, toolsY, 14, '#5b2a1a', 'left', true);
  const tools = [
    { id: 'seed', label: '🌱 Benih' },
    { id: 'water', label: '💧 Siram' },
    { id: 'harvest', label: '🧺 Panen' },
  ];
  tools.forEach((tool, index) => {
    const buttonY = toolsY + 16 + index * 40;
    const active = state.tool === tool.id;
    ctx.fillStyle = active ? '#e8590c' : '#f1e3cd';
    roundRect(ctx, SHOP_X + 10, buttonY, SHOP_WIDTH - 20, 32, 8);
    ctx.fill();
    text(ctx, tool.label, SHOP_X + SHOP_WIDTH / 2, buttonY + 16, 14, active ? '#fff' : '#5b2a1a', 'center', true);
  });
  text(ctx, 'Klik bedeng pakai', SHOP_X + 14, toolsY + 16 + 3 * 40 + 14, 11, '#9c6644');
  text(ctx, 'alat yang dipilih.', SHOP_X + 14, toolsY + 16 + 3 * 40 + 30, 11, '#9c6644');
}

/** Gambar satu tanaman sesuai bentuk dan tahapnya. */
function drawCrop(ctx, crop, stage, cx, groundY, scale, glow) {
  const size = 14 + stage * 12;
  ctx.save();
  ctx.translate(cx, groundY);
  ctx.scale(scale, scale);
  if (glow) {
    ctx.fillStyle = 'rgba(255, 212, 59, 0.45)';
    ctx.beginPath();
    ctx.arc(0, -size * 0.9, size + 16, 0, Math.PI * 2);
    ctx.fill();
  }
  // Batang.
  ctx.strokeStyle = '#2f9e44';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -size);
  ctx.stroke();
  if (stage === 0) {
    // Kecambah: dua daun kecil.
    ctx.fillStyle = crop.leaf;
    ctx.beginPath();
    ctx.ellipse(-8, -8, 9, 5, -0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(8, -8, 9, 5, 0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }
  // Daun.
  ctx.fillStyle = crop.leaf;
  for (const angle of [-0.9, -0.3, 0.3, 0.9]) {
    ctx.beginPath();
    ctx.ellipse(Math.sin(angle) * size * 0.55, -size * (0.55 + Math.abs(angle) * 0.1), size * 0.42, size * 0.2, angle, 0, Math.PI * 2);
    ctx.fill();
  }
  if (stage >= 2) {
    // Buah kecil.
    ctx.fillStyle = crop.fruit;
    for (const [fx, fy] of [[-size * 0.45, -size * 0.55], [size * 0.4, -size * 0.75], [0, -size * 0.4]]) {
      ctx.beginPath();
      ctx.arc(fx, fy, crop.shape === 'tall' ? 7 : 8, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (stage === 3) {
    // Buah besar saat siap panen.
    ctx.fillStyle = crop.fruit;
    for (const [fx, fy] of [[-size * 0.5, -size * 0.35], [size * 0.5, -size * 0.5], [0, -size * 0.85]]) {
      ctx.beginPath();
      ctx.arc(fx, fy, crop.shape === 'tall' ? 9 : 11, 0, Math.PI * 2);
      ctx.fill();
    }
    if (crop.shape === 'root') {
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.moveTo(-9, 0);
      ctx.lineTo(9, 0);
      ctx.lineTo(0, 16);
      ctx.closePath();
      ctx.fill();
    }
    if (crop.shape === 'tall') {
      ctx.fillStyle = crop.fruit;
      roundRect(ctx, -6, -size * 1.15, 12, size * 0.7, 6);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawCaterpillar(ctx, x, y) {
  ctx.fillStyle = '#69b34c';
  for (let i = 0; i < 4; i += 1) {
    ctx.beginPath();
    ctx.arc(x + i * 9, y - Math.sin(i * 1.2) * 3, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#2b2b2b';
  ctx.beginPath();
  ctx.arc(x + 28, y - 4, 1.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + 28, y + 2, 1.5, 0, Math.PI * 2);
  ctx.fill();
}

function drawWateringCan(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  // Badan gembor.
  ctx.fillStyle = '#4dabf7';
  roundRect(ctx, -16, -8, 30, 22, 6);
  ctx.fill();
  ctx.fillStyle = '#339af0';
  ctx.fillRect(-16, 6, 30, 6);
  // Moncong + tetes air.
  ctx.strokeStyle = '#339af0';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(14, 2);
  ctx.lineTo(30, 10);
  ctx.stroke();
  ctx.fillStyle = '#74c0fc';
  for (const [dx, dy] of [[30, 18], [36, 26], [26, 28]]) {
    ctx.beginPath();
    ctx.arc(dx, dy, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // Gagang.
  ctx.strokeStyle = '#1971c2';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(-18, 2, 8, Math.PI * 0.5, Math.PI * 1.5);
  ctx.stroke();
  ctx.restore();
}

function drawBed(ctx, state, index, time) {
  const bed = state.beds[index];
  const rect = bedRect(index);
  const season = seasonForDay(state.day);
  const hovered = state.hoverBed === index;
  // Tanah: warna ikut kelembapan.
  ctx.fillStyle = MOISTURE_COLORS[bed.moisture];
  roundRect(ctx, rect.x, rect.y, rect.width, rect.height, 12);
  ctx.fill();
  ctx.strokeStyle = hovered ? '#ffd43b' : '#8a5a33';
  ctx.lineWidth = hovered ? 4 : 2;
  roundRect(ctx, rect.x, rect.y, rect.width, rect.height, 12);
  ctx.stroke();
  // Garis-garis tanah.
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.12)';
  ctx.lineWidth = 2;
  for (let i = 1; i < 4; i += 1) {
    ctx.beginPath();
    ctx.moveTo(rect.x + 10, rect.y + (rect.height / 4) * i);
    ctx.lineTo(rect.x + rect.width - 10, rect.y + (rect.height / 4) * i);
    ctx.stroke();
  }
  const cx = rect.x + rect.width / 2;
  const groundY = rect.y + rect.height - 52;
  if (bed.crop) {
    const crop = bed.crop;
    const need = daysNeeded(crop, season);
    const stage = growthStage(bed.progress, need);
    const ready = isReady(bed.progress, need);
    const pulse = ready ? 0.5 + 0.5 * Math.sin(time / 280) : 0;
    if (ready) {
      ctx.strokeStyle = `rgba(255, 212, 59, ${0.5 + pulse * 0.5})`;
      ctx.lineWidth = 4;
      roundRect(ctx, rect.x + 4, rect.y + 4, rect.width - 8, rect.height - 8, 10);
      ctx.stroke();
    }
    drawCrop(ctx, crop, stage, cx, groundY, 1, ready);
    const blessed = season.blessed.includes(crop.id);
    const cursed = season.cursed.includes(crop.id);
    text(ctx, `${crop.name} · ${STAGE_NAMES[stage]}${blessed ? ' ✨' : ''}${cursed ? ' 🥀' : ''}`, cx, rect.y + 18, 13, '#fff8ec', 'center', true);
    text(ctx, `${bed.progress}/${need} hari`, cx, rect.y + rect.height - 22, 12, '#ffe8cc', 'center');
  } else {
    text(ctx, 'Bedeng kosong', cx, rect.y + 30, 13, 'rgba(255, 248, 236, 0.75)', 'center');
    text(ctx, 'klik: tanam benih', cx, groundY - 10, 12, 'rgba(255, 248, 236, 0.6)', 'center');
  }
  // Kelembapan.
  text(ctx, `💧 ${MOISTURE_NAMES[bed.moisture]}`, rect.x + 12, rect.y + rect.height - 22, 11, '#fff8ec', 'left');
  // Ulat.
  if (bed.pest) {
    drawCaterpillar(ctx, rect.x + 14, rect.y + 38);
    // Pil gelap di kanan atas supaya peringatan terbaca di atas glow panen.
    ctx.fillStyle = 'rgba(43, 20, 10, 0.88)';
    roundRect(ctx, rect.x + rect.width - 142, rect.y + 30, 134, 20, 10);
    ctx.fill();
    text(ctx, 'ULAT! klik untuk usir', rect.x + rect.width - 14, rect.y + 40, 11, '#ff8787', 'right', true);
  }
}

function drawSide(ctx, state) {
  const panelHeight = 560;
  ctx.fillStyle = '#fff8ec';
  roundRect(ctx, SIDE_X, SIDE_Y, SIDE_WIDTH, panelHeight, 10);
  ctx.fill();
  ctx.strokeStyle = '#d9a066';
  ctx.lineWidth = 2;
  roundRect(ctx, SIDE_X, SIDE_Y, SIDE_WIDTH, panelHeight, 10);
  ctx.stroke();
  // Inventory panen.
  text(ctx, '🧺 PANEN', SIDE_X + 14, SIDE_Y + 20, 15, '#5b2a1a', 'left', true);
  let y = SIDE_Y + 44;
  CROPS.forEach((crop, index) => {
    const count = state.harvestCounts[crop.id] ?? 0;
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(SIDE_X + 22, y + index * 26, 7, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, crop.name, SIDE_X + 36, y + index * 26, 13, '#3d2b1f');
    text(ctx, `x${count}`, SIDE_X + SIDE_WIDTH - 14, y + index * 26, 13, '#5b2a1a', 'right', true);
  });
  // Kalender musim.
  const calY = SIDE_Y + 44 + CROPS.length * 26 + 12;
  text(ctx, '📅 KALENDER MUSIM', SIDE_X + 14, calY, 14, '#5b2a1a', 'left', true);
  const cell = 18;
  const gap = 2;
  SEASONS.forEach((season, seasonIndex) => {
    const rowY = calY + 16 + seasonIndex * (cell + gap);
    text(ctx, season.name.replace('Musim ', ''), SIDE_X + 8, rowY + cell / 2, 9, '#7a5a3a');
    for (let d = 0; d < 7; d += 1) {
      const day = seasonIndex * 7 + d + 1;
      const cellX = SIDE_X + 54 + d * (cell + gap);
      const isToday = day === state.day;
      const isPast = day < state.day;
      ctx.fillStyle = isToday ? '#ffd43b' : isPast ? season.accent : '#f1e3cd';
      ctx.globalAlpha = isPast && !isToday ? 0.55 : 1;
      roundRect(ctx, cellX, rowY, cell, cell, 4);
      ctx.fill();
      ctx.globalAlpha = 1;
      text(ctx, String(day), cellX + cell / 2, rowY + cell / 2 + 1, 10, isToday ? '#5b2a1a' : '#3d2b1f', 'center', isToday);
    }
  });
  // Tombol akhiri hari.
  const button = endDayButtonRect();
  const buttonY = button.y;
  ctx.fillStyle = '#2b8a3e';
  roundRect(ctx, button.x, buttonY, button.width, button.height, 10);
  ctx.fill();
  text(ctx, '☀️ AKHIRI HARI', SIDE_X + SIDE_WIDTH / 2, buttonY + 22, 16, '#fff', 'center', true);
  text(ctx, '(Spasi)', SIDE_X + SIDE_WIDTH / 2, buttonY + 58, 11, '#9c6644', 'center');
  // Ringkasan malam terakhir (dibungkus dua baris supaya tidak terpotong).
  if (state.lastNight) {
    ctx.font = '11px Verdana, sans-serif';
    const lines = wrapLines(ctx, state.lastNight, SIDE_WIDTH - 20);
    lines.slice(0, 2).forEach((line, index) => {
      text(ctx, line, SIDE_X + 10, buttonY + 84 + index * 14, 11, '#5b2a1a', 'left');
    });
  }
}

function drawFloaters(ctx, state) {
  for (const floater of state.floaters) {
    ctx.globalAlpha = Math.max(0, Math.min(1, floater.life));
    text(ctx, floater.text, floater.x, floater.y, 18, floater.color, 'center', true);
  }
  ctx.globalAlpha = 1;
}

function drawParticles(ctx, state) {
  for (const drop of state.particles) {
    ctx.fillStyle = `rgba(116, 192, 252, ${Math.max(0, drop.life)})`;
    ctx.beginPath();
    ctx.arc(drop.x, drop.y, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawFooter(ctx, state) {
  text(ctx, state.message, 18, FOOTER_Y + 22, 14, '#5b2a1a');
  text(ctx, 'Klik bedeng: tanam / siram / panen · klik ulat untuk mengusir · 1-6 pilih benih · Spasi akhiri hari', 18, FOOTER_Y + 46, 12, '#9c6644');
  text(ctx, `Target: ${TARGET_COINS} koin di akhir Hari ${TOTAL_DAYS}`, CANVAS_WIDTH - 18, FOOTER_Y + 22, 13, '#7a3b22', 'right');
}

function drawTitleOverlay(ctx, state, best) {
  ctx.fillStyle = 'rgba(43, 20, 10, 0.55)';
  ctx.fillRect(0, HUD_HEIGHT, CANVAS_WIDTH, CANVAS_HEIGHT - HUD_HEIGHT);
  text(ctx, 'KEBUN SENJA', CANVAS_WIDTH / 2, 250, 64, '#ffd43b', 'center', true);
  text(ctx, 'Tanam di senja, panen sebelum musim berakhir.', CANVAS_WIDTH / 2, 310, 20, '#fff8ec', 'center');
  text(ctx, 'Air yang kau siram hari ini tetap membasahi tanah besok —', CANVAS_WIDTH / 2, 344, 16, '#ffe8cc', 'center');
  text(ctx, 'siram lebih awal, tanam sesuai musim, dan kejar 500 koin dalam 28 hari.', CANVAS_WIDTH / 2, 368, 16, '#ffe8cc', 'center');
  text(ctx, 'Klik atau tekan Spasi untuk mulai berkebun', CANVAS_WIDTH / 2, 430, 18, '#fff', 'center', true);
  if (best > 0) text(ctx, `Koin terbaikmu: ${best}`, CANVAS_WIDTH / 2, 466, 15, '#ffd43b', 'center');
}

function drawEndOverlay(ctx, state) {
  ctx.fillStyle = 'rgba(43, 20, 10, 0.6)';
  ctx.fillRect(0, HUD_HEIGHT, CANVAS_WIDTH, CANVAS_HEIGHT - HUD_HEIGHT);
  const won = state.won;
  text(ctx, won ? '🌻 PANEN RAYA! 🌻' : '🍂 MUSIM BERAKHIR', CANVAS_WIDTH / 2, 230, 52, won ? '#ffd43b' : '#ffb4a2', 'center', true);
  text(ctx, won ? `Kau mencapai ${state.coins} koin — target ${TARGET_COINS} terlampaui!` : `Kau mengumpulkan ${state.coins} koin dari target ${TARGET_COINS}.`, CANVAS_WIDTH / 2, 292, 20, '#fff8ec', 'center');
  text(ctx, `Panen: ${state.totalHarvested} tanaman · Benih ditanam: ${state.totalPlanted} · Ulat diusir: ${state.totalPestsChased}`, CANVAS_WIDTH / 2, 330, 16, '#ffe8cc', 'center');
  text(ctx, `Hari terakhir: ${state.day} · ${seasonForDay(state.day).name}`, CANVAS_WIDTH / 2, 358, 16, '#ffe8cc', 'center');
  text(ctx, 'Klik atau tekan Spasi untuk berkebun lagi', CANVAS_WIDTH / 2, 420, 18, '#fff', 'center', true);
}

/** Buat renderer untuk kanvas; draw(state, screen, best, time). */
export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  return {
    draw(state, screen, best, time) {
      ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      // Rumput latar taman.
      ctx.fillStyle = '#8fce6e';
      ctx.fillRect(0, HUD_HEIGHT, CANVAS_WIDTH, CANVAS_HEIGHT - HUD_HEIGHT);
      ctx.fillStyle = '#7cbf5f';
      for (let i = 0; i < 40; i += 1) {
        const gx = ((i * 137) % CANVAS_WIDTH) + 10;
        const gy = HUD_HEIGHT + 20 + ((i * 89) % (CANVAS_HEIGHT - HUD_HEIGHT - 40));
        ctx.beginPath();
        ctx.arc(gx, gy, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      drawHud(ctx, state);
      drawShop(ctx, state);
      for (let index = 0; index < BED_COLS * BED_ROWS; index += 1) drawBed(ctx, state, index, time);
      drawSide(ctx, state);
      drawParticles(ctx, state);
      drawFloaters(ctx, state);
      drawFooter(ctx, state);
      // Kursor gembor saat alat siram aktif.
      if (screen === SCREEN_PLAY && state.tool === 'water' && state.mouse.inside) {
        drawWateringCan(ctx, state.mouse.x, state.mouse.y - 6);
      }
      if (screen === SCREEN_TITLE) drawTitleOverlay(ctx, state, best);
      if (screen === SCREEN_END) drawEndOverlay(ctx, state);
    },
  };
}
