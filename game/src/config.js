// Angka dan tuning KEBUN SENJA: ukuran kanvas, ekonomi, dan batas hari.
// Satu-satunya tempat angka permainan tinggal; file lain membacanya dari sini.
export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 720;
export const TOTAL_DAYS = 28;
export const DAYS_PER_SEASON = 7;
export const START_COINS = 60;
export const TARGET_COINS = 500;
export const BED_COLS = 4;
export const BED_ROWS = 3;
export const BED_COUNT = BED_COLS * BED_ROWS;

// Tata letak layar (koordinat kanvas 1280x720).
export const HUD_HEIGHT = 58;
export const SHOP_X = 10;
export const SHOP_Y = 68;
export const SHOP_WIDTH = 196;
export const GARDEN_X = 216;
export const GARDEN_Y = 68;
export const GARDEN_WIDTH = 836;
export const GARDEN_HEIGHT = 560;
export const SIDE_X = 1062;
export const SIDE_Y = 68;
export const SIDE_WIDTH = 208;
export const FOOTER_Y = 640;

// Peluang hujan tiap malam per musim (0..1) dan peluang ulat muncul tiap malam.
export const PEST_NIGHT_CHANCE = 0.35;
export const BEST_KEY = 'kebun-senja-best-coins';
