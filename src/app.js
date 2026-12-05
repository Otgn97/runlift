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
  getExerciseById,
  getExerciseYoutubeUrl,
  extractYoutubeEmbedUrl,
  renderExerciseDemo
} from './modules/exercises.js';

const todayISO = () => new Date().toISOString().slice(0, 10);
const uid = (prefix) => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
const esc = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const DOW_LABELS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

let state = loadState();
let ui = {
  tab: 'calendar', // 'calendar' | 'strength' | 'running' | 'exercises' | 'progress'
  selectedDate: todayISO(),
  weekStart: getWeekStartISO(todayISO()),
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
  if (meta) meta.setAttribute('content', state.theme === 'light' ? '#f4f6f9' : '#0b0d10');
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
  state.strengthSessions.unshift({
    ...ui.activeWorkout,
    totalVolumeKg: vol
  });
  // Mark matching planned item if exists
  const matchPlan = state.plannedItems.find(
    (p) => !p.completed && p.kind === 'strength' && p.date === ui.activeWorkout.date
  );
  if (matchPlan) matchPlan.completed = true;
  persist();
  stopTimer();
  ui.activeWorkout = null;
  showToast(`Sesión guardada (${vol.toLocaleString('es-ES')} kg)`);
}

/* ==================== RENDER HELPERS ==================== */

function renderCalendarTab() {
  const days = Array.from({ length: 7 }, (_, i) => addDaysISO(ui.weekStart, i));
  const series = getWeeklySeries(state.runs, state.strengthSessions, ui.weekStart, 1);
  const wk = series[0] || { runKm: 0, strengthKg: 0, sessions: 0 };

  const dayRuns = state.runs.filter((r) => r.date === ui.selectedDate);
  const dayStrength = state.strengthSessions.filter((s) => s.date === ui.selectedDate);
  const dayPlanned = state.plannedItems.filter((p) => p.date === ui.selectedDate);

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
      <div class="kpi">
        <div class="kpi-label">Running semana</div>
        <div class="kpi-value run mono">${wk.runKm.toFixed(1)} km</div>
      </div>
      <div class="kpi">
        <div class="kpi-label">Fuerza semana</div>
        <div class="kpi-value strength mono">${wk.strengthKg.toLocaleString('es-ES')} kg</div>
      </div>
      <div class="kpi">
        <div class="kpi-label">Sesiones</div>
        <div class="kpi-value mono">${wk.sessions}</div>
      </div>
    </section>

    <section class="card">
      <div class="card-header">
        <div>
          <h2 class="card-title">Semana del ${ui.weekStart.slice(8, 10)}/${ui.weekStart.slice(5, 7)}</h2>
          <p class="card-sub">Toca un día para ver o planificar entrenamientos</p>
        </div>
        <div class="row">
          <button class="btn btn-sm" data-action="prev-week" aria-label="Semana anterior">←</button>
          <button class="btn btn-sm" data-action="today-week">Hoy</button>
          <button class="btn btn-sm" data-action="next-week" aria-label="Semana siguiente">→</button>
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
                <div>
                  <span class="badge ${p.kind === 'running' ? 'badge-run' : 'badge-strength'}">
                    ${p.kind === 'running' ? 'Running' : 'Fuerza'}
                  </span>
                  <strong style="margin-left:8px;${p.completed ? 'text-decoration:line-through;opacity:0.65;' : ''}">
                    ${esc(p.title)}
                  </strong>
                  ${p.targetKm ? `<span class="card-sub" style="margin-left:6px;">(${p.targetKm} km)</span>` : ''}
                </div>
                <div class="row">
                  <button class="btn btn-sm" data-action="toggle-plan" data-id="${p.id}">
                    ${p.completed ? 'Hecho ✓' : 'Completar'}
                  </button>
                  <button class="btn btn-sm btn-ghost" data-action="delete-plan" data-id="${p.id}" aria-label="Eliminar">✕</button>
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
            <div>
              <span class="badge badge-run">Running</span>
              <strong style="margin-left:8px;">${esc(r.title || 'Carrera')}</strong>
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
            <div>
              <span class="badge badge-strength">Fuerza</span>
              <strong style="margin-left:8px;">${esc(s.title)}</strong>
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

      <div class="row" style="margin-top:14px;">
        <button class="btn btn-strength" style="flex:1;" data-action="quick-strength">Iniciar fuerza</button>
        <button class="btn btn-run" style="flex:1;" data-action="quick-run">Registrar running</button>
      </div>
    </section>
  `;
}

function renderStrengthTab() {
  if (ui.activeWorkout) {
    const w = ui.activeWorkout;
    const vol = calculateSessionVolumeKg(w);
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
          <button class="btn btn-sm" data-action="timer-reset">↻</button>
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

        <div class="stack">
          ${w.exercises
            .map(
              (ex, exIdx) => `
            <div class="card" style="background:var(--surface-2);box-shadow:none;">
              <div class="row">
                <div>
                  <strong>${esc(ex.name)}</strong>
                </div>
                <div class="row">
                  <button class="btn btn-sm" data-action="open-ex-modal" data-id="${ex.exerciseId}">Ver técnica</button>
                  <button class="btn btn-sm btn-ghost" data-action="remove-wk-ex" data-idx="${exIdx}">✕</button>
                </div>
              </div>
              <table class="set-table">
                <thead>
                  <tr><th>Serie</th><th>Peso (kg)</th><th>Reps</th><th>OK</th><th></th></tr>
                </thead>
                <tbody>
                  ${ex.sets
                    .map(
                      (set, setIdx) => `
                    <tr>
                      <td class="mono" style="color:var(--text-muted);font-weight:700;">#${setIdx + 1}</td>
                      <td><input class="set-input" type="number" min="0" step="0.5" value="${set.weightKg}" data-wk-input="weightKg" data-ex="${exIdx}" data-set="${setIdx}" aria-label="Peso kg" /></td>
                      <td><input class="set-input" type="number" min="0" step="1" value="${set.reps}" data-wk-input="reps" data-ex="${exIdx}" data-set="${setIdx}" aria-label="Repeticiones" /></td>
                      <td>
                        <button class="check-btn ${set.done ? 'done' : ''}" data-action="toggle-set" data-ex="${exIdx}" data-set="${setIdx}" aria-label="Marcar serie">
                          ${set.done ? '✓' : ''}
                        </button>
                      </td>
                      <td>
                        <button class="btn btn-sm btn-ghost" data-action="remove-set" data-ex="${exIdx}" data-set="${setIdx}" aria-label="Quitar serie">−</button>
                      </td>
                    </tr>`
                    )
                    .join('')}
                </tbody>
              </table>
              <div style="margin-top:8px;">
                <button class="btn btn-sm" data-action="add-set" data-ex="${exIdx}">+ Añadir serie</button>
              </div>
            </div>`
            )
            .join('')}
        </div>

        <div class="row" style="margin-top:14px;">
          <select id="add-wk-ex-select" class="select" style="flex:1;">
            ${EXERCISES.map((e) => `<option value="${e.id}">${esc(e.name)} (${e.category})</option>`).join('')}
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
        <div class="stack" style="margin-top:14px;">
          ${rt.exercises
            .map((item, idx) => {
              const ex = getExerciseById(item.exerciseId);
              return `
                <div class="list-item">
                  <div>
                    <strong>${esc(ex?.name || item.exerciseId)}</strong>
                    <div class="card-sub mono">${item.targetSets} series × ${item.targetReps} reps · ${item.defaultWeightKg} kg</div>
                  </div>
                  <button class="btn btn-sm btn-ghost" data-action="rt-remove-ex" data-idx="${idx}">✕</button>
                </div>`;
            })
            .join('')}
        </div>
        <div class="form-grid" style="margin-top:14px;padding-top:12px;border-top:1px solid var(--border);">
          <div class="field full">
            <label for="rt-add-ex">Añadir ejercicio</label>
            <select id="rt-add-ex" class="select">
              ${EXERCISES.map((e) => `<option value="${e.id}">${esc(e.name)}</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <label for="rt-add-sets">Series</label>
            <input id="rt-add-sets" class="input" type="number" min="1" value="3" />
          </div>
          <div class="field">
            <label for="rt-add-reps">Reps objetivo</label>
            <input id="rt-add-reps" class="input" type="number" min="1" value="10" />
          </div>
          <div class="field">
            <label for="rt-add-kg">Peso inicial (kg)</label>
            <input id="rt-add-kg" class="input" type="number" min="0" step="2.5" value="20" />
          </div>
          <div class="field" style="justify-content:flex-end;">
            <button class="btn" data-action="rt-add-ex-btn">+ Añadir a la rutina</button>
          </div>
        </div>
        <div class="row" style="margin-top:16px;">
          <button class="btn btn-strength" style="flex:1;" data-action="save-routine">Guardar rutina</button>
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
          <div class="list-item" style="align-items:flex-start;">
            <div>
              <strong>${esc(rt.name)}</strong>
              <p class="card-sub">${esc(rt.notes || '')}</p>
              <div class="card-sub" style="margin-top:4px;">
                ${rt.exercises.map((e) => esc(getExerciseById(e.exerciseId)?.name || e.exerciseId)).join(' · ')}
              </div>
            </div>
            <div class="row">
              <button class="btn btn-sm btn-strength" data-action="start-routine" data-id="${rt.id}">Entrenar</button>
              <button class="btn btn-sm" data-action="edit-routine" data-id="${rt.id}">Editar</button>
              <button class="btn btn-sm btn-ghost" data-action="delete-routine" data-id="${rt.id}" aria-label="Borrar rutina">✕</button>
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
          <input id="run-dist" class="input mono" type="number" step="0.01" min="0.1" placeholder="Ej. 8.5" value="${esc(d.distanceKm)}" required />
        </div>
        <div class="field">
          <label for="run-dur">Tiempo (MM:SS o H:MM:SS)</label>
          <input id="run-dur" class="input mono" type="text" placeholder="Ej. 42:30" value="${esc(d.durationStr)}" required />
        </div>
        <div class="field">
          <label>Ritmo calculado</label>
          <div id="run-pace-preview" class="input mono" style="color:var(--run);font-weight:800;">${pacePreview}</div>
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
          <input id="run-ele" class="input mono" type="number" min="0" placeholder="Opcional" value="${esc(d.elevationGainM)}" />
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
                      <div>
                        <span class="badge badge-run">${typeObj.label}</span>
                        <strong style="margin-left:8px;">${esc(r.title || typeObj.label)}</strong>
                        <div class="card-sub mono">
                          ${r.date} · ${r.distanceKm} km · ${formatDuration(r.durationSec)} · ${formatPace(calculatePaceSecondsPerKm(r.distanceKm, r.durationSec))}
                          ${r.elevationGainM ? ` · +${r.elevationGainM}m` : ''}
                        </div>
                      </div>
                      <button class="btn btn-sm btn-ghost" data-action="delete-run" data-id="${r.id}" aria-label="Eliminar carrera">✕</button>
                    </div>`;
                })
                .join('')
            : `<div class="empty-state">Aún no has registrado ninguna carrera.</div>`
        }
      </div>
    </section>
  `;
}

function renderExercisesTab() {
  const q = ui.exSearch.trim().toLowerCase();
  const filtered = EXERCISES.filter((ex) => {
    const catOk = ui.exCategory === 'Todos' || ex.category === ui.exCategory;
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
          <p class="card-sub">Demostración visual animada offline + enlace de vídeo en YouTube</p>
        </div>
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

    <section class="exercise-grid">
      ${filtered
        .map((ex) => {
          const customGif = state.customExerciseLinks?.[ex.id]?.customGifUrl;
          return `
            <article class="exercise-card">
              <div class="demo-stage">
                ${renderExerciseDemo(ex, customGif, 'loop')}
              </div>
              <div style="padding:14px;display:flex;flex-direction:column;gap:8px;flex:1;">
                <div class="row">
                  <span class="badge badge-strength">${ex.category}</span>
                  <span class="card-sub">${ex.equipment}</span>
                </div>
                <strong>${esc(ex.name)}</strong>
                <div class="card-sub">${ex.muscles.join(' · ')}</div>
                <div class="row" style="margin-top:auto;padding-top:8px;">
                  <button class="btn btn-sm" style="flex:1;" data-action="open-ex-modal" data-id="${ex.id}">Ver técnica y vídeo</button>
                </div>
              </div>
            </article>`;
        })
        .join('')}
    </section>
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
            <div>
              <span class="badge badge-strength">Fuerza</span>
              <strong style="margin-left:8px;">${esc(pr.exerciseName)}</strong>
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
                        <div>
                          <span class="badge badge-run">Running</span>
                          <strong style="margin-left:8px;">${esc(entry.item.title || 'Carrera')}</strong>
                          <div class="card-sub mono">${entry.date} · ${entry.item.distanceKm} km · ${formatPace(calculatePaceSecondsPerKm(entry.item.distanceKm, entry.item.durationSec))}</div>
                        </div>
                        <button class="btn btn-sm btn-ghost" data-action="delete-run" data-id="${entry.item.id}">✕</button>
                      </div>`
                    : `<div class="list-item">
                        <div>
                          <span class="badge badge-strength">Fuerza</span>
                          <strong style="margin-left:8px;">${esc(entry.item.title)}</strong>
                          <div class="card-sub mono">${entry.date} · ${calculateSessionVolumeKg(entry.item).toLocaleString('es-ES')} kg</div>
                        </div>
                        <button class="btn btn-sm btn-ghost" data-action="delete-strength" data-id="${entry.item.id}">✕</button>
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
        <button class="btn" style="flex:1;" data-action="export-json">Exportar JSON</button>
        <label class="btn" style="flex:1;" for="import-json-input">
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
      <div class="modal" role="dialog" aria-modal="true" aria-label="${esc(ex.name)}" onclick="event.stopPropagation()">
        <div class="card-header">
          <div>
            <h2 class="card-title">${esc(ex.name)}</h2>
            <p class="card-sub">${ex.category} · ${ex.muscles.join(', ')}</p>
          </div>
          <button class="btn btn-sm" data-action="close-modal">Cerrar</button>
        </div>

        <div class="demo-stage" style="border-radius:12px;margin-bottom:10px;">
          ${renderExerciseDemo(ex, custom.customGifUrl || '', ui.demoFrameMode)}
        </div>

        ${
          !custom.customGifUrl
            ? `<div class="row" style="margin-bottom:14px;">
                <button class="btn btn-sm ${ui.demoFrameMode === 'loop' ? 'btn-strength' : ''}" style="flex:1;" data-action="set-demo-mode" data-mode="loop">▶ Bucle GIF</button>
                <button class="btn btn-sm ${ui.demoFrameMode === 'start' ? 'btn-strength' : ''}" style="flex:1;" data-action="set-demo-mode" data-mode="start">Fase 1 (Inicio)</button>
                <button class="btn btn-sm ${ui.demoFrameMode === 'end' ? 'btn-strength' : ''}" style="flex:1;" data-action="set-demo-mode" data-mode="end">Fase 2 (Final)</button>
              </div>`
            : ''
        }

        <div class="stack">
          <div>
            <strong style="font-size:0.88rem;">Claves de ejecución</strong>
            <ul style="margin:6px 0 0;padding-left:18px;font-size:0.88rem;color:var(--text-muted);">
              ${ex.cues.map((c) => `<li style="margin-bottom:4px;">${esc(c)}</li>`).join('')}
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
            <a class="btn btn-run" style="flex:1;text-decoration:none;" href="${esc(ytUrl)}" target="_blank" rel="noopener noreferrer">
              Abrir en YouTube ↗
            </a>
            <button class="btn" data-action="copy-yt-url" data-url="${esc(ytUrl)}">
              Copiar enlace
            </button>
          </div>
          <p class="card-sub" style="margin-top:-4px;">
            En la vista previa integrada el navegador puede bloquear pestañas externas; usa <strong>Copiar enlace</strong> o pega abajo una URL directa de YouTube para ver el vídeo incrustado aquí.
          </p>

          <div style="padding-top:10px;border-top:1px solid var(--border);" class="stack">
            <div class="field">
              <label for="custom-yt-input">Enlace personalizado de YouTube (se incrusta aquí si es un vídeo)</label>
              <input id="custom-yt-input" class="input" type="url" placeholder="https://www.youtube.com/watch?v=..." value="${esc(custom.youtubeUrl || '')}" />
            </div>
            <div class="field">
              <label for="custom-gif-input">URL de GIF personalizado (opcional)</label>
              <input id="custom-gif-input" class="input" type="url" placeholder="https://.../ejercicio.gif" value="${esc(custom.customGifUrl || '')}" />
            </div>
            <button class="btn btn-sm" data-action="save-custom-media" data-id="${ex.id}">Guardar enlaces personalizados</button>
          </div>
        </div>
      </div>
    </div>
  `;
}

function renderPlanModal() {
  if (!ui.showPlanModal) return '';
  return `
    <div class="modal-backdrop" data-action="close-plan-modal">
      <div class="modal" role="dialog" aria-modal="true" aria-label="Planificar sesión" onclick="event.stopPropagation()">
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
            <input id="plan-km" class="input mono" type="number" step="0.5" min="0" placeholder="Ej. 8" />
          </div>
          <div class="field full">
            <button type="submit" class="btn btn-strength">Añadir al calendario</button>
          </div>
        </form>
      </div>
    </div>
  `;
}

/* ==================== MAIN RENDER ==================== */

function render() {
  applyTheme();
  const root = document.getElementById('app');
  if (!root) return;

  const contentMap = {
    calendar: renderCalendarTab,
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
            ${state.theme === 'dark' ? '☀ Claro' : '☾ Oscuro'}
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
        <button class="nav-item ${ui.tab === 'strength' ? 'active' : ''}" data-action="nav" data-tab="strength">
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
}

/* ==================== EVENT DELEGATION ==================== */

document.addEventListener('click', (e) => {
  const target = e.target.closest('[data-action]');
  if (!target) return;
  const action = target.dataset.action;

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
        ui.activeWorkout.exercises.push({
          exerciseId: ex.id,
          name: ex.name,
          sets: [
            { weightKg: 20, reps: 10, done: false },
            { weightKg: 20, reps: 10, done: false },
            { weightKg: 20, reps: 10, done: false }
          ]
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
      persist();
      showToast('Carrera eliminada');
      break;
    case 'delete-strength':
      state.strengthSessions = state.strengthSessions.filter((s) => s.id !== target.dataset.id);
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
