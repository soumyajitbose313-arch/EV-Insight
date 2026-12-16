// Writes optimised JPEG copies of assets-originals/ into public/images/optimized/.
// The originals are only read, and subfolders such as assets-originals/unsuitable/
// are skipped. Run from frontend/: node scripts/optimize-images.mjs
import console from 'node:console';
import { mkdir, readdir, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath, URL } from 'node:url';

import sharp from 'sharp';

const SOURCE = fileURLToPath(new URL('../assets-originals/', import.meta.url));
const OUTPUT = fileURLToPath(new URL('../public/images/optimized/', import.meta.url));

const MAX_WIDTH = 2000;
const TARGET_BYTES = 400 * 1024;
// Quality starts at 78 and is lowered first; the width shrinks only if that is not enough.
const QUALITIES = [78, 74, 70, 66];
const WIDTHS = [MAX_WIDTH, 1800, 1600, 1400, 1200];

const INPUT_TYPES = new Set(['.jpg', '.jpeg', '.png', '.webp']);

// The names the site uses, where they differ from the original's own name.
const RENAMED = {
  'model 2 - tata punch ev.jpg': 'model-tata-punch.jpg',
  'model- suzuki.jpg': 'model-4-suzuki.jpg',
};
// Every picture also gets a "-small" copy, for phones and cards.
const SMALL_WIDTH = 960;

/** "model - hyundai.jpg" becomes "model-hyundai.jpg", which is safe in a URL. */
const outputName = (file) =>
  RENAMED[file] ??
  `${path
    .parse(file)
    .name.toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')}.jpg`;

async function encode(input, widths = WIDTHS) {
  let result;

  for (const width of widths) {
    for (const quality of QUALITIES) {
      const { data, info } = await sharp(input)
        .rotate() // apply the camera's orientation before the metadata is dropped
        .resize({ width, withoutEnlargement: true })
        .flatten({ background: '#ffffff' })
        .jpeg({ quality, mozjpeg: true })
        .toBuffer({ resolveWithObject: true });

      result = { data, info, quality };
      if (data.length <= TARGET_BYTES) return result;
    }
  }

  return result;
}

const kilobytes = (bytes) => Math.round(bytes / 1024);

const files = (await readdir(SOURCE, { withFileTypes: true }))
  .filter((entry) => entry.isFile() && INPUT_TYPES.has(path.extname(entry.name).toLowerCase()))
  .map((entry) => entry.name)
  .sort();

const names = files.map(outputName);
const clash = names.find((name, index) => names.indexOf(name) !== index);
if (clash) throw new Error(`Two source files would both be written as ${clash}`);

await mkdir(OUTPUT, { recursive: true });

const rows = [];
let totalBefore = 0;
let totalAfter = 0;

for (const [index, file] of files.entries()) {
  const input = path.join(SOURCE, file);
  const before = (await stat(input)).size;
  const source = await sharp(input).metadata();
  const { data, info, quality } = await encode(input);

  await writeFile(path.join(OUTPUT, names[index]), data);

  const small = await encode(input, [SMALL_WIDTH]);
  await writeFile(path.join(OUTPUT, names[index].replace('.jpg', '-small.jpg')), small.data);

  totalBefore += before;
  totalAfter += data.length;
  rows.push({
    source: file,
    output: names[index],
    'before px': `${source.width}x${source.height}`,
    'before KB': kilobytes(before),
    'after px': `${info.width}x${info.height}`,
    'after KB': kilobytes(data.length),
    quality,
    'small KB': kilobytes(small.data.length),
  });

  if (data.length > TARGET_BYTES) {
    console.warn(`${file}: still over ${kilobytes(TARGET_BYTES)} KB`);
    process.exitCode = 1;
  }
}

console.table(rows);
console.log(`Total: ${kilobytes(totalBefore)} KB before, ${kilobytes(totalAfter)} KB after`);
