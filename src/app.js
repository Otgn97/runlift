import {
  loadState,
  saveState,
  exportStateToJson,
  importStateFromJson
} from './lib/storage.js';
import {
  RUN_TYPES,
  FEELINGS,
  calculatePaceSecondsPerKm,
  formatPace,
  parseDurationToSeconds,
  formatDuration,
  parseGpx
} from './lib/running.js';
import {
  getWeekStartISO,
  addDaysISO,
  calculateSessionVolumeKg,
  getWeeklySeries,
  computePersonalRecords
} from './lib/analytics.js';
import {
  EXERCISES,
  EXERCISE_CATEGORIES,
  matchesExerciseCategory,
  getExerciseById,
  getExerciseYoutubeUrl,
  extractYoutubeEmbedUrl,
  renderExerciseDemo
} from './modules/exercises.js';
import {
  COACH_TIME_OPTIONS,
  COACH_FOCUS_OPTIONS,
  COACH_GOAL_MODES,
  COACH_EQUIPMENT_MODES,
  COACH_EX_META,
  analyzeTrainingContext,
  getExerciseProgression,
  generateCoachSession,
  swapExerciseInCoachPlan,
  getCoachProgressionReport
} from './lib/coach.js';

const todayISO = () => new Date().toISOString().slice(0, 10);
const uid = (prefix) => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
const esc = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const DOW_LABELS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

const ICONS = {
  sun: '<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/></svg>',
  moon: '<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>',
  arrowLeft: '<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>',
  arrowRight: '<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18l6-6-6-6"/></svg>',
  external: '<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>',
  close: '<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
  refresh: '<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><polyline points="21 3 21 9 15 9"/></svg>',
  minus: '<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><line x1="5" y1="12" x2="19" y2="12"/></svg>',
  check: '<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>',
  play: '<svg class="ui-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="6 4 20 12 6 20 6 4"/></svg>'
};

let state = loadState();
let ui = {
  tab: 'calendar', // 'calendar' | 'coach' | 'strength' | 'running' | 'exercises' | 'progress'
  selectedDate: todayISO(),
  weekStart: getWeekStartISO(todayISO()),
  // Personal Trainer (Coach)
  coachTargetDate: todayISO(),
  coachPlan: null,
  // Strength live session
  activeWorkout: null,
  editingRoutine: null,
  // Manual rest timer
  timerSeconds: 90,
  timerPreset: 90,
  timerRunning: false,
  timerInterval: null,
  // Running form draft
  runDraft: {
    date: todayISO(),
    title: '',
    distanceKm: '',
    durationStr: '',
    type: 'rodaje',
    feeling: 3,
    elevationGainM: '',
    notes: ''
  },
  // Exercises catalog
  exCategory: 'Todos',
  exSearch: '',
  modalExerciseId: null,
  demoFrameMode: 'loop',
  // Progress
  historyFilter: 'all',
  // Plan modal
  showPlanModal: false,
  toast: null,
  toastTimer: null
};

function persist() {
  saveState(state);
}

function applyTheme() {
  document.documentElement.setAttribute('data-theme', state.theme || 'dark');
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', state.theme === 'light' ? '#f3f2ee' : '#090b0e');
}

function showToast(msg) {
  ui.toast = msg;
  if (ui.toastTimer) clearTimeout(ui.toastTimer);
  render();
  ui.toastTimer = setTimeout(() => {
    ui.toast = null;
    render();
  }, 2600);
}

function playBeep() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = 880;
    gain.gain.value = 0.12;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.25);
  } catch {
    // Audio unavailable
  }
}

function stopTimer() {
  if (ui.timerInterval) {
    clearInterval(ui.timerInterval);
    ui.timerInterval = null;
  }
  ui.timerRunning = false;
}

function toggleTimer() {
  if (ui.timerRunning) {
    stopTimer();
    render();
    return;
  }
  if (ui.timerSeconds <= 0) ui.timerSeconds = ui.timerPreset;
  ui.timerRunning = true;
  ui.timerInterval = setInterval(() => {
    ui.timerSeconds -= 1;
    if (ui.timerSeconds <= 0) {
      ui.timerSeconds = 0;
      stopTimer();
      playBeep();
      showToast('Descanso terminado');
    } else {
      const el = document.getElementById('rest-timer-val');
      if (el) el.textContent = formatDuration(ui.timerSeconds);
    }
  }, 1000);
  render();
}

function setTimerPreset(sec) {
  stopTimer();
  ui.timerPreset = sec;
  ui.timerSeconds = sec;
  render();
}

function overloadBadgeClass(type) {
  if (type === 'weight_up') return 'badge-overload-up';
  if (type === 'reps_up') return 'badge-overload-reps';
  if (type === 'deload') return 'badge-overload-deload';
  return 'badge-neutral';
}

function ensureCoachPlan() {
  if (!ui.coachPlan || ui.coachPlan.date !== ui.coachTargetDate) {
    ui.coachPlan = generateCoachSession(state, {
      ...(state.coachMemory?.preferences || {}),
      referenceDateISO: ui.coachTargetDate
    });
  }
  return ui.coachPlan;
}

function regenerateCoachPlan(overrides = {}) {
  if (!state.coachMemory) {
    state.coachMemory = {
      preferences: { durationMin: 45, focus: 'auto', goalMode: 'hypertrophy', equipment: 'gym' },
      generatedHistory: []
    };
  }
  state.coachMemory.preferences = {
    ...state.coachMemory.preferences,
    ...overrides
  };
  persist();
  ui.coachPlan = generateCoachSession(state, {
    ...state.coachMemory.preferences,
    referenceDateISO: ui.coachTargetDate
  });
}

function startWorkoutFromCoachPlan(plan) {
  if (!plan) return;
  if (!state.coachMemory) {
    state.coachMemory = {
      preferences: { durationMin: 45, focus: 'auto', goalMode: 'hypertrophy', equipment: 'gym' },
      generatedHistory: []
    };
  }
  state.coachMemory.generatedHistory.unshift({
    id: plan.id,
    createdAt: new Date().toISOString(),
    date: plan.date,
    focus: plan.effectiveFocus,
    durationMin: plan.durationMin,
    goalMode: plan.goalMode,
    title: plan.title,
    exerciseIds: plan.exercises.map((e) => e.exerciseId),
    completedSessionId: null
  });
  if (state.coachMemory.generatedHistory.length > 30) {
    state.coachMemory.generatedHistory.length = 30;
  }
  persist();

  const firstRest = plan.exercises[0]?.restSec || 90;
  stopTimer();
  ui.timerPreset = [60, 90, 120, 180].includes(firstRest) ? firstRest : 90;
  ui.timerSeconds = firstRest;

  ui.activeWorkout = {
    id: uid('str'),
    date: plan.date || todayISO(),
    routineId: null,
    coachPlanId: plan.id,
    title: plan.title,
    notes: plan.contextSummary || '',
    exercises: plan.exercises.map((item) => ({
      exerciseId: item.exerciseId,
      name: item.name,
      coachProg: item.progression,
      sets: Array.from({ length: Math.max(1, item.targetSets) }, () => ({
        weightKg: Number(item.targetWeightKg) || 0,
        reps: Number(item.targetReps) || 8,
        done: false
      }))
    }))
  };
  ui.tab = 'strength';
  render();
}

function startWorkoutFromRoutine(routine) {
  ui.activeWorkout = {
    id: uid('str'),
    date: ui.selectedDate || todayISO(),
    routineId: routine?.id || null,
    title: routine ? routine.name : 'Sesión de fuerza libre',
    notes: '',
    exercises: (routine?.exercises || []).map((item) => {
      const ex = getExerciseById(item.exerciseId);
      const setsCount = Math.max(1, Number(item.targetSets) || 3);
      return {
        exerciseId: item.exerciseId,
        name: ex?.name || item.exerciseId,
        sets: Array.from({ length: setsCount }, () => ({
          weightKg: Number(item.defaultWeightKg) || 0,
          reps: Number(item.targetReps) || 10,
          done: false
        }))
      };
    })
  };
  ui.tab = 'strength';
  render();
}

function finishActiveWorkout() {
  if (!ui.activeWorkout) return;
  const vol = calculateSessionVolumeKg(ui.activeWorkout);
  const completedSets = ui.activeWorkout.exercises.reduce(
    (acc, ex) => acc + ex.sets.filter((s) => s.done).length,
    0
  );
  if (completedSets === 0) {
    showToast('Marca al menos una serie completada antes de guardar.');
    return;
  }
  const cleanExercises = ui.activeWorkout.exercises.map(({ exerciseId, name, sets }) => ({
    exerciseId,
    name,
    sets
  }));
  const savedSession = {
    id: ui.activeWorkout.id,
    date: ui.activeWorkout.date,
    routineId: ui.activeWorkout.routineId || null,
    coachPlanId: ui.activeWorkout.coachPlanId || null,
    title: ui.activeWorkout.title,
    notes: ui.activeWorkout.notes || '',
    exercises: cleanExercises,
    totalVolumeKg: vol
  };
  state.strengthSessions.unshift(savedSession);

  if (ui.activeWorkout.coachPlanId && state.coachMemory?.generatedHistory) {
    const histEntry = state.coachMemory.generatedHistory.find(
      (h) => h.id === ui.activeWorkout.coachPlanId
    );
    if (histEntry) histEntry.completedSessionId = savedSession.id;
  }

  // Mark matching planned item if exists
  const matchPlan = state.plannedItems.find(
    (p) => !p.completed && p.kind === 'strength' && p.date === ui.activeWorkout.date
  );
  if (matchPlan) matchPlan.completed = true;
  ui.coachPlan = null;
  persist();
  stopTimer();
  ui.activeWorkout = null;
  showToast(`Sesión guardada (${vol.toLocaleString('es-ES')} kg) · Progresión actualizada`);
}

/* ==================== RENDER HELPERS ==================== */

function renderCalendarTab() {
  const days = Array.from({ length: 7 }, (_, i) => addDaysISO(ui.weekStart, i));
  const series = getWeeklySeries(state.runs, state.strengthSessions, ui.weekStart, 1);
  const wk = series[0] || { runKm: 0, strengthKg: 0, sessions: 0 };

  const dayRuns = state.runs.filter((r) => r.date === ui.selectedDate);
  const dayStrength = state.strengthSessions.filter((s) => s.date === ui.selectedDate);
  const dayPlanned = state.plannedItems.filter((p) => p.date === ui.selectedDate);
  const coachCtx = analyzeTrainingContext(state, ui.selectedDate);

  const stripHtml = days
    .map((d, idx) => {
      const hasRun =
        state.runs.some((r) => r.date === d) ||
        state.plannedItems.some((p) => p.date === d && p.kind === 'running');
      const hasStr =
        state.strengthSessions.some((s) => s.date === d) ||
        state.plannedItems.some((p) => p.date === d && p.kind === 'strength');
      const cls = [
        'day-pill',
        d === ui.selectedDate ? 'selected' : '',
        d === todayISO() ? 'today' : ''
      ]
        .filter(Boolean)
        .join(' ');
      return `
        <button class="${cls}" data-action="select-day" data-date="${d}">
          <span class="dow">${DOW_LABELS[idx]}</span>
          <span class="dom mono">${Number(d.slice(8, 10))}</span>
          <span class="dots">
            ${hasRun ? '<span class="dot run"></span>' : ''}
            ${hasStr ? '<span class="dot strength"></span>' : ''}
          </span>
        </button>`;
    })
    .join('');

  return `
    <section class="kpi-grid" aria-label="Resumen semanal">
      <div class="kpi kpi-run">
        <div class="kpi-label">Running semana</div>
        <div class="kpi-value run mono">${wk.runKm.toFixed(1)} km</div>
      </div>
      <div class="kpi kpi-strength">
        <div class="kpi-label">Fuerza semana</div>
        <div class="kpi-value strength mono">${wk.strengthKg.toLocaleString('es-ES')} kg</div>
      </div>
      <div class="kpi">
        <div class="kpi-label">Sesiones</div>
        <div class="kpi-value mono">${wk.sessions}</div>
      </div>
    </section>

    <section class="card" aria-label="Recomendación del entrenador personal">
      <div class="card-header">
        <div>
          <span class="badge badge-strength">Entrenador Personal · ${ui.selectedDate === todayISO() ? 'Hoy' : ui.selectedDate}</span>
        </div>
        <button class="btn btn-sm" data-action="open-coach-for-day" data-date="${ui.selectedDate}">Personalizar ${ICONS.arrowRight}</button>
      </div>
      <div class="coach-recap">${esc(coachCtx.yesterdayRecap)}</div>
      <h2 class="coach-headline">${esc(coachCtx.headline)}</h2>
      <p class="coach-rationale">${esc(coachCtx.rationale)}</p>
      <div class="action-row">
        <button class="btn btn-strength btn-grow" data-action="coach-quick-generate" data-date="${ui.selectedDate}" data-mins="${coachCtx.recommendedMinutes}">
          Crear sesión recomendada (${coachCtx.recommendedMinutes} min)
        </button>
      </div>
    </section>

    <section class="card">
      <div class="card-header">
        <div>
          <h2 class="card-title">Semana del ${ui.weekStart.slice(8, 10)}/${ui.weekStart.slice(5, 7)}</h2>
          <p class="card-sub">Toca un día para ver o planificar entrenamientos</p>
        </div>
        <div class="row">
          <button class="btn btn-sm btn-icon" data-action="prev-week" aria-label="Semana anterior">${ICONS.arrowLeft}</button>
          <button class="btn btn-sm" data-action="today-week">Hoy</button>
          <button class="btn btn-sm btn-icon" data-action="next-week" aria-label="Semana siguiente">${ICONS.arrowRight}</button>
        </div>
      </div>
      <div class="week-strip">${stripHtml}</div>
    </section>

    <section class="card">
      <div class="card-header">
        <div>
          <h2 class="card-title">Agenda · ${ui.selectedDate}</h2>
          <p class="card-sub">Planificado y completado este día</p>
        </div>
        <button class="btn btn-sm" data-action="open-plan-modal">+ Planificar</button>
      </div>

      <div class="stack">
        ${
          dayPlanned.length
            ? dayPlanned
                .map(
                  (p) => `
              <div class="list-item">
                <div class="list-item-main">
                  <div class="list-item-head">
                    <span class="badge ${p.kind === 'running' ? 'badge-run' : 'badge-strength'}">
                      ${p.kind === 'running' ? 'Running' : 'Fuerza'}
                    </span>
                    <strong class="list-item-title ${p.completed ? 'is-done' : ''}">
                      ${esc(p.title)}
                    </strong>
                    ${p.targetKm ? `<span class="card-sub mono">(${p.targetKm} km)</span>` : ''}
                  </div>
                </div>
                <div class="list-item-actions">
                  <button class="btn btn-sm" data-action="toggle-plan" data-id="${p.id}">
                    ${p.completed ? `Hecho ${ICONS.check}` : 'Completar'}
                  </button>
                  <button class="btn btn-sm btn-icon btn-ghost" data-action="delete-plan" data-id="${p.id}" aria-label="Eliminar">${ICONS.close}</button>
                </div>
              </div>`
                )
                .join('')
            : ''
        }

        ${dayRuns
          .map(
            (r) => `
          <div class="list-item">
            <div class="list-item-main">
              <div class="list-item-head">
                <span class="badge badge-run">Running</span>
                <strong class="list-item-title">${esc(r.title || 'Carrera')}</strong>
              </div>
              <div class="card-sub mono">${r.distanceKm} km · ${formatDuration(r.durationSec)} · ${formatPace(calculatePaceSecondsPerKm(r.distanceKm, r.durationSec))}</div>
            </div>
            <span class="badge badge-neutral">Registrado</span>
          </div>`
          )
          .join('')}

        ${dayStrength
          .map(
            (s) => `
          <div class="list-item">
            <div class="list-item-main">
              <div class="list-item-head">
                <span class="badge badge-strength">Fuerza</span>
                <strong class="list-item-title">${esc(s.title)}</strong>
              </div>
              <div class="card-sub mono">${s.exercises.length} ejercicios · ${calculateSessionVolumeKg(s).toLocaleString('es-ES')} kg</div>
            </div>
            <span class="badge badge-neutral">Registrado</span>
          </div>`
          )
          .join('')}

        ${
          !dayPlanned.length && !dayRuns.length && !dayStrength.length
            ? `<div class="empty-state">Día libre. Planifica una sesión o registra un entrenamiento directamente.</div>`
            : ''
        }
      </div>

      <div class="action-row">
        <button class="btn btn-strength btn-grow" data-action="quick-strength">Iniciar fuerza</button>
        <button class="btn btn-run btn-grow" data-action="quick-run">Registrar running</button>
      </div>
    </section>
  `;
}

function renderCoachTab() {
  const today = todayISO();
  const tomorrow = addDaysISO(today, 1);
  const prefs = state.coachMemory?.preferences || {
    durationMin: 45,
    focus: 'auto',
    goalMode: 'hypertrophy',
    equipment: 'gym'
  };
  const ctx = analyzeTrainingContext(state, ui.coachTargetDate);
  const plan = ensureCoachPlan();
  const progReport = getCoachProgressionReport(state.strengthSessions, prefs.goalMode);

  const recoveryLabels = {
    fresco: 'Fresco · Listo',
    recuperando: 'Recuperando',
    fatigado: 'Fatigado ayer'
  };

  const renderZonePill = (title, stateKey) => {
    const st = ctx.recovery[stateKey] || 'fresco';
    return `
      <div class="recovery-pill">
        <span class="recovery-zone">${title}</span>
        <span class="recovery-state status-${st}">
          <span class="status-dot"></span>
          ${recoveryLabels[st]}
        </span>
      </div>`;
  };

  return `
    <section class="card" aria-label="Diagnóstico diario del entrenador">
      <div class="card-header">
        <div>
          <h2 class="card-title">Entrenador Personal</h2>
          <p class="card-sub">Prescripción inteligente según tu fatiga de ayer y sobrecarga progresiva</p>
        </div>
        <div class="row">
          <button class="chip ${ui.coachTargetDate === today ? 'active' : ''}" data-action="coach-set-date" data-date="${today}">Hoy</button>
          <button class="chip ${ui.coachTargetDate === tomorrow ? 'active' : ''}" data-action="coach-set-date" data-date="${tomorrow}">Mañana</button>
          ${
            ui.coachTargetDate !== today && ui.coachTargetDate !== tomorrow
              ? `<span class="chip active">${ui.coachTargetDate}</span>`
              : ''
          }
        </div>
      </div>

      <div class="coach-recap">
        ${esc(ctx.yesterdayRecap)}
        ${
          ctx.todayCompletedCount > 0 && ui.coachTargetDate === today
            ? `<div class="coach-today-done">
                ${ICONS.check}
                <span>Ya has registrado ${ctx.todayCompletedCount} sesión hoy. Pulsa «Mañana» arriba para ver qué te toca mañana según el entreno de hoy.</span>
              </div>`
            : ''
        }
      </div>

      <h3 class="coach-headline">${esc(ctx.headline)}</h3>
      <p class="coach-rationale">${esc(ctx.rationale)}</p>

      <div class="recovery-grid" aria-label="Estado de recuperación muscular">
        ${renderZonePill('Pierna y Glúteo', 'lower')}
        ${renderZonePill('Empuje · Pecho', 'push')}
        ${renderZonePill('Tracción · Espalda', 'pull')}
        ${renderZonePill('Core y Postura', 'core')}
      </div>
    </section>

    <section class="card" aria-label="Configurador de sesión por tiempo y objetivo">
      <div class="card-header">
        <div>
          <h2 class="card-title">Diseña tu sesión de hoy</h2>
          <p class="card-sub">Dime cuánto tiempo tienes y qué quieres entrenar</p>
        </div>
      </div>

      <div class="stack">
        <div class="field">
          <label>1. Tiempo disponible</label>
          <div class="time-grid">
            ${COACH_TIME_OPTIONS.map(
              (m) => `
              <button class="time-btn ${Number(prefs.durationMin) === m ? 'active' : ''}" data-action="coach-set-time" data-mins="${m}">
                ${m} min
              </button>`
            ).join('')}
          </div>
        </div>

        <div class="field">
          <label>2. ¿Qué quieres entrenar?</label>
          <div class="focus-grid">
            ${COACH_FOCUS_OPTIONS.map(
              (opt) => `
              <button class="focus-btn ${prefs.focus === opt.id ? 'active' : ''}" data-action="coach-set-focus" data-focus="${opt.id}">
                <strong>${esc(opt.label)}</strong>
                <span>${esc(opt.desc)}</span>
              </button>`
            ).join('')}
          </div>
        </div>

        <div class="form-grid">
          <div class="field">
            <label for="coach-goal-select">3. Método de progresión</label>
            <select id="coach-goal-select" class="select">
              ${COACH_GOAL_MODES.map(
                (g) => `<option value="${g.id}" ${prefs.goalMode === g.id ? 'selected' : ''}>${esc(g.label)}</option>`
              ).join('')}
            </select>
          </div>
          <div class="field">
            <label for="coach-equip-select">4. Material disponible</label>
            <select id="coach-equip-select" class="select">
              ${COACH_EQUIPMENT_MODES.map(
                (eq) => `<option value="${eq.id}" ${prefs.equipment === eq.id ? 'selected' : ''}>${esc(eq.label)}</option>`
              ).join('')}
            </select>
          </div>
        </div>
      </div>
    </section>

    <section class="card" aria-label="Sesión generada por el entrenador">
      <div class="card-header">
        <div>
          <h2 class="card-title">${esc(plan.title)}</h2>
          <p class="card-sub mono">
            ~${plan.estimatedMinutes} min estimados · ${plan.totalSets} series · ${plan.projectedVolumeKg.toLocaleString('es-ES')} kg proyectados
          </p>
        </div>
        <span class="badge badge-strength">${plan.goalLabel}</span>
      </div>

      ${plan.fatigueWarning ? `<div class="coach-warning">${esc(plan.fatigueWarning)}</div>` : ''}

      <div class="stack">
        <div>
          <div class="section-label">Calentamiento específico (5 min)</div>
          <ul class="warmup-list">
            ${plan.warmupSteps.map((step) => `<li>${esc(step)}</li>`).join('')}
          </ul>
        </div>

        <div class="section-label">Bloque principal · Sobrecarga Progresiva</div>

        ${plan.exercises
          .map((item, idx) => {
            const p = item.progression;
            const unit = item.isTimed ? 's' : ' reps';
            const loadStr =
              item.targetWeightKg > 0 ? `${item.targetWeightKg} kg` : 'Peso corporal';
            return `
              <div class="coach-ex-item">
                <div class="coach-ex-top">
                  <div>
                    <span class="mono coach-ex-index">${String(idx + 1).padStart(2, '0')}</span>
                    <strong class="coach-ex-name">${esc(item.name)}</strong>
                    <div class="card-sub">${esc(item.category)} · ${esc(item.equipment)}</div>
                  </div>
                  <span class="badge ${overloadBadgeClass(p.progressionType)}">${esc(p.badgeText)}</span>
                </div>

                <div class="row">
                  <div class="coach-ex-prescription mono">
                    ${item.targetSets} series × ${item.targetReps}${unit} · ${loadStr}
                  </div>
                  <span class="card-sub mono">Descanso: ${item.restSec}s</span>
                </div>

                <div class="coach-ex-meta">
                  <strong>${esc(p.lastSummary)}</strong> — ${esc(p.reason)}
                </div>

                <div class="row">
                  <button class="btn btn-sm" data-action="open-ex-modal" data-id="${item.exerciseId}">Ver técnica</button>
                  <button class="btn btn-sm" data-action="coach-swap-ex" data-idx="${idx}">Cambiar variante ${ICONS.refresh}</button>
                </div>
              </div>`;
          })
          .join('')}
      </div>

      <div class="stack section-gap">
        <button class="btn btn-strength" data-action="coach-start-workout">
          Empezar entrenamiento ahora (${plan.exercises.length} ejercicios)
        </button>
        <div class="row">
          <button class="btn btn-grow" data-action="coach-save-routine">Guardar en mis rutinas</button>
          <button class="btn btn-grow" data-action="coach-schedule-plan">Planificar para ${plan.date}</button>
        </div>
      </div>
    </section>

    <section class="card" aria-label="Memoria de progresión del entrenador">
      <div class="card-header">
        <div>
          <h2 class="card-title">Memoria del Entrenador</h2>
          <p class="card-sub">Historial aprendido por ejercicio y siguiente objetivo de sobrecarga</p>
        </div>
        <span class="badge badge-neutral mono">${progReport.length} ejercicios</span>
      </div>

      ${
        progReport.length > 0
          ? `<div class="stack">
              ${progReport
                .map((r) => {
                  const unit = r.isTimed ? 's' : ' reps';
                  const lastStr = `${r.lastEntry.setsCount}×${r.lastEntry.avgReps}${r.isTimed ? 's' : ''}${
                    r.lastEntry.weightKg > 0 ? ` @ ${r.lastEntry.weightKg} kg` : ''
                  }`;
                  const nextStr = `${r.nextReps}${unit}${
                    r.nextWeightKg > 0 ? ` @ ${r.nextWeightKg} kg` : ''
                  }`;
                  const deltaTag =
                    r.timesTrained > 1 && r.weightDelta > 0
                      ? ` · +${r.weightDelta} kg desde inicio`
                      : '';
                  return `
                    <div class="list-item list-item-top">
                      <div class="list-item-main">
                        <strong class="list-item-title">${esc(r.name)}</strong>
                        <div class="card-sub mono">
                          ${r.timesTrained} ${r.timesTrained === 1 ? 'sesión' : 'sesiones'} · Última: ${lastStr}${deltaTag}
                        </div>
                        <div class="card-sub mono coach-next-goal">
                          Próximo objetivo: <strong>${nextStr}</strong>
                        </div>
                      </div>
                      <span class="badge ${overloadBadgeClass(r.progressionType)}">${esc(r.badgeText)}</span>
                    </div>`;
                })
                .join('')}
            </div>`
          : `<div class="empty-state">
              Todavía no has completado sesiones de fuerza. En cuanto guardes tu primer entrenamiento, el entrenador memorizará tus pesos y repeticiones para calcular tu sobrecarga progresiva sesión tras sesión.
            </div>`
      }
    </section>
  `;
}

function renderStrengthTab() {
  if (ui.activeWorkout) {
    const w = ui.activeWorkout;
    const vol = calculateSessionVolumeKg(w);
    const totalSets = w.exercises.reduce((sum, ex) => sum + ex.sets.length, 0);
    const completedSets = w.exercises.reduce(
      (sum, ex) => sum + ex.sets.filter((s) => s.done).length,
      0
    );
    const progressPct = totalSets > 0 ? Math.round((completedSets / totalSets) * 100) : 0;

    return `
      <section class="timer-bar" aria-label="Temporizador de descanso manual">
        <div>
          <div class="kpi-label">Temporizador de descanso</div>
          <div id="rest-timer-val" class="timer-display mono">${formatDuration(ui.timerSeconds)}</div>
        </div>
        <div class="row">
          <button class="btn btn-sm ${ui.timerPreset === 60 ? 'btn-strength' : ''}" data-action="timer-preset" data-sec="60">60s</button>
          <button class="btn btn-sm ${ui.timerPreset === 90 ? 'btn-strength' : ''}" data-action="timer-preset" data-sec="90">90s</button>
          <button class="btn btn-sm ${ui.timerPreset === 120 ? 'btn-strength' : ''}" data-action="timer-preset" data-sec="120">2m</button>
          <button class="btn btn-sm ${ui.timerPreset === 180 ? 'btn-strength' : ''}" data-action="timer-preset" data-sec="180">3m</button>
          <button class="btn btn-sm btn-run" data-action="timer-toggle">${ui.timerRunning ? 'Pausar' : 'Iniciar'}</button>
          <button class="btn btn-sm btn-icon" data-action="timer-reset" aria-label="Reiniciar temporizador">${ICONS.refresh}</button>
        </div>
      </section>

      <section class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">${esc(w.title)}</h2>
            <p class="card-sub mono">${w.date} · Volumen completado: ${vol.toLocaleString('es-ES')} kg</p>
          </div>
          <div class="row">
            <button class="btn btn-sm btn-danger" data-action="cancel-workout">Cancelar</button>
            <button class="btn btn-sm btn-strength" data-action="finish-workout">Guardar sesión</button>
          </div>
        </div>

        <div class="wk-progress-wrap" aria-label="Progreso de series completadas">
          <div class="wk-progress-meta mono">
            <span>Series completadas</span>
            <span>${completedSets}/${totalSets} (${progressPct}%)</span>
          </div>
          <div class="wk-progress-track">
            <div class="wk-progress-fill" style="width:${progressPct}%;"></div>
          </div>
        </div>

        <div class="stack">
          ${w.exercises
            .map((ex, exIdx) => {
              const prog =
                ex.coachProg ||
                getExerciseProgression(
                  ex.exerciseId,
                  state.strengthSessions,
                  state.coachMemory?.preferences?.goalMode || 'hypertrophy'
                );
              const isTimed = Boolean(COACH_EX_META[ex.exerciseId]?.isTimed);
              const unit = isTimed ? 's' : ' reps';
              const targetSummary = `${prog.targetReps}${unit}${
                prog.targetWeightKg > 0 ? ` × ${prog.targetWeightKg} kg` : ''
              }`;
              const hasMismatch = ex.sets.some(
                (s) =>
                  !s.done &&
                  (Number(s.weightKg) !== Number(prog.targetWeightKg) ||
                    Number(s.reps) !== Number(prog.targetReps))
              );
              return `
            <article class="wk-ex-card">
              <div class="row">
                <strong class="wk-ex-title">${esc(ex.name)}</strong>
                <div class="row">
                  <button class="btn btn-sm" data-action="open-ex-modal" data-id="${ex.exerciseId}">Ver técnica</button>
                  <button class="btn btn-sm btn-icon btn-ghost" data-action="remove-wk-ex" data-idx="${exIdx}" aria-label="Quitar ejercicio">${ICONS.close}</button>
                </div>
              </div>
              <div class="wk-coach-bar">
                <div class="wk-coach-info">
                  <span class="badge ${overloadBadgeClass(prog.progressionType)}">${esc(prog.badgeText)}</span>
                  <span class="mono">${esc(prog.lastSummary)} ${ICONS.arrowRight} Meta hoy: <strong>${targetSummary}</strong></span>
                </div>
                ${
                  prog.hasHistory && hasMismatch
                    ? `<button class="btn btn-sm" data-action="apply-wk-overload" data-ex="${exIdx}">Aplicar meta</button>`
                    : ''
                }
              </div>
              <table class="set-table">
                <thead>
                  <tr><th>Serie</th><th>Peso (kg)</th><th>${isTimed ? 'Segs' : 'Reps'}</th><th>OK</th><th></th></tr>
                </thead>
                <tbody>
                  ${ex.sets
                    .map(
                      (set, setIdx) => `
                    <tr class="${set.done ? 'set-row is-done' : 'set-row'}">
                      <td class="mono set-num">#${setIdx + 1}</td>
                      <td><input class="set-input" type="number" inputmode="decimal" min="0" step="0.5" value="${set.weightKg}" data-wk-input="weightKg" data-ex="${exIdx}" data-set="${setIdx}" aria-label="Peso kg" /></td>
                      <td><input class="set-input" type="number" inputmode="numeric" min="0" step="1" value="${set.reps}" data-wk-input="reps" data-ex="${exIdx}" data-set="${setIdx}" aria-label="Repeticiones" /></td>
                      <td>
                        <button class="check-btn ${set.done ? 'done' : ''}" data-action="toggle-set" data-ex="${exIdx}" data-set="${setIdx}" aria-label="Marcar serie">
                          ${set.done ? ICONS.check : ''}
                        </button>
                      </td>
                      <td>
                        <button class="btn btn-sm btn-icon btn-ghost" data-action="remove-set" data-ex="${exIdx}" data-set="${setIdx}" aria-label="Quitar serie">${ICONS.minus}</button>
                      </td>
                    </tr>`
                    )
                    .join('')}
                </tbody>
              </table>
              <div class="wk-ex-footer">
                <button class="btn btn-sm" data-action="add-set" data-ex="${exIdx}">+ Añadir serie</button>
              </div>
            </article>`;
            })
            .join('')}
        </div>

        <div class="action-row">
          <select id="add-wk-ex-select" class="select btn-grow">
            ${renderExerciseOptions()}
          </select>
          <button class="btn" data-action="add-wk-ex">+ Ejercicio</button>
        </div>
      </section>
    `;
  }

  if (ui.editingRoutine) {
    const rt = ui.editingRoutine;
    return `
      <section class="card">
        <div class="card-header">
          <h2 class="card-title">${rt.isNew ? 'Nueva rutina' : 'Editar rutina'}</h2>
          <button class="btn btn-sm" data-action="close-routine-editor">Volver</button>
        </div>
        <div class="form-grid">
          <div class="field full">
            <label for="rt-name">Nombre de la rutina</label>
            <input id="rt-name" class="input" value="${esc(rt.name)}" placeholder="Ej. Full Body Corredor" />
          </div>
          <div class="field full">
            <label for="rt-notes">Notas</label>
            <input id="rt-notes" class="input" value="${esc(rt.notes || '')}" placeholder="Objetivo o recordatorios" />
          </div>
        </div>
        <div class="stack section-gap">
          ${rt.exercises
            .map((item, idx) => {
              const ex = getExerciseById(item.exerciseId);
              return `
                <div class="list-item">
                  <div class="list-item-main">
                    <strong class="list-item-title">${esc(ex?.name || item.exerciseId)}</strong>
                    <div class="card-sub mono">${item.targetSets} series × ${item.targetReps} reps · ${item.defaultWeightKg} kg</div>
                  </div>
                  <button class="btn btn-sm btn-icon btn-ghost" data-action="rt-remove-ex" data-idx="${idx}" aria-label="Quitar ejercicio">${ICONS.close}</button>
                </div>`;
            })
            .join('')}
        </div>
        <div class="form-grid form-divider">
          <div class="field full">
            <label for="rt-add-ex">Añadir ejercicio</label>
            <select id="rt-add-ex" class="select">
              ${renderExerciseOptions()}
            </select>
          </div>
          <div class="field">
            <label for="rt-add-sets">Series</label>
            <input id="rt-add-sets" class="input mono" type="number" inputmode="numeric" min="1" value="3" />
          </div>
          <div class="field">
            <label for="rt-add-reps">Reps objetivo</label>
            <input id="rt-add-reps" class="input mono" type="number" inputmode="numeric" min="1" value="10" />
          </div>
          <div class="field">
            <label for="rt-add-kg">Peso inicial (kg)</label>
            <input id="rt-add-kg" class="input mono" type="number" inputmode="decimal" min="0" step="2.5" value="20" />
          </div>
          <div class="field field-end">
            <button class="btn" data-action="rt-add-ex-btn">+ Añadir a la rutina</button>
          </div>
        </div>
        <div class="action-row">
          <button class="btn btn-strength btn-grow" data-action="save-routine">Guardar rutina</button>
        </div>
      </section>
    `;
  }

  return `
    <section class="card">
      <div class="card-header">
        <div>
          <h2 class="card-title">Mis Rutinas de Fuerza</h2>
          <p class="card-sub">Plantillas editables listas para entrenar en el gimnasio</p>
        </div>
        <div class="row">
          <button class="btn btn-sm" data-action="new-routine">+ Nueva rutina</button>
          <button class="btn btn-sm btn-strength" data-action="start-free-workout">Sesión libre</button>
        </div>
      </div>

      <div class="stack">
        ${state.routines
          .map(
            (rt) => `
          <div class="list-item list-item-top">
            <div class="list-item-main">
              <strong class="list-item-title">${esc(rt.name)}</strong>
              ${rt.notes ? `<p class="card-sub">${esc(rt.notes)}</p>` : ''}
              <div class="card-sub">
                ${rt.exercises.map((e) => esc(getExerciseById(e.exerciseId)?.name || e.exerciseId)).join(' · ')}
              </div>
            </div>
            <div class="list-item-actions">
              <button class="btn btn-sm btn-strength" data-action="start-routine" data-id="${rt.id}">Entrenar</button>
              <button class="btn btn-sm" data-action="edit-routine" data-id="${rt.id}">Editar</button>
              <button class="btn btn-sm btn-icon btn-ghost" data-action="delete-routine" data-id="${rt.id}" aria-label="Borrar rutina">${ICONS.close}</button>
            </div>
          </div>`
          )
          .join('')}
      </div>
    </section>
  `;
}

function renderRunningTab() {
  const d = ui.runDraft;
  const distNum = Number(d.distanceKm) || 0;
  const durSec = parseDurationToSeconds(d.durationStr);
  const pacePreview = formatPace(calculatePaceSecondsPerKm(distNum, durSec));

  return `
    <section class="card">
      <div class="card-header">
        <div>
          <h2 class="card-title">Registrar Carrera</h2>
          <p class="card-sub">Manual rápido o importando un archivo .gpx de tu reloj</p>
        </div>
        <label class="btn btn-sm" for="gpx-file-input">
          Importar .GPX
          <input id="gpx-file-input" type="file" accept=".gpx,application/gpx+xml,text/xml" hidden />
        </label>
      </div>

      <form id="run-form" class="form-grid">
        <div class="field">
          <label for="run-date">Fecha</label>
          <input id="run-date" class="input" type="date" value="${esc(d.date)}" required />
        </div>
        <div class="field">
          <label for="run-type">Tipo de sesión</label>
          <select id="run-type" class="select">
            ${RUN_TYPES.map((t) => `<option value="${t.id}" ${d.type === t.id ? 'selected' : ''}>${t.label}</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label for="run-dist">Distancia (km)</label>
          <input id="run-dist" class="input mono" type="number" inputmode="decimal" step="0.01" min="0.1" placeholder="Ej. 8.5" value="${esc(d.distanceKm)}" required />
        </div>
        <div class="field">
          <label for="run-dur">Tiempo (MM:SS o H:MM:SS)</label>
          <input id="run-dur" class="input mono" type="text" placeholder="Ej. 42:30" value="${esc(d.durationStr)}" required />
        </div>
        <div class="field">
          <label>Ritmo calculado</label>
          <div id="run-pace-preview" class="input mono pace-readout">${pacePreview}</div>
        </div>
        <div class="field">
          <label for="run-feeling">Sensaciones (1–5)</label>
          <select id="run-feeling" class="select">
            ${FEELINGS.map((f) => `<option value="${f.value}" ${Number(d.feeling) === f.value ? 'selected' : ''}>${f.value} — ${f.label}</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label for="run-title">Título (opcional)</label>
          <input id="run-title" class="input" type="text" placeholder="Ej. Rodaje parque" value="${esc(d.title)}" />
        </div>
        <div class="field">
          <label for="run-ele">Desnivel positivo (m)</label>
          <input id="run-ele" class="input mono" type="number" inputmode="numeric" min="0" placeholder="Opcional" value="${esc(d.elevationGainM)}" />
        </div>
        <div class="field full">
          <label for="run-notes">Notas</label>
          <input id="run-notes" class="input" type="text" placeholder="Zapatillas, pulso medio, terreno..." value="${esc(d.notes)}" />
        </div>
        <div class="field full">
          <button type="submit" class="btn btn-run">Guardar carrera</button>
        </div>
      </form>
    </section>

    <section class="card">
      <div class="card-header">
        <h2 class="card-title">Últimas carreras</h2>
        <span class="badge badge-run mono">${state.runs.length} total</span>
      </div>
      <div class="stack">
        ${
          state.runs.length
            ? state.runs
                .slice(0, 10)
                .map((r) => {
                  const typeObj = RUN_TYPES.find((t) => t.id === r.type) || RUN_TYPES[0];
                  return `
                    <div class="list-item">
                      <div class="list-item-main">
                        <div class="list-item-head">
                          <span class="badge badge-run">${typeObj.label}</span>
                          <strong class="list-item-title">${esc(r.title || typeObj.label)}</strong>
                        </div>
                        <div class="card-sub mono">
                          ${r.date} · ${r.distanceKm} km · ${formatDuration(r.durationSec)} · ${formatPace(calculatePaceSecondsPerKm(r.distanceKm, r.durationSec))}
                          ${r.elevationGainM ? ` · +${r.elevationGainM}m` : ''}
                        </div>
                      </div>
                      <button class="btn btn-sm btn-icon btn-ghost" data-action="delete-run" data-id="${r.id}" aria-label="Eliminar carrera">${ICONS.close}</button>
                    </div>`;
                })
                .join('')
            : `<div class="empty-state">Aún no has registrado ninguna carrera.</div>`
        }
      </div>
    </section>
  `;
}

/** <option> list for exercise pickers, grouped by muscle group. */
function renderExerciseOptions() {
  return EXERCISE_CATEGORIES.filter((c) => c !== 'Todos' && c !== 'Corredores')
    .map(
      (cat) =>
        `<optgroup label="${esc(cat)}">${EXERCISES.filter((e) => e.category === cat)
          .map((e) => `<option value="${e.id}">${esc(e.name)}</option>`)
          .join('')}</optgroup>`
    )
    .join('');
}

function renderExercisesTab() {
  const q = ui.exSearch.trim().toLowerCase();
  const filtered = EXERCISES.filter((ex) => {
    const catOk = matchesExerciseCategory(ex, ui.exCategory);
    const textOk =
      !q ||
      ex.name.toLowerCase().includes(q) ||
      ex.muscles.some((m) => m.toLowerCase().includes(q));
    return catOk && textOk;
  });

  return `
    <section class="card">
      <div class="card-header">
        <div>
          <h2 class="card-title">Catálogo de Ejercicios</h2>
          <p class="card-sub">Vídeo en bucle continuo + cámara lenta + enlace técnico a YouTube</p>
        </div>
        <span class="badge badge-neutral mono">${filtered.length}/${EXERCISES.length}</span>
      </div>
      <div class="stack">
        <input id="ex-search-input" class="input" type="search" placeholder="Buscar por ejercicio o músculo (ej. glúteos, sentadilla)..." value="${esc(ui.exSearch)}" />
        <div class="chip-row">
          ${EXERCISE_CATEGORIES.map(
            (cat) => `<button class="chip ${ui.exCategory === cat ? 'active' : ''}" data-action="ex-cat" data-cat="${cat}">${cat}</button>`
          ).join('')}
        </div>
      </div>
    </section>

    ${
      filtered.length
        ? `<section class="exercise-grid">
            ${filtered
              .map((ex) => {
                const customGif = state.customExerciseLinks?.[ex.id]?.customGifUrl;
                return `
                  <article class="exercise-card">
                    <div class="demo-stage">
                      ${renderExerciseDemo(ex, customGif, 'loop')}
                    </div>
                    <div class="exercise-card-body">
                      <div class="row">
                        <span class="badge badge-strength">${ex.category}</span>
                        <span class="card-sub">${ex.equipment}</span>
                      </div>
                      <strong class="exercise-card-title">${esc(ex.name)}</strong>
                      <div class="card-sub">${ex.muscles.join(' · ')}</div>
                      <div class="exercise-card-footer">
                        <button class="btn btn-sm btn-grow" data-action="open-ex-modal" data-id="${ex.id}">Ver técnica y vídeo</button>
                      </div>
                    </div>
                  </article>`;
              })
              .join('')}
          </section>`
        : `<section class="empty-state">No hay ejercicios que coincidan con «${esc(ui.exSearch || ui.exCategory)}». Prueba con otro filtro o búsqueda.</section>`
    }
  `;
}

function renderProgressTab() {
  const weeks = getWeeklySeries(state.runs, state.strengthSessions, todayISO(), 6);
  const maxKm = Math.max(5, ...weeks.map((w) => w.runKm));
  const maxKg = Math.max(500, ...weeks.map((w) => w.strengthKg));
  const prs = computePersonalRecords(state.runs, state.strengthSessions);

  const combined = [
    ...state.runs.map((r) => ({ kind: 'running', date: r.date, item: r })),
    ...state.strengthSessions.map((s) => ({ kind: 'strength', date: s.date, item: s }))
  ]
    .filter((entry) => ui.historyFilter === 'all' || entry.kind === ui.historyFilter)
    .sort((a, b) => b.date.localeCompare(a.date));

  return `
    <section class="card">
      <div class="card-header">
        <div>
          <h2 class="card-title">Volumen Semanal · Running (km)</h2>
          <p class="card-sub">Últimas 6 semanas</p>
        </div>
      </div>
      <div class="bar-chart">
        ${weeks
          .map((w) => {
            const pct = Math.round((w.runKm / maxKm) * 100);
            return `
              <div class="bar-col">
                <span class="bar-val mono">${w.runKm > 0 ? w.runKm.toFixed(1) : '0'}</span>
                <div class="bar-track"><div class="bar-fill run" style="height:${pct}%;"></div></div>
                <span class="bar-lbl mono">${w.label}</span>
              </div>`;
          })
          .join('')}
      </div>
    </section>

    <section class="card">
      <div class="card-header">
        <div>
          <h2 class="card-title">Volumen Semanal · Fuerza (kg)</h2>
          <p class="card-sub">Tonelaje total levantado (series × reps × kg)</p>
        </div>
      </div>
      <div class="bar-chart">
        ${weeks
          .map((w) => {
            const pct = Math.round((w.strengthKg / maxKg) * 100);
            const labelVal = w.strengthKg >= 1000 ? `${(w.strengthKg / 1000).toFixed(1)}t` : `${w.strengthKg}`;
            return `
              <div class="bar-col">
                <span class="bar-val mono">${labelVal}</span>
                <div class="bar-track"><div class="bar-fill strength" style="height:${pct}%;"></div></div>
                <span class="bar-lbl mono">${w.label}</span>
              </div>`;
          })
          .join('')}
      </div>
    </section>

    <section class="card">
      <div class="card-header">
        <h2 class="card-title">Récords Personales (PRs)</h2>
      </div>
      <div class="stack">
        <div class="list-item">
          <div>
            <span class="badge badge-run">Running · Mayor distancia</span>
            <div class="card-sub">${prs.longestRun ? prs.longestRun.date : 'Sin registros aún'}</div>
          </div>
          <strong class="mono">${prs.longestRun ? `${prs.longestRun.distanceKm} km` : '—'}</strong>
        </div>
        <div class="list-item">
          <div>
            <span class="badge badge-run">Running · Mejor ritmo</span>
            <div class="card-sub">${prs.fastestRun ? `${prs.fastestRun.distanceKm} km · ${prs.fastestRun.date}` : 'Sin registros aún'}</div>
          </div>
          <strong class="mono">${prs.fastestRun ? formatPace(prs.fastestRun.paceSecPerKm) : '—'}</strong>
        </div>
        ${prs.strengthPRs
          .slice(0, 6)
          .map(
            (pr) => `
          <div class="list-item">
            <div class="list-item-main">
              <div class="list-item-head">
                <span class="badge badge-strength">Fuerza</span>
                <strong class="list-item-title">${esc(pr.exerciseName)}</strong>
              </div>
              <div class="card-sub">${pr.date}</div>
            </div>
            <strong class="mono">${pr.weightKg} kg × ${pr.reps}</strong>
          </div>`
          )
          .join('')}
      </div>
    </section>

    <section class="card">
      <div class="card-header">
        <h2 class="card-title">Historial</h2>
        <div class="row">
          <button class="chip ${ui.historyFilter === 'all' ? 'active' : ''}" data-action="hist-filter" data-filter="all">Todos</button>
          <button class="chip ${ui.historyFilter === 'running' ? 'active' : ''}" data-action="hist-filter" data-filter="running">Running</button>
          <button class="chip ${ui.historyFilter === 'strength' ? 'active' : ''}" data-action="hist-filter" data-filter="strength">Fuerza</button>
        </div>
      </div>
      <div class="stack">
        ${
          combined.length
            ? combined
                .slice(0, 20)
                .map((entry) =>
                  entry.kind === 'running'
                    ? `<div class="list-item">
                        <div class="list-item-main">
                          <div class="list-item-head">
                            <span class="badge badge-run">Running</span>
                            <strong class="list-item-title">${esc(entry.item.title || 'Carrera')}</strong>
                          </div>
                          <div class="card-sub mono">${entry.date} · ${entry.item.distanceKm} km · ${formatPace(calculatePaceSecondsPerKm(entry.item.distanceKm, entry.item.durationSec))}</div>
                        </div>
                        <button class="btn btn-sm btn-icon btn-ghost" data-action="delete-run" data-id="${entry.item.id}" aria-label="Eliminar carrera">${ICONS.close}</button>
                      </div>`
                    : `<div class="list-item">
                        <div class="list-item-main">
                          <div class="list-item-head">
                            <span class="badge badge-strength">Fuerza</span>
                            <strong class="list-item-title">${esc(entry.item.title)}</strong>
                          </div>
                          <div class="card-sub mono">${entry.date} · ${calculateSessionVolumeKg(entry.item).toLocaleString('es-ES')} kg</div>
                        </div>
                        <button class="btn btn-sm btn-icon btn-ghost" data-action="delete-strength" data-id="${entry.item.id}" aria-label="Eliminar sesión">${ICONS.close}</button>
                      </div>`
                )
                .join('')
            : `<div class="empty-state">Aún no hay entrenamientos guardados.</div>`
        }
      </div>
    </section>

    <section class="card">
      <div class="card-header">
        <div>
          <h2 class="card-title">Copia de Seguridad (JSON)</h2>
          <p class="card-sub">Tus datos viven en este dispositivo. Exporta o restaura cuando quieras.</p>
        </div>
      </div>
      <div class="row">
        <button class="btn btn-grow" data-action="export-json">Exportar JSON</button>
        <label class="btn btn-grow" for="import-json-input">
          Importar JSON
          <input id="import-json-input" type="file" accept=".json,application/json" hidden />
        </label>
      </div>
    </section>
  `;
}

function renderExerciseModal() {
  if (!ui.modalExerciseId) return '';
  const ex = getExerciseById(ui.modalExerciseId);
  if (!ex) return '';
  const custom = state.customExerciseLinks?.[ex.id] || {};
  const ytUrl = getExerciseYoutubeUrl(ex, state.customExerciseLinks);
  const embedUrl = extractYoutubeEmbedUrl(custom.youtubeUrl || '');

  return `
    <div class="modal-backdrop" data-action="close-modal">
      <div class="modal" role="dialog" aria-modal="true" aria-label="${esc(ex.name)}">
        <div class="card-header">
          <div>
            <h2 class="card-title">${esc(ex.name)}</h2>
            <p class="card-sub">${ex.category} · ${ex.muscles.join(', ')}</p>
          </div>
          <button class="btn btn-sm" data-action="close-modal">Cerrar</button>
        </div>

        <div class="demo-stage demo-stage-modal">
          ${renderExerciseDemo(ex, custom.customGifUrl || '', ui.demoFrameMode, true)}
        </div>

        ${
          !custom.customGifUrl || /\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(custom.customGifUrl)
            ? `<div class="demo-controls">
                <button class="btn btn-sm btn-grow ${ui.demoFrameMode === 'loop' ? 'btn-strength' : ''}" data-action="set-demo-mode" data-mode="loop">${ICONS.play} Vídeo bucle</button>
                <button class="btn btn-sm btn-grow ${ui.demoFrameMode === 'slow' ? 'btn-strength' : ''}" data-action="set-demo-mode" data-mode="slow">0.5× Lento</button>
                ${
                  !custom.customGifUrl
                    ? `<button class="btn btn-sm btn-grow ${ui.demoFrameMode === 'start' ? 'btn-strength' : ''}" data-action="set-demo-mode" data-mode="start">Fase 1</button>
                       <button class="btn btn-sm btn-grow ${ui.demoFrameMode === 'end' ? 'btn-strength' : ''}" data-action="set-demo-mode" data-mode="end">Fase 2</button>`
                    : ''
                }
              </div>`
            : ''
        }

        <div class="stack">
          <div>
            <strong class="cues-title">Claves de ejecución</strong>
            <ul class="cues-list">
              ${ex.cues.map((c) => `<li>${esc(c)}</li>`).join('')}
            </ul>
          </div>

          ${
            embedUrl
              ? `<div class="yt-embed-wrap">
                  <iframe src="${esc(embedUrl)}" title="Vídeo técnico de ${esc(ex.name)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>
                </div>`
              : ''
          }

          <div class="row">
            <a class="btn btn-run btn-grow" href="${esc(ytUrl)}" target="_blank" rel="noopener noreferrer">
              Abrir en YouTube ${ICONS.external}
            </a>
            <button class="btn" data-action="copy-yt-url" data-url="${esc(ytUrl)}">
              Copiar enlace
            </button>
          </div>
          <p class="modal-note">
            En la vista previa integrada el navegador puede bloquear pestañas externas; usa <strong>Copiar enlace</strong> o pega abajo una URL directa de YouTube para ver el vídeo incrustado aquí.
          </p>

          <details class="custom-media-box">
            <summary>Personalizar vídeo o enlace de YouTube</summary>
            <div class="stack">
              <div class="field">
                <label for="custom-yt-input">Enlace personalizado de YouTube (se incrusta aquí si es un vídeo)</label>
                <input id="custom-yt-input" class="input" type="url" placeholder="https://www.youtube.com/watch?v=..." value="${esc(custom.youtubeUrl || '')}" />
              </div>
              <div class="field">
                <label for="custom-gif-input">URL de vídeo en bucle (.mp4 / .webm) o GIF personalizado (opcional)</label>
                <input id="custom-gif-input" class="input" type="url" placeholder="https://.../ejercicio.mp4" value="${esc(custom.customGifUrl || '')}" />
              </div>
              <button class="btn btn-sm" data-action="save-custom-media" data-id="${ex.id}">Guardar enlaces personalizados</button>
            </div>
          </details>
        </div>
      </div>
    </div>
  `;
}

function renderPlanModal() {
  if (!ui.showPlanModal) return '';
  return `
    <div class="modal-backdrop" data-action="close-plan-modal">
      <div class="modal" role="dialog" aria-modal="true" aria-label="Planificar sesión">
        <div class="card-header">
          <h2 class="card-title">Planificar para ${ui.selectedDate}</h2>
          <button class="btn btn-sm" data-action="close-plan-modal">Cerrar</button>
        </div>
        <form id="plan-form" class="form-grid">
          <div class="field full">
            <label for="plan-kind">Tipo</label>
            <select id="plan-kind" class="select">
              <option value="strength">Fuerza</option>
              <option value="running">Running</option>
            </select>
          </div>
          <div class="field full">
            <label for="plan-title">Título</label>
            <input id="plan-title" class="input" placeholder="Ej. Fuerza Base o Rodaje 8 km" required />
          </div>
          <div class="field full">
            <label for="plan-km">Distancia objetivo en km (solo running, opcional)</label>
            <input id="plan-km" class="input mono" type="number" inputmode="decimal" step="0.5" min="0" placeholder="Ej. 8" />
          </div>
          <div class="field full">
            <button type="submit" class="btn btn-strength">Añadir al calendario</button>
          </div>
        </form>
      </div>
    </div>
  `;
}

let exerciseVideoObserver = null;

function startExerciseVideo(vid) {
  const rate = Number(vid.dataset.playbackRate) || 1;
  vid.playbackRate = rate;
  const p = vid.play();
  if (p && typeof p.catch === 'function') p.catch(() => {});
}

function syncExerciseVideos(root) {
  const videos = root.querySelectorAll('video.exercise-video');
  if (exerciseVideoObserver) exerciseVideoObserver.disconnect();
  exerciseVideoObserver =
    typeof IntersectionObserver === 'function'
      ? new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              const vid = entry.target;
              if (entry.isIntersecting) startExerciseVideo(vid);
              else if (!vid.paused) vid.pause();
            });
          },
          { rootMargin: '120px 0px', threshold: 0.15 }
        )
      : null;

  videos.forEach((vid) => {
    vid.loop = true;
    vid.muted = true;
    vid.defaultMuted = true;
    vid.playsInline = true;
    const rate = Number(vid.dataset.playbackRate) || 1;
    vid.playbackRate = rate;
    vid.addEventListener(
      'loadedmetadata',
      () => {
        vid.playbackRate = rate;
      },
      { once: true }
    );
    // Guarantee continuous looping even on browsers where native `loop` stalls
    vid.addEventListener('ended', () => {
      vid.currentTime = 0;
      startExerciseVideo(vid);
    });
    if (vid.hasAttribute('autoplay') || !exerciseVideoObserver) startExerciseVideo(vid);
    else exerciseVideoObserver.observe(vid);
  });
}

/* ==================== MAIN RENDER ==================== */

function render() {
  applyTheme();
  const root = document.getElementById('app');
  if (!root) return;

  const contentMap = {
    calendar: renderCalendarTab,
    coach: renderCoachTab,
    strength: renderStrengthTab,
    running: renderRunningTab,
    exercises: renderExercisesTab,
    progress: renderProgressTab
  };

  root.innerHTML = `
    <div class="app-shell">
      <header class="topbar">
        <div class="brand">
          <div class="brand-mark" aria-hidden="true">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
              <path d="M3 17l4.5-8 4 5.5L15 9.5 20 17" stroke="var(--run)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
              <circle cx="19" cy="6" r="2.5" fill="var(--strength)"/>
            </svg>
          </div>
          <div>
            <h1>RunLift</h1>
            <span>Running &amp; Fuerza · Offline</span>
          </div>
        </div>
        <div class="topbar-actions">
          <button class="icon-btn" data-action="toggle-theme" aria-label="Cambiar tema">
            ${state.theme === 'dark' ? `${ICONS.sun} Claro` : `${ICONS.moon} Oscuro`}
          </button>
        </div>
      </header>

      <main class="main-content">
        ${(contentMap[ui.tab] || renderCalendarTab)()}
      </main>

      <nav class="bottom-nav" aria-label="Navegación principal">
        <button class="nav-item ${ui.tab === 'calendar' ? 'active' : ''}" data-action="nav" data-tab="calendar">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="3"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
          Semana
        </button>
        <button class="nav-item ${ui.tab === 'coach' ? 'active' : ''}" data-action="nav" data-tab="coach">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2l2.4 5.2L20 8l-4 4 .9 5.6L12 15l-4.9 2.6L8 12 4 8l5.6-.8L12 2z"/></svg>
          Coach
        </button>
        <button class="nav-item ${ui.tab === 'strength' ? 'active' : ''} ${ui.activeWorkout ? 'has-live' : ''}" data-action="nav" data-tab="strength">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6.5 6.5v11M17.5 6.5v11M3 9.5v5M21 9.5v5M6.5 12h11"/></svg>
          Fuerza
        </button>
        <button class="nav-item ${ui.tab === 'running' ? 'active' : ''}" data-action="nav" data-tab="running">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M13 4a2 2 0 1 0 4 0 2 2 0 1 0-4 0M7 21l3-6 4 2 2 4M10 15l2-5 4 2 3-2M7 11l3-2"/></svg>
          Running
        </button>
        <button class="nav-item ${ui.tab === 'exercises' ? 'active' : ''}" data-action="nav" data-tab="exercises">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><polygon points="10 8 16 12 10 16 10 8"/></svg>
          Ejercicios
        </button>
        <button class="nav-item ${ui.tab === 'progress' ? 'active' : ''}" data-action="nav" data-tab="progress">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>
          Progreso
        </button>
      </nav>
    </div>

    ${renderExerciseModal()}
    ${renderPlanModal()}
    ${ui.toast ? `<div class="toast" role="status">${esc(ui.toast)}</div>` : ''}
  `;

  syncExerciseVideos(root);
}

/* ==================== EVENT DELEGATION ==================== */

document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape' || (!ui.modalExerciseId && !ui.showPlanModal)) return;
  ui.modalExerciseId = null;
  ui.showPlanModal = false;
  render();
});

document.addEventListener('click', (e) => {
  const target = e.target.closest('[data-action]');
  if (!target) return;
  const action = target.dataset.action;

  // Clicks inside a modal bubble up to its backdrop; only close when the
  // backdrop itself (the dimmed area outside the dialog) was clicked.
  if (target.classList.contains('modal-backdrop') && e.target !== target) return;

  switch (action) {
    case 'nav':
      ui.tab = target.dataset.tab;
      render();
      break;
    case 'toggle-theme':
      state.theme = state.theme === 'dark' ? 'light' : 'dark';
      persist();
      render();
      break;
    case 'select-day':
      ui.selectedDate = target.dataset.date;
      render();
      break;
    case 'prev-week':
      ui.weekStart = addDaysISO(ui.weekStart, -7);
      ui.selectedDate = ui.weekStart;
      render();
      break;
    case 'next-week':
      ui.weekStart = addDaysISO(ui.weekStart, 7);
      ui.selectedDate = ui.weekStart;
      render();
      break;
    case 'today-week':
      ui.selectedDate = todayISO();
      ui.weekStart = getWeekStartISO(ui.selectedDate);
      render();
      break;
    case 'open-coach-for-day':
      ui.coachTargetDate = target.dataset.date || todayISO();
      ui.coachPlan = null;
      ui.tab = 'coach';
      render();
      break;
    case 'coach-quick-generate':
      ui.coachTargetDate = target.dataset.date || todayISO();
      regenerateCoachPlan({
        focus: 'auto',
        durationMin: Number(target.dataset.mins) || 45
      });
      ui.tab = 'coach';
      render();
      break;
    case 'coach-set-date':
      ui.coachTargetDate = target.dataset.date || todayISO();
      ui.coachPlan = null;
      render();
      break;
    case 'coach-set-time':
      regenerateCoachPlan({ durationMin: Number(target.dataset.mins) || 45 });
      render();
      break;
    case 'coach-set-focus':
      regenerateCoachPlan({ focus: target.dataset.focus || 'auto' });
      render();
      break;
    case 'coach-swap-ex':
      ui.coachPlan = swapExerciseInCoachPlan(
        ensureCoachPlan(),
        Number(target.dataset.idx),
        state
      );
      render();
      break;
    case 'coach-start-workout':
      startWorkoutFromCoachPlan(ensureCoachPlan());
      break;
    case 'coach-save-routine': {
      const plan = ensureCoachPlan();
      const newRt = {
        id: uid('rt'),
        name: `${plan.focusLabel} (${plan.durationMin} min)`,
        notes: `Generada por el Coach · ${plan.goalLabel}`,
        exercises: plan.exercises.map((item) => ({
          exerciseId: item.exerciseId,
          targetSets: item.targetSets,
          targetReps: item.targetReps,
          defaultWeightKg: item.targetWeightKg
        }))
      };
      state.routines.unshift(newRt);
      persist();
      showToast('Sesión guardada en tus rutinas');
      break;
    }
    case 'coach-schedule-plan': {
      const plan = ensureCoachPlan();
      state.plannedItems.push({
        id: uid('pln'),
        date: plan.date,
        kind: 'strength',
        title: plan.title,
        targetKm: null,
        completed: false
      });
      persist();
      showToast(`Añadida a la agenda del ${plan.date}`);
      break;
    }
    case 'apply-wk-overload': {
      const exIdx = Number(target.dataset.ex);
      const ex = ui.activeWorkout?.exercises[exIdx];
      if (ex) {
        const prog =
          ex.coachProg ||
          getExerciseProgression(
            ex.exerciseId,
            state.strengthSessions,
            state.coachMemory?.preferences?.goalMode || 'hypertrophy'
          );
        ex.sets.forEach((s) => {
          if (!s.done) {
            s.weightKg = prog.targetWeightKg;
            s.reps = prog.targetReps;
          }
        });
        render();
        showToast('Sobrecarga progresiva aplicada');
      }
      break;
    }
    case 'open-plan-modal':
      ui.showPlanModal = true;
      render();
      break;
    case 'close-plan-modal':
      ui.showPlanModal = false;
      render();
      break;
    case 'toggle-plan': {
      const p = state.plannedItems.find((x) => x.id === target.dataset.id);
      if (p) {
        p.completed = !p.completed;
        persist();
        render();
      }
      break;
    }
    case 'delete-plan':
      state.plannedItems = state.plannedItems.filter((x) => x.id !== target.dataset.id);
      persist();
      render();
      break;
    case 'quick-strength':
      ui.tab = 'strength';
      render();
      break;
    case 'quick-run':
      ui.runDraft.date = ui.selectedDate;
      ui.tab = 'running';
      render();
      break;
    case 'start-routine': {
      const rt = state.routines.find((r) => r.id === target.dataset.id);
      if (rt) startWorkoutFromRoutine(rt);
      break;
    }
    case 'start-free-workout':
      startWorkoutFromRoutine(null);
      break;
    case 'cancel-workout':
      stopTimer();
      ui.activeWorkout = null;
      render();
      break;
    case 'finish-workout':
      finishActiveWorkout();
      break;
    case 'timer-preset':
      setTimerPreset(Number(target.dataset.sec));
      break;
    case 'timer-toggle':
      toggleTimer();
      break;
    case 'timer-reset':
      setTimerPreset(ui.timerPreset);
      break;
    case 'toggle-set': {
      const exIdx = Number(target.dataset.ex);
      const setIdx = Number(target.dataset.set);
      const set = ui.activeWorkout?.exercises[exIdx]?.sets[setIdx];
      if (set) {
        set.done = !set.done;
        render();
      }
      break;
    }
    case 'add-set': {
      const ex = ui.activeWorkout?.exercises[Number(target.dataset.ex)];
      if (ex) {
        const last = ex.sets[ex.sets.length - 1] || { weightKg: 20, reps: 10 };
        ex.sets.push({ weightKg: last.weightKg, reps: last.reps, done: false });
        render();
      }
      break;
    }
    case 'remove-set': {
      const ex = ui.activeWorkout?.exercises[Number(target.dataset.ex)];
      if (ex && ex.sets.length > 1) {
        ex.sets.splice(Number(target.dataset.set), 1);
        render();
      }
      break;
    }
    case 'remove-wk-ex':
      ui.activeWorkout?.exercises.splice(Number(target.dataset.idx), 1);
      render();
      break;
    case 'add-wk-ex': {
      const sel = document.getElementById('add-wk-ex-select');
      const ex = getExerciseById(sel?.value);
      if (ex && ui.activeWorkout) {
        const prog = getExerciseProgression(
          ex.id,
          state.strengthSessions,
          state.coachMemory?.preferences?.goalMode || 'hypertrophy'
        );
        ui.activeWorkout.exercises.push({
          exerciseId: ex.id,
          name: ex.name,
          coachProg: prog,
          sets: Array.from({ length: 3 }, () => ({
            weightKg: prog.targetWeightKg,
            reps: prog.targetReps,
            done: false
          }))
        });
        render();
      }
      break;
    }
    case 'new-routine':
      ui.editingRoutine = { id: uid('rt'), name: '', notes: '', exercises: [], isNew: true };
      render();
      break;
    case 'edit-routine': {
      const rt = state.routines.find((r) => r.id === target.dataset.id);
      if (rt) {
        ui.editingRoutine = JSON.parse(JSON.stringify(rt));
        render();
      }
      break;
    }
    case 'close-routine-editor':
      ui.editingRoutine = null;
      render();
      break;
    case 'rt-add-ex-btn': {
      if (!ui.editingRoutine) break;
      const nameEl = document.getElementById('rt-name');
      const notesEl = document.getElementById('rt-notes');
      if (nameEl) ui.editingRoutine.name = nameEl.value;
      if (notesEl) ui.editingRoutine.notes = notesEl.value;
      const exId = document.getElementById('rt-add-ex')?.value;
      const sets = Math.max(1, Number(document.getElementById('rt-add-sets')?.value) || 3);
      const reps = Math.max(1, Number(document.getElementById('rt-add-reps')?.value) || 10);
      const kg = Math.max(0, Number(document.getElementById('rt-add-kg')?.value) || 0);
      if (exId) {
        ui.editingRoutine.exercises.push({
          exerciseId: exId,
          targetSets: sets,
          targetReps: reps,
          defaultWeightKg: kg
        });
        render();
      }
      break;
    }
    case 'rt-remove-ex':
      ui.editingRoutine?.exercises.splice(Number(target.dataset.idx), 1);
      render();
      break;
    case 'save-routine': {
      if (!ui.editingRoutine) break;
      const name = document.getElementById('rt-name')?.value.trim();
      const notes = document.getElementById('rt-notes')?.value.trim() || '';
      if (!name) {
        showToast('Ponle un nombre a la rutina.');
        return;
      }
      const clean = {
        id: ui.editingRoutine.id,
        name,
        notes,
        exercises: ui.editingRoutine.exercises
      };
      const existingIdx = state.routines.findIndex((r) => r.id === clean.id);
      if (existingIdx >= 0) state.routines[existingIdx] = clean;
      else state.routines.unshift(clean);
      persist();
      ui.editingRoutine = null;
      showToast('Rutina guardada');
      break;
    }
    case 'delete-routine':
      state.routines = state.routines.filter((r) => r.id !== target.dataset.id);
      persist();
      showToast('Rutina eliminada');
      break;
    case 'delete-run':
      state.runs = state.runs.filter((r) => r.id !== target.dataset.id);
      ui.coachPlan = null;
      persist();
      showToast('Carrera eliminada');
      break;
    case 'delete-strength':
      state.strengthSessions = state.strengthSessions.filter((s) => s.id !== target.dataset.id);
      ui.coachPlan = null;
      persist();
      showToast('Sesión eliminada');
      break;
    case 'ex-cat':
      ui.exCategory = target.dataset.cat;
      render();
      break;
    case 'open-ex-modal':
      ui.modalExerciseId = target.dataset.id;
      ui.demoFrameMode = 'loop';
      render();
      break;
    case 'close-modal':
      ui.modalExerciseId = null;
      render();
      break;
    case 'set-demo-mode':
      ui.demoFrameMode = target.dataset.mode || 'loop';
      render();
      break;
    case 'copy-yt-url': {
      const url = target.dataset.url || '';
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(url).then(
          () => showToast('Enlace de YouTube copiado'),
          () => showToast(url)
        );
      } else {
        const tmp = document.createElement('input');
        tmp.value = url;
        document.body.appendChild(tmp);
        tmp.select();
        document.execCommand('copy');
        tmp.remove();
        showToast('Enlace de YouTube copiado');
      }
      break;
    }
    case 'save-custom-media': {
      const id = target.dataset.id;
      const yt = document.getElementById('custom-yt-input')?.value.trim() || '';
      const gif = document.getElementById('custom-gif-input')?.value.trim() || '';
      state.customExerciseLinks[id] = { youtubeUrl: yt, customGifUrl: gif };
      persist();
      showToast('Enlaces guardados');
      break;
    }
    case 'hist-filter':
      ui.historyFilter = target.dataset.filter;
      render();
      break;
    case 'export-json': {
      const blob = new Blob([exportStateToJson(state)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `runlift-backup-${todayISO()}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('Copia de seguridad descargada');
      break;
    }
  }
});

document.addEventListener('input', (e) => {
  const el = e.target;
  if (el.dataset?.wkInput && ui.activeWorkout) {
    const exIdx = Number(el.dataset.ex);
    const setIdx = Number(el.dataset.set);
    const set = ui.activeWorkout.exercises[exIdx]?.sets[setIdx];
    if (set) set[el.dataset.wkInput] = Math.max(0, Number(el.value) || 0);
    return;
  }
  if (el.id === 'ex-search-input') {
    ui.exSearch = el.value;
    const pos = el.selectionStart;
    render();
    const next = document.getElementById('ex-search-input');
    if (next) {
      next.focus();
      next.setSelectionRange(pos, pos);
    }
    return;
  }
  if (el.id === 'run-dist' || el.id === 'run-dur') {
    ui.runDraft.distanceKm = document.getElementById('run-dist')?.value || '';
    ui.runDraft.durationStr = document.getElementById('run-dur')?.value || '';
    const paceEl = document.getElementById('run-pace-preview');
    if (paceEl) {
      const dist = Number(ui.runDraft.distanceKm) || 0;
      const sec = parseDurationToSeconds(ui.runDraft.durationStr);
      paceEl.textContent = formatPace(calculatePaceSecondsPerKm(dist, sec));
    }
  }
});

document.addEventListener('change', async (e) => {
  const el = e.target;
  if (el.id === 'coach-goal-select') {
    regenerateCoachPlan({ goalMode: el.value });
    render();
    return;
  }
  if (el.id === 'coach-equip-select') {
    regenerateCoachPlan({ equipment: el.value });
    render();
    return;
  }
  if (el.id === 'gpx-file-input' && el.files?.[0]) {
    try {
      const text = await el.files[0].text();
      const parsed = parseGpx(text);
      ui.runDraft = {
        ...ui.runDraft,
        date: parsed.date,
        title: parsed.name,
        distanceKm: String(parsed.distanceKm),
        durationStr: formatDuration(parsed.durationSec),
        elevationGainM: parsed.elevationGainM ? String(parsed.elevationGainM) : ''
      };
      showToast(`GPX cargado: ${parsed.distanceKm} km (${parsed.pointCount} pts)`);
    } catch (err) {
      showToast(err.message || 'Error al leer el archivo GPX');
    }
    el.value = '';
    return;
  }

  if (el.id === 'import-json-input' && el.files?.[0]) {
    try {
      const text = await el.files[0].text();
      state = importStateFromJson(text);
      ui.coachPlan = null;
      persist();
      showToast('Copia de seguridad restaurada');
    } catch (err) {
      showToast(err.message || 'Error al importar JSON');
    }
    el.value = '';
  }
});

document.addEventListener('submit', (e) => {
  if (e.target.id === 'run-form') {
    e.preventDefault();
    const date = document.getElementById('run-date')?.value || todayISO();
    const type = document.getElementById('run-type')?.value || 'rodaje';
    const distanceKm = Number(document.getElementById('run-dist')?.value);
    const durationSec = parseDurationToSeconds(document.getElementById('run-dur')?.value);
    const feeling = Number(document.getElementById('run-feeling')?.value) || 3;
    const title = document.getElementById('run-title')?.value.trim() || '';
    const elevationGainM = Number(document.getElementById('run-ele')?.value) || 0;
    const notes = document.getElementById('run-notes')?.value.trim() || '';

    if (!distanceKm || distanceKm <= 0 || !durationSec || durationSec <= 0) {
      showToast('Introduce una distancia y un tiempo válidos.');
      return;
    }

    state.runs.unshift({
      id: uid('run'),
      date,
      type,
      title,
      distanceKm: Math.round(distanceKm * 100) / 100,
      durationSec,
      feeling,
      elevationGainM,
      notes
    });

    const matchPlan = state.plannedItems.find(
      (p) => !p.completed && p.kind === 'running' && p.date === date
    );
    if (matchPlan) matchPlan.completed = true;

    ui.coachPlan = null;
    persist();
    ui.runDraft = {
      date: todayISO(),
      title: '',
      distanceKm: '',
      durationStr: '',
      type: 'rodaje',
      feeling: 3,
      elevationGainM: '',
      notes: ''
    };
    showToast(`Carrera guardada (${formatPace(calculatePaceSecondsPerKm(distanceKm, durationSec))})`);
    return;
  }

  if (e.target.id === 'plan-form') {
    e.preventDefault();
    const kind = document.getElementById('plan-kind')?.value || 'strength';
    const title = document.getElementById('plan-title')?.value.trim();
    const targetKm = Number(document.getElementById('plan-km')?.value) || 0;
    if (!title) return;

    state.plannedItems.push({
      id: uid('pln'),
      date: ui.selectedDate,
      kind,
      title,
      targetKm: kind === 'running' && targetKm > 0 ? targetKm : null,
      completed: false
    });
    persist();
    ui.showPlanModal = false;
    showToast('Entrenamiento añadido al calendario');
  }
});

// Register Service Worker when served over HTTP(S)
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

render();
