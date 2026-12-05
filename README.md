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

Cada demostración es un vídeo MP4 local en bucle (`assets/exercises/<id>.mp4`). Si un ejercicio no tiene
vídeo (`videoUrl: null`) o el archivo no está disponible, se muestra el bucle animado de dos fotos.

## Créditos de medios

- Fotos de inicio/final: [free-exercise-db](https://github.com/yuhonas/free-exercise-db) (Unlicense / dominio público).
- Vídeos en bucle: [free-exercise-db-with-videos](https://github.com/harshvishu/free-exercise-db-with-videos)
  (metadatos MIT; consulta su sección de créditos sobre la procedencia de los vídeos).
