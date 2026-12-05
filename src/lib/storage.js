/**
 * Local storage persistence, default starter templates, and JSON backup import/export.
 */

export const STORAGE_KEY = 'runlift_state_v1';

export function createDefaultState() {
  return {
    version: 1,
    theme: 'dark',
    routines: [
      {
        id: 'rt-fullbody-a',
        name: 'Fuerza Base + Corredor',
        notes: 'Ideal 2 veces por semana para proteger rodillas y ganar potencia.',
        exercises: [
          { exerciseId: 'squat', targetSets: 4, targetReps: 8, defaultWeightKg: 60 },
          { exerciseId: 'rdl', targetSets: 3, targetReps: 10, defaultWeightKg: 50 },
          { exerciseId: 'bench-press', targetSets: 3, targetReps: 8, defaultWeightKg: 50 },
          { exerciseId: 'barbell-row', targetSets: 3, targetReps: 10, defaultWeightKg: 45 },
          { exerciseId: 'calf-raise', targetSets: 3, targetReps: 15, defaultWeightKg: 30 },
          { exerciseId: 'plank', targetSets: 3, targetReps: 45, defaultWeightKg: 0 }
        ]
      },
      {
        id: 'rt-upper',
        name: 'Tren Superior Completo',
        notes: 'Empuje, tracción y estabilidad de hombro.',
        exercises: [
          { exerciseId: 'bench-press', targetSets: 4, targetReps: 8, defaultWeightKg: 55 },
          { exerciseId: 'pull-up', targetSets: 3, targetReps: 8, defaultWeightKg: 0 },
          { exerciseId: 'overhead-press', targetSets: 3, targetReps: 10, defaultWeightKg: 35 },
          { exerciseId: 'barbell-row', targetSets: 3, targetReps: 10, defaultWeightKg: 45 },
          { exerciseId: 'face-pull', targetSets: 3, targetReps: 15, defaultWeightKg: 15 }
        ]
      },
      {
        id: 'rt-lower',
        name: 'Tren Inferior & Glúteo',
        notes: 'Fuerza unilateral y cadena posterior para zancada eficiente.',
        exercises: [
          { exerciseId: 'deadlift', targetSets: 3, targetReps: 5, defaultWeightKg: 80 },
          { exerciseId: 'bulgarian-split-squat', targetSets: 3, targetReps: 10, defaultWeightKg: 16 },
          { exerciseId: 'hip-thrust', targetSets: 3, targetReps: 12, defaultWeightKg: 60 },
          { exerciseId: 'lunge', targetSets: 3, targetReps: 12, defaultWeightKg: 14 },
          { exerciseId: 'calf-raise', targetSets: 3, targetReps: 15, defaultWeightKg: 30 }
        ]
      }
    ],
    strengthSessions: [],
    runs: [],
    plannedItems: [], // { id, date, kind: 'strength'|'running', title, routineId?, runType?, targetKm?, completed, linkedSessionId? }
    customExerciseLinks: {}, // { [exerciseId]: { youtubeUrl?: string, customGifUrl?: string } }
    coachMemory: {
      preferences: {
        durationMin: 45,
        focus: 'auto',
        goalMode: 'hypertrophy',
        equipment: 'gym'
      },
      generatedHistory: []
    }
  };
}

export function validateStateObject(parsed) {
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('El archivo JSON no contiene un objeto válido.');
  }
  const base = createDefaultState();
  const rawCoach = parsed.coachMemory && typeof parsed.coachMemory === 'object' ? parsed.coachMemory : {};
  const rawPrefs = rawCoach.preferences && typeof rawCoach.preferences === 'object' ? rawCoach.preferences : {};
  return {
    version: 1,
    theme: parsed.theme === 'light' ? 'light' : 'dark',
    routines: Array.isArray(parsed.routines) ? parsed.routines : base.routines,
    strengthSessions: Array.isArray(parsed.strengthSessions) ? parsed.strengthSessions : [],
    runs: Array.isArray(parsed.runs) ? parsed.runs : [],
    plannedItems: Array.isArray(parsed.plannedItems) ? parsed.plannedItems : [],
    customExerciseLinks:
      parsed.customExerciseLinks && typeof parsed.customExerciseLinks === 'object'
        ? parsed.customExerciseLinks
        : {},
    coachMemory: {
      preferences: {
        durationMin: Number(rawPrefs.durationMin) > 0 ? Number(rawPrefs.durationMin) : 45,
        focus: typeof rawPrefs.focus === 'string' ? rawPrefs.focus : 'auto',
        goalMode: typeof rawPrefs.goalMode === 'string' ? rawPrefs.goalMode : 'hypertrophy',
        equipment: rawPrefs.equipment === 'minimal' ? 'minimal' : 'gym'
      },
      generatedHistory: Array.isArray(rawCoach.generatedHistory) ? rawCoach.generatedHistory : []
    }
  };
}

export function exportStateToJson(state) {
  return JSON.stringify(
    {
      ...state,
      exportedAt: new Date().toISOString()
    },
    null,
    2
  );
}

export function importStateFromJson(jsonText) {
  let parsed;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    throw new Error('JSON mal formado. Comprueba el archivo de copia de seguridad.');
  }
  return validateStateObject(parsed);
}

export function loadState(storage = globalThis.localStorage) {
  try {
    const raw = storage?.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    return validateStateObject(JSON.parse(raw));
  } catch {
    return createDefaultState();
  }
}

export function saveState(state, storage = globalThis.localStorage) {
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in restricted contexts
  }
}
