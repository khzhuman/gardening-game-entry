// Boot dan loop utama KEBUN SENJA: layar judul → bermain → akhir. Klik bedeng
// memakai alat yang dipilih (tanam/siram/panen), klik ulat mengusirnya, Spasi
// atau tombol AKHIRI HARI menutup hari: tanaman tumbuh semalam kalau tanahnya
// lembap, kelembapan turun, ulat makan, hujan mungkin turun, lalu hari baru.
//
// ?seed=N menetapkan pola acak. ?shot=cover|start|harvest|end (dengan &seed=N)
// mematok satu adegan, menggambarnya dua kali, lalu menyetel
// window.__shotReady untuk screenshot.
import { BEST_KEY, START_COINS, TARGET_COINS, TOTAL_DAYS, BED_COUNT } from './config.js';
import { CROPS, cropById, daysNeeded, isReady, sellValue } from './crops.js';
import { waterBed, dryOvernight, canGrow, rainOnBeds } from './soil.js';
import { seasonForDay } from './seasons.js';
import { maybeSpawnPest, pestEatsOvernight, chasePestAway } from './pests.js';
import { playPlantSound, playWaterSound, playHarvestSound, playDayEndSound } from './audio.js';
import { createInput, ACTION_END_DAY, ACTION_SEED_1, ACTION_SEED_2, ACTION_SEED_3, ACTION_SEED_4, ACTION_SEED_5, ACTION_SEED_6 } from './input.js';
import { createRenderer, bedRect, bedAt, endDayButtonRect, SCREEN_TITLE, SCREEN_PLAY, SCREEN_END } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

/** RNG kecil ber-seed (mulberry32) supaya adegan screenshot deterministik. */
function createSeededRandom(seedValue) {
  let value = seedValue >>> 0;
  return () => {
    value = (value + 0x6d2b79f5) >>> 0;
    let t = value;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const random = createSeededRandom(seed);
const renderer = createRenderer(canvas);

function freshBeds() {
  return Array.from({ length: BED_COUNT }, () => ({ crop: null, progress: 0, moisture: 0, pest: false }));
}

function freshState() {
  return {
    day: 1,
    coins: START_COINS,
    seedsOwned: { kangkung: 2, wortel: 1, cabai: 0, tomat: 0, jagung: 0, labu: 0 },
    harvestCounts: { kangkung: 0, wortel: 0, cabai: 0, tomat: 0, jagung: 0, labu: 0 },
    beds: freshBeds(),
    tool: 'seed',
    selectedSeed: 'kangkung',
    mouse: { x: -1, y: -1, inside: false },
    hoverBed: -1,
    floaters: [],
    particles: [],
    message: 'Selamat datang di Kebun Senja! Beli benih di toko, lalu klik bedeng untuk menanam.',
    lastNight: '',
    won: false,
    totalPlanted: 0,
    totalHarvested: 0,
    totalPestsChased: 0,
  };
}

const state = freshState();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Penyimpanan mati (jendela privat): skor terbaik hanya bertahan kunjungan ini.
  }
}

function addFloater(x, y, text, color) {
  state.floaters.push({ x, y, text, color, life: 1 });
}

function sprayWater(x, y) {
  for (let i = 0; i < 10; i += 1) {
    state.particles.push({ x: x - 12 + random() * 24, y: y - 8 + random() * 10, life: 1 });
  }
}

function buySeed(crop) {
  if (state.coins < crop.seedPrice) {
    state.message = `Koin tidak cukup untuk benih ${crop.name} (butuh 🪙${crop.seedPrice}).`;
    return;
  }
  state.coins -= crop.seedPrice;
  state.seedsOwned[crop.id] += 1;
  state.selectedSeed = crop.id;
  state.tool = 'seed';
  state.message = `Beli benih ${crop.name} 🪙${crop.seedPrice}. Klik bedeng kosong untuk menanam.`;
}

function plantOnBed(index) {
  const bed = state.beds[index];
  if (bed.crop) {
    state.message = 'Bedeng ini sudah ada tanamannya.';
    return;
  }
  const crop = cropById(state.selectedSeed);
  if (!crop) return;
  if ((state.seedsOwned[crop.id] ?? 0) <= 0) {
    state.message = `Tidak ada benih ${crop.name}. Beli dulu di toko benih (klik barisnya).`;
    return;
  }
  state.seedsOwned[crop.id] -= 1;
  bed.crop = crop;
  bed.progress = 0;
  bed.moisture = Math.max(bed.moisture, 0);
  state.totalPlanted += 1;
  playPlantSound();
  const rect = bedRect(index);
  addFloater(rect.x + rect.width / 2, rect.y + 30, `🌱 ${crop.name}`, '#b2f2bb');
  state.message = `${crop.name} ditanam. Siram supaya tumbuh semalam!`;
}

function waterOnBed(index) {
  const bed = state.beds[index];
  waterBed(bed);
  playWaterSound();
  const rect = bedRect(index);
  sprayWater(rect.x + rect.width / 2, rect.y + rect.height / 2);
  state.message = bed.crop
    ? `Bedeng disiram sampai basah. ${bed.crop.name} akan tumbuh semalam.`
    : 'Bedeng disiram sampai basah. Tanah basah bertahan sampai besok.';
}

function harvestOnBed(index) {
  const bed = state.beds[index];
  if (!bed.crop) {
    state.message = 'Tidak ada tanaman untuk dipanen di bedeng ini.';
    return;
  }
  const season = seasonForDay(state.day);
  const need = daysNeeded(bed.crop, season);
  if (!isReady(bed.progress, need)) {
    state.message = `${bed.crop.name} belum siap panen (${bed.progress}/${need} hari). Siram dan tunggu semalam.`;
    return;
  }
  const value = sellValue(bed.crop, season);
  const cropName = bed.crop.name;
  state.coins += value;
  state.harvestCounts[bed.crop.id] += 1;
  state.totalHarvested += 1;
  bed.crop = null;
  bed.progress = 0;
  playHarvestSound();
  const rect = bedRect(index);
  addFloater(rect.x + rect.width / 2, rect.y + 40, `+${value} 🪙`, '#ffd43b');
  state.message = `Panen! ${cropName} terjual 🪙${value}.`;
}

/** Tutup hari: pertumbuhan semalam, kelembapan turun, ulat makan, hujan, hari baru.
 *  Mengembalikan benar kalau hari ke-28 sudah lewat dan permainan selesai. */
function endDay() {
  const season = seasonForDay(state.day);
  let grown = 0;
  let rained = false;
  for (const bed of state.beds) {
    if (bed.crop && canGrow(bed)) {
      const need = daysNeeded(bed.crop, season);
      const bonus = season.blessed.includes(bed.crop.id) ? 1 : 0;
      bed.progress = Math.min(need, bed.progress + 1 + bonus);
      grown += 1;
    }
    dryOvernight(bed);
    pestEatsOvernight(bed);
  }
  if (random() < season.rainChance) {
    rainOnBeds(state.beds);
    rained = true;
  }
  const pestBed = maybeSpawnPest(state.beds, random);
  playDayEndSound();
  if (state.day >= TOTAL_DAYS) {
    state.won = state.coins >= TARGET_COINS;
    state.day = TOTAL_DAYS;
    state.lastNight = `Semalam: ${grown} tanaman tumbuh${rained ? ', hujan menyiram semua bedeng' : ''}.`;
    finishGame();
    return true;
  }
  state.day += 1;
  const nextSeason = seasonForDay(state.day);
  state.lastNight = `Semalam: ${grown} tanaman tumbuh${rained ? ', hujan menyiram semua bedeng' : ''}${pestBed ? ', ulat muncul di bedeng!' : ''}.`;
  state.message = nextSeason.id !== season.id
    ? `Hari ${state.day} — ${nextSeason.name} tiba! Berkah: ${nextSeason.blessed.map((id) => cropById(id).name).join(' + ')}.`
    : `Hari ${state.day} dimulai. ${state.lastNight}`;
  return false;
}

function finishGame() {
  if (state.coins > best) {
    best = state.coins;
    saveBest(best);
  }
  announce(state.won ? `Panen raya! ${state.coins} koin.` : `Musim berakhir. ${state.coins} koin.`);
}

function announce(message) {
  status.textContent = message;
}

function runShot(name) {
  const scene = stageShot(name, state);
  state.mouse = scene.mouse;
  state.hoverBed = -1;
  let painted = 0;
  function paint() {
    renderer.draw(state, scene.screen, best, performance.now());
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screenLocal = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();

  function startGame() {
    Object.assign(state, freshState());
    screenLocal = SCREEN_PLAY;
    announce('Bermain. Tanam, siram, panen, dan kejar 500 koin dalam 28 hari.');
  }

  function shopRowAt(x, y) {
    // Baris toko benih: x di panel toko, y di rentang baris benih.
    if (x < 10 || x > 10 + 196) return -1;
    const top = 68 + 62;
    if (y < top || y >= top + CROPS.length * 52) return -1;
    return Math.floor((y - top) / 52);
  }

  function toolButtonAt(x, y) {
    if (x < 20 || x > 196) return null;
    const toolsY = 68 + 62 + CROPS.length * 52 + 8 + 16;
    const tools = ['seed', 'water', 'harvest'];
    for (let i = 0; i < tools.length; i += 1) {
      const buttonY = toolsY + i * 40;
      if (y >= buttonY && y < buttonY + 32) return tools[i];
    }
    return null;
  }

  function endDayButtonAt(x, y) {
    // Tombol AKHIRI HARI di panel kanan (kotaknya dihitung render.js).
    const button = endDayButtonRect();
    return x >= button.x && x <= button.x + button.width && y >= button.y && y < button.y + button.height;
  }

  function handleClick(click) {
    if (screenLocal === SCREEN_TITLE) {
      startGame();
      return;
    }
    if (screenLocal === SCREEN_END) {
      startGame();
      return;
    }
    // Panel toko: beli benih.
    const row = shopRowAt(click.x, click.y);
    if (row >= 0) {
      buySeed(CROPS[row]);
      return;
    }
    const tool = toolButtonAt(click.x, click.y);
    if (tool) {
      state.tool = tool;
      state.message = tool === 'seed' ? 'Alat: Benih. Klik bedeng kosong untuk menanam.' : tool === 'water' ? 'Alat: Siram. Klik bedeng untuk menyiram.' : 'Alat: Panen. Klik tanaman yang siap panen.';
      return;
    }
    if (endDayButtonAt(click.x, click.y)) {
      if (endDay()) screenLocal = SCREEN_END;
      return;
    }
    const bedIndex = bedAt(click.x, click.y);
    if (bedIndex >= 0) {
      const bed = state.beds[bedIndex];
      if (bed.pest) {
        chasePestAway(bed);
        state.totalPestsChased += 1;
        state.message = 'Ulat diusir! Tanaman aman untuk malam ini.';
        return;
      }
      if (state.tool === 'seed') plantOnBed(bedIndex);
      else if (state.tool === 'water') waterOnBed(bedIndex);
      else harvestOnBed(bedIndex);
    }
  }

  function handleActions() {
    const actions = input.takeActions();
    const seedActions = [ACTION_SEED_1, ACTION_SEED_2, ACTION_SEED_3, ACTION_SEED_4, ACTION_SEED_5, ACTION_SEED_6];
    for (let i = 0; i < seedActions.length; i += 1) {
      if (actions & seedActions[i]) {
        state.selectedSeed = CROPS[i].id;
        state.tool = 'seed';
        state.message = `Benih dipilih: ${CROPS[i].name}. Klik bedeng kosong untuk menanam.`;
      }
    }
    if (actions & ACTION_END_DAY) {
      if (screenLocal === SCREEN_TITLE || screenLocal === SCREEN_END) startGame();
      else if (endDay()) screenLocal = SCREEN_END;
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const delta = Math.min((now - last) / 1000, 0.25);
    last = now;
    accumulator += delta;
    // Efek mengambang dan partikel menua tiap frame.
    for (const floater of state.floaters) {
      floater.y -= 24 * delta;
      floater.life -= delta * 0.8;
    }
    state.floaters = state.floaters.filter((floater) => floater.life > 0);
    for (const drop of state.particles) {
      drop.y += 120 * delta;
      drop.life -= delta * 2.5;
    }
    state.particles = state.particles.filter((drop) => drop.life > 0);
    state.mouse = input.mouse;
    state.hoverBed = bedAt(state.mouse.x, state.mouse.y);
    for (const click of input.takeClicks()) handleClick(click);
    handleActions();
    renderer.draw(state, screenLocal, best, now);
  }

  // `screen` dipakai endDay/finishGame lewat closure modul; jaga sinkron di sini.
  announce('Kebun Senja. Klik atau tekan Spasi untuk mulai.');
  requestAnimationFrame(frame);
}

// Skor terbaik, dibaca sekali saat boot.
let best = readBest();

if (shot) runShot(shot);
else runGame();
