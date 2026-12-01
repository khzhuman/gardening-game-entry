// Model kelembapan tanah: air yang disiram hari ini tetap membasahi tanah
// besok. Tiga tingkat: 0 kering, 1 lembap, 2 basah. Tanaman hanya tumbuh di
// malam hari kalau tanahnya lembap (tingkat 1 atau 2); tiap malam kelembapan
// turun satu tingkat.
export const MOISTURE_NAMES = ['Kering', 'Lembap', 'Basah'];
export const MOISTURE_COLORS = ['#c9a06a', '#a97e4f', '#6b4f2e'];

/** Siram satu bedeng sampai basah (tingkat 2). */
export function waterBed(bed) {
  bed.moisture = 2;
}

/** Semalam berlalu: kelembapan turun satu tingkat, tidak di bawah kering. */
export function dryOvernight(bed) {
  bed.moisture = Math.max(0, bed.moisture - 1);
}

/** Benar kalau tanah cukup basah untuk menumbuhkan tanaman semalam. */
export function canGrow(bed) {
  return bed.moisture >= 1;
}

/** Hujan menyiram semua bedeng sampai basah. */
export function rainOnBeds(beds) {
  for (const bed of beds) bed.moisture = 2;
}
