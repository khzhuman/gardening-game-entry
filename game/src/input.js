// Mouse + keyboard: posisi kursor dalam koordinat kanvas (kanvas diskalakan
// agar pas di jendela, jadi klik harus dipetakan balik), antrean klik, dan
// tombol angka 1-6 untuk memilih benih, Spasi untuk mengakhiri hari.
export const ACTION_NONE = 0;
export const ACTION_END_DAY = 1;
export const ACTION_SEED_1 = 2;
export const ACTION_SEED_2 = 4;
export const ACTION_SEED_3 = 8;
export const ACTION_SEED_4 = 16;
export const ACTION_SEED_5 = 32;
export const ACTION_SEED_6 = 64;

/** Pasang listener di kanvas; mengembalikan pengendali input. */
export function createInput(canvas) {
  let mouseX = -1;
  let mouseY = -1;
  let mouseInside = false;
  const clicks = [];
  let actions = ACTION_NONE;

  function toCanvas(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  }

  canvas.addEventListener('mousemove', (event) => {
    const point = toCanvas(event);
    mouseX = point.x;
    mouseY = point.y;
    mouseInside = true;
  });
  canvas.addEventListener('mouseleave', () => {
    mouseInside = false;
  });
  canvas.addEventListener('mousedown', (event) => {
    const point = toCanvas(event);
    clicks.push({ x: point.x, y: point.y, button: event.button });
  });
  window.addEventListener('keydown', (event) => {
    if (event.code === 'Space') {
      actions |= ACTION_END_DAY;
      event.preventDefault();
    } else if (event.key >= '1' && event.key <= '6') {
      actions |= [ACTION_SEED_1, ACTION_SEED_2, ACTION_SEED_3, ACTION_SEED_4, ACTION_SEED_5, ACTION_SEED_6][Number(event.key) - 1];
    }
  });

  return {
    get mouse() {
      return { x: mouseX, y: mouseY, inside: mouseInside };
    },
    /** Ambil dan kosongkan semua klik sejak frame lalu. */
    takeClicks() {
      return clicks.splice(0, clicks.length);
    },
    /** Ambil dan kosongkan semua aksi keyboard sejak frame lalu. */
    takeActions() {
      const taken = actions;
      actions = ACTION_NONE;
      return taken;
    },
  };
}
