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
  const { extractYoutubeEmbedUrl, renderExerciseDemo, getExerciseById } = await import(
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

  const sq = getExerciseById('squat');
  const html = renderExerciseDemo(sq, '', 'loop');
  assert.ok(html.includes('./assets/exercises/squat-0.jpg'));
  assert.ok(html.includes('./assets/exercises/squat-1.jpg'));
});

