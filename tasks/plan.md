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
6. [x] **Catálogo ampliado + vídeos MP4 locales en bucle (57/57)**
   - 57 ejercicios: Empuje (10), Tracción (10), Piernas y glúteo (20), Brazos (15), Core (2); filtro «Corredores».
   - **57/57 ejercicios con vídeo HTML5 MP4 local en bucle** en `assets/exercises/<id>.mp4` (100 % offline, cero URLs externas, ~12 MB total).
   - Bucle reforzado (`loop` + listener `ended`), carga diferida (`IntersectionObserver` + `preload="none"`) en cuadrícula y carga inmediata (`autoplay`) en modal técnico.
   - Coach: metadatos de sobrecarga para todos los ejercicios, más rotación de accesorios y enfoque «Brazos».
   - Verificación: `node --test tests/*.test.mjs` (11/11 pass) + pruebas en navegador (57/57 vídeos cargados sin fallback GIF).
7. [x] **Rediseño visual («Precision Athletic Instrumentation») y sincronización PWA** (`styles/index.css`, `src/app.js`, `index.html`, `manifest.webmanifest`, `sw.js`, `scripts/bundle-preview.mjs`)
   - Sistema de diseño 100 % offline sin dependencias externas (eliminadas fuentes de Google Fonts en `index.html` y `scripts/bundle-preview.mjs`; tipografía nativa con `tabular-nums` en toda la telemetría).
   - Tema oscuro «Obsidian Track» (`#090b0e`) y tema claro «Warm Alabaster» (`#f3f2ee`) con acentos accesibles (WCAG AA/AAA) en vermilion (Running) y lima/oliva (Fuerza), profundidad sutil (`--highlight-top`) y eliminación de colores hardcodeados.
   - Ergonomía en sesión en vivo: temporizador sticky, barra de progreso de series, bloques `.wk-ex-card` sin tarjetas sobre-anidadas, filas `.set-row.is-done`, botones/inputs ≥ 40–42 px, `inputmode` numérico/decimal e indicador de sesión activa en la pestaña Fuerza.
   - Iconografía SVG inline (`ICONS`) en sustitución de glifos Unicode, limpieza de estilos inline en `src/app.js`, contador y estado vacío en Catálogo, `<details>` plegable en el modal técnico, modales tipo bottom-sheet en móvil (`<= 600px`), `:focus-visible`, `prefers-reduced-motion` y áreas seguras (`safe-area-inset-*`).
   - Caché PWA actualizada (`sw.js` → `runlift-v9`, `index.html` → `?v=6`, `manifest.webmanifest` sincronizado).



