/**
 * Offline Personal Trainer & Progressive Overload Engine for RunLift.
 * Analyzes yesterday's & recent workouts, tracks muscular recovery, remembers
 * historical sets/reps/weights per exercise, and builds time-boxed gym sessions.
 */
import { addDaysISO, calculateSessionVolumeKg } from './analytics.js';
import { RUN_TYPES, calculatePaceSecondsPerKm, formatPace } from './running.js';
import { EXERCISES, getExerciseById } from '../modules/exercises.js';

export const COACH_TIME_OPTIONS = [20, 30, 45, 60, 75, 90];

export const COACH_FOCUS_OPTIONS = [
  {
    id: 'auto',
    label: 'Según ayer (Recomendado)',
    shortLabel: 'Auto · Hoy',
    desc: 'Analiza lo que hiciste ayer y elige los músculos más frescos.'
  },
  {
    id: 'upper',
    label: 'Tren Superior Completo',
    shortLabel: 'Tren Superior',
    desc: 'Pectoral, espalda, hombros y brazos equilibrados.'
  },
  {
    id: 'push',
    label: 'Empuje (Pecho, Hombro y Tríceps)',
    shortLabel: 'Empuje · Push',
    desc: 'Press banca, press vertical y cadena anterior superior.'
  },
  {
    id: 'pull',
    label: 'Tracción (Espalda y Bíceps)',
    shortLabel: 'Tracción · Pull',
    desc: 'Dominadas, remos, salud escapular y flexores de codo.'
  },
  {
    id: 'lower',
    label: 'Tren Inferior y Glúteo',
    shortLabel: 'Pierna y Glúteo',
    desc: 'Sentadilla, bisagra de cadera, unilateral y gemelos.'
  },
  {
    id: 'fullbody',
    label: 'Full Body (Cuerpo Completo)',
    shortLabel: 'Full Body',
    desc: 'Estímulo global eficiente de pierna, torso y core.'
  },
  {
    id: 'arms',
    label: 'Brazos (Bíceps, Tríceps y Antebrazo)',
    shortLabel: 'Brazos',
    desc: 'Curls, extensiones de tríceps y agarre con volumen equilibrado.'
  },
  {
    id: 'runner',
    label: 'Fuerza Específica Corredor',
    shortLabel: 'Fuerza Corredor',
    desc: 'Potencia unilateral, isquios, tendón de Aquiles y core.'
  },
  {
    id: 'core',
    label: 'Core, Postura y Recuperación',
    shortLabel: 'Core y Postura',
    desc: 'Estabilidad lumbopélvica y espalda alta sin fatiga pesada.'
  }
];

export const COACH_GOAL_MODES = [
  {
    id: 'hypertrophy',
    label: 'Sobrecarga Progresiva (8–12 reps)',
    shortLabel: 'Hipertrofia / Base',
    desc: 'Doble progresión: sube repeticiones cada sesión y +2–2.5 kg al completar el tope.'
  },
  {
    id: 'strength',
    label: 'Fuerza Máxima (5–6 reps)',
    shortLabel: 'Fuerza Pura',
    desc: 'Cargas altas en ejercicios compuestos y descansos amplios.'
  },
  {
    id: 'runner_strength',
    label: 'Fuerza sin Pesadez (Corredor)',
    shortLabel: 'Fuerza + Running',
    desc: 'Volumen moderado lejos del fallo para ganar potencia sin agujetas al correr.'
  },
  {
    id: 'deload',
    label: 'Descarga Activa (-10 % kg)',
    shortLabel: 'Descarga',
    desc: 'Reduce peso y series para recuperar articulaciones y consolidar técnica.'
  }
];

export const COACH_EQUIPMENT_MODES = [
  { id: 'gym', label: 'Gimnasio completo (barras, polea y mancuernas)' },
  { id: 'minimal', label: 'Mancuernas, banco y peso corporal' }
];

export const COACH_EX_META = {
  squat: {
    zone: 'lower',
    pattern: 'quad',
    isCompound: true,
    minimalFriendly: false,
    defaultWeightKg: 50,
    incrementKg: 2.5,
    repRanges: { hypertrophy: [6, 8], strength: [4, 5], runner_strength: [5, 6] },
    restSec: { hypertrophy: 120, strength: 180, runner_strength: 150 },
    swaps: ['bulgarian-split-squat', 'lunge', 'hip-thrust']
  },
  deadlift: {
    zone: 'lower',
    pattern: 'hinge',
    isCompound: true,
    minimalFriendly: false,
    defaultWeightKg: 70,
    incrementKg: 2.5,
    repRanges: { hypertrophy: [5, 7], strength: [3, 5], runner_strength: [4, 5] },
    restSec: { hypertrophy: 150, strength: 180, runner_strength: 150 },
    swaps: ['rdl', 'hip-thrust', 'squat']
  },
  rdl: {
    zone: 'lower',
    pattern: 'hinge',
    isCompound: true,
    minimalFriendly: true,
    defaultWeightKg: 45,
    incrementKg: 2.5,
    repRanges: { hypertrophy: [8, 10], strength: [6, 8], runner_strength: [6, 8] },
    restSec: { hypertrophy: 120, strength: 150, runner_strength: 120 },
    swaps: ['deadlift', 'hip-thrust', 'bulgarian-split-squat']
  },
  'bulgarian-split-squat': {
    zone: 'lower',
    pattern: 'unilateral',
    isCompound: true,
    minimalFriendly: true,
    defaultWeightKg: 14,
    incrementKg: 2,
    repRanges: { hypertrophy: [8, 10], strength: [6, 8], runner_strength: [6, 8] },
    restSec: { hypertrophy: 90, strength: 120, runner_strength: 90 },
    swaps: ['lunge', 'squat', 'hip-thrust']
  },
  lunge: {
    zone: 'lower',
    pattern: 'unilateral',
    isCompound: false,
    minimalFriendly: true,
    defaultWeightKg: 12,
    incrementKg: 2,
    repRanges: { hypertrophy: [10, 12], strength: [8, 10], runner_strength: [8, 10] },
    restSec: { hypertrophy: 90, strength: 120, runner_strength: 90 },
    swaps: ['bulgarian-split-squat', 'squat', 'hip-thrust']
  },
  'hip-thrust': {
    zone: 'lower',
    pattern: 'glute',
    isCompound: true,
    minimalFriendly: true,
    defaultWeightKg: 55,
    incrementKg: 2.5,
    repRanges: { hypertrophy: [8, 12], strength: [6, 8], runner_strength: [8, 10] },
    restSec: { hypertrophy: 120, strength: 150, runner_strength: 120 },
    swaps: ['rdl', 'bulgarian-split-squat', 'deadlift']
  },
  'calf-raise': {
    zone: 'lower',
    pattern: 'calves',
    isCompound: false,
    minimalFriendly: true,
    defaultWeightKg: 25,
    incrementKg: 2.5,
    repRanges: { hypertrophy: [12, 15], strength: [10, 12], runner_strength: [12, 15] },
    restSec: { hypertrophy: 60, strength: 75, runner_strength: 60 },
    swaps: ['lunge', 'bulgarian-split-squat']
  },
  'bench-press': {
    zone: 'push',
    pattern: 'horiz_push',
    isCompound: true,
    minimalFriendly: false,
    defaultWeightKg: 45,
    incrementKg: 2.5,
    repRanges: { hypertrophy: [6, 8], strength: [4, 5], runner_strength: [6, 8] },
    restSec: { hypertrophy: 120, strength: 180, runner_strength: 120 },
    swaps: ['push-up', 'overhead-press']
  },
  'overhead-press': {
    zone: 'push',
    pattern: 'vert_push',
    isCompound: true,
    minimalFriendly: true,
    defaultWeightKg: 30,
    incrementKg: 2,
    repRanges: { hypertrophy: [8, 10], strength: [5, 6], runner_strength: [6, 8] },
    restSec: { hypertrophy: 120, strength: 150, runner_strength: 120 },
    swaps: ['bench-press', 'push-up']
  },
  'push-up': {
    zone: 'push',
    pattern: 'horiz_push',
    isCompound: false,
    isBodyweight: true,
    minimalFriendly: true,
    defaultWeightKg: 0,
    incrementKg: 2.5,
    repRanges: { hypertrophy: [10, 15], strength: [8, 12], runner_strength: [10, 14] },
    restSec: { hypertrophy: 75, strength: 90, runner_strength: 75 },
    swaps: ['bench-press', 'overhead-press']
  },
  'pull-up': {
    zone: 'pull',
    pattern: 'vert_pull',
    isCompound: true,
    isBodyweight: true,
    minimalFriendly: true,
    defaultWeightKg: 0,
    incrementKg: 2.5,
    repRanges: { hypertrophy: [6, 10], strength: [4, 6], runner_strength: [6, 8] },
    restSec: { hypertrophy: 120, strength: 150, runner_strength: 120 },
    swaps: ['barbell-row', 'face-pull', 'bicep-curl']
  },
  'barbell-row': {
    zone: 'pull',
    pattern: 'horiz_pull',
    isCompound: true,
    minimalFriendly: false,
    defaultWeightKg: 42.5,
    incrementKg: 2.5,
    repRanges: { hypertrophy: [8, 10], strength: [5, 6], runner_strength: [8, 10] },
    restSec: { hypertrophy: 120, strength: 150, runner_strength: 120 },
    swaps: ['pull-up', 'face-pull', 'bicep-curl']
  },
  'face-pull': {
    zone: 'pull',
    pattern: 'rear_delt',
    isCompound: false,
    minimalFriendly: false,
    defaultWeightKg: 15,
    incrementKg: 2.5,
    repRanges: { hypertrophy: [12, 15], strength: [10, 12], runner_strength: [12, 15] },
    restSec: { hypertrophy: 60, strength: 75, runner_strength: 60 },
    swaps: ['barbell-row', 'bicep-curl', 'pull-up']
  },
  'bicep-curl': {
    zone: 'pull',
    pattern: 'arms',
    isCompound: false,
    minimalFriendly: true,
    defaultWeightKg: 10,
    incrementKg: 2,
    repRanges: { hypertrophy: [10, 12], strength: [8, 10], runner_strength: [10, 12] },
    restSec: { hypertrophy: 60, strength: 75, runner_strength: 60 },
    swaps: ['pull-up', 'barbell-row', 'face-pull']
  },
  plank: {
    zone: 'core',
    pattern: 'core_anti_ext',
    isCompound: false,
    isBodyweight: true,
    isTimed: true,
    minimalFriendly: true,
    defaultWeightKg: 0,
    incrementKg: 0,
    repRanges: { hypertrophy: [40, 60], strength: [45, 60], runner_strength: [40, 60] },
    restSec: { hypertrophy: 60, strength: 60, runner_strength: 60 },
    swaps: ['dead-bug']
  },
  'dead-bug': {
    zone: 'core',
    pattern: 'core_stability',
    isCompound: false,
    isBodyweight: true,
    minimalFriendly: true,
    defaultWeightKg: 0,
    incrementKg: 0,
    repRanges: { hypertrophy: [10, 14], strength: [10, 12], runner_strength: [10, 14] },
    restSec: { hypertrophy: 60, strength: 60, runner_strength: 60 },
    swaps: ['plank']
  }
};

/**
 * Compact metadata factory for the extended catalog.
 * type: 'heavy' (big compound), 'compound', 'iso' (isolation) or 'high' (high-rep / activation).
 */
const COACH_TYPE_DEFAULTS = {
  heavy: {
    isCompound: true,
    repRanges: { hypertrophy: [6, 10], strength: [4, 6], runner_strength: [5, 8] },
    restSec: { hypertrophy: 120, strength: 180, runner_strength: 120 }
  },
  compound: {
    isCompound: true,
    repRanges: { hypertrophy: [8, 12], strength: [6, 8], runner_strength: [6, 10] },
    restSec: { hypertrophy: 90, strength: 120, runner_strength: 90 }
  },
  iso: {
    isCompound: false,
    repRanges: { hypertrophy: [10, 15], strength: [8, 12], runner_strength: [10, 12] },
    restSec: { hypertrophy: 60, strength: 75, runner_strength: 60 }
  },
  high: {
    isCompound: false,
    repRanges: { hypertrophy: [12, 20], strength: [10, 15], runner_strength: [12, 20] },
    restSec: { hypertrophy: 45, strength: 60, runner_strength: 45 }
  }
};

function coachMeta(zone, pattern, type, { minimal = false, kg = 0, inc = 2.5, bw = false, swaps = [] } = {}) {
  const base = COACH_TYPE_DEFAULTS[type] || COACH_TYPE_DEFAULTS.compound;
  return {
    zone,
    pattern,
    isCompound: base.isCompound,
    ...(bw ? { isBodyweight: true } : {}),
    minimalFriendly: minimal,
    defaultWeightKg: bw ? 0 : kg,
    incrementKg: inc,
    repRanges: base.repRanges,
    restSec: base.restSec,
    swaps
  };
}

Object.assign(COACH_EX_META, {
  // Empuje
  'incline-bench-press': coachMeta('push', 'horiz_push', 'heavy', { kg: 40, swaps: ['incline-dumbbell-press', 'bench-press', 'push-up'] }),
  'incline-dumbbell-press': coachMeta('push', 'horiz_push', 'compound', { minimal: true, kg: 16, inc: 2, swaps: ['incline-bench-press', 'bench-press', 'push-up'] }),
  'chest-dips': coachMeta('push', 'horiz_push', 'compound', { bw: true, swaps: ['push-up', 'bench-press', 'bench-dips'] }),
  'dumbbell-fly': coachMeta('push', 'chest_iso', 'iso', { minimal: true, kg: 10, inc: 2, swaps: ['cable-crossover', 'push-up'] }),
  'cable-crossover': coachMeta('push', 'chest_iso', 'iso', { kg: 10, swaps: ['dumbbell-fly', 'push-up'] }),
  'seated-dumbbell-press': coachMeta('push', 'vert_push', 'compound', { minimal: true, kg: 14, inc: 2, swaps: ['overhead-press', 'lateral-raise'] }),
  'lateral-raise': coachMeta('push', 'shoulder_iso', 'iso', { minimal: true, kg: 6, inc: 1, swaps: ['seated-dumbbell-press', 'face-pull'] }),
  // Tracción
  'chin-up': coachMeta('pull', 'vert_pull', 'heavy', { minimal: true, bw: true, swaps: ['pull-up', 'lat-pulldown', 'inverted-row'] }),
  'lat-pulldown': coachMeta('pull', 'vert_pull', 'compound', { kg: 45, swaps: ['pull-up', 'chin-up', 'straight-arm-pulldown'] }),
  'dumbbell-row': coachMeta('pull', 'horiz_pull', 'compound', { minimal: true, kg: 18, inc: 2, swaps: ['barbell-row', 'seated-cable-row', 'inverted-row'] }),
  'seated-cable-row': coachMeta('pull', 'horiz_pull', 'compound', { kg: 45, swaps: ['barbell-row', 'dumbbell-row', 't-bar-row'] }),
  't-bar-row': coachMeta('pull', 'horiz_pull', 'heavy', { kg: 30, swaps: ['barbell-row', 'seated-cable-row', 'dumbbell-row'] }),
  'inverted-row': coachMeta('pull', 'horiz_pull', 'compound', { minimal: true, bw: true, swaps: ['dumbbell-row', 'barbell-row', 'face-pull'] }),
  'straight-arm-pulldown': coachMeta('pull', 'lat_iso', 'iso', { kg: 20, swaps: ['lat-pulldown', 'face-pull'] }),
  // Piernas y glúteo
  'front-squat': coachMeta('lower', 'quad', 'heavy', { kg: 40, swaps: ['squat', 'goblet-squat', 'hack-squat'] }),
  'goblet-squat': coachMeta('lower', 'quad', 'compound', { minimal: true, kg: 20, inc: 2, swaps: ['squat', 'sumo-squat', 'bulgarian-split-squat'] }),
  'leg-press': coachMeta('lower', 'quad', 'compound', { kg: 100, inc: 5, swaps: ['hack-squat', 'squat', 'goblet-squat'] }),
  'hack-squat': coachMeta('lower', 'quad', 'compound', { kg: 60, inc: 5, swaps: ['leg-press', 'front-squat', 'squat'] }),
  'leg-extension': coachMeta('lower', 'quad_iso', 'iso', { kg: 30, swaps: ['goblet-squat', 'lunge'] }),
  'lying-leg-curl': coachMeta('lower', 'ham_iso', 'iso', { kg: 25, swaps: ['seated-leg-curl', 'rdl'] }),
  'seated-leg-curl': coachMeta('lower', 'ham_iso', 'iso', { kg: 30, swaps: ['lying-leg-curl', 'rdl'] }),
  'sumo-squat': coachMeta('lower', 'quad', 'compound', { minimal: true, kg: 20, inc: 2, swaps: ['goblet-squat', 'hip-thrust'] }),
  'jump-step-up': coachMeta('lower', 'unilateral', 'compound', { minimal: true, bw: true, swaps: ['bulgarian-split-squat', 'lunge'] }),
  'band-hip-abduction': coachMeta('lower', 'glute_med', 'high', { minimal: true, bw: true, swaps: ['glute-kickback', 'hip-thrust'] }),
  'glute-kickback': coachMeta('lower', 'glute', 'high', { minimal: true, bw: true, swaps: ['hip-thrust', 'band-hip-abduction'] }),
  'single-leg-calf-raise': coachMeta('lower', 'calves', 'iso', { minimal: true, kg: 10, inc: 2, swaps: ['calf-raise'] }),
  'back-extension': coachMeta('lower', 'hinge', 'iso', { bw: true, swaps: ['rdl', 'hip-thrust'] }),
  // Brazos (bíceps/antebrazo cuentan como tracción; tríceps como empuje)
  'barbell-curl': coachMeta('pull', 'arms', 'iso', { kg: 20, swaps: ['ez-bar-curl', 'bicep-curl'] }),
  'ez-bar-curl': coachMeta('pull', 'arms', 'iso', { kg: 20, swaps: ['barbell-curl', 'bicep-curl'] }),
  'hammer-curl': coachMeta('pull', 'arms', 'iso', { minimal: true, kg: 10, inc: 2, swaps: ['bicep-curl', 'concentration-curl'] }),
  'incline-curl': coachMeta('pull', 'arms', 'iso', { minimal: true, kg: 8, inc: 2, swaps: ['bicep-curl', 'concentration-curl'] }),
  'concentration-curl': coachMeta('pull', 'arms', 'iso', { minimal: true, kg: 8, inc: 2, swaps: ['incline-curl', 'hammer-curl'] }),
  'preacher-curl': coachMeta('pull', 'arms', 'iso', { kg: 20, swaps: ['concentration-curl', 'cable-curl'] }),
  'cable-curl': coachMeta('pull', 'arms', 'iso', { kg: 10, swaps: ['bicep-curl', 'preacher-curl'] }),
  'wrist-curl': coachMeta('pull', 'forearm', 'high', { minimal: true, kg: 8, inc: 1, swaps: ['hammer-curl'] }),
  'triceps-pushdown': coachMeta('push', 'triceps', 'iso', { kg: 20, swaps: ['overhead-triceps-extension', 'dumbbell-kickback'] }),
  'overhead-triceps-extension': coachMeta('push', 'triceps', 'iso', { kg: 15, swaps: ['skull-crusher', 'triceps-pushdown'] }),
  'skull-crusher': coachMeta('push', 'triceps', 'iso', { kg: 20, swaps: ['overhead-triceps-extension', 'close-grip-bench-press'] }),
  'close-grip-bench-press': coachMeta('push', 'triceps', 'heavy', { kg: 40, swaps: ['bench-press', 'skull-crusher', 'bench-dips'] }),
  'dumbbell-kickback': coachMeta('push', 'triceps', 'iso', { minimal: true, kg: 6, inc: 1, swaps: ['bench-dips', 'triceps-pushdown'] }),
  'bench-dips': coachMeta('push', 'triceps', 'compound', { minimal: true, bw: true, swaps: ['dumbbell-kickback', 'chest-dips'] })
});

function roundCoachWeight(val, step = 2.5) {
  if (!Number.isFinite(val) || val <= 0) return 0;
  const s = step > 0 ? step : 2.5;
  return Math.round(val / s) * s;
}

function formatCoachShortDate(iso) {
  if (!iso || typeof iso !== 'string' || iso.length < 10) return '';
  return `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
}

function diffDaysISO(fromISO, toISO) {
  const [y1, m1, d1] = fromISO.split('-').map(Number);
  const [y2, m2, d2] = toISO.split('-').map(Number);
  const t1 = Date.UTC(y1, m1 - 1, d1);
  const t2 = Date.UTC(y2, m2 - 1, d2);
  return Math.round((t2 - t1) / 86400000);
}

/**
 * Classifies a logged strength session by muscle zones worked.
 */
export function classifyStrengthSession(session) {
  const counts = { lower: 0, push: 0, pull: 0, core: 0, totalSets: 0 };
  const exerciseIds = [];

  for (const ex of session?.exercises || []) {
    const doneSets = Array.isArray(ex.sets)
      ? ex.sets.filter((s) => s.done !== false && (Number(s.reps) || 0) > 0)
      : [];
    if (!doneSets.length) continue;
    exerciseIds.push(ex.exerciseId);
    const meta = COACH_EX_META[ex.exerciseId];
    const zone = meta?.zone || 'lower';
    counts[zone] = (counts[zone] || 0) + doneSets.length;
    counts.totalSets += doneSets.length;
  }

  const upperSets = counts.push + counts.pull;
  let primaryFocus = 'fullbody';
  if (counts.lower > 0 && upperSets === 0) primaryFocus = 'lower';
  else if (upperSets > 0 && counts.lower === 0) {
    if (counts.push > 0 && counts.pull === 0) primaryFocus = 'push';
    else if (counts.pull > 0 && counts.push === 0) primaryFocus = 'pull';
    else primaryFocus = 'upper';
  } else if (counts.lower === 0 && upperSets === 0 && counts.core > 0) {
    primaryFocus = 'core';
  } else if (counts.lower >= upperSets * 1.8) {
    primaryFocus = 'lower';
  } else if (upperSets >= counts.lower * 1.8) {
    primaryFocus = 'upper';
  }

  return {
    ...counts,
    upperSets,
    primaryFocus,
    volumeKg: calculateSessionVolumeKg(session),
    exerciseIds
  };
}

function isDemandingRun(run) {
  if (!run) return false;
  const dist = Number(run.distanceKm) || 0;
  const feeling = Number(run.feeling) || 3;
  const demandingTypes = new Set(['series', 'tempo', 'tirada', 'competicion']);
  return demandingTypes.has(run.type) || dist >= 11 || feeling <= 2;
}

/**
 * Analyzes yesterday's training + last 7 days to determine muscular recovery
 * and recommend today's ideal workout.
 */
export function analyzeTrainingContext(state, referenceDateISO) {
  const runs = Array.isArray(state?.runs) ? state.runs : [];
  const strengthSessions = Array.isArray(state?.strengthSessions) ? state.strengthSessions : [];
  const yesterdayISO = addDaysISO(referenceDateISO, -1);
  const twoDaysAgoISO = addDaysISO(referenceDateISO, -2);

  const yesterdayStrength = strengthSessions.filter((s) => s.date === yesterdayISO);
  const yesterdayRuns = runs.filter((r) => r.date === yesterdayISO);
  const todayStrength = strengthSessions.filter((s) => s.date === referenceDateISO);
  const todayRuns = runs.filter((r) => r.date === referenceDateISO);

  // Track days since last stimulus per zone (looking strictly prior to referenceDateISO)
  const daysSince = { lower: null, push: null, pull: null, core: null };
  const recent7Strength = strengthSessions
    .filter((s) => s.date < referenceDateISO && diffDaysISO(s.date, referenceDateISO) <= 14)
    .sort((a, b) => b.date.localeCompare(a.date));

  for (const s of recent7Strength) {
    const d = diffDaysISO(s.date, referenceDateISO);
    const cls = classifyStrengthSession(s);
    if (cls.lower >= 2 && daysSince.lower === null) daysSince.lower = d;
    if (cls.push >= 2 && daysSince.push === null) daysSince.push = d;
    if (cls.pull >= 2 && daysSince.pull === null) daysSince.pull = d;
    if (cls.core >= 2 && daysSince.core === null) daysSince.core = d;
  }

  // Factor demanding runs into lower-body freshness
  const recentRuns = runs
    .filter((r) => r.date < referenceDateISO && diffDaysISO(r.date, referenceDateISO) <= 7)
    .sort((a, b) => b.date.localeCompare(a.date));
  for (const r of recentRuns) {
    const d = diffDaysISO(r.date, referenceDateISO);
    if (isDemandingRun(r) && (daysSince.lower === null || d < daysSince.lower)) {
      daysSince.lower = d;
    }
  }

  // Compute consecutive active days prior to referenceDateISO
  let streakDays = 0;
  for (let offset = 1; offset <= 6; offset++) {
    const checkDate = addDaysISO(referenceDateISO, -offset);
    const active =
      strengthSessions.some((s) => s.date === checkDate) || runs.some((r) => r.date === checkDate);
    if (active) streakDays += 1;
    else break;
  }

  // Aggregate yesterday's zone sets
  const yZones = { lower: 0, push: 0, pull: 0, core: 0, totalSets: 0, volumeKg: 0 };
  for (const s of yesterdayStrength) {
    const cls = classifyStrengthSession(s);
    yZones.lower += cls.lower;
    yZones.push += cls.push;
    yZones.pull += cls.pull;
    yZones.core += cls.core;
    yZones.totalSets += cls.totalSets;
    yZones.volumeKg += cls.volumeKg;
  }

  const yesterdayHardRun = yesterdayRuns.some((r) => isDemandingRun(r));
  const yesterdayEasyRun = yesterdayRuns.length > 0 && !yesterdayHardRun;
  const yRunKm = Math.round(yesterdayRuns.reduce((a, r) => a + (Number(r.distanceKm) || 0), 0) * 10) / 10;

  // Compute recovery state per muscle group
  const zoneStatus = (zone, ySets, extraFatigue = false) => {
    if (ySets >= 4 || extraFatigue) return 'fatigado';
    if (ySets > 0 || daysSince[zone] === 2) return 'recuperando';
    return 'fresco';
  };

  const recovery = {
    lower: zoneStatus('lower', yZones.lower, yesterdayHardRun),
    push: zoneStatus('push', yZones.push, false),
    pull: zoneStatus('pull', yZones.pull, false),
    core: yZones.core >= 6 ? 'recuperando' : 'fresco'
  };

  // Build yesterday human recap
  const recapParts = [];
  if (yesterdayStrength.length > 0) {
    const names = yesterdayStrength.map((s) => `«${s.title || 'Fuerza'}»`).join(' + ');
    recapParts.push(
      `Fuerza ${names} (${yZones.totalSets} series · ${yZones.volumeKg.toLocaleString('es-ES')} kg)`
    );
  }
  if (yesterdayRuns.length > 0) {
    const firstRun = yesterdayRuns[0];
    const typeLabel = RUN_TYPES.find((t) => t.id === firstRun.type)?.label || 'Carrera';
    const pace = formatPace(calculatePaceSecondsPerKm(firstRun.distanceKm, firstRun.durationSec));
    recapParts.push(`${typeLabel} (${yRunKm} km · ${pace})`);
  }

  let yesterdayRecap = '';
  if (recapParts.length > 0) {
    yesterdayRecap = `Ayer (${formatCoachShortDate(yesterdayISO)}): ${recapParts.join(' + ')}.`;
  } else if (strengthSessions.length === 0 && runs.length === 0) {
    yesterdayRecap = 'Aún no hay entrenamientos previos registrados.';
  } else {
    const twoDayStr = strengthSessions.find((s) => s.date === twoDaysAgoISO);
    const twoDayRun = runs.find((r) => r.date === twoDaysAgoISO);
    if (twoDayStr) {
      yesterdayRecap = `Ayer (${formatCoachShortDate(yesterdayISO)}) descansaste. Hace 2 días hiciste «${twoDayStr.title}».`;
    } else if (twoDayRun) {
      yesterdayRecap = `Ayer (${formatCoachShortDate(yesterdayISO)}) descansaste. Hace 2 días corriste ${twoDayRun.distanceKm} km.`;
    } else {
      yesterdayRecap = `Ayer (${formatCoachShortDate(yesterdayISO)}) fue día de descanso completo.`;
    }
  }

  // Recommendation logic
  let recommendedFocus = 'fullbody';
  let recommendedMinutes = 45;
  let recommendedGoalMode = 'hypertrophy';
  let headline = 'Sesión Full Body con Sobrecarga Progresiva';
  let rationale =
    'Llegas descansado y con la musculatura fresca: trabajar cuerpo completo hoy maximiza el estímulo de fuerza.';

  const hadYesterdayStr = yesterdayStrength.length > 0;
  const hadYesterdayRun = yesterdayRuns.length > 0;

  if (streakDays >= 4 && (yZones.totalSets >= 10 || yesterdayHardRun)) {
    recommendedFocus = 'core';
    recommendedMinutes = 30;
    recommendedGoalMode = 'deload';
    headline = 'Recuperación Activa: Core, Postura y Descarga';
    rationale = `Acumulas ${streakDays} días seguidos entrenando. Hoy bajamos carga neural con 30 min de core y estabilidad escapular para asimilar ganancias.`;
  } else if (hadYesterdayStr && hadYesterdayRun && (yZones.lower >= 3 || yesterdayHardRun)) {
    recommendedFocus = yZones.push + yZones.pull >= 6 ? 'core' : 'upper';
    recommendedMinutes = yZones.push + yZones.pull >= 6 ? 30 : 45;
    headline =
      recommendedFocus === 'core'
        ? 'Tras la doble sesión de ayer: Core y Movilidad'
        : 'Piernas fatigadas por la doble sesión: toca Tren Superior';
    rationale =
      recommendedFocus === 'core'
        ? 'Ayer combinaste carrera y gimnasio con alta demanda global. Hoy priorizamos estabilidad central sin fatiga articular.'
        : 'Ayer exigiste mucho al tren inferior entre carrera y pesas. Dejamos recuperar las piernas 48 h y progresamos en torso.';
  } else if (yZones.lower >= 4 && yZones.push + yZones.pull < 4) {
    // Yesterday was Leg day
    if (daysSince.pull !== null && (daysSince.push === null || daysSince.push > daysSince.pull)) {
      recommendedFocus = 'upper';
    } else {
      recommendedFocus = 'upper';
    }
    recommendedMinutes = 45;
    headline = 'Ayer trabajaste Pierna: hoy toca Tren Superior';
    rationale =
      'Tus cuádriceps, isquios y glúteos están en ventana de recuperación. Aprovechamos el torso fresco para aplicar sobrecarga progresiva en empujes y tracciones.';
  } else if (yZones.push >= 4 && yZones.pull === 0 && yZones.lower === 0) {
    // Yesterday was Push
    recommendedFocus = recovery.lower === 'fresco' ? 'lower' : 'pull';
    recommendedMinutes = 45;
    headline =
      recommendedFocus === 'lower'
        ? 'Ayer hiciste Empuje: hoy Pierna y Glúteo'
        : 'Ayer hiciste Empuje: hoy Tracción (Espalda y Bíceps)';
    rationale =
      recommendedFocus === 'lower'
        ? 'Pecho, hombro y tríceps descansan hoy mientras atacamos el tren inferior totalmente recuperado.'
        : 'Alternamos cadena anterior con cadena posterior superior (dominadas y remos) sin solapar fatiga.';
  } else if (yZones.pull >= 4 && yZones.push === 0 && yZones.lower === 0) {
    // Yesterday was Pull
    recommendedFocus = recovery.lower === 'fresco' ? 'lower' : 'push';
    recommendedMinutes = 45;
    headline =
      recommendedFocus === 'lower'
        ? 'Ayer hiciste Tracción: hoy Pierna y Glúteo'
        : 'Ayer hiciste Tracción: hoy Empuje (Pecho y Hombro)';
    rationale =
      recommendedFocus === 'lower'
        ? 'Tu espalda y bíceps se recuperan de ayer mientras damos estímulo pesado a piernas y glúteos.'
        : 'Dorsal y bíceps descansan hoy; tienes pectoral, deltoides y tríceps frescos para progresar.';
  } else if (yZones.push + yZones.pull >= 5 && yZones.lower < 3) {
    // Yesterday was Upper Body
    if (yesterdayHardRun) {
      recommendedFocus = 'core';
      recommendedMinutes = 30;
      headline = 'Torso y piernas con carga reciente: Core y Estabilidad';
      rationale =
        'Ayer trabajaste torso y además exigiste las piernas corriendo. Una sesión breve de core y postura es la opción más inteligente hoy.';
    } else {
      recommendedFocus = runs.length > 0 ? 'lower' : 'lower';
      recommendedMinutes = 45;
      headline = 'Ayer entrenaste Tren Superior: hoy toca Pierna y Glúteo';
      rationale =
        'Alternancia ideal torso/pierna: dejamos 48 h de supercompensación al tren superior y progresamos cargas en el tren inferior.';
    }
  } else if (yZones.lower >= 3 && yZones.push + yZones.pull >= 3) {
    // Yesterday was Full Body
    recommendedFocus = 'core';
    recommendedMinutes = 30;
    headline = 'Post Full Body: Core, Postura o Descanso Activo';
    rationale =
      'Ayer estimulaste todo el cuerpo en gimnasio. Para respetar la supercompensación muscular, hoy conviene trabajo ligero de core o descanso.';
  } else if (yesterdayHardRun) {
    // Yesterday was Series / Tempo / Long Run
    recommendedFocus = 'upper';
    recommendedMinutes = 45;
    headline = 'Tras la carrera exigente de ayer: Tren Superior Completo';
    rationale =
      'Las series, ritmos fuertes o tiradas largas generan alto impacto excéntrico en piernas. Hoy entrenamos torso pesado sin interferir en tu recuperación.';
  } else if (yesterdayEasyRun) {
    // Yesterday was Easy Run
    if (daysSince.lower === null || daysSince.lower >= 4) {
      recommendedFocus = 'runner';
      recommendedMinutes = 45;
      recommendedGoalMode = 'runner_strength';
      headline = 'Tras el rodaje suave de ayer: Fuerza para Corredor';
      rationale =
        'El rodaje suave de ayer dejó buena activación sin fatiga excesiva: excelente día para reforzar estabilidad unilateral, isquios y sóleo.';
    } else {
      recommendedFocus = 'upper';
      recommendedMinutes = 45;
      headline = 'Rodaje suave ayer: hoy Tren Superior y Core';
      rationale =
        'Mantienes las piernas frescas para tus próximos kilómetros mientras sumas fuerza y postura en el tren superior.';
    }
  } else {
    // Yesterday was Rest Day! Pick least recently trained focus
    if (strengthSessions.length === 0) {
      recommendedFocus = 'fullbody';
      recommendedMinutes = 45;
      headline = 'Primera sesión: Full Body para activar tu memoria de cargas';
      rationale =
        'Empezamos con una sesión completa para registrar tus pesos base; a partir de aquí recordaré cada marca para aplicar sobrecarga progresiva.';
    } else {
      const lowerWait = daysSince.lower ?? 99;
      const upperWait = Math.min(daysSince.push ?? 99, daysSince.pull ?? 99);
      if (lowerWait >= 4 && upperWait >= 4) {
        recommendedFocus = 'fullbody';
        recommendedMinutes = 45;
        headline = 'Vuelves tras descanso: Full Body de reactivación y progreso';
        rationale =
          'Llevas varios días con torso y pierna descansados: una sesión Full Body te permite estimular todos los patrones principales hoy.';
      } else if (lowerWait > upperWait) {
        recommendedFocus = 'lower';
        recommendedMinutes = 45;
        headline = 'Piernas frescas tras descansar ayer: Tren Inferior y Glúteo';
        rationale = `Tu tren inferior lleva más tiempo recuperado que el torso: momento óptimo para buscar +1 rep o +2.5 kg en pierna.`;
      } else {
        recommendedFocus = 'upper';
        recommendedMinutes = 45;
        headline = 'Descansado de ayer: Tren Superior con Sobrecarga';
        rationale =
          'Llegas sin fatiga acumulada de ayer y con el tren superior listo para superar las marcas de tu última sesión.';
      }
    }
  }

  return {
    referenceDateISO,
    yesterdayISO,
    yesterdayRecap,
    yesterdayStrengthCount: yesterdayStrength.length,
    yesterdayRunCount: yesterdayRuns.length,
    todayCompletedCount: todayStrength.length + todayRuns.length,
    todayStrength,
    todayRuns,
    streakDays,
    daysSince,
    recovery,
    recommendedFocus,
    recommendedMinutes,
    recommendedGoalMode,
    headline,
    rationale
  };
}

/**
 * Computes Double Progression (Sobrecarga Progresiva) for a specific exercise
 * based on all completed strength sessions in history.
 */
export function getExerciseProgression(exerciseId, strengthSessions = [], goalMode = 'hypertrophy') {
  const ex = getExerciseById(exerciseId);
  const meta = COACH_EX_META[exerciseId] || {
    zone: 'lower',
    isCompound: true,
    defaultWeightKg: 20,
    incrementKg: 2.5,
    repRanges: { hypertrophy: [8, 10], strength: [5, 6], runner_strength: [6, 8] },
    restSec: { hypertrophy: 90, strength: 120, runner_strength: 90 },
    swaps: []
  };

  const rangeKey = goalMode === 'deload' ? 'hypertrophy' : goalMode;
  const [minReps, maxReps] = meta.repRanges[rangeKey] || meta.repRanges.hypertrophy || [8, 10];
  const baseRestSec = meta.restSec?.[rangeKey] || 90;

  // Gather chronological history (newest first, preserving array order on same date)
  const history = [];
  const indexed = (strengthSessions || []).map((s, idx) => ({ s, idx }));
  indexed.sort((a, b) => {
    const cmp = String(b.s?.date || '').localeCompare(String(a.s?.date || ''));
    return cmp !== 0 ? cmp : a.idx - b.idx;
  });

  for (const { s } of indexed) {
    if (!Array.isArray(s?.exercises)) continue;
    const matchEx = s.exercises.find((e) => e.exerciseId === exerciseId);
    if (!matchEx || !Array.isArray(matchEx.sets)) continue;
    const doneSets = matchEx.sets.filter((st) => st.done !== false && (Number(st.reps) || 0) > 0);
    if (!doneSets.length) continue;

    const maxWeight = Math.max(...doneSets.map((st) => Number(st.weightKg) || 0));
    const topSets = doneSets.filter((st) => (Number(st.weightKg) || 0) === maxWeight);
    const avgTopReps = Math.round(
      topSets.reduce((acc, st) => acc + (Number(st.reps) || 0), 0) / topSets.length
    );
    const minDoneReps = Math.min(...doneSets.map((st) => Number(st.reps) || 0));
    const maxTopReps = Math.max(...topSets.map((st) => Number(st.reps) || 0));

    history.push({
      date: s.date,
      sessionTitle: s.title,
      setsCount: doneSets.length,
      weightKg: maxWeight,
      avgReps: avgTopReps,
      minReps: minDoneReps,
      maxReps: maxTopReps
    });
  }

  if (history.length === 0) {
    const startKg =
      goalMode === 'deload' && meta.defaultWeightKg > 0
        ? roundCoachWeight(meta.defaultWeightKg * 0.9, meta.incrementKg || 2.5)
        : meta.defaultWeightKg;
    return {
      exerciseId,
      exerciseName: ex?.name || exerciseId,
      hasHistory: false,
      timesTrained: 0,
      targetWeightKg: startKg,
      targetReps: minReps,
      repRange: [minReps, maxReps],
      restSec: baseRestSec,
      progressionType: 'baseline',
      badgeText: 'Marca base',
      lastSummary: 'Sin historial previo',
      reason: 'Primera vez registrado: ajusta un peso cómodo dejando 2 repeticiones en recámara (RIR 2).',
      lastEntry: null,
      firstEntry: null
    };
  }

  const last = history[0];
  const first = history[history.length - 1];
  const unit = meta.isTimed ? 's' : ' reps';
  const weightSuffix = last.weightKg > 0 ? ` × ${last.weightKg} kg` : ' (peso corporal)';
  const lastSummary = `Última (${formatCoachShortDate(last.date)}): ${last.setsCount}×${last.avgReps}${meta.isTimed ? 's' : ''}${weightSuffix}`;

  // 1. Deload mode
  if (goalMode === 'deload') {
    const deloadKg =
      last.weightKg > 0 ? roundCoachWeight(last.weightKg * 0.9, meta.incrementKg || 2.5) : 0;
    return {
      exerciseId,
      exerciseName: ex?.name || exerciseId,
      hasHistory: true,
      timesTrained: history.length,
      targetWeightKg: deloadKg,
      targetReps: meta.isTimed ? Math.max(30, last.avgReps - 5) : minReps,
      repRange: [minReps, maxReps],
      restSec: Math.max(60, baseRestSec - 15),
      progressionType: 'deload',
      badgeText: last.weightKg > 0 ? '↓ Descarga -10%' : '↓ Descarga técnica',
      lastSummary,
      reason: 'Semana/día de descarga: bajamos intensidad para recuperar tendones y sistema nervioso.',
      lastEntry: last,
      firstEntry: first
    };
  }

  // 2. Timed core exercise (e.g. Plank in seconds)
  if (meta.isTimed) {
    const nextSec = Math.min(90, Math.max(minReps, last.avgReps + 5));
    const improved = nextSec > last.avgReps;
    return {
      exerciseId,
      exerciseName: ex?.name || exerciseId,
      hasHistory: true,
      timesTrained: history.length,
      targetWeightKg: last.weightKg,
      targetReps: nextSec,
      repRange: [minReps, maxReps],
      restSec: baseRestSec,
      progressionType: improved ? 'reps_up' : 'consolidate',
      badgeText: improved ? '↑ +5s Sobrecarga' : `= Mantener ${nextSec}s`,
      lastSummary,
      reason: improved
        ? `Sumamos +5 segundos por serie respecto a tus ${last.avgReps}s anteriores.`
        : 'Mantén tensión abdominal máxima sin perder alineación lumbar.',
      lastEntry: last,
      firstEntry: first
    };
  }

  // 3. Bodyweight exercises (when weightKg === 0)
  if (meta.isBodyweight && last.weightKg === 0) {
    if (exerciseId === 'pull-up' && last.setsCount >= 2 && last.minReps >= maxReps) {
      return {
        exerciseId,
        exerciseName: ex?.name || exerciseId,
        hasHistory: true,
        timesTrained: history.length,
        targetWeightKg: 2.5,
        targetReps: minReps,
        repRange: [minReps, maxReps],
        restSec: baseRestSec,
        progressionType: 'weight_up',
        badgeText: '↑ +2.5 kg Lastre',
        lastSummary,
        reason: `Superaste ${maxReps} dominadas limpias por serie: añade +2.5 kg de lastre (o busca ${maxReps + 2} libres).`,
        lastEntry: last,
        firstEntry: first
      };
    }
    const nextReps = last.minReps >= maxReps ? last.avgReps + 2 : Math.min(maxReps + 2, Math.max(minReps, last.avgReps + 1));
    return {
      exerciseId,
      exerciseName: ex?.name || exerciseId,
      hasHistory: true,
      timesTrained: history.length,
      targetWeightKg: 0,
      targetReps: nextReps,
      repRange: [minReps, maxReps],
      restSec: baseRestSec,
      progressionType: 'reps_up',
      badgeText: `↑ +${Math.max(1, nextReps - last.avgReps)} rep Progresión`,
      lastSummary,
      reason: `Progresión por volumen: buscamos ${nextReps}${unit} controladas superando tu marca anterior (${last.avgReps}).`,
      lastEntry: last,
      firstEntry: first
    };
  }

  // 4. Standard weighted Double Progression
  const inc = meta.incrementKg || 2.5;
  const hitTopRange = last.setsCount >= 2 && last.minReps >= maxReps;

  if (hitTopRange) {
    const nextWeight = roundCoachWeight(last.weightKg + inc, 0.5);
    return {
      exerciseId,
      exerciseName: ex?.name || exerciseId,
      hasHistory: true,
      timesTrained: history.length,
      targetWeightKg: nextWeight,
      targetReps: minReps,
      repRange: [minReps, maxReps],
      restSec: baseRestSec,
      progressionType: 'weight_up',
      badgeText: `↑ +${inc} kg Sobrecarga`,
      lastSummary,
      reason: `Completaste todas las series en el tope del rango (${maxReps} reps con ${last.weightKg} kg): subimos a ${nextWeight} kg × ${minReps} reps.`,
      lastEntry: last,
      firstEntry: first
    };
  }

  if (last.avgReps >= minReps) {
    const nextReps = Math.min(maxReps, last.avgReps + 1);
    return {
      exerciseId,
      exerciseName: ex?.name || exerciseId,
      hasHistory: true,
      timesTrained: history.length,
      targetWeightKg: last.weightKg,
      targetReps: nextReps,
      repRange: [minReps, maxReps],
      restSec: baseRestSec,
      progressionType: 'reps_up',
      badgeText: '↑ +1 rep Progresión',
      lastSummary,
      reason: `Mantenemos ${last.weightKg} kg y buscamos ${nextReps} reps por serie (al llegar a ${maxReps} en todas, subiremos +${inc} kg).`,
      lastEntry: last,
      firstEntry: first
    };
  }

  // Below minReps in last session
  if (last.avgReps < minReps - 2 && last.weightKg > inc) {
    const adjustedWeight = roundCoachWeight(last.weightKg - inc, 0.5);
    return {
      exerciseId,
      exerciseName: ex?.name || exerciseId,
      hasHistory: true,
      timesTrained: history.length,
      targetWeightKg: adjustedWeight,
      targetReps: minReps,
      repRange: [minReps, maxReps],
      restSec: baseRestSec,
      progressionType: 'consolidate',
      badgeText: 'Ajuste de carga',
      lastSummary,
      reason: `En la última sesión salieron ${last.avgReps} reps con ${last.weightKg} kg. Ajustamos a ${adjustedWeight} kg para entrar sólido en ${minReps}–${maxReps} reps.`,
      lastEntry: last,
      firstEntry: first
    };
  }

  return {
    exerciseId,
    exerciseName: ex?.name || exerciseId,
    hasHistory: true,
    timesTrained: history.length,
    targetWeightKg: last.weightKg,
    targetReps: minReps,
    repRange: [minReps, maxReps],
    restSec: baseRestSec,
    progressionType: 'consolidate',
    badgeText: `= Consolidar ${minReps} reps`,
    lastSummary,
    reason: `Consolidamos ${last.weightKg} kg hasta completar todas las series con al menos ${minReps} repeticiones limpias.`,
    lastEntry: last,
    firstEntry: first
  };
}

const FOCUS_SLOT_TEMPLATES = {
  // Each slot lists candidates in priority order; accessory slots (index >= 2)
  // rotate to an option not used in the last session of the same focus.
  // Every slot keeps at least one minimalFriendly option for 'minimal' equipment.
  upper: [
    ['bench-press', 'push-up', 'incline-dumbbell-press'],
    ['barbell-row', 'pull-up', 'dumbbell-row'],
    ['overhead-press', 'push-up', 'seated-dumbbell-press', 'incline-bench-press'],
    ['pull-up', 'barbell-row', 'lat-pulldown', 'chin-up', 'inverted-row'],
    ['face-pull', 'bicep-curl', 'lateral-raise', 'hammer-curl'],
    ['bicep-curl', 'face-pull', 'triceps-pushdown', 'dumbbell-kickback', 'hammer-curl'],
    ['plank', 'dead-bug']
  ],
  push: [
    ['bench-press', 'push-up', 'incline-dumbbell-press'],
    ['overhead-press', 'bench-press', 'seated-dumbbell-press'],
    ['push-up', 'overhead-press', 'incline-bench-press', 'incline-dumbbell-press', 'chest-dips'],
    ['lateral-raise', 'face-pull'],
    ['triceps-pushdown', 'dumbbell-kickback', 'skull-crusher', 'bench-dips'],
    ['cable-crossover', 'dumbbell-fly', 'chest-dips'],
    ['plank', 'dead-bug']
  ],
  pull: [
    ['pull-up', 'barbell-row', 'lat-pulldown', 'chin-up'],
    ['barbell-row', 'pull-up', 'seated-cable-row', 'dumbbell-row', 't-bar-row'],
    ['face-pull', 'bicep-curl', 'straight-arm-pulldown', 'inverted-row'],
    ['bicep-curl', 'face-pull', 'hammer-curl', 'barbell-curl', 'incline-curl'],
    ['seated-cable-row', 'dumbbell-row', 'inverted-row', 'chin-up'],
    ['hammer-curl', 'concentration-curl', 'cable-curl', 'wrist-curl'],
    ['plank', 'dead-bug']
  ],
  lower: [
    ['squat', 'bulgarian-split-squat', 'front-squat', 'goblet-squat'],
    ['rdl', 'deadlift'],
    ['hip-thrust', 'bulgarian-split-squat', 'leg-press', 'glute-kickback'],
    ['bulgarian-split-squat', 'lunge', 'hack-squat', 'sumo-squat', 'jump-step-up'],
    ['calf-raise', 'lunge', 'single-leg-calf-raise'],
    ['lying-leg-curl', 'seated-leg-curl', 'leg-extension', 'back-extension', 'band-hip-abduction'],
    ['plank', 'dead-bug'],
    ['dead-bug', 'plank']
  ],
  fullbody: [
    ['squat', 'bulgarian-split-squat', 'goblet-squat'],
    ['bench-press', 'push-up', 'incline-dumbbell-press'],
    ['barbell-row', 'pull-up', 'dumbbell-row', 'lat-pulldown'],
    ['rdl', 'hip-thrust', 'leg-press'],
    ['overhead-press', 'face-pull', 'seated-dumbbell-press'],
    ['plank', 'dead-bug'],
    ['calf-raise', 'bicep-curl', 'hammer-curl', 'triceps-pushdown']
  ],
  runner: [
    ['bulgarian-split-squat', 'lunge', 'jump-step-up'],
    ['rdl', 'hip-thrust'],
    ['calf-raise', 'lunge', 'single-leg-calf-raise'],
    ['plank', 'dead-bug'],
    ['hip-thrust', 'squat', 'goblet-squat', 'band-hip-abduction'],
    ['dead-bug', 'plank'],
    ['barbell-row', 'push-up', 'back-extension']
  ],
  arms: [
    ['bicep-curl', 'barbell-curl', 'ez-bar-curl', 'hammer-curl'],
    ['triceps-pushdown', 'close-grip-bench-press', 'skull-crusher', 'bench-dips', 'dumbbell-kickback'],
    ['hammer-curl', 'incline-curl', 'concentration-curl'],
    ['overhead-triceps-extension', 'skull-crusher', 'dumbbell-kickback', 'bench-dips'],
    ['preacher-curl', 'cable-curl', 'concentration-curl', 'incline-curl'],
    ['dumbbell-kickback', 'triceps-pushdown', 'bench-dips'],
    ['wrist-curl', 'hammer-curl']
  ],
  core: [
    ['plank', 'dead-bug'],
    ['dead-bug', 'plank'],
    ['face-pull', 'push-up'],
    ['push-up', 'bicep-curl'],
    ['calf-raise', 'lunge'],
    ['lunge', 'bulgarian-split-squat']
  ]
};

const WARMUP_BY_FOCUS = {
  upper: [
    '3 min de movilidad torácica, círculos de hombros y dislocaciones suaves.',
    '2×15 rotaciones externas escapulares / banda ligera.',
    '2 series de aproximación progresiva (50 % y 75 % del peso) en el primer ejercicio.'
  ],
  push: [
    '3 min de movilidad de hombro, apertura pectoral y muñecas.',
    '15 flexiones inclinadas o activación escapular controlada.',
    '2 series de aproximación sin fatiga antes de tu serie efectiva de press.'
  ],
  pull: [
    '3 min de movilidad dorsal, colgado activo en barra (20 s) y retracciones escapulares.',
    '15 repeticiones suaves de activación de deltoides posterior y bíceps.',
    '1–2 series de aproximación al 60 % en remo o dominadas.'
  ],
  lower: [
    '4 min de movilidad dinámica de cadera, tobillo (dorsiflexión) y 10 sentadillas sin peso.',
    '2×10 puentes de glúteo en suelo + bisagra de cadera activa.',
    '2 series de aproximación (50 % y 75 % de tu carga de hoy) en el primer básico.'
  ],
  fullbody: [
    '4 min de movilidad global: tobillos, cadera, columna torácica y hombros.',
    '10 sentadillas profundas con pausa + 8 flexiones controladas.',
    '2 series cortas de aproximación en los dos primeros ejercicios compuestos.'
  ],
  arms: [
    '3 min de movilidad de codo y muñeca (círculos y flexo-extensiones suaves).',
    '2×15 curls y extensiones de tríceps con banda o peso muy ligero.',
    '1 serie de aproximación al 50 % en el primer ejercicio de bíceps y de tríceps.'
  ],
  runner: [
    '4 min de movilidad de tobillo, flexores de cadera y equilibrio monopodal (30 s por pierna).',
    '2×12 puentes de glúteo + elevaciones dinámicas de talón.',
    '1 serie ligera de reconocimiento técnico antes de cargar peso.'
  ],
  core: [
    '3 min de respiración diafragmática (360°) y movilidad gato-camello.',
    'Movilidad suave de cadera y rotación torácica en cuadrupedia.',
    'Prioriza control postural lento (2–3 s por fase) sobre la velocidad.'
  ]
};

function computeTimeBudget(durationMin, goalMode) {
  const mins = Math.max(15, Math.min(120, Number(durationMin) || 45));
  let exerciseCount = 5;
  let primarySets = 4;
  let secondarySets = 3;
  let restScale = 1;

  if (mins <= 22) {
    exerciseCount = 3;
    primarySets = 3;
    secondarySets = 2;
    restScale = 0.72;
  } else if (mins <= 35) {
    exerciseCount = 4;
    primarySets = 3;
    secondarySets = 3;
    restScale = 0.85;
  } else if (mins <= 50) {
    exerciseCount = 5;
    primarySets = 4;
    secondarySets = 3;
    restScale = 1;
  } else if (mins <= 65) {
    exerciseCount = 6;
    primarySets = 4;
    secondarySets = 3;
    restScale = 1;
  } else if (mins <= 80) {
    exerciseCount = 6;
    primarySets = 4;
    secondarySets = 4;
    restScale = 1.05;
  } else {
    exerciseCount = 7;
    primarySets = 5;
    secondarySets = 4;
    restScale = 1.1;
  }

  if (goalMode === 'runner_strength') {
    primarySets = Math.max(2, primarySets - 1);
    secondarySets = Math.max(2, secondarySets - 1);
  } else if (goalMode === 'deload') {
    primarySets = Math.max(2, primarySets - 1);
    secondarySets = 2;
  }

  return { mins, exerciseCount, primarySets, secondarySets, restScale };
}

/**
 * Generates a personalized strength session fitting `durationMin` & `focus`,
 * applying progressive overload memory and respecting yesterday's fatigue.
 */
export function generateCoachSession(state, options = {}) {
  const prefs = state?.coachMemory?.preferences || {};
  const referenceDateISO = options.referenceDateISO || new Date().toISOString().slice(0, 10);
  const durationMin = Number(options.durationMin || prefs.durationMin) || 45;
  const requestedFocus = options.focus || prefs.focus || 'auto';
  const requestedGoal = options.goalMode || prefs.goalMode || 'hypertrophy';
  const equipment = options.equipment || prefs.equipment || 'gym';

  const context = analyzeTrainingContext(state, referenceDateISO);
  const effectiveFocus =
    requestedFocus === 'auto' || !FOCUS_SLOT_TEMPLATES[requestedFocus]
      ? context.recommendedFocus
      : requestedFocus;
  const effectiveGoalMode = requestedGoal;

  // Detect if user manually chose a fatigued muscle zone
  let fatigueWarning = null;
  if (
    (effectiveFocus === 'lower' || effectiveFocus === 'runner') &&
    context.recovery.lower === 'fatigado'
  ) {
    fatigueWarning =
      'Atención: tus piernas arrastran fatiga de ayer. He ajustado el volumen (-1 serie en básicos) para evitar sobrecarga articular.';
  } else if (
    (effectiveFocus === 'upper' || effectiveFocus === 'push') &&
    context.recovery.push === 'fatigado'
  ) {
    fatigueWarning =
      'Nota: ayer ya trabajaste empuje. Mantén 2 repeticiones en recámara sin llegar al fallo.';
  } else if (
    (effectiveFocus === 'upper' || effectiveFocus === 'pull' || effectiveFocus === 'arms') &&
    context.recovery.pull === 'fatigado'
  ) {
    fatigueWarning =
      'Nota: tu espalda acumula trabajo de ayer. Prioriza técnica estricta y control excéntrico.';
  }

  const budget = computeTimeBudget(durationMin, effectiveGoalMode);
  const slots = FOCUS_SLOT_TEMPLATES[effectiveFocus] || FOCUS_SLOT_TEMPLATES.fullbody;

  // Check last session of the same focus to offer smart rotation on accessories while anchoring compounds
  const recentSameFocus = (state?.coachMemory?.generatedHistory || []).find(
    (h) => h.focus === effectiveFocus
  );
  const recentAccessoryIds = new Set((recentSameFocus?.exerciseIds || []).slice(2));

  const chosenIds = [];
  for (let i = 0; i < slots.length && chosenIds.length < budget.exerciseCount; i++) {
    const candidates = slots[i];
    let picked = null;

    // Filter by equipment availability first
    const equipFiltered =
      equipment === 'minimal'
        ? candidates.filter((id) => COACH_EX_META[id]?.minimalFriendly)
        : candidates;

    const pool = equipFiltered.length > 0 ? equipFiltered : candidates;

    if (i >= 2 && pool.length > 1) {
      // Rotate secondary/accessory slots if one was used last time
      picked = pool.find((id) => !chosenIds.includes(id) && !recentAccessoryIds.has(id));
    }
    if (!picked) {
      picked = pool.find((id) => !chosenIds.includes(id));
    }
    if (picked) chosenIds.push(picked);
  }

  // Fallback fill if equipment='minimal' left fewer exercises than budget.exerciseCount
  if (chosenIds.length < budget.exerciseCount) {
    const fallbackPool = EXERCISES.map((e) => e.id).filter((id) => {
      if (chosenIds.includes(id)) return false;
      if (equipment === 'minimal' && !COACH_EX_META[id]?.minimalFriendly) return false;
      if (['upper', 'push', 'pull', 'arms'].includes(effectiveFocus)) {
        return COACH_EX_META[id]?.zone !== 'lower';
      }
      if (effectiveFocus === 'lower') {
        return COACH_EX_META[id]?.zone === 'lower' || COACH_EX_META[id]?.zone === 'core';
      }
      return true;
    });
    for (const id of fallbackPool) {
      if (chosenIds.length >= budget.exerciseCount) break;
      chosenIds.push(id);
    }
  }

  const exercises = chosenIds.map((exId, idx) => {
    const ex = getExerciseById(exId);
    const meta = COACH_EX_META[exId] || {};
    const prog = getExerciseProgression(exId, state?.strengthSessions || [], effectiveGoalMode);
    let sets = idx < 2 && meta.isCompound ? budget.primarySets : budget.secondarySets;
    if (fatigueWarning && meta.zone === 'lower' && meta.isCompound) {
      sets = Math.max(2, sets - 1);
    }
    const restSec = Math.max(45, Math.round((prog.restSec * budget.restScale) / 15) * 15);
    return {
      exerciseId: exId,
      name: ex?.name || exId,
      category: ex?.category || '',
      equipment: ex?.equipment || '',
      targetSets: sets,
      targetReps: prog.targetReps,
      targetWeightKg: prog.targetWeightKg,
      restSec,
      isTimed: Boolean(meta.isTimed),
      progression: prog
    };
  });

  const totalSets = exercises.reduce((acc, e) => acc + e.targetSets, 0);
  const workAndRestSec = exercises.reduce(
    (acc, e) => acc + e.targetSets * 42 + Math.max(0, e.targetSets - 1) * e.restSec + 75,
    0
  );
  const warmupMin = durationMin <= 25 ? 4 : 6;
  const estimatedMinutes = Math.max(15, warmupMin + Math.round(workAndRestSec / 60));
  const projectedVolumeKg = Math.round(
    exercises.reduce((acc, e) => acc + e.targetSets * e.targetReps * (e.targetWeightKg || 0), 0)
  );

  const focusMeta =
    COACH_FOCUS_OPTIONS.find((f) => f.id === effectiveFocus) || COACH_FOCUS_OPTIONS[1];
  const goalMeta =
    COACH_GOAL_MODES.find((g) => g.id === effectiveGoalMode) || COACH_GOAL_MODES[0];

  const progressedCount = exercises.filter(
    (e) => e.progression.progressionType === 'weight_up' || e.progression.progressionType === 'reps_up'
  ).length;

  return {
    id: `coach-${Date.now().toString(36)}`,
    date: referenceDateISO,
    requestedFocus,
    effectiveFocus,
    focusLabel: focusMeta.shortLabel,
    title: `Coach · ${focusMeta.shortLabel} (${durationMin} min)`,
    goalMode: effectiveGoalMode,
    goalLabel: goalMeta.shortLabel,
    equipment,
    durationMin,
    estimatedMinutes,
    totalSets,
    projectedVolumeKg,
    progressedCount,
    fatigueWarning,
    warmupSteps: WARMUP_BY_FOCUS[effectiveFocus] || WARMUP_BY_FOCUS.fullbody,
    contextSummary: requestedFocus === 'auto' ? context.rationale : focusMeta.desc,
    exercises
  };
}

/**
 * Swaps a single exercise in a generated Coach plan with a biomechanically
 * compatible alternative not currently in the session, recalculating progression.
 */
export function swapExerciseInCoachPlan(plan, exIndex, state) {
  if (!plan || !Array.isArray(plan.exercises) || !plan.exercises[exIndex]) return plan;
  const current = plan.exercises[exIndex];
  const usedIds = new Set(plan.exercises.map((e) => e.exerciseId));
  const meta = COACH_EX_META[current.exerciseId] || {};

  const swapPool = [
    ...(meta.swaps || []),
    ...EXERCISES.filter((e) => COACH_EX_META[e.id]?.zone === meta.zone).map((e) => e.id),
    ...EXERCISES.map((e) => e.id)
  ];

  const candidates = swapPool.filter((id) => {
    if (id === current.exerciseId || usedIds.has(id)) return false;
    if (plan.equipment === 'minimal' && !COACH_EX_META[id]?.minimalFriendly) return false;
    return true;
  });

  const nextId = candidates[0];
  if (!nextId) return plan;

  const ex = getExerciseById(nextId);
  const nextMeta = COACH_EX_META[nextId] || {};
  const prog = getExerciseProgression(nextId, state?.strengthSessions || [], plan.goalMode);

  const updatedExercises = plan.exercises.map((item, idx) => {
    if (idx !== exIndex) return item;
    return {
      exerciseId: nextId,
      name: ex?.name || nextId,
      category: ex?.category || '',
      equipment: ex?.equipment || '',
      targetSets: item.targetSets,
      targetReps: prog.targetReps,
      targetWeightKg: prog.targetWeightKg,
      restSec: prog.restSec,
      isTimed: Boolean(nextMeta.isTimed),
      progression: prog
    };
  });

  const projectedVolumeKg = Math.round(
    updatedExercises.reduce((acc, e) => acc + e.targetSets * e.targetReps * (e.targetWeightKg || 0), 0)
  );
  const progressedCount = updatedExercises.filter(
    (e) => e.progression.progressionType === 'weight_up' || e.progression.progressionType === 'reps_up'
  ).length;

  return {
    ...plan,
    exercises: updatedExercises,
    projectedVolumeKg,
    progressedCount
  };
}

/**
 * Summarizes all exercises with historical data so the user can inspect
 * what the Coach remembers and what the next overload target is.
 */
export function getCoachProgressionReport(strengthSessions = [], goalMode = 'hypertrophy') {
  const items = [];
  for (const ex of EXERCISES) {
    const prog = getExerciseProgression(ex.id, strengthSessions, goalMode);
    if (!prog.hasHistory) continue;
    const weightDelta =
      prog.lastEntry && prog.firstEntry
        ? Math.round((prog.lastEntry.weightKg - prog.firstEntry.weightKg) * 10) / 10
        : 0;
    items.push({
      exerciseId: ex.id,
      name: ex.name,
      category: ex.category,
      isTimed: Boolean(COACH_EX_META[ex.id]?.isTimed),
      timesTrained: prog.timesTrained,
      firstEntry: prog.firstEntry,
      lastEntry: prog.lastEntry,
      weightDelta,
      nextWeightKg: prog.targetWeightKg,
      nextReps: prog.targetReps,
      badgeText: prog.badgeText,
      progressionType: prog.progressionType
    });
  }
  return items.sort((a, b) => b.timesTrained - a.timesTrained);
}
