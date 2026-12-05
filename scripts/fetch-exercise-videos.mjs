#!/usr/bin/env node
/**
 * Downloads the looping exercise demo videos into assets/exercises/<id>.mp4
 * so the catalog works fully offline.
 *
 * Source: free-exercise-db-with-videos (MIT metadata, videos hosted on R2)
 * https://github.com/harshvishu/free-exercise-db-with-videos
 *
 * Usage: node scripts/fetch-exercise-videos.mjs [--force]
 */
import fs from 'node:fs';
import path from 'node:path';

const BASE = 'https://pub-585d42eb1aa64a67aedf483ec328d3fe.r2.dev/exercise-videos';
const OUT_DIR = path.resolve(import.meta.dirname, '../assets/exercises');
const force = process.argv.includes('--force');

// [exerciseId, '<male|female>/<slug>'] — exercises with bespoke local videos are not listed.
const VIDEOS = [
  ['bench-press', 'male/barbell-bench-press'],
  ['incline-bench-press', 'male/barbell-incline-bench-press'],
  ['incline-dumbbell-press', 'male/dumbbell-incline-bench-press'],
  ['push-up', 'male/push-ups'],
  ['chest-dips', 'male/chest-dips'],
  ['dumbbell-fly', 'male/dumbbell-fly'],
  ['cable-crossover', 'male/cable-standing-fly-crossover-fly'],
  ['seated-dumbbell-press', 'male/dumbbell-bench-seated-press'],
  ['lateral-raise', 'male/dumbbell-lateral-raise'],
  ['chin-up', 'male/reverse-grip-pull-up'],
  ['lat-pulldown', 'male/cable-bar-lateral-pulldown-wide-shoulder-grip'],
  ['dumbbell-row', 'male/dumbbell-bent-over-row'],
  ['seated-cable-row', 'male/cable-straight-back-seated-row-v-grip'],
  ['t-bar-row', 'male/lever-t-bar-row'],
  ['inverted-row', 'male/inverted-row-with-straps'],
  ['straight-arm-pulldown', 'male/cable-straight-arm-pulldown'],
  ['face-pull', 'male/cable-rear-delt-row-with-rope'],
  ['front-squat', 'male/barbell-front-chest-squat'],
  ['goblet-squat', 'male/dumbbell-goblet-squat'],
  ['lunge', 'male/dumbbell-lunge'],
  ['leg-press', 'male/sled-45-degree-leg-wide-press'],
  ['hack-squat', 'male/sled-hack-squat'],
  ['leg-extension', 'male/lever-leg-extension'],
  ['lying-leg-curl', 'male/lever-lying-leg-curl'],
  ['seated-leg-curl', 'male/lever-seated-leg-curl'],
  ['sumo-squat', 'male/dumbbell-bar-grip-sumo-squat'],
  ['jump-step-up', 'male/jump-step-up'],
  ['band-hip-abduction', 'male/band-hip-abduction'],
  ['glute-kickback', 'male/band-one-leg-kickback-bent-position'],
  ['single-leg-calf-raise', 'male/dumbbell-single-leg-calf-raise'],
  ['back-extension', 'male/45-degree-hyperextension'],
  ['bicep-curl', 'male/dumbbell-biceps-curl'],
  ['barbell-curl', 'male/barbell-curl'],
  ['ez-bar-curl', 'male/ez-barbell-biceps-curl'],
  ['hammer-curl', 'male/dumbbell-cross-body-hammer-curl'],
  ['incline-curl', 'male/dumbbell-incline-curl'],
  ['concentration-curl', 'male/dumbbell-concentration-curl'],
  ['preacher-curl', 'male/lever-preacher-curl'],
  ['cable-curl', 'male/cable-one-arm-curl'],
  ['triceps-pushdown', 'male/cable-pushdown-rope-attachment'],
  ['overhead-triceps-extension', 'male/cable-rope-high-pulley-overhead-triceps-extension'],
  ['skull-crusher', 'male/ez-barbell-lying-triceps-extension'],
  ['close-grip-bench-press', 'male/barbell-close-grip-bench-press'],
  ['dumbbell-kickback', 'male/dumbbell-kickback'],
  ['bench-dips', 'male/bench-dips'],
  ['wrist-curl', 'male/dumbbell-over-bench-wrist-curl'],
  ['plank', 'female/front-plank-female']
];

let ok = 0;
let failed = 0;
for (const [id, slug] of VIDEOS) {
  const dest = path.join(OUT_DIR, `${id}.mp4`);
  if (!force && fs.existsSync(dest)) {
    ok++;
    continue;
  }
  try {
    const res = await fetch(`${BASE}/${slug}.mp4`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const buf = Buffer.from(await res.arrayBuffer());
    fs.writeFileSync(dest, buf);
    console.log(`✓ ${id} (${(buf.length / 1024).toFixed(0)} KB)`);
    ok++;
  } catch (err) {
    console.error(`✗ ${id}: ${err.message}`);
    failed++;
  }
}
console.log(`${ok}/${VIDEOS.length} vídeos disponibles${failed ? `, ${failed} fallidos` : ''}`);
process.exitCode = failed ? 1 : 0;
