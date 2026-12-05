import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculatePaceSecondsPerKm,
  formatPace,
  parseDurationToSeconds,
  formatDuration,
  parseGpx
} from '../src/lib/running.js';
import {
  calculateSessionVolumeKg,
  getWeeklySeries,
  computePersonalRecords,
  getWeekStartISO
} from '../src/lib/analytics.js';
import {
  createDefaultState,
  exportStateToJson,
  importStateFromJson
} from '../src/lib/storage.js';

test('running pace & duration helpers calculate accurately', () => {
  assert.equal(calculatePaceSecondsPerKm(10, 3000), 300);
  assert.equal(formatPace(300), '5:00 /km');
  assert.equal(formatPace(285), '4:45 /km');
  assert.equal(calculatePaceSecondsPerKm(0, 100), null);
  assert.equal(parseDurationToSeconds('45:30'), 2730);
  assert.equal(parseDurationToSeconds('1:30:00'), 5400);
  assert.equal(formatDuration(2730), '45:30');
  assert.equal(formatDuration(5405), '1:30:05');
});

test('GPX parser extracts distance, duration, elevation gain, and pace', () => {
  const sampleGpx = `<?xml version="1.0" encoding="UTF-8"?>
  <gpx version="1.1">
    <trk>
      <name>Rodaje Parque Retiro</name>
      <trkseg>
        <trkpt lat="40.415300" lon="-3.684400"><ele>650</ele><time>2026-12-01T08:00:00Z</time></trkpt>
        <trkpt lat="40.424300" lon="-3.684400"><ele>662</ele><time>2026-12-01T08:05:00Z</time></trkpt>
        <trkpt lat="40.433300" lon="-3.684400"><ele>670</ele><time>2026-12-01T08:10:00Z</time></trkpt>
      </trkseg>
    </trk>
  </gpx>`;

  const parsed = parseGpx(sampleGpx);
  assert.equal(parsed.name, 'Rodaje Parque Retiro');
  assert.equal(parsed.date, '2026-12-01');
  assert.equal(parsed.durationSec, 600);
  assert.equal(parsed.elevationGainM, 20);
  assert.ok(parsed.distanceKm > 1.9 && parsed.distanceKm < 2.1, `expected ~2km, got ${parsed.distanceKm}`);
  assert.ok(parsed.paceSecPerKm > 280 && parsed.paceSecPerKm < 320);
});

test('GPX parser throws on invalid input', () => {
  assert.throws(() => parseGpx('<gpx></gpx>'), /puntos GPS/);
});

test('analytics calculates strength tonnage, weekly series, and PRs', () => {
  const session = {
    id: 's1',
    date: '2026-12-04',
    exercises: [
      {
        exerciseId: 'squat',
        name: 'Sentadilla con barra',
        sets: [
          { weightKg: 80, reps: 5, done: true },
          { weightKg: 85, reps: 5, done: true },
          { weightKg: 90, reps: 5, done: false }
        ]
      }
    ]
  };
  assert.equal(calculateSessionVolumeKg(session), 825);

  const runs = [
    { id: 'r1', date: '2026-12-02', distanceKm: 8, durationSec: 2400, type: 'rodaje' },
    { id: 'r2', date: '2026-12-05', distanceKm: 12.5, durationSec: 3600, type: 'tirada' }
  ];

  assert.equal(getWeekStartISO('2026-12-05'), '2026-11-30');
  const series = getWeeklySeries(runs, [session], '2026-12-05', 4);
  assert.equal(series.length, 4);
  const latest = series[series.length - 1];
  assert.equal(latest.runKm, 20.5);
  assert.equal(latest.strengthKg, 825);
  assert.equal(latest.sessions, 3);

  const prs = computePersonalRecords(runs, [session]);
  assert.equal(prs.longestRun.distanceKm, 12.5);
  assert.equal(prs.fastestRun.paceSecPerKm, 288);
  assert.equal(prs.strengthPRs[0].weightKg, 85);
});

test('JSON backup export and import round-trips without data loss', () => {
  const state = createDefaultState();
  state.theme = 'light';
  state.runs.push({ id: 'r1', date: '2026-12-05', distanceKm: 5, durationSec: 1500, type: 'rodaje' });

  const exported = exportStateToJson(state);
  const restored = importStateFromJson(exported);

  assert.equal(restored.theme, 'light');
  assert.equal(restored.runs.length, 1);
  assert.equal(restored.runs[0].distanceKm, 5);
  assert.equal(restored.routines.length, state.routines.length);
  assert.throws(() => importStateFromJson('{bad json'), /JSON mal formado/);
});

test('YouTube embed parser extracts video IDs from watch, youtu.be, and shorts URLs', async () => {
  const { extractYoutubeEmbedUrl, renderExerciseDemo, getExerciseById, EXERCISES } = await import(
    '../src/modules/exercises.js'
  );
  assert.equal(
    extractYoutubeEmbedUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ'),
    'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ'
  );
  assert.equal(
    extractYoutubeEmbedUrl('https://youtu.be/dQw4w9WgXcQ?t=10'),
    'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ'
  );
  assert.equal(
    extractYoutubeEmbedUrl('https://www.youtube.com/shorts/dQw4w9WgXcQ'),
    'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ'
  );
  assert.equal(extractYoutubeEmbedUrl('https://www.youtube.com/results?search_query=squat'), null);

  for (const ex of EXERCISES) {
    assert.ok(
      ex.videoUrl === null || (ex.videoUrl && ex.videoUrl.endsWith('.mp4')),
      `videoUrl must be a local mp4 or null (photo loop) for ${ex.id}`
    );
  }

  const sq = getExerciseById('squat');
  const html = renderExerciseDemo(sq, '', 'loop');
  assert.ok(html.includes('<video'));
  assert.ok(html.includes('data-lazy-play'));
  assert.ok(html.includes('preload="none"'));
  assert.ok(html.includes('loop'));
  assert.ok(html.includes('muted'));
  assert.ok(html.includes('playsinline'));
  assert.ok(html.includes('./assets/exercises/squat.mp4'));
  assert.ok(html.includes('./assets/exercises/squat-0.jpg'));

  const slowHtml = renderExerciseDemo(sq, '', 'slow');
  assert.ok(slowHtml.includes('data-playback-rate="0.5"'));

  // Exercises without a video render the animated start/end photo loop instead.
  const noVideo = EXERCISES.find((e) => !e.videoUrl);
  if (noVideo) {
    const photoHtml = renderExerciseDemo(noVideo, '', 'loop');
    assert.ok(!photoHtml.includes('<video'));
    assert.ok(photoHtml.includes(`./assets/exercises/${noVideo.id}-1.jpg`));
  }
});

test('exercise catalog offers the requested choice per muscle group with local media', async () => {
  const fs = await import('node:fs');
  const { EXERCISES, EXERCISE_CATEGORIES, matchesExerciseCategory } = await import(
    '../src/modules/exercises.js'
  );
  const count = (cat) => EXERCISES.filter((e) => e.category === cat).length;
  assert.equal(count('Empuje'), 10);
  assert.equal(count('Tracción'), 10);
  assert.equal(count('Piernas y glúteo'), 20);
  assert.equal(count('Brazos'), 15);
  assert.ok(count('Core') >= 2);

  const ids = EXERCISES.map((e) => e.id);
  assert.equal(new Set(ids).size, ids.length, 'exercise ids must be unique');

  for (const ex of EXERCISES) {
    assert.ok(EXERCISE_CATEGORIES.includes(ex.category), `unknown category for ${ex.id}`);
    assert.ok(ex.cues.length >= 3, `needs technique cues: ${ex.id}`);
    for (const n of [0, 1]) {
      const img = new URL(`../assets/exercises/${ex.id}-${n}.jpg`, import.meta.url);
      assert.ok(fs.existsSync(img), `missing photo ${ex.id}-${n}.jpg`);
    }
  }

  const runners = EXERCISES.filter((e) => matchesExerciseCategory(e, 'Corredores'));
  assert.ok(runners.length >= 8);
  assert.ok(runners.every((e) => e.runner));
  assert.equal(EXERCISES.filter((e) => matchesExerciseCategory(e, 'Todos')).length, EXERCISES.length);
});

test('coach knows every catalog exercise and builds valid sessions for every focus', async () => {
  const { EXERCISES, getExerciseById } = await import('../src/modules/exercises.js');
  const { COACH_EX_META, COACH_FOCUS_OPTIONS, generateCoachSession } = await import(
    '../src/lib/coach.js'
  );
  const { createDefaultState } = await import('../src/lib/storage.js');

  for (const ex of EXERCISES) {
    const meta = COACH_EX_META[ex.id];
    assert.ok(meta, `missing coach metadata for ${ex.id}`);
    for (const swapId of meta.swaps) assert.ok(getExerciseById(swapId), `bad swap ${swapId}`);
  }

  const state = createDefaultState();
  for (const focus of COACH_FOCUS_OPTIONS.map((f) => f.id)) {
    for (const equipment of ['gym', 'minimal']) {
      const plan = generateCoachSession(state, {
        focus,
        equipment,
        durationMin: 90,
        referenceDateISO: '2026-06-10'
      });
      assert.ok(plan.exercises.length >= 3, `${focus}/${equipment} too short`);
      const uniq = new Set(plan.exercises.map((e) => e.exerciseId));
      assert.equal(uniq.size, plan.exercises.length);
      for (const e of plan.exercises) {
        assert.ok(getExerciseById(e.exerciseId), `unknown exercise ${e.exerciseId}`);
        if (equipment === 'minimal') {
          assert.ok(COACH_EX_META[e.exerciseId].minimalFriendly, `${focus}: ${e.exerciseId} not minimal`);
        }
      }
    }
  }

  const arms = generateCoachSession(state, { focus: 'arms', durationMin: 60, referenceDateISO: '2026-06-10' });
  assert.ok(arms.exercises.every((e) => getExerciseById(e.exerciseId).category === 'Brazos'));
});

test('coach analyzes yesterday workout and recommends complementary fresh muscles', async () => {
  const { analyzeTrainingContext } = await import('../src/lib/coach.js');

  // Case 1: Yesterday was heavy lower body strength -> Today should recommend upper body
  const stateAfterLegs = createDefaultState();
  stateAfterLegs.strengthSessions.push({
    id: 's-leg',
    date: '2026-12-04',
    title: 'Pierna Pesada',
    exercises: [
      {
        exerciseId: 'squat',
        sets: [
          { weightKg: 80, reps: 8, done: true },
          { weightKg: 80, reps: 8, done: true },
          { weightKg: 80, reps: 8, done: true }
        ]
      },
      {
        exerciseId: 'rdl',
        sets: [
          { weightKg: 70, reps: 10, done: true },
          { weightKg: 70, reps: 10, done: true }
        ]
      }
    ]
  });

  const ctx1 = analyzeTrainingContext(stateAfterLegs, '2026-12-05');
  assert.equal(ctx1.recovery.lower, 'fatigado');
  assert.equal(ctx1.recovery.push, 'fresco');
  assert.equal(ctx1.recommendedFocus, 'upper');
  assert.ok(ctx1.yesterdayRecap.includes('Pierna Pesada'));

  // Case 2: Yesterday was demanding interval running -> Today protects legs and recommends upper
  const stateAfterIntervals = createDefaultState();
  stateAfterIntervals.runs.push({
    id: 'r-int',
    date: '2026-12-04',
    type: 'series',
    distanceKm: 9,
    durationSec: 2520,
    feeling: 2
  });
  const ctx2 = analyzeTrainingContext(stateAfterIntervals, '2026-12-05');
  assert.equal(ctx2.recovery.lower, 'fatigado');
  assert.equal(ctx2.recommendedFocus, 'upper');

  // Case 3: Yesterday was Upper Body -> Today recommends Lower Body
  const stateAfterUpper = createDefaultState();
  stateAfterUpper.strengthSessions.push({
    id: 's-up',
    date: '2026-12-04',
    title: 'Torso Completo',
    exercises: [
      {
        exerciseId: 'bench-press',
        sets: [
          { weightKg: 60, reps: 8, done: true },
          { weightKg: 60, reps: 8, done: true },
          { weightKg: 60, reps: 8, done: true }
        ]
      },
      {
        exerciseId: 'barbell-row',
        sets: [
          { weightKg: 55, reps: 10, done: true },
          { weightKg: 55, reps: 10, done: true },
          { weightKg: 55, reps: 10, done: true }
        ]
      }
    ]
  });
  const ctx3 = analyzeTrainingContext(stateAfterUpper, '2026-12-05');
  assert.equal(ctx3.recommendedFocus, 'lower');
});

test('coach remembers exercise history and applies double progressive overload (+reps then +kg)', async () => {
  const { getExerciseProgression, getCoachProgressionReport } = await import('../src/lib/coach.js');

  // 1. No prior history -> baseline
  const p0 = getExerciseProgression('bench-press', [], 'hypertrophy');
  assert.equal(p0.hasHistory, false);
  assert.equal(p0.progressionType, 'baseline');
  assert.equal(p0.targetWeightKg, 45);
  assert.equal(p0.targetReps, 6);

  // 2. Hit 3x6 @ 50kg (inside 6-8 hypertrophy range) -> keep 50kg, increase to 7 reps
  const sessionsStep1 = [
    {
      id: 's1',
      date: '2026-12-01',
      title: 'Torso',
      exercises: [
        {
          exerciseId: 'bench-press',
          sets: [
            { weightKg: 50, reps: 6, done: true },
            { weightKg: 50, reps: 6, done: true },
            { weightKg: 50, reps: 6, done: true }
          ]
        }
      ]
    }
  ];
  const p1 = getExerciseProgression('bench-press', sessionsStep1, 'hypertrophy');
  assert.equal(p1.progressionType, 'reps_up');
  assert.equal(p1.targetWeightKg, 50);
  assert.equal(p1.targetReps, 7);

  // 3. Hit top of range 3x8 @ 50kg -> increase weight +2.5kg to 52.5kg and reset to 6 reps
  const sessionsStep2 = [
    {
      id: 's2',
      date: '2026-12-04',
      title: 'Torso',
      exercises: [
        {
          exerciseId: 'bench-press',
          sets: [
            { weightKg: 50, reps: 8, done: true },
            { weightKg: 50, reps: 8, done: true },
            { weightKg: 50, reps: 8, done: true }
          ]
        }
      ]
    },
    ...sessionsStep1
  ];
  const p2 = getExerciseProgression('bench-press', sessionsStep2, 'hypertrophy');
  assert.equal(p2.progressionType, 'weight_up');
  assert.equal(p2.targetWeightKg, 52.5);
  assert.equal(p2.targetReps, 6);
  assert.equal(p2.timesTrained, 2);

  // 4. Deload mode reduces weight by ~10%
  const pDeload = getExerciseProgression('bench-press', sessionsStep2, 'deload');
  assert.equal(pDeload.progressionType, 'deload');
  assert.equal(pDeload.targetWeightKg, 45);

  // 5. Progression report lists remembered exercises
  const report = getCoachProgressionReport(sessionsStep2, 'hypertrophy');
  assert.equal(report.length, 1);
  assert.equal(report[0].exerciseId, 'bench-press');
  assert.equal(report[0].nextWeightKg, 52.5);
});

test('coach session generator scales exercise volume to available time and equipment', async () => {
  const { generateCoachSession, swapExerciseInCoachPlan, COACH_EX_META } = await import(
    '../src/lib/coach.js'
  );
  const state = createDefaultState();

  const express20 = generateCoachSession(state, {
    durationMin: 20,
    focus: 'upper',
    goalMode: 'hypertrophy',
    equipment: 'gym',
    referenceDateISO: '2026-12-05'
  });
  const full75 = generateCoachSession(state, {
    durationMin: 75,
    focus: 'upper',
    goalMode: 'hypertrophy',
    equipment: 'gym',
    referenceDateISO: '2026-12-05'
  });

  assert.equal(express20.exercises.length, 3);
  assert.ok(full75.exercises.length >= 6);
  assert.ok(full75.totalSets > express20.totalSets);

  // Minimal equipment mode only chooses dumbbell / bodyweight exercises
  const minimalLower = generateCoachSession(state, {
    durationMin: 45,
    focus: 'lower',
    goalMode: 'hypertrophy',
    equipment: 'minimal',
    referenceDateISO: '2026-12-05'
  });
  for (const ex of minimalLower.exercises) {
    assert.equal(
      COACH_EX_META[ex.exerciseId].minimalFriendly,
      true,
      `expected ${ex.exerciseId} to be minimalFriendly`
    );
  }

  // Swapping an exercise replaces it without duplicating existing exercises
  const swapped = swapExerciseInCoachPlan(express20, 0, state);
  assert.notEqual(swapped.exercises[0].exerciseId, express20.exercises[0].exerciseId);
  const uniqueIds = new Set(swapped.exercises.map((e) => e.exerciseId));
  assert.equal(uniqueIds.size, swapped.exercises.length);
});


