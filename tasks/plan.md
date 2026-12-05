# Plan de Implementación — RunLift V1

## Orden de ejecución
1. [x] **Core & Lógica pura** (`src/lib/storage.js`, `src/lib/running.js`, `src/lib/analytics.js`)
   - Verificación: `node --test tests/*.test.mjs` (5/5 pass)
2. [x] **Catálogo de ejercicios con demostraciones animadas** (`src/modules/exercises.js`)
   - 16 ejercicios con SVG animado en bucle (estilo GIF), músculos, instrucciones y enlace YouTube editable.
3. [x] **Sistema de diseño y PWA** (`styles/index.css`, `index.html`, `manifest.webmanifest`, `sw.js`)
   - Modo oscuro deportivo (charcoal + naranja running + verde lima fuerza) + modo claro, tipografía `Plus Jakarta Sans` + `JetBrains Mono`.
4. [x] **Interfaz completa** (`src/app.js`)
   - Vistas: Hoy/Calendario semanal, Fuerza (rutinas + sesión en vivo + temporizador manual), Running (manual + importador `.gpx`), Ejercicios (buscador + visor animado), Progreso (gráficas SVG + PRs + historial + Backup JSON).
5. [x] **Pruebas, empaquetado de preview y verificación final**
   - `node --test tests/*.test.mjs` (5/5 pass, 0 fallos)
   - `node scripts/bundle-preview.mjs` → artefacto interactivo `runlift.html`
6. [x] **Catálogo ampliado + vídeos locales**
   - 57 ejercicios: Empuje (10), Tracción (10), Piernas y glúteo (20), Brazos (15), Core (2); filtro «Corredores».
   - Fotos inicio/final para todos (free-exercise-db) y vídeos MP4 locales vía `node scripts/fetch-exercise-videos.mjs`.
   - Vídeos con carga diferida (IntersectionObserver) y respaldo de fotos si no hay vídeo.
   - Coach: metadatos de sobrecarga para todos los ejercicios, más rotación de accesorios y enfoque «Brazos».
