/**
 * Curated strength exercise catalog with looping HTML5 MP4 video demonstrations,
 * offline poster/frame fallback, and customizable YouTube / video links.
 */

export const EXERCISE_CATEGORIES = [
  'Todos',
  'Tren Inferior',
  'Tren Superior',
  'Core',
  'Corredores'
];

const R2_VID_BASE = 'https://pub-585d42eb1aa64a67aedf483ec328d3fe.r2.dev/exercise-videos';

export const EXERCISES = [
  {
    id: 'squat',
    name: 'Sentadilla con barra',
    category: 'Tren Inferior',
    muscles: ['Cuádriceps', 'Glúteos', 'Core'],
    equipment: 'Barra',
    anim: 'squat',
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
    id: 'deadlift',
    name: 'Peso muerto convencional',
    category: 'Tren Inferior',
    muscles: ['Isquiotibiales', 'Glúteos', 'Espalda baja'],
    equipment: 'Barra',
    anim: 'hinge',
    videoUrl: `${R2_VID_BASE}/male/smith-deadlift-deadlift-1.mp4`,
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
    category: 'Corredores',
    muscles: ['Isquiotibiales', 'Glúteos'],
    equipment: 'Barra / Mancuernas',
    anim: 'hinge',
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
    category: 'Corredores',
    muscles: ['Cuádriceps', 'Glúteo medio', 'Estabilidad'],
    equipment: 'Mancuernas + Banco',
    anim: 'lunge',
    videoUrl: `${R2_VID_BASE}/male/barbell-lunge.mp4`,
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
    category: 'Corredores',
    muscles: ['Cuádriceps', 'Glúteos', 'Estabilidad'],
    equipment: 'Mancuernas',
    anim: 'lunge',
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
    category: 'Tren Inferior',
    muscles: ['Glúteos', 'Isquiotibiales'],
    equipment: 'Barra + Banco',
    anim: 'thrust',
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
    category: 'Corredores',
    muscles: ['Gemelos', 'Sóleo', 'Tendón de Aquiles'],
    equipment: 'Escalón / Máquina',
    anim: 'calf',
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
    id: 'bench-press',
    name: 'Press de banca',
    category: 'Tren Superior',
    muscles: ['Pectoral', 'Tríceps', 'Hombro anterior'],
    equipment: 'Barra + Banco',
    anim: 'bench',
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
    id: 'overhead-press',
    name: 'Press militar de pie',
    category: 'Tren Superior',
    muscles: ['Hombros', 'Tríceps', 'Core'],
    equipment: 'Barra / Mancuernas',
    anim: 'overhead',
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
    id: 'pull-up',
    name: 'Dominadas',
    category: 'Tren Superior',
    muscles: ['Dorsal ancho', 'Bíceps', 'Espalda alta'],
    equipment: 'Barra fija',
    anim: 'pullup',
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
    id: 'barbell-row',
    name: 'Remo con barra',
    category: 'Tren Superior',
    muscles: ['Dorsales', 'Romboides', 'Bíceps'],
    equipment: 'Barra',
    anim: 'row',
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
    id: 'push-up',
    name: 'Flexiones (Push-ups)',
    category: 'Tren Superior',
    muscles: ['Pectoral', 'Tríceps', 'Core'],
    equipment: 'Peso corporal',
    anim: 'bench',
    videoUrl: `${R2_VID_BASE}/male/push-ups.mp4`,
    youtubeQuery: 'flexiones push ups tecnica correcta',
    cues: [
      'Cuerpo en línea recta de cabeza a talones, abdomen firme.',
      'Codos a 45° respecto al cuerpo al bajar.',
      'Toca suavemente el pecho cerca del suelo y empuja fuerte.'
    ]
  },
  {
    id: 'face-pull',
    name: 'Face Pull en polea',
    category: 'Tren Superior',
    muscles: ['Deltoides posterior', 'Manguito rotador'],
    equipment: 'Polea / Banda',
    anim: 'row',
    videoUrl: `${R2_VID_BASE}/male/cable-rear-delt-row-with-rope.mp4`,
    youtubeQuery: 'face pull tecnica correcta',
    cues: [
      'Coloca la polea a la altura de la cara con agarre de cuerda.',
      'Tira hacia la frente separando las manos y rotando externamente.',
      'Pausa 1 segundo atrás apretando espalda alta.'
    ]
  },
  {
    id: 'bicep-curl',
    name: 'Curl de bíceps con mancuernas',
    category: 'Tren Superior',
    muscles: ['Bíceps', 'Antebrazo'],
    equipment: 'Mancuernas',
    anim: 'curl',
    videoUrl: `${R2_VID_BASE}/male/dumbbell-biceps-curl.mp4`,
    youtubeQuery: 'curl de biceps mancuernas tecnica',
    cues: [
      'Codos pegados a los costados sin balancear el tronco.',
      'Sube girando la palma hacia arriba y contrae fuerte el bíceps.',
      'Baja lentamente en 2–3 segundos hasta extender el brazo.'
    ]
  },
  {
    id: 'plank',
    name: 'Plancha frontal (Plank)',
    category: 'Core',
    muscles: ['Abdomen profundo', 'Glúteos', 'Hombros'],
    equipment: 'Peso corporal',
    anim: 'plank',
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
    muscles: ['Transverso abdominal', 'Estabilidad lumbar'],
    equipment: 'Peso corporal',
    anim: 'plank',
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

  return `
    <div class="video-loop" aria-label="Vídeo en bucle de ${exercise.name}">
      <video
        class="exercise-video"
        src="${videoSrc}"
        poster="${f0}"
        data-playback-rate="${rate}"
        autoplay
        loop
        muted
        playsinline
        preload="metadata"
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
