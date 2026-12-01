// Kalender musim KEBUN SENJA: 28 hari, 4 musim, 7 hari tiap musim.
// Tiap musim memberkati 2 tanaman (tumbuh 1 hari lebih cepat + bonus jual)
// dan mengutuk 1 tanaman (tumbuh 1 hari lebih lambat). Hujan lebih sering di
// Musim Hujan dan hampir tidak ada di Musim Kemarau.
import { DAYS_PER_SEASON } from './config.js';

export const SEASONS = [
  { id: 'semi', name: 'Musim Semi', blessed: ['kangkung', 'wortel'], cursed: ['labu'], rainChance: 0.15, sky: '#ffb26b', accent: '#ff8fa3' },
  { id: 'panas', name: 'Musim Panas', blessed: ['cabai', 'tomat'], cursed: ['kangkung'], rainChance: 0.1, sky: '#ff9e5e', accent: '#ffd43b' },
  { id: 'kemarau', name: 'Musim Kemarau', blessed: ['tomat', 'jagung'], cursed: ['wortel'], rainChance: 0.05, sky: '#f4845f', accent: '#e8590c' },
  { id: 'hujan', name: 'Musim Hujan', blessed: ['jagung', 'labu'], cursed: ['cabai'], rainChance: 0.4, sky: '#7d8fb3', accent: '#4dabf7' },
];

/** Musim yang berlaku di hari ke-`day` (1..28). */
export function seasonForDay(day) {
  const index = Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON));
  return SEASONS[index];
}

/** Nomor musim (1..4) untuk hari ke-`day`. */
export function seasonNumber(day) {
  return Math.min(4, Math.floor((day - 1) / DAYS_PER_SEASON) + 1);
}

/** Hari ke berapa di dalam musimnya (1..7). */
export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}
