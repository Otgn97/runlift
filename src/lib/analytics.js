/**
 * Pure analytics functions: weekly volumes (km & kg), PRs, and history summaries.
 */
import { calculatePaceSecondsPerKm } from './running.js';

/**
 * Returns ISO date string (YYYY-MM-DD) for the Monday of the week containing `dateStr`.
 */
export function getWeekStartISO(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const day = dt.getUTCDay(); // 0=Sun..6=Sat
  const diff = day === 0 ? -6 : 1 - day;
  dt.setUTCDate(dt.getUTCDate() + diff);
  return dt.toISOString().slice(0, 10);
}

/**
 * Adds `days` to an ISO date string (YYYY-MM-DD).
 */
export function addDaysISO(dateStr, days) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}

/**
 * Calculates total strength tonnage (kg) for a single strength session.
 * Only completed sets with positive weight and reps count.
 */
export function calculateSessionVolumeKg(session) {
  if (!session || !Array.isArray(session.exercises)) return 0;
  let total = 0;
  for (const ex of session.exercises) {
    if (!Array.isArray(ex.sets)) continue;
    for (const set of ex.sets) {
      if (set.done === false) continue;
      const reps = Number(set.reps) || 0;
      const weight = Number(set.weightKg) || 0;
      if (reps > 0 && weight > 0) {
        total += reps * weight;
      }
    }
  }
  return Math.round(total);
}

/**
 * Returns an array of the last `weekCount` weeks ending at `referenceDateISO`
 * with aggregated running km, strength tonnage kg, and workout count.
 */
export function getWeeklySeries(runs = [], strengthSessions = [], referenceDateISO, weekCount = 6) {
  const currentMonday = getWeekStartISO(referenceDateISO);
  const weeks = [];
  const map = new Map();

  for (let i = weekCount - 1; i >= 0; i--) {
    const start = addDaysISO(currentMonday, -i * 7);
    const label = `${start.slice(8, 10)}/${start.slice(5, 7)}`;
    const bucket = { weekStart: start, label, runKm: 0, strengthKg: 0, sessions: 0 };
    weeks.push(bucket);
    map.set(start, bucket);
  }

  for (const r of runs) {
    if (!r?.date) continue;
    const wk = getWeekStartISO(r.date);
    const bucket = map.get(wk);
    if (bucket) {
      bucket.runKm = Math.round((bucket.runKm + (Number(r.distanceKm) || 0)) * 100) / 100;
      bucket.sessions += 1;
    }
  }

  for (const s of strengthSessions) {
    if (!s?.date) continue;
    const wk = getWeekStartISO(s.date);
    const bucket = map.get(wk);
    if (bucket) {
      bucket.strengthKg += calculateSessionVolumeKg(s);
      bucket.sessions += 1;
    }
  }

  return weeks;
}

/**
 * Computes personal records (PRs) across running and strength.
 */
export function computePersonalRecords(runs = [], strengthSessions = []) {
  let longestRun = null;
  let fastestRun = null;
  const strengthPRs = new Map(); // exerciseId -> { exerciseId, exerciseName, weightKg, reps, date }

  for (const r of runs) {
    const dist = Number(r.distanceKm) || 0;
    const dur = Number(r.durationSec) || 0;
    if (dist > 0) {
      if (!longestRun || dist > longestRun.distanceKm) {
        longestRun = { distanceKm: dist, durationSec: dur, date: r.date, title: r.title || r.type };
      }
      if (dist >= 1 && dur > 0) {
        const pace = calculatePaceSecondsPerKm(dist, dur);
        if (pace && (!fastestRun || pace < fastestRun.paceSecPerKm)) {
          fastestRun = { paceSecPerKm: pace, distanceKm: dist, durationSec: dur, date: r.date };
        }
      }
    }
  }

  for (const s of strengthSessions) {
    if (!Array.isArray(s.exercises)) continue;
    for (const ex of s.exercises) {
      if (!Array.isArray(ex.sets)) continue;
      for (const set of ex.sets) {
        if (set.done === false) continue;
        const weight = Number(set.weightKg) || 0;
        const reps = Number(set.reps) || 0;
        if (weight <= 0 || reps <= 0) continue;
        const current = strengthPRs.get(ex.exerciseId);
        if (
          !current ||
          weight > current.weightKg ||
          (weight === current.weightKg && reps > current.reps)
        ) {
          strengthPRs.set(ex.exerciseId, {
            exerciseId: ex.exerciseId,
            exerciseName: ex.name || ex.exerciseId,
            weightKg: weight,
            reps,
            date: s.date
          });
        }
      }
    }
  }

  return {
    longestRun,
    fastestRun,
    strengthPRs: Array.from(strengthPRs.values()).sort((a, b) => b.weightKg - a.weightKg)
  };
}
