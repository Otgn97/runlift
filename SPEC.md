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
2. `src/modules/exercises.js` — Catálogo de 20 ejercicios de fuerza (tren superior, inferior, core, fuerza para corredores) con demostración SVG animada en bucle + consejos técnicos + enlace a YouTube editable.
3. `src/lib/running.js` — Cálculo de ritmo (`min/km`), formato de tiempo y parser de archivos `.gpx`.
4. `src/lib/analytics.js` — Volumen semanal (`km` y `kg`), historial y récords personales (PRs).
5. `src/app.js` — Interfaz *mobile-first* con 5 vistas (Calendario semanal, Fuerza + temporizador manual, Running + importación GPX, Catálogo de ejercicios, Progreso + Backup).

## Fuera de Alcance (V2)
- Generador automático de planes de entrenamiento.
- Comparativa automática de sobrecarga progresiva en vivo y auto-inicio de temporizador.
- Sincronización en la nube / cuentas multiusuario.
- GPS en tiempo real en navegador.
- Seguimiento de peso corporal, sueño o fatiga diaria.
