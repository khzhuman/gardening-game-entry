// Hama ulat: muncul acak di bedeng yang ada tanamannya, lalu memakan satu
// tahap tumbuh (satu poin kemajuan) setiap malam sampai pemain mengkliknya
// untuk mengusir. Bedeng yang sudah kosong atau tanamannya sudah habis
// dimakan tidak menarik ulat lagi.
import { PEST_NIGHT_CHANCE } from './config.js';

/** Coba munculkan satu ulat malam ini; mengembalikan bedeng yang kena, atau null. */
export function maybeSpawnPest(beds, random) {
  if (random() >= PEST_NIGHT_CHANCE) return null;
  const candidates = beds.filter((bed) => bed.crop && !bed.pest && bed.progress > 0);
  if (candidates.length === 0) return null;
  const bed = candidates[Math.floor(random() * candidates.length)];
  bed.pest = true;
  return bed;
}

/** Ulat beraksi semalam: memakan satu poin kemajuan dari tanaman bedengnya. */
export function pestEatsOvernight(bed) {
  if (!bed.pest || !bed.crop) return;
  bed.progress = Math.max(0, bed.progress - 1);
}

/** Usir ulat dari satu bedeng (klik pemain). Mengembalikan benar kalau ada ulat. */
export function chasePestAway(bed) {
  if (!bed.pest) return false;
  bed.pest = false;
  return true;
}
