/**
 * Pure utilities for running calculations and GPX file parsing.
 */

export const RUN_TYPES = [
  { id: 'rodaje', label: 'Rodaje suave', color: '#38bdf8' },
  { id: 'series', label: 'Series / Intervalos', color: '#ff5a1f' },
  { id: 'tempo', label: 'Tempo / Umbral', color: '#f59e0b' },
  { id: 'tirada', label: 'Tirada larga', color: '#10b981' },
  { id: 'competicion', label: 'Competición', color: '#f43f5e' }
];

export const FEELINGS = [
  { value: 1, label: 'Muy duro' },
  { value: 2, label: 'Exigente' },
  { value: 3, label: 'Bien' },
  { value: 4, label: 'Fuerte' },
  { value: 5, label: 'Volando' }
];

/**
 * Calculates pace in seconds per kilometer.
 */
export function calculatePaceSecondsPerKm(distanceKm, durationSec) {
  if (!Number.isFinite(distanceKm) || !Number.isFinite(durationSec)) return null;
  if (distanceKm <= 0 || durationSec <= 0) return null;
  return Math.round(durationSec / distanceKm);
}

/**
 * Formats pace in seconds/km as "M:SS /km".
 */
export function formatPace(paceSecPerKm) {
  if (!paceSecPerKm || !Number.isFinite(paceSecPerKm) || paceSecPerKm <= 0) return '--:-- /km';
  const mins = Math.floor(paceSecPerKm / 60);
  const secs = Math.round(paceSecPerKm % 60);
  if (secs === 60) return `${mins + 1}:00 /km`;
  return `${mins}:${String(secs).padStart(2, '0')} /km`;
}

/**
 * Parses a duration string ("MM:SS", "H:MM:SS", or minutes) into total seconds.
 */
export function parseDurationToSeconds(input) {
  if (typeof input === 'number' && Number.isFinite(input) && input > 0) {
    return Math.round(input);
  }
  const trimmed = String(input || '').trim();
  if (!trimmed) return 0;
  const parts = trimmed.split(':').map((p) => Number(p.trim()));
  if (parts.some((n) => !Number.isFinite(n) || n < 0)) return 0;
  if (parts.length === 1) return Math.round(parts[0] * 60);
  if (parts.length === 2) return Math.round(parts[0] * 60 + parts[1]);
  if (parts.length === 3) return Math.round(parts[0] * 3600 + parts[1] * 60 + parts[2]);
  return 0;
}

/**
 * Formats seconds as "H:MM:SS" or "MM:SS".
 */
export function formatDuration(totalSeconds) {
  const sec = Math.max(0, Math.round(Number(totalSeconds) || 0));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function haversineKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/**
 * Parses standard GPX XML text (Garmin, Strava, Coros, Apple Watch) in browser or Node.
 * Returns { name, date, distanceKm, durationSec, elevationGainM, paceSecPerKm, pointCount }.
 */
export function parseGpx(xmlText) {
  if (!xmlText || typeof xmlText !== 'string') {
    throw new Error('Archivo GPX vacío o inválido.');
  }

  const nameMatch = xmlText.match(/<trk>[\s\S]*?<name>([\s\S]*?)<\/name>/i)
    || xmlText.match(/<metadata>[\s\S]*?<name>([\s\S]*?)<\/name>/i);
  const rawName = nameMatch ? nameMatch[1].replace(/<!\[CDATA\[|\]\]>/g, '').trim() : '';

  const trkptRegex = /<trkpt\b([^>]*)>([\s\S]*?)<\/trkpt>/gi;
  const points = [];
  let match;

  while ((match = trkptRegex.exec(xmlText)) !== null) {
    const attrs = match[1];
    const body = match[2];
    const latMatch = attrs.match(/\blat=["']([^"']+)["']/i);
    const lonMatch = attrs.match(/\blon=["']([^"']+)["']/i);
    if (!latMatch || !lonMatch) continue;

    const lat = Number(latMatch[1]);
    const lon = Number(lonMatch[1]);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;

    const eleMatch = body.match(/<ele>([^<]+)<\/ele>/i);
    const timeMatch = body.match(/<time>([^<]+)<\/time>/i);
    const ele = eleMatch ? Number(eleMatch[1].trim()) : null;
    const timeMs = timeMatch ? Date.parse(timeMatch[1].trim()) : null;

    points.push({
      lat,
      lon,
      ele: Number.isFinite(ele) ? ele : null,
      timeMs: Number.isFinite(timeMs) ? timeMs : null
    });
  }

  if (points.length < 2) {
    throw new Error('El archivo GPX no contiene suficientes puntos GPS (<trkpt>).');
  }

  let distanceKm = 0;
  let elevationGainM = 0;

  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1];
    const curr = points[i];
    const segDist = haversineKm(prev.lat, prev.lon, curr.lat, curr.lon);
    if (Number.isFinite(segDist) && segDist < 5) {
      distanceKm += segDist;
    }
    if (prev.ele !== null && curr.ele !== null) {
      const diff = curr.ele - prev.ele;
      if (diff > 0.5 && diff < 100) elevationGainM += diff;
    }
  }

  const timedPoints = points.filter((p) => p.timeMs !== null);
  let durationSec = 0;
  let date = new Date().toISOString().slice(0, 10);

  if (timedPoints.length >= 2) {
    const first = timedPoints[0].timeMs;
    const last = timedPoints[timedPoints.length - 1].timeMs;
    durationSec = Math.max(0, Math.round((last - first) / 1000));
    date = new Date(first).toISOString().slice(0, 10);
  }

  const roundedDist = Math.round(distanceKm * 100) / 100;
  const paceSecPerKm = calculatePaceSecondsPerKm(roundedDist, durationSec);

  return {
    name: rawName || 'Carrera importada (GPX)',
    date,
    distanceKm: roundedDist,
    durationSec,
    elevationGainM: Math.round(elevationGainM),
    paceSecPerKm,
    pointCount: points.length
  };
}
