// Adegan deterministik untuk screenshot: tiap mode mematok state permainan ke
// satu keadaan persis (RNG ber-seed), lalu game diam — jadi screenshot adalah
// render asli kode game, bukan mock-up. ?shot=cover|start|harvest|end (&seed=N).
import { CROPS } from './crops.js';
import { SCREEN_TITLE, SCREEN_PLAY, SCREEN_END } from './render.js';

/** Isi bedeng dengan tanaman di tahap tertentu: progress disetel langsung. */
function fillBed(bed, cropId, progress, moisture, pest) {
  bed.crop = CROPS.find((crop) => crop.id === cropId) ?? null;
  bed.progress = progress;
  bed.moisture = moisture;
  bed.pest = pest;
}

/** Set `state` ke adegan bernama dan kembalikan layar yang digambar. */
export function stageShot(name, state) {
  const beds = state.beds;
  for (const bed of beds) {
    bed.crop = null;
    bed.progress = 0;
    bed.moisture = 1;
    bed.pest = false;
  }
  state.floaters = [];
  state.particles = [];
  state.tool = 'water';
  state.selectedSeed = 'tomat';

  if (name === 'start') {
    state.day = 1;
    state.coins = 60;
    state.seedsOwned = { kangkung: 3, wortel: 2, cabai: 1, tomat: 0, jagung: 0, labu: 0 };
    state.harvestCounts = { kangkung: 0, wortel: 0, cabai: 0, tomat: 0, jagung: 0, labu: 0 };
    fillBed(beds[0], 'kangkung', 0, 1, false);
    fillBed(beds[1], 'wortel', 1, 2, false);
    state.message = 'Selamat datang di Kebun Senja! Beli benih, tanam, siram, dan panen.';
    state.lastNight = '';
    return { screen: SCREEN_TITLE, mouse: { x: 420, y: 300, inside: true } };
  }

  if (name === 'harvest') {
    state.day = 18;
    state.coins = 312;
    state.seedsOwned = { kangkung: 2, wortel: 4, cabai: 1, tomat: 3, jagung: 2, labu: 1 };
    state.harvestCounts = { kangkung: 6, wortel: 5, cabai: 4, tomat: 3, jagung: 2, labu: 1 };
    fillBed(beds[0], 'tomat', 4, 1, false);
    fillBed(beds[1], 'tomat', 4, 2, false);
    fillBed(beds[2], 'cabai', 3, 1, false);
    fillBed(beds[3], 'jagung', 4, 2, false);
    fillBed(beds[4], 'wortel', 2, 1, false);
    fillBed(beds[5], 'labu', 5, 1, false);
    fillBed(beds[6], 'kangkung', 1, 2, false);
    fillBed(beds[7], 'cabai', 3, 2, false);
    fillBed(beds[8], 'tomat', 3, 1, false);
    fillBed(beds[9], 'jagung', 5, 2, false);
    fillBed(beds[10], 'wortel', 1, 1, false);
    fillBed(beds[11], 'labu', 6, 2, false);
    state.tool = 'harvest';
    state.floaters = [
      { x: 640, y: 200, text: '+24 🪙', color: '#ffd43b', life: 1 },
      { x: 420, y: 380, text: '+16 🪙', color: '#ffd43b', life: 1 },
      { x: 880, y: 300, text: '+34 🪙', color: '#ffd43b', life: 1 },
    ];
    state.message = 'Panen! Tomat terjual 🪙24. Tanaman yang diberkati musim memberi bonus.';
    state.lastNight = 'Semalam: 5 tanaman tumbuh, hujan menyiram semua bedeng.';
    return { screen: SCREEN_PLAY, mouse: { x: 700, y: 260, inside: true } };
  }

  if (name === 'end') {
    state.day = 28;
    state.coins = 542;
    state.won = true;
    state.totalHarvested = 47;
    state.totalPlanted = 52;
    state.totalPestsChased = 6;
    state.seedsOwned = { kangkung: 1, wortel: 2, cabai: 0, tomat: 1, jagung: 1, labu: 0 };
    state.harvestCounts = { kangkung: 9, wortel: 8, cabai: 7, tomat: 9, jagung: 7, labu: 7 };
    const plan = [
      ['tomat', 4, 1], ['jagung', 5, 2], ['labu', 6, 1], ['cabai', 3, 2],
      ['wortel', 2, 1], ['kangkung', 1, 2], ['tomat', 3, 1], ['jagung', 4, 2],
      ['labu', 5, 1], ['cabai', 2, 2], ['wortel', 2, 1], ['kangkung', 1, 1],
    ];
    plan.forEach(([cropId, progress, moisture], index) => fillBed(beds[index], cropId, progress, moisture, false));
    state.message = 'PANEN RAYA! Target 500 koin tercapai di Hari 28.';
    state.lastNight = 'Semalam: musim berakhir dengan panen besar.';
    return { screen: SCREEN_END, mouse: { x: 640, y: 360, inside: false } };
  }

  // cover (default): Hari 24 Musim Hujan, taman terpadat.
  state.day = 24;
  state.coins = 12847;
  state.seedsOwned = { kangkung: 4, wortel: 3, cabai: 2, tomat: 5, jagung: 3, labu: 2 };
  state.harvestCounts = { kangkung: 8, wortel: 7, cabai: 5, tomat: 6, jagung: 4, labu: 3 };
  const coverPlan = [
    ['kangkung', 0, 2], ['wortel', 1, 1], ['cabai', 2, 2], ['tomat', 4, 1],
    ['jagung', 3, 2], ['labu', 6, 1], ['wortel', 2, 2], ['cabai', 3, 1],
    ['tomat', 2, 2], ['jagung', 5, 1], ['labu', 4, 2], ['kangkung', 1, 1],
  ];
  coverPlan.forEach(([cropId, progress, moisture], index) => fillBed(beds[index], cropId, progress, moisture, false));
  beds[5].pest = true;
  state.floaters = [{ x: 760, y: 200, text: '+48 🪙', color: '#ffd43b', life: 1 }];
  state.message = 'Musim Hujan memberkati Jagung + Labu. Siram pagi-pagi — tanah basah bertahan sampai besok.';
  state.lastNight = 'Semalam: hujan deras! Semua bedeng basah, 4 tanaman tumbuh.';
  return { screen: SCREEN_PLAY, mouse: { x: 750, y: 150, inside: true } };
}
