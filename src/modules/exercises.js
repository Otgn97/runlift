/**
 * Curated strength exercise catalog with looping HTML5 MP4 video demonstrations,
 * offline poster/frame fallback, and customizable YouTube / video links.
 */

export const EXERCISE_CATEGORIES = [
  'Todos',
  'Empuje',
  'Tracción',
  'Piernas y glúteo',
  'Brazos',
  'Core',
  'Corredores'
];

/**
 * Catalog filter helper. 'Corredores' is a cross-cutting tag (exercise.runner)
 * rather than a muscle group, so runner-specific work is visible in every group.
 */
export function matchesExerciseCategory(exercise, category) {
  if (!category || category === 'Todos') return true;
  if (category === 'Corredores') return Boolean(exercise.runner);
  return exercise.category === category;
}

/**
 * Exercises are grouped by muscle group: Empuje (10), Tracción (10),
 * Piernas y glúteo (20), Brazos (15) and Core.
 * videoUrl points to a local looping MP4; null means the demo falls back to
 * the animated start/end photo pair (./assets/exercises/<id>-0.jpg / -1.jpg).
 */
const R2_VID_BASE = 'https://pub-585d42eb1aa64a67aedf483ec328d3fe.r2.dev/exercise-videos';

export const EXERCISES = [
  {
    id: 'bench-press',
    name: 'Press de banca',
    category: 'Empuje',
    runner: false,
    muscles: ['Pectoral', 'Tríceps', 'Hombro anterior'],
    equipment: 'Barra + Banco',
    videoUrl: `${R2_VID_BASE}/male/barbell-bench-press.mp4`,
    youtubeQuery: 'press de banca tecnica correcta',
    cues: [
      'Retrae y deprime las escápulas contra el banco, pies firmes en el suelo.',
      'Baja la barra de forma controlada hacia la parte baja del pecho.',
      'Mantén los codos a unos 45° respecto al torso (no abiertos a 90°).',
      'Empuja de forma explosiva manteniendo las muñecas rectas.'
    ]
  },
  {
    id: 'incline-bench-press',
    name: 'Press inclinado con barra',
    category: 'Empuje',
    runner: false,
    muscles: ['Pectoral superior', 'Hombro anterior', 'Tríceps'],
    equipment: 'Barra + Banco inclinado',
    videoUrl: './assets/exercises/incline-bench-press.mp4',
    youtubeQuery: 'press inclinado con barra tecnica',
    cues: [
      'Banco a 30–45°: más inclinación desplaza el trabajo al hombro.',
      'Escápulas juntas y pecho alto durante toda la serie.',
      'Baja la barra hacia la parte alta del pecho, bajo la clavícula.',
      'Empuja en línea recta hasta bloquear sin despegar los glúteos.'
    ]
  },
  {
    id: 'incline-dumbbell-press',
    name: 'Press inclinado con mancuernas',
    category: 'Empuje',
    runner: false,
    muscles: ['Pectoral superior', 'Hombro anterior', 'Tríceps'],
    equipment: 'Mancuernas + Banco',
    videoUrl: `${R2_VID_BASE}/male/dumbbell-incline-bench-press.mp4`,
    youtubeQuery: 'press inclinado mancuernas tecnica',
    cues: [
      'Sube las mancuernas apoyándolas en los muslos al tumbarte.',
      'Baja hasta notar estiramiento en el pecho con codos a 45°.',
      'Junta ligeramente las mancuernas arriba sin chocarlas.',
      'Controla la bajada 2–3 segundos para más estímulo.'
    ]
  },
  {
    id: 'push-up',
    name: 'Flexiones (Push-ups)',
    category: 'Empuje',
    runner: false,
    muscles: ['Pectoral', 'Tríceps', 'Core'],
    equipment: 'Peso corporal',
    videoUrl: `${R2_VID_BASE}/male/push-ups.mp4`,
    youtubeQuery: 'flexiones push ups tecnica correcta',
    cues: [
      'Cuerpo en línea recta de cabeza a talones, abdomen firme.',
      'Codos a 45° respecto al cuerpo al bajar.',
      'Toca suavemente el pecho cerca del suelo y empuja fuerte.'
    ]
  },
  {
    id: 'chest-dips',
    name: 'Fondos en paralelas (pecho)',
    category: 'Empuje',
    runner: false,
    muscles: ['Pectoral inferior', 'Tríceps', 'Hombro anterior'],
    equipment: 'Paralelas',
    videoUrl: './assets/exercises/chest-dips.mp4',
    youtubeQuery: 'fondos en paralelas pecho tecnica',
    cues: [
      'Inclina el torso ligeramente hacia delante para cargar el pecho.',
      'Baja hasta que los hombros queden a la altura de los codos.',
      'Mantén los hombros lejos de las orejas (sin encogerte).',
      'Empuja hasta extender los brazos sin bloquear de golpe.'
    ]
  },
  {
    id: 'dumbbell-fly',
    name: 'Aperturas con mancuernas',
    category: 'Empuje',
    runner: false,
    muscles: ['Pectoral', 'Hombro anterior'],
    equipment: 'Mancuernas + Banco',
    videoUrl: `${R2_VID_BASE}/male/dumbbell-fly.mp4`,
    youtubeQuery: 'aperturas con mancuernas tecnica',
    cues: [
      'Codos ligeramente flexionados y fijos durante todo el recorrido.',
      'Abre los brazos en arco hasta notar estiramiento en el pecho.',
      'No bajes por debajo de la línea del hombro.',
      'Cierra como si abrazaras un árbol apretando el pectoral.'
    ]
  },
  {
    id: 'cable-crossover',
    name: 'Cruce de poleas',
    category: 'Empuje',
    runner: false,
    muscles: ['Pectoral', 'Hombro anterior'],
    equipment: 'Polea',
    videoUrl: `${R2_VID_BASE}/male/cable-standing-fly-crossover-fly.mp4`,
    youtubeQuery: 'cruce de poleas pecho tecnica',
    cues: [
      'Da un paso al frente con el torso ligeramente inclinado.',
      'Codos semiflexionados, junta las manos delante del pecho.',
      'Aprieta 1 segundo al cerrar y vuelve lento sin perder tensión.'
    ]
  },
  {
    id: 'overhead-press',
    name: 'Press militar de pie',
    category: 'Empuje',
    runner: false,
    muscles: ['Hombros', 'Tríceps', 'Core'],
    equipment: 'Barra / Mancuernas',
    videoUrl: './assets/exercises/overhead-press.mp4',
    youtubeQuery: 'press militar de pie tecnica correcta',
    cues: [
      'Aprieta glúteos y abdomen para evitar arquear la zona lumbar.',
      'Empuja la barra en línea recta por encima de la cabeza.',
      'Mete ligeramente la cabeza hacia adelante al bloquear arriba.',
      'Baja con control hasta la clavícula.'
    ]
  },
  {
    id: 'seated-dumbbell-press',
    name: 'Press de hombro sentado con mancuernas',
    category: 'Empuje',
    runner: false,
    muscles: ['Deltoides', 'Tríceps'],
    equipment: 'Mancuernas + Banco',
    videoUrl: `${R2_VID_BASE}/male/dumbbell-bench-seated-press.mp4`,
    youtubeQuery: 'press hombro sentado mancuernas tecnica',
    cues: [
      'Respaldo casi vertical y espalda apoyada en todo momento.',
      'Empieza con las mancuernas a la altura de las orejas.',
      'Empuja hacia arriba y ligeramente hacia dentro sin chocarlas.',
      'Baja controlado hasta que los codos queden a 90°.'
    ]
  },
  {
    id: 'lateral-raise',
    name: 'Elevaciones laterales',
    category: 'Empuje',
    runner: false,
    muscles: ['Deltoides lateral', 'Trapecio superior'],
    equipment: 'Mancuernas',
    videoUrl: './assets/exercises/lateral-raise.mp4',
    youtubeQuery: 'elevaciones laterales tecnica correcta',
    cues: [
      'Codos ligeramente flexionados y torso quieto, sin balanceo.',
      'Sube los brazos hacia los lados hasta la altura del hombro.',
      'Lidera el movimiento con los codos, no con las manos.',
      'Baja en 2–3 segundos manteniendo la tensión.'
    ]
  },
  {
    id: 'pull-up',
    name: 'Dominadas',
    category: 'Tracción',
    runner: false,
    muscles: ['Dorsal ancho', 'Bíceps', 'Espalda alta'],
    equipment: 'Barra fija',
    videoUrl: './assets/exercises/pull-up.mp4',
    youtubeQuery: 'dominadas tecnica correcta',
    cues: [
      'Inicia retrayendo y bajando los hombros (activación escapular).',
      'Tira llevando el pecho hacia la barra y los codos hacia abajo.',
      'Supera la barra con la barbilla sin balancear las piernas.',
      'Desciende hasta extender los brazos por completo.'
    ]
  },
  {
    id: 'chin-up',
    name: 'Dominadas supinas (Chin-up)',
    category: 'Tracción',
    runner: false,
    muscles: ['Dorsal ancho', 'Bíceps', 'Espalda media'],
    equipment: 'Barra fija',
    videoUrl: `${R2_VID_BASE}/male/reverse-grip-pull-up.mp4`,
    youtubeQuery: 'dominadas supinas chin up tecnica',
    cues: [
      'Agarre con las palmas hacia ti, a la anchura de los hombros.',
      'Activa escápulas y tira hasta pasar la barbilla de la barra.',
      'Mantén las costillas abajo, sin arquear la espalda.',
      'Baja controlado hasta la extensión completa.'
    ]
  },
  {
    id: 'lat-pulldown',
    name: 'Jalón al pecho agarre ancho',
    category: 'Tracción',
    runner: false,
    muscles: ['Dorsal ancho', 'Bíceps', 'Romboides'],
    equipment: 'Polea alta',
    videoUrl: './assets/exercises/lat-pulldown.mp4',
    youtubeQuery: 'jalon al pecho tecnica correcta',
    cues: [
      'Ajusta el rodillo para fijar bien los muslos.',
      'Pecho alto y ligera inclinación hacia atrás.',
      'Lleva la barra a la parte alta del pecho llevando los codos hacia abajo.',
      'Sube despacio hasta estirar los dorsales sin soltar la tensión.'
    ]
  },
  {
    id: 'barbell-row',
    name: 'Remo con barra',
    category: 'Tracción',
    runner: false,
    muscles: ['Dorsales', 'Romboides', 'Bíceps'],
    equipment: 'Barra',
    videoUrl: './assets/exercises/barbell-row.mp4',
    youtubeQuery: 'remo con barra tecnica correcta',
    cues: [
      'Inclina el torso unos 45° manteniendo la espalda totalmente neutra.',
      'Tira de la barra hacia el ombligo juntando los omóplatos.',
      'Evita dar tirones con la zona lumbar.',
      'Controla la bajada sintiendo el estiramiento dorsal.'
    ]
  },
  {
    id: 'dumbbell-row',
    name: 'Remo con mancuernas inclinado',
    category: 'Tracción',
    runner: false,
    muscles: ['Dorsal', 'Romboides', 'Bíceps'],
    equipment: 'Mancuernas',
    videoUrl: `${R2_VID_BASE}/male/dumbbell-bent-over-row.mp4`,
    youtubeQuery: 'remo con mancuernas inclinado tecnica',
    cues: [
      'Cadera atrás y torso inclinado con la espalda neutra.',
      'Tira de las mancuernas hacia la cadera, no hacia el pecho.',
      'Junta los omóplatos arriba durante 1 segundo.',
      'Baja hasta estirar los brazos sin redondear la espalda.'
    ]
  },
  {
    id: 'seated-cable-row',
    name: 'Remo sentado en polea (agarre V)',
    category: 'Tracción',
    runner: false,
    muscles: ['Dorsal', 'Romboides', 'Bíceps'],
    equipment: 'Polea baja',
    videoUrl: './assets/exercises/seated-cable-row.mp4',
    youtubeQuery: 'remo sentado polea tecnica correcta',
    cues: [
      'Rodillas semiflexionadas y torso erguido.',
      'Tira del agarre hacia el abdomen sacando pecho.',
      'No balancees el tronco: el movimiento sale de la espalda.',
      'Estira los brazos dejando que las escápulas se separen.'
    ]
  },
  {
    id: 't-bar-row',
    name: 'Remo en T (máquina)',
    category: 'Tracción',
    runner: false,
    muscles: ['Dorsal', 'Espalda media', 'Bíceps'],
    equipment: 'Máquina T-Bar',
    videoUrl: './assets/exercises/t-bar-row.mp4',
    youtubeQuery: 'remo en T tecnica correcta',
    cues: [
      'Pies firmes, rodillas flexionadas y espalda neutra.',
      'Tira de las asas hacia el pecho bajo juntando escápulas.',
      'Mantén el ángulo del torso fijo durante toda la serie.',
      'Baja controlado sin perder la postura.'
    ]
  },
  {
    id: 'inverted-row',
    name: 'Remo invertido con correas (TRX)',
    category: 'Tracción',
    runner: false,
    muscles: ['Espalda alta', 'Dorsal', 'Bíceps'],
    equipment: 'Correas / TRX',
    videoUrl: `${R2_VID_BASE}/male/inverted-row-with-straps.mp4`,
    youtubeQuery: 'remo invertido trx tecnica',
    cues: [
      'Cuerpo en tabla rígida de talones a cabeza.',
      'Tira del pecho hacia las manos juntando escápulas.',
      'Cuanto más horizontal estés, más difícil será.',
      'Baja lento hasta extender los brazos.'
    ]
  },
  {
    id: 'straight-arm-pulldown',
    name: 'Pullover en polea con brazos rectos',
    category: 'Tracción',
    runner: false,
    muscles: ['Dorsal ancho', 'Redondo mayor', 'Core'],
    equipment: 'Polea alta',
    videoUrl: './assets/exercises/straight-arm-pulldown.mp4',
    youtubeQuery: 'pullover polea brazos rectos tecnica',
    cues: [
      'Ligera inclinación del torso y brazos casi rectos.',
      'Lleva la barra en arco hasta los muslos usando los dorsales.',
      'No flexiones los codos para ayudarte.',
      'Vuelve arriba despacio hasta notar el estiramiento.'
    ]
  },
  {
    id: 'face-pull',
    name: 'Face Pull en polea',
    category: 'Tracción',
    runner: false,
    muscles: ['Deltoides posterior', 'Manguito rotador', 'Romboides'],
    equipment: 'Polea / Banda',
    videoUrl: `${R2_VID_BASE}/male/cable-rear-delt-row-with-rope.mp4`,
    youtubeQuery: 'face pull tecnica correcta',
    cues: [
      'Coloca la polea a la altura de la cara con agarre de cuerda.',
      'Tira hacia la frente separando las manos y rotando externamente.',
      'Pausa 1 segundo atrás apretando espalda alta.'
    ]
  },
  {
    id: 'squat',
    name: 'Sentadilla con barra',
    category: 'Piernas y glúteo',
    runner: false,
    muscles: ['Cuádriceps', 'Glúteos', 'Core'],
    equipment: 'Barra',
    videoUrl: './assets/exercises/squat.mp4',
    youtubeQuery: 'sentadilla con barra tecnica correcta',
    cues: [
      'Pies al ancho de los hombros, puntas ligeramente abiertas.',
      'Inhala profundo, activa el abdomen y baja llevando la cadera atrás.',
      'Mantén las rodillas alineadas con las puntas de los pies.',
      'Empuja el suelo con todo el pie al subir manteniendo el pecho alto.'
    ]
  },
  {
    id: 'front-squat',
    name: 'Sentadilla frontal',
    category: 'Piernas y glúteo',
    runner: false,
    muscles: ['Cuádriceps', 'Glúteos', 'Core'],
    equipment: 'Barra',
    videoUrl: `${R2_VID_BASE}/male/barbell-front-chest-squat.mp4`,
    youtubeQuery: 'sentadilla frontal tecnica correcta',
    cues: [
      'Barra apoyada sobre los deltoides con codos altos.',
      'Torso muy vertical durante todo el recorrido.',
      'Baja profundo manteniendo las rodillas hacia fuera.',
      'Sube empujando con los codos hacia arriba para no perder la barra.'
    ]
  },
  {
    id: 'goblet-squat',
    name: 'Sentadilla goblet',
    category: 'Piernas y glúteo',
    runner: true,
    muscles: ['Cuádriceps', 'Glúteos', 'Core'],
    equipment: 'Mancuerna / Kettlebell',
    videoUrl: `${R2_VID_BASE}/male/dumbbell-goblet-squat.mp4`,
    youtubeQuery: 'sentadilla goblet tecnica correcta',
    cues: [
      'Sujeta la mancuerna pegada al pecho con ambas manos.',
      'Baja entre las piernas con el torso erguido.',
      'Los codos pueden rozar el interior de las rodillas abajo.',
      'Ideal para aprender la sentadilla y fortalecer al corredor.'
    ]
  },
  {
    id: 'deadlift',
    name: 'Peso muerto convencional',
    category: 'Piernas y glúteo',
    runner: false,
    muscles: ['Isquiotibiales', 'Glúteos', 'Espalda baja'],
    equipment: 'Barra',
    videoUrl: `${R2_VID_BASE}/male/barbell-straight-leg-deadlift.mp4`,
    youtubeQuery: 'peso muerto convencional tecnica correcta',
    cues: [
      'Barra pegada a las espinillas sobre la mitad del pie.',
      'Espalda neutra y dorsales activos antes de despegar.',
      'Empuja el suelo con las piernas y extiende la cadera al pasar las rodillas.',
      'Controla la bajada iniciando el movimiento desde la cadera.'
    ]
  },
  {
    id: 'rdl',
    name: 'Peso muerto rumano (RDL)',
    category: 'Piernas y glúteo',
    runner: true,
    muscles: ['Isquiotibiales', 'Glúteos'],
    equipment: 'Barra / Mancuernas',
    videoUrl: './assets/exercises/rdl.mp4',
    youtubeQuery: 'peso muerto rumano tecnica correcta',
    cues: [
      'Rodillas ligeramente flexionadas y fijas durante todo el recorrido.',
      'Lleva la cadera hacia atrás manteniendo el peso pegado a los muslos.',
      'Baja hasta notar tensión en isquios sin redondear la lumbar.',
      'Contrae glúteos para volver a la vertical.'
    ]
  },
  {
    id: 'bulgarian-split-squat',
    name: 'Sentadilla búlgara',
    category: 'Piernas y glúteo',
    runner: true,
    muscles: ['Cuádriceps', 'Glúteo medio', 'Estabilidad'],
    equipment: 'Mancuernas + Banco',
    videoUrl: `${R2_VID_BASE}/male/dumbbell-single-leg-squat.mp4`,
    youtubeQuery: 'sentadilla bulgara tecnica correcta',
    cues: [
      'Apoya el empeine trasero en un banco a la altura de la rodilla.',
      'Inclina ligeramente el torso hacia adelante para activar más glúteo.',
      'Baja controlado manteniendo la rodilla delantera estable.',
      'Empuja con el talón delantero hasta extender la pierna.'
    ]
  },
  {
    id: 'lunge',
    name: 'Zancadas con mancuernas',
    category: 'Piernas y glúteo',
    runner: true,
    muscles: ['Cuádriceps', 'Glúteos', 'Estabilidad'],
    equipment: 'Mancuernas',
    videoUrl: `${R2_VID_BASE}/male/dumbbell-lunge.mp4`,
    youtubeQuery: 'zancadas con mancuernas tecnica correcta',
    cues: [
      'Da un paso amplio manteniendo el tronco erguido y firme.',
      'Desciende hasta que ambas rodillas formen aproximadamente 90°.',
      'Evita que la rodilla delantera se colapse hacia adentro.',
      'Impúlsate con la pierna delantera para volver al inicio.'
    ]
  },
  {
    id: 'hip-thrust',
    name: 'Hip Thrust (Empuje de cadera)',
    category: 'Piernas y glúteo',
    runner: true,
    muscles: ['Glúteos', 'Isquiotibiales'],
    equipment: 'Barra + Banco',
    videoUrl: './assets/exercises/hip-thrust.mp4',
    youtubeQuery: 'hip thrust tecnica correcta',
    cues: [
      'Apoya la zona inferior de los omóplatos en el banco.',
      'Coloca los pies de forma que las espinillas queden verticales arriba.',
      'Sube la cadera hasta alinear hombros, cadera y rodillas.',
      'Haz una pausa de 1 segundo apretando glúteos arriba.'
    ]
  },
  {
    id: 'calf-raise',
    name: 'Elevación de gemelos',
    category: 'Piernas y glúteo',
    runner: true,
    muscles: ['Gemelos', 'Sóleo', 'Tendón de Aquiles'],
    equipment: 'Escalón / Máquina',
    videoUrl: './assets/exercises/calf-raise.mp4',
    youtubeQuery: 'elevacion de gemelos corredores tecnica',
    cues: [
      'Apoya el antepié en un escalón y baja el talón controladamente.',
      'Sube al máximo manteniendo el tobillo alineado (sin volcar hacia fuera).',
      'Pausa 1 segundo arriba y baja en 2–3 segundos.',
      'Clave para prevenir sobrecargas en gemelos y sóleo al correr.'
    ]
  },
  {
    id: 'leg-press',
    name: 'Prensa de piernas 45°',
    category: 'Piernas y glúteo',
    runner: false,
    muscles: ['Cuádriceps', 'Glúteos', 'Aductores'],
    equipment: 'Máquina prensa',
    videoUrl: './assets/exercises/leg-press.mp4',
    youtubeQuery: 'prensa de piernas 45 tecnica correcta',
    cues: [
      'Espalda y glúteos pegados al respaldo en todo momento.',
      'Pies a la anchura de los hombros en el centro de la plataforma.',
      'Baja hasta 90° de rodilla sin que la pelvis se despegue.',
      'Empuja con todo el pie sin bloquear las rodillas arriba.'
    ]
  },
  {
    id: 'hack-squat',
    name: 'Sentadilla hack en máquina',
    category: 'Piernas y glúteo',
    runner: false,
    muscles: ['Cuádriceps', 'Glúteos'],
    equipment: 'Máquina hack',
    videoUrl: './assets/exercises/hack-squat.mp4',
    youtubeQuery: 'sentadilla hack maquina tecnica',
    cues: [
      'Espalda bien apoyada y hombros bajo las almohadillas.',
      'Pies ligeramente adelantados en la plataforma.',
      'Baja profundo controlando la rodilla sobre la punta del pie.',
      'Sube empujando con talones y medio pie.'
    ]
  },
  {
    id: 'leg-extension',
    name: 'Extensión de cuádriceps',
    category: 'Piernas y glúteo',
    runner: false,
    muscles: ['Cuádriceps'],
    equipment: 'Máquina',
    videoUrl: `${R2_VID_BASE}/male/lever-leg-extension.mp4`,
    youtubeQuery: 'extension de cuadriceps maquina tecnica',
    cues: [
      'Ajusta el eje de la máquina a la altura de la rodilla.',
      'Extiende las piernas por completo y aprieta 1 segundo arriba.',
      'Baja en 2–3 segundos sin dejar caer el peso.'
    ]
  },
  {
    id: 'lying-leg-curl',
    name: 'Curl femoral tumbado',
    category: 'Piernas y glúteo',
    runner: true,
    muscles: ['Isquiotibiales', 'Gemelos'],
    equipment: 'Máquina',
    videoUrl: `${R2_VID_BASE}/male/lever-lying-leg-curl.mp4`,
    youtubeQuery: 'curl femoral tumbado tecnica',
    cues: [
      'Cadera pegada al banco durante todo el movimiento.',
      'Flexiona las rodillas llevando el rodillo hacia los glúteos.',
      'Controla la bajada: los isquios trabajan también al estirarse.'
    ]
  },
  {
    id: 'seated-leg-curl',
    name: 'Curl femoral sentado',
    category: 'Piernas y glúteo',
    runner: false,
    muscles: ['Isquiotibiales'],
    equipment: 'Máquina',
    videoUrl: './assets/exercises/seated-leg-curl.mp4',
    youtubeQuery: 'curl femoral sentado tecnica',
    cues: [
      'Fija bien los muslos con la almohadilla superior.',
      'Flexiona las rodillas hasta el máximo recorrido.',
      'Vuelve despacio hasta casi extender las piernas.'
    ]
  },
  {
    id: 'sumo-squat',
    name: 'Sentadilla sumo con mancuerna',
    category: 'Piernas y glúteo',
    runner: false,
    muscles: ['Glúteos', 'Aductores', 'Cuádriceps'],
    equipment: 'Mancuerna',
    videoUrl: `${R2_VID_BASE}/male/dumbbell-bar-grip-sumo-squat.mp4`,
    youtubeQuery: 'sentadilla sumo mancuerna tecnica',
    cues: [
      'Pies más abiertos que los hombros con las puntas hacia fuera.',
      'Sujeta la mancuerna colgando entre las piernas.',
      'Baja con el torso erguido empujando las rodillas hacia fuera.',
      'Aprieta glúteos y aductores al subir.'
    ]
  },
  {
    id: 'jump-step-up',
    name: 'Step-up con salto',
    category: 'Piernas y glúteo',
    runner: true,
    muscles: ['Cuádriceps', 'Glúteos', 'Potencia'],
    equipment: 'Cajón / Banco',
    videoUrl: `${R2_VID_BASE}/male/jump-step-up.mp4`,
    youtubeQuery: 'step up con salto pliometria corredores',
    cues: [
      'Apoya el pie completo sobre el cajón.',
      'Impúlsate con la pierna de arriba y salta de forma explosiva.',
      'Aterriza suave y controlado con la rodilla alineada.',
      'Gran ejercicio de potencia unilateral para corredores.'
    ]
  },
  {
    id: 'band-hip-abduction',
    name: 'Abducción de cadera con banda',
    category: 'Piernas y glúteo',
    runner: true,
    muscles: ['Glúteo medio', 'Estabilidad de cadera'],
    equipment: 'Banda elástica',
    videoUrl: `${R2_VID_BASE}/male/band-hip-abduction.mp4`,
    youtubeQuery: 'abduccion de cadera con banda gluteo medio',
    cues: [
      'Banda por encima de las rodillas o en los tobillos.',
      'Separa la pierna lateralmente sin inclinar el tronco.',
      'Mantén la pelvis estable y la tensión constante.',
      'Previene el colapso de rodilla hacia dentro al correr.'
    ]
  },
  {
    id: 'glute-kickback',
    name: 'Patada de glúteo con banda',
    category: 'Piernas y glúteo',
    runner: false,
    muscles: ['Glúteo mayor', 'Isquiotibiales'],
    equipment: 'Banda elástica',
    videoUrl: `${R2_VID_BASE}/male/band-one-leg-kickback-bent-position.mp4`,
    youtubeQuery: 'patada de gluteo con banda tecnica',
    cues: [
      'Torso inclinado y abdomen firme, sin arquear la lumbar.',
      'Extiende la pierna hacia atrás apretando el glúteo.',
      'Pausa 1 segundo arriba y vuelve controlado.'
    ]
  },
  {
    id: 'single-leg-calf-raise',
    name: 'Elevación de gemelo a una pierna',
    category: 'Piernas y glúteo',
    runner: true,
    muscles: ['Gemelos', 'Sóleo', 'Tobillo'],
    equipment: 'Mancuerna + Escalón',
    videoUrl: `${R2_VID_BASE}/male/dumbbell-single-leg-calf-raise.mp4`,
    youtubeQuery: 'elevacion gemelo una pierna corredores',
    cues: [
      'Apóyate en una pared para mantener el equilibrio.',
      'Baja el talón por debajo del escalón para estirar.',
      'Sube al máximo sobre el antepié y pausa 1 segundo.',
      'Trabajo clave para el tendón de Aquiles del corredor.'
    ]
  },
  {
    id: 'back-extension',
    name: 'Hiperextensión a 45°',
    category: 'Piernas y glúteo',
    runner: true,
    muscles: ['Lumbar', 'Glúteos', 'Isquiotibiales'],
    equipment: 'Banco 45°',
    videoUrl: './assets/exercises/back-extension.mp4',
    youtubeQuery: 'hiperextension 45 grados tecnica',
    cues: [
      'Almohadilla a la altura de la cadera, no del abdomen.',
      'Baja flexionando la cadera con la espalda neutra.',
      'Sube apretando glúteos hasta alinear el cuerpo, sin hiperextender.'
    ]
  },
  {
    id: 'bicep-curl',
    name: 'Curl de bíceps con mancuernas',
    category: 'Brazos',
    runner: false,
    muscles: ['Bíceps', 'Antebrazo'],
    equipment: 'Mancuernas',
    videoUrl: `${R2_VID_BASE}/male/dumbbell-biceps-curl.mp4`,
    youtubeQuery: 'curl de biceps mancuernas tecnica',
    cues: [
      'Codos pegados a los costados sin balancear el tronco.',
      'Sube girando la palma hacia arriba y contrae fuerte el bíceps.',
      'Baja lentamente en 2–3 segundos hasta extender el brazo.'
    ]
  },
  {
    id: 'barbell-curl',
    name: 'Curl con barra',
    category: 'Brazos',
    runner: false,
    muscles: ['Bíceps', 'Braquial'],
    equipment: 'Barra',
    videoUrl: './assets/exercises/barbell-curl.mp4',
    youtubeQuery: 'curl con barra tecnica correcta',
    cues: [
      'Agarre supino a la anchura de los hombros.',
      'Codos fijos junto al cuerpo durante todo el recorrido.',
      'Sube sin impulso de cadera y baja controlado.'
    ]
  },
  {
    id: 'ez-bar-curl',
    name: 'Curl con barra Z',
    category: 'Brazos',
    runner: false,
    muscles: ['Bíceps', 'Braquial'],
    equipment: 'Barra EZ',
    videoUrl: `${R2_VID_BASE}/male/ez-barbell-biceps-curl.mp4`,
    youtubeQuery: 'curl barra z tecnica',
    cues: [
      'Agarra la barra en la parte angulada para cuidar las muñecas.',
      'Sube hasta contraer el bíceps sin adelantar los codos.',
      'Baja hasta extender casi por completo.'
    ]
  },
  {
    id: 'hammer-curl',
    name: 'Curl martillo cruzado',
    category: 'Brazos',
    runner: false,
    muscles: ['Braquial', 'Braquiorradial', 'Bíceps'],
    equipment: 'Mancuernas',
    videoUrl: `${R2_VID_BASE}/male/dumbbell-cross-body-hammer-curl.mp4`,
    youtubeQuery: 'curl martillo cruzado tecnica',
    cues: [
      'Agarre neutro (palmas mirándose).',
      'Lleva la mancuerna en diagonal hacia el hombro contrario.',
      'Alterna brazos manteniendo el codo pegado al cuerpo.'
    ]
  },
  {
    id: 'incline-curl',
    name: 'Curl inclinado con mancuernas',
    category: 'Brazos',
    runner: false,
    muscles: ['Bíceps (cabeza larga)'],
    equipment: 'Mancuernas + Banco',
    videoUrl: './assets/exercises/incline-curl.mp4',
    youtubeQuery: 'curl inclinado mancuernas tecnica',
    cues: [
      'Banco a unos 45–60° con los brazos colgando por detrás del torso.',
      'Sube sin mover los hombros hacia delante.',
      'Aprovecha el estiramiento abajo: baja lento.'
    ]
  },
  {
    id: 'concentration-curl',
    name: 'Curl concentrado',
    category: 'Brazos',
    runner: false,
    muscles: ['Bíceps'],
    equipment: 'Mancuerna + Banco',
    videoUrl: `${R2_VID_BASE}/male/dumbbell-concentration-curl.mp4`,
    youtubeQuery: 'curl concentrado tecnica',
    cues: [
      'Sentado, apoya el tríceps contra la cara interna del muslo.',
      'Sube solo flexionando el codo, sin mover el brazo.',
      'Aprieta arriba y baja hasta la extensión completa.'
    ]
  },
  {
    id: 'preacher-curl',
    name: 'Curl predicador en máquina',
    category: 'Brazos',
    runner: false,
    muscles: ['Bíceps', 'Braquial'],
    equipment: 'Máquina Scott',
    videoUrl: `${R2_VID_BASE}/male/lever-preacher-curl.mp4`,
    youtubeQuery: 'curl predicador maquina tecnica',
    cues: [
      'Axilas pegadas al borde del cojín.',
      'Sube hasta contraer sin despegar los codos.',
      'No bloquees abajo de golpe: controla la extensión.'
    ]
  },
  {
    id: 'cable-curl',
    name: 'Curl en polea a una mano',
    category: 'Brazos',
    runner: false,
    muscles: ['Bíceps'],
    equipment: 'Polea baja',
    videoUrl: `${R2_VID_BASE}/male/cable-one-arm-curl.mp4`,
    youtubeQuery: 'curl polea una mano tecnica',
    cues: [
      'Colócate de frente a la polea con el codo junto al costado.',
      'Flexiona el codo manteniendo la tensión constante del cable.',
      'Baja despacio hasta casi extender el brazo.'
    ]
  },
  {
    id: 'triceps-pushdown',
    name: 'Extensión de tríceps en polea con cuerda',
    category: 'Brazos',
    runner: false,
    muscles: ['Tríceps'],
    equipment: 'Polea alta',
    videoUrl: `${R2_VID_BASE}/male/cable-pushdown-rope-attachment.mp4`,
    youtubeQuery: 'extension triceps polea cuerda tecnica',
    cues: [
      'Codos pegados al cuerpo y fijos.',
      'Empuja la cuerda hacia abajo y sepárala al final.',
      'Sube controlado hasta 90° sin mover los hombros.'
    ]
  },
  {
    id: 'overhead-triceps-extension',
    name: 'Extensión de tríceps tras nuca en polea',
    category: 'Brazos',
    runner: false,
    muscles: ['Tríceps (cabeza larga)'],
    equipment: 'Polea + Cuerda',
    videoUrl: `${R2_VID_BASE}/male/cable-rope-high-pulley-overhead-triceps-extension.mp4`,
    youtubeQuery: 'extension triceps sobre la cabeza polea tecnica',
    cues: [
      'De espaldas a la polea, cuerda detrás de la cabeza.',
      'Codos apuntando al frente y cerca de la cabeza.',
      'Extiende los brazos por completo y vuelve lento.'
    ]
  },
  {
    id: 'skull-crusher',
    name: 'Press francés con barra Z',
    category: 'Brazos',
    runner: false,
    muscles: ['Tríceps'],
    equipment: 'Barra EZ + Banco',
    videoUrl: './assets/exercises/skull-crusher.mp4',
    youtubeQuery: 'press frances barra z tecnica',
    cues: [
      'Tumbado, brazos verticales con la barra sobre el pecho.',
      'Flexiona solo los codos llevando la barra hacia la frente.',
      'Mantén los codos cerrados y extiende sin rebotes.'
    ]
  },
  {
    id: 'close-grip-bench-press',
    name: 'Press de banca agarre cerrado',
    category: 'Brazos',
    runner: false,
    muscles: ['Tríceps', 'Pectoral', 'Hombro anterior'],
    equipment: 'Barra + Banco',
    videoUrl: './assets/exercises/close-grip-bench-press.mp4',
    youtubeQuery: 'press banca agarre cerrado tecnica',
    cues: [
      'Manos a la anchura de los hombros (no más juntas).',
      'Codos pegados al torso al bajar.',
      'Baja a la parte baja del pecho y empuja con los tríceps.'
    ]
  },
  {
    id: 'dumbbell-kickback',
    name: 'Patada de tríceps con mancuerna',
    category: 'Brazos',
    runner: false,
    muscles: ['Tríceps'],
    equipment: 'Mancuerna',
    videoUrl: `${R2_VID_BASE}/male/dumbbell-kickback.mp4`,
    youtubeQuery: 'patada de triceps mancuerna tecnica',
    cues: [
      'Torso inclinado y brazo pegado al costado, paralelo al suelo.',
      'Extiende el codo por completo y aprieta 1 segundo.',
      'Vuelve a 90° sin mover el brazo.'
    ]
  },
  {
    id: 'bench-dips',
    name: 'Fondos de tríceps en banco',
    category: 'Brazos',
    runner: false,
    muscles: ['Tríceps', 'Hombro anterior'],
    equipment: 'Banco',
    videoUrl: `${R2_VID_BASE}/male/bench-dips.mp4`,
    youtubeQuery: 'fondos de triceps en banco tecnica',
    cues: [
      'Manos en el borde del banco y espalda pegada a él.',
      'Baja flexionando los codos hacia atrás hasta 90°.',
      'Empuja hasta extender sin encoger los hombros.'
    ]
  },
  {
    id: 'wrist-curl',
    name: 'Curl de muñeca sobre banco',
    category: 'Brazos',
    runner: false,
    muscles: ['Antebrazo (flexores)', 'Agarre'],
    equipment: 'Mancuerna + Banco',
    videoUrl: './assets/exercises/wrist-curl.mp4',
    youtubeQuery: 'curl de muñeca mancuerna tecnica',
    cues: [
      'Antebrazo apoyado en el banco con la muñeca por fuera.',
      'Deja bajar la mancuerna hacia los dedos y flexiona la muñeca.',
      'Movimiento corto y controlado, sin mover el antebrazo.'
    ]
  },
  {
    id: 'plank',
    name: 'Plancha frontal (Plank)',
    category: 'Core',
    runner: true,
    muscles: ['Abdomen profundo', 'Glúteos', 'Hombros'],
    equipment: 'Peso corporal',
    videoUrl: `${R2_VID_BASE}/female/front-plank-female.mp4`,
    youtubeQuery: 'plancha abdominal tecnica correcta',
    cues: [
      'Codos debajo de los hombros y pelvis en ligera retroversión.',
      'Aprieta glúteos y abdomen como si fueras a recibir un golpe.',
      'No dejes caer la cadera ni eleves los glúteos en exceso.',
      'Registra las repeticiones como segundos aguantados (ej. 45 s).'
    ]
  },
  {
    id: 'dead-bug',
    name: 'Dead Bug (Estabilidad Core)',
    category: 'Core',
    runner: true,
    muscles: ['Transverso abdominal', 'Estabilidad lumbar'],
    equipment: 'Peso corporal',
    videoUrl: `${R2_VID_BASE}/male/45-degree-bycicle-twisting-crunch.mp4`,
    youtubeQuery: 'dead bug ejercicio core tecnica',
    cues: [
      'Tumbado boca arriba, mantén la zona lumbar pegada al suelo.',
      'Extiende brazo y pierna contrarios lentamente mientras exhalas.',
      'Vuelve al centro sin perder la presión abdominal.'
    ]
  }
];

export function getExerciseById(id) {
  return EXERCISES.find((e) => e.id === id) || null;
}

export function getExerciseYoutubeUrl(exercise, customLinks = {}) {
  const custom = customLinks?.[exercise.id]?.youtubeUrl;
  if (custom && custom.trim()) return custom.trim();
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(exercise.youtubeQuery || exercise.name)}`;
}

/**
 * Extracts a privacy-enhanced YouTube embed URL from watch, short, or youtu.be URLs.
 */
export function extractYoutubeEmbedUrl(url) {
  if (!url || typeof url !== 'string') return null;
  const trimmed = url.trim();
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/shorts\/|youtube\.com\/embed\/)([A-Za-z0-9_-]{11})/
  ];
  for (const re of patterns) {
    const m = trimmed.match(re);
    if (m && m[1]) {
      return `https://www.youtube-nocookie.com/embed/${m[1]}`;
    }
  }
  return null;
}

function isDirectVideoFileUrl(url) {
  return /\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(String(url || '').trim());
}

/**
 * Renders a continuous looping HTML5 <video> for each exercise,
 * with static phase inspection ('start' / 'end'), slow-motion ('slow'),
 * custom video/GIF URL support, and automatic offline frame fallback.
 */
export function renderExerciseDemo(exercise, customGifUrl = '', frameMode = 'loop') {
  const f0 = `./assets/exercises/${exercise.id}-0.jpg`;
  const f1 = `./assets/exercises/${exercise.id}-1.jpg`;
  const custom = String(customGifUrl || '').trim();

  if (custom) {
    if (isDirectVideoFileUrl(custom)) {
      const rate = frameMode === 'slow' ? '0.5' : '1';
      return `
        <div class="video-loop" aria-label="Vídeo en bucle de ${exercise.name}">
          <video class="exercise-video" src="${custom}" poster="${f0}" data-playback-rate="${rate}" autoplay loop muted playsinline preload="metadata"></video>
          <span class="photo-badge">${frameMode === 'slow' ? 'VÍDEO · 0.5× LENTO' : 'VÍDEO · BUCLE'}</span>
        </div>`;
    }
    return `<img class="photo-single" src="${custom}" alt="${exercise.name}" loading="lazy" />`;
  }

  if (frameMode === 'start' || frameMode === 'end') {
    const modeClass = frameMode === 'start' ? 'mode-start' : 'mode-end';
    return `
      <div class="photo-loop ${modeClass}" aria-label="Fase de ${exercise.name}">
        <img class="photo-frame frame-0" src="${f0}" alt="${exercise.name} - posición inicial" />
        <img class="photo-frame frame-1" src="${f1}" alt="${exercise.name} - ejecución" />
        <span class="photo-badge">
          ${frameMode === 'start' ? 'FASE 1 · INICIO' : 'FASE 2 · EJECUCIÓN'}
        </span>
      </div>`;
  }

  const videoSrc = exercise.videoUrl || '';
  const rate = frameMode === 'slow' ? '0.5' : '1';

  // No video available for this exercise: animated start/end photo loop.
  if (!videoSrc) {
    return `
      <div class="photo-loop mode-loop" aria-label="Demostración de ${exercise.name}">
        <img class="photo-frame frame-0" src="${f0}" alt="${exercise.name} - posición inicial" loading="lazy" />
        <img class="photo-frame frame-1" src="${f1}" alt="${exercise.name} - ejecución" loading="lazy" />
        <span class="photo-badge">FOTOS · BUCLE</span>
      </div>`;
  }

  // preload="none" + no native autoplay: with 50+ exercises in the catalog grid,
  // videos only download/play when they scroll into view (syncExerciseVideos in app.js).
  return `
    <div class="video-loop" aria-label="Vídeo en bucle de ${exercise.name}">
      <video
        class="exercise-video"
        src="${videoSrc}"
        poster="${f0}"
        data-playback-rate="${rate}"
        data-lazy-play="true"
        loop
        muted
        playsinline
        preload="none"
        onerror="this.closest('.video-loop')?.classList.add('video-fallback')"
      ></video>
      <div class="video-fallback-frames" aria-hidden="true">
        <img class="photo-frame frame-0" src="${f0}" alt="${exercise.name} - posición inicial" loading="lazy" />
        <img class="photo-frame frame-1" src="${f1}" alt="${exercise.name} - ejecución" loading="lazy" />
      </div>
      <span class="photo-badge">
        ${frameMode === 'slow' ? 'VÍDEO · 0.5× LENTO' : 'VÍDEO · BUCLE'}
      </span>
    </div>`;
}
