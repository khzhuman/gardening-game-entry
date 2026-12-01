// KEBUN SENJA — program penyerahan entry (Node 22, stdlib saja).
// Menyalin game/ dan screenshots/ dari sebelah berkas ini ke direktori output
// (env MAKEFUN_OUTPUT_DIR, kalau kosong /output) lalu menulis
// dossier.json di sana memakai buildDossier dari vendor/makefun-game.ts.
//
// PERINGATAN: jangan pernah hapus SELURUH direktori output. Grader berjalan
// sebagai uid 65534: /output sudah dibuatkan dan writable, tapi parent-nya
// read-only — menghapus /output = EPERM, exit 1, run_completes REJECTED.
// Program ini hanya mengosongkan ISI-nya: tiap anak diubah permission-nya
// jadi writable dulu, baru dihapus.
//
// Di luar container grader:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { chmodSync, closeSync, cpSync, existsSync, lstatSync, mkdirSync, openSync, readdirSync, readSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, DossierError, GAME_PATH_MAX_BYTES, INDEX_HTML_MAX_BYTES, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/** Buat semua yang ada di bawah `path` writable, supaya rmSync tidak gagal
 *  pada file/direktori read-only (mis. salinan repo yang di-chmod 0444/0555).
 *  Symlink tidak di-chmod (chmod mengikuti tautan dan bisa menyentuh target
 *  di luar output); tautannya sendiri dihapus rmSync tanpa mengikuti. */
function makeWritableTree(path) {
  const stat = lstatSync(path);
  if (stat.isSymbolicLink()) return;
  if (stat.isDirectory()) {
    for (const child of readdirSync(path)) makeWritableTree(join(path, child));
    chmodSync(path, 0o777);
  } else if (stat.isFile()) {
    chmodSync(path, 0o666);
  }
}

/** Kosongkan ISI direktori output saja — direktorinya sendiri tetap berdiri. */
function emptyOutputContents(dir) {
  mkdirSync(dir, { recursive: true });
  for (const child of readdirSync(dir)) {
    const childPath = join(dir, child);
    makeWritableTree(childPath);
    rmSync(childPath, { recursive: true, force: true });
  }
}

emptyOutputContents(out);
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
} else {
  mkdirSync(join(out, 'screenshots'), { recursive: true });
}

// Batas-batas scorer sendiri: hanya text_max_bytes yang membentuk byte dossier;
// sisanya menolak entry yang scorer juga akan menolak (lebih dari 4 screenshot
// atau satu di atas 256 KiB; game/ lebih dari 993 entri atau 48 MiB; path di
// bawah game/ lebih dari 1000 byte).
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(refusalReport(out, caps, err));
  process.exitCode = 1;
}

// ---- laporan penolakan dossier ----

/** Semua alasan buildDossier menolak `dir` di bawah `caps`, satu baris tiap
 *  alasan, sementara buildDossier sendiri berhenti di alasan pertama. Hanya
 *  membaca daftar direktori dan 8 byte pertama tiap screenshot. */
function dossierRefusals(dir, caps) {
  const found = [];
  const fmt = (value) => value.toLocaleString('en-US');
  const isDir = (path) => {
    try {
      return lstatSync(path).isDirectory();
    } catch {
      return false;
    }
  };

  const gameDir = join(dir, 'game');
  if (!isDir(gameDir)) {
    found.push('dossier: game/ hilang atau bukan direktori (direktori file statis, index.html di akarnya)');
  } else {
    let entries = 0;
    let totalBytes = 0;
    let indexBytes = -1;
    const stack = [''];
    const longPaths = [];
    while (stack.length > 0) {
      const rel = stack.pop();
      let listing;
      try {
        listing = readdirSync(rel === '' ? gameDir : join(gameDir, rel), { withFileTypes: true });
      } catch {
        found.push(`dossier: game/${rel === '' ? '' : `${rel}/`} tidak bisa dibaca`);
        continue;
      }
      for (const entry of listing) {
        const path = rel === '' ? entry.name : `${rel}/${entry.name}`;
        if (Buffer.byteLength(path) > caps.game_path_max_bytes) {
          longPaths.push(`dossier cap: game/${path} panjangnya ${fmt(Buffer.byteLength(path))} byte (maks ${fmt(caps.game_path_max_bytes)})`);
        }
        entries += 1;
        const full = join(gameDir, path);
        const stat = lstatSync(full);
        if (stat.isDirectory()) stack.push(path);
        else if (stat.isFile()) {
          totalBytes += stat.size;
          if (path === 'index.html') indexBytes = stat.size;
        } else {
          found.push(`dossier: game/${path} adalah symlink atau file khusus (game/ hanya file dan direktori biasa)`);
        }
      }
    }
    found.push(...longPaths.slice(0, 5));
    if (longPaths.length > 5) found.push(`dossier cap: ... dan ${fmt(longPaths.length - 5)} path lagi di bawah game/ melebihi ${fmt(caps.game_path_max_bytes)} byte`);
    if (entries > caps.game_max_files) found.push(`dossier cap: game/ berisi ${fmt(entries)} entri (maks ${fmt(caps.game_max_files)})`);
    if (totalBytes > caps.game_max_bytes) found.push(`dossier cap: file game/ total ${fmt(totalBytes)} byte (maks ${fmt(caps.game_max_bytes)})`);
    if (indexBytes === -1) found.push('dossier: game/index.html hilang (halaman yang dibuka browser, di akar game/)');
    else if (indexBytes > INDEX_HTML_MAX_BYTES) found.push(`dossier cap: game/index.html ${fmt(indexBytes)} byte (maks ${fmt(INDEX_HTML_MAX_BYTES)})`);
  }

  const shotsDir = join(dir, 'screenshots');
  const maxShots = Math.min(caps.screenshots.max, DOSSIER_MAX_IMAGES);
  const maxShotBytes = Math.min(caps.screenshots.max_bytes, DOSSIER_MAX_BYTES);
  if (!isDir(shotsDir)) {
    found.push('dossier: screenshots/ hilang atau bukan direktori (tempat screenshot, yang pertama menurut nama jadi cover)');
  } else {
    let shots;
    try {
      shots = readdirSync(shotsDir, { withFileTypes: true })
        .filter((entry) => entry.isFile() && !entry.name.startsWith('.'))
        .map((entry) => entry.name)
        .sort();
    } catch {
      found.push('dossier: screenshots/ tidak bisa dibaca');
      shots = [];
    }
    if (shots.length === 0) found.push('dossier: screenshots/ tidak berisi gambar (yang pertama menurut nama jadi cover)');
    if (shots.length > maxShots) found.push(`dossier cap: screenshots/ berisi ${fmt(shots.length)} file (maks ${fmt(maxShots)}): ${shots.join(', ')}`);
    const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of shots) {
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        found.push(`dossier: screenshots/${name}: nama hanya huruf, angka, dan . _ -, 1-128 karakter, tidak diawali . atau -`);
      }
      const path = join(shotsDir, name);
      const bytes = lstatSync(path).size;
      if (bytes > maxShotBytes) found.push(`dossier cap: screenshots/${name} ${fmt(bytes)} byte (maks ${fmt(maxShotBytes)})`);
      const head = Buffer.alloc(8);
      const fd = openSync(path, 'r');
      try {
        readSync(fd, head, 0, 8, 0);
      } finally {
        closeSync(fd);
      }
      const isPng = head.equals(pngMagic);
      const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
      if (!isPng && !isJpeg) found.push(`dossier: screenshots/${name} bukan PNG maupun JPEG (screenshots/ hanya berisi gambar)`);
    }
  }
  return found;
}

/** Yang dicetak main.ts ke stderr saat buildDossier menolak: semua alasan
 *  yang ditemukan, lalu kata-kata buildDossier sendiri. */
function refusalReport(dir, caps, err) {
  let found = [];
  try {
    found = dossierRefusals(dir, caps);
  } catch {
    // File yang hilang di tengah jalan: kata-kata buildDossier di bawah tetap
    // menyebut apa yang ditolaknya.
  }
  if (found.length === 0) return `main.ts: dossier.json tidak ditulis: ${err.message}`;
  return [
    `main.ts: dossier.json tidak ditulis: buildDossier menolak entry ini (${found.length} alasan):`,
    ...found.map((line) => `  ${line}`),
    `(buildDossier berhenti di yang pertama ditemuinya: ${err.message})`,
  ].join('\n');
}
