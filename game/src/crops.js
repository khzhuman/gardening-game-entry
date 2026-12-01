// Data enam tanaman KEBUN SENJA dan cara menghitung tahap tumbuhnya.
// Tiap tanaman punya jadwal panen dan harga sendiri: yang cepat panen murah,
// yang lama panen mahal. Tahap tumbuh ada empat: kecambah, tumbuh, hampir
// panen, dan siap panen.
export const CROPS = [
  { id: 'kangkung', name: 'Kangkung', days: 1, seedPrice: 2, sellPrice: 5, leaf: '#3fae4a', fruit: '#7ed957', shape: 'leafy' },
  { id: 'wortel', name: 'Wortel', days: 2, seedPrice: 3, sellPrice: 9, leaf: '#4caf50', fruit: '#ff8c42', shape: 'root' },
  { id: 'cabai', name: 'Cabai', days: 3, seedPrice: 5, sellPrice: 16, leaf: '#2f9e44', fruit: '#e03131', shape: 'pepper' },
  { id: 'tomat', name: 'Tomat', days: 4, seedPrice: 7, sellPrice: 24, leaf: '#2b8a3e', fruit: '#fa5252', shape: 'round' },
  { id: 'jagung', name: 'Jagung', days: 5, seedPrice: 9, sellPrice: 34, leaf: '#74c69d', fruit: '#ffd43b', shape: 'tall' },
  { id: 'labu', name: 'Labu', days: 6, seedPrice: 12, sellPrice: 48, leaf: '#40916c', fruit: '#f08c00', shape: 'round' },
];

export const STAGE_NAMES = ['Kecambah', 'Tumbuh', 'Hampir panen', 'Siap panen'];

/** Tanaman dari id-nya, atau null kalau tidak ada. */
export function cropById(id) {
  return CROPS.find((crop) => crop.id === id) ?? null;
}

/** Berapa hari panen yang dibutuhkan tanaman ini di musim `season`
 *  (diberkati = 1 hari lebih cepat, dikutuk = 1 hari lebih lambat). */
export function daysNeeded(crop, season) {
  if (!season) return crop.days;
  if (season.blessed.includes(crop.id)) return Math.max(1, crop.days - 1);
  if (season.cursed.includes(crop.id)) return crop.days + 1;
  return crop.days;
}

/** Tahap tumbuh 0..3 dari kemajuan (progress) dan kebutuhan hari. */
export function growthStage(progress, need) {
  if (progress <= 0) return 0;
  if (progress >= need) return 3;
  if (progress / need < 0.5) return 1;
  return 2;
}

/** Benar kalau tanaman sudah bisa dipanen. */
export function isReady(progress, need) {
  return progress >= need;
}

/** Harga jual panen: tanaman yang diberkati musim memberi bonus 25%. */
export function sellValue(crop, season) {
  if (season && season.blessed.includes(crop.id)) return Math.round(crop.sellPrice * 1.25);
  return crop.sellPrice;
}
