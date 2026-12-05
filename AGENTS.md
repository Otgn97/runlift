# AGENTS.md — Guía para asistentes de IA en RunLift

Lee este archivo y [tasks/plan.md](./tasks/plan.md) antes de tocar código para continuar exactamente donde lo dejó la sesión anterior.

## Qué es el proyecto
**RunLift** es una PWA personal de entrenamiento de **fuerza y running**, 100 % offline, en español y con **cero dependencias externas** en tiempo de ejecución (HTML5 + CSS3 + JavaScript ES Modules nativos).

## Mapa de archivos
- `index.html` — Entrada principal y registro del Service Worker.
- `sw.js` — Caché offline. **Sube `CACHE_NAME`** (ej. `runlift-v6` → `runlift-v7`) cuando cambies archivos cacheados.
- `styles/index.css` — Design system (modo oscuro/claro, responsive mobile-first).
- `src/app.js` — Vistas, estado en memoria, eventos delegados en `document` y reproducción diferida de vídeos (`syncExerciseVideos`).
- `src/modules/exercises.js` — Catálogo de 57 ejercicios (`Empuje` 10, `Tracción` 10, `Piernas y glúteo` 20, `Brazos` 15, `Core` 2) + filtro transversal `Corredores` (`runner: true`) + `renderExerciseDemo`.
- `src/lib/coach.js` — Entrenador Personal offline: análisis de recuperación, generador por tiempo/enfoque y doble progresión (`COACH_EX_META`).
- `src/lib/storage.js` — Persistencia en `localStorage`, rutinas iniciales y backup JSON.
- `src/lib/running.js` — Ritmos y parser `.gpx`.
- `src/lib/analytics.js` — Volumen semanal y récords personales.
- `assets/exercises/` — Fotos `<id>-0.jpg`, `<id>-1.jpg` y vídeos `<id>.mp4`.
- `scripts/fetch-exercise-videos.mjs` — Descarga los `.mp4` faltantes desde R2 a `assets/exercises/`.
- `scripts/bundle-preview.mjs` — Empaqueta un HTML autocontenido en `dist/runlift.html`.
- `tests/core.test.mjs` — Suite de pruebas con `node --test`.

## Reglas importantes
1. **Cero dependencias externas** en la app; mantén el funcionamiento 100 % offline.
2. **Al añadir o editar ejercicios** en `src/modules/exercises.js`:
   - Añade siempre sus fotos `<id>-0.jpg` y `<id>-1.jpg` en `assets/exercises/`.
   - Registra su entrada correspondiente en `COACH_EX_META` dentro de `src/lib/coach.js`.
   - Usa `videoUrl: './assets/exercises/<id>.mp4'` si hay vídeo local o `null` para usar el bucle animado de fotos.
3. **Rendimiento de vídeos:** mantén `preload="none"` y la reproducción controlada por `IntersectionObserver` en `syncExerciseVideos` (`src/app.js`).
4. **Eventos en modales:** toda la interacción usa delegación en `document.addEventListener('click', ...)`. No pongas `event.stopPropagation()` en `.modal`; el cierre por fondo se gestiona comprobando `e.target !== target`.
5. **Idioma y continuidad:** textos de interfaz y documentación en español. Al cerrar cualquier tarea, actualiza [tasks/plan.md](./tasks/plan.md) indicando qué se completó y qué queda pendiente.

## Comandos de verificación
Ejecuta siempre antes de hacer commit o dar una tarea por terminada:

```bash
node --check src/app.js
node --test tests/*.test.mjs
node scripts/bundle-preview.mjs /tmp/runlift-check.html
```

Para descargar los vídeos MP4 locales (requiere acceso a `pub-585d42eb1aa64a67aedf483ec328d3fe.r2.dev`):

```bash
node scripts/fetch-exercise-videos.mjs
```
