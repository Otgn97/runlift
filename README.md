# RunLift

PWA personal (100 % offline) para planificar, registrar y analizar entrenamientos de **fuerza y running**.

## Uso rápido

```bash
node --test tests/*.test.mjs                    # pruebas
node scripts/bundle-preview.mjs                 # HTML autocontenido en dist/
node scripts/fetch-exercise-videos.mjs          # descarga los vídeos de ejercicios a assets/exercises/
```

## Catálogo de ejercicios

57 ejercicios agrupados por grupo muscular, todos con consejos técnicos, fotos de inicio/final y
metadatos de sobrecarga progresiva para el Coach:

| Grupo | Ejercicios |
| --- | --- |
| Empuje (pecho, hombro, tríceps) | 10 |
| Tracción (espalda, bíceps) | 10 |
| Piernas y glúteo | 20 |
| Brazos (bíceps, tríceps, antebrazo) | 15 |
| Core | 2 |

El filtro **Corredores** muestra los ejercicios marcados como específicos para running (`runner: true`).

Todos los ejercicios (57/57) reproducen un **vídeo HTML5 MP4 en bucle** (23 incluidos localmente en `assets/exercises/<id>.mp4` y 34 servidos desde R2 con carga diferida). Si en algún momento no hay conexión para un vídeo remoto, la app muestra automáticamente el respaldo de las dos fotos locales.

## Créditos de medios

- Vídeos locales en bucle (23): [workout-free-videos](https://github.com/namnq/workout-free-videos) (CC0-1.0 / dominio público).
- Fotos de inicio/final: [free-exercise-db](https://github.com/yuhonas/free-exercise-db) (Unlicense / dominio público).
- Vídeos en bucle remotos (34): [free-exercise-db-with-videos](https://github.com/harshvishu/free-exercise-db-with-videos)
  (metadatos MIT; consulta su sección de créditos sobre la procedencia de los vídeos).
