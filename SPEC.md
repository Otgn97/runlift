# Especificación: RunLift (Running & Fuerza) — V1

## Objetivo
Aplicación Web Instalable (PWA) de uso personal para planificar, registrar y analizar entrenamientos de **fuerza y running**, 100 % offline, con guardado local y respaldo JSON.

## Stack Técnico (Cero dependencias externas, 100 % offline)
- **Frontend:** HTML5 + Vanilla CSS3 (design system con variables para modo oscuro deportivo y modo claro) + JavaScript ES Modules (`type="module"`).
- **PWA:** `manifest.webmanifest` + Service Worker (`sw.js`) con caché offline.
- **Pruebas:** `node --test` (Node.js 22 nativo, sin instalaciones).
- **Empaquetado de vista previa:** `node scripts/bundle-preview.mjs` (genera un HTML autocontenido para previsualización).

## Módulos V1
1. `src/lib/storage.js` — Persistencia local, rutinas iniciales, tema oscuro/claro, exportar/importar JSON.
2. `src/modules/exercises.js` — Catálogo de 57 ejercicios de fuerza por grupo muscular (Empuje 10, Tracción 10, Piernas y glúteo 20, Brazos 15, Core 2) + filtro transversal «Corredores», con vídeo MP4 local en bucle (carga diferida), respaldo animado de fotos inicio/final, consejos técnicos y enlace a YouTube editable.
3. `src/lib/running.js` — Cálculo de ritmo (`min/km`), formato de tiempo y parser de archivos `.gpx`.
4. `src/lib/analytics.js` — Volumen semanal (`km` y `kg`), historial y récords personales (PRs).
5. `src/lib/coach.js` — Entrenador Personal inteligente offline: análisis de entrenamientos del día anterior y estado de recuperación muscular por zonas, generador de sesiones por tiempo disponible (20–90 min) y enfoque muscular (incluido Brazos), y memoria de sobrecarga progresiva (doble progresión automática de repeticiones y kilos).
6. `src/app.js` — Interfaz *mobile-first* con 6 vistas (Calendario semanal + recomendación del Coach, Coach Personal, Fuerza + sobrecarga en vivo + temporizador manual, Running + importación GPX, Catálogo de ejercicios, Progreso + Backup).

## Fuera de Alcance (Futuro)
- Sincronización en la nube / cuentas multiusuario.
- GPS en tiempo real en navegador.
- Seguimiento de peso corporal, sueño o VFC diaria.
