export interface TrackPoint {
  x: number;
  y: number;
  /** Jednostkowy wektor styczny w kierunku jazdy */
  tx: number;
  ty: number;
  /** Jednostkowy wektor normalny (prostopadły, w prawo od kierunku jazdy) */
  nx: number;
  ny: number;
  /** Łączny dystans od linii Start/Meta */
  s: number;
}

export type KitchenPropKind =
  | 'plate_cookie'
  | 'plate_egg'
  | 'cup_cocoa'
  | 'bowl_cereal'
  | 'jam_jar'
  | 'butter'
  | 'spoon'
  | 'apple'
  | 'lemon'
  | 'salt'
  | 'pepper'
  | 'toaster';

export interface KitchenProp {
  id: string;
  kind: KitchenPropKind;
  x: number;
  y: number;
  radius: number;
  rotation: number;
  labelEn: string;
  /** Czy auto odbija się od rekwizytu */
  solid: boolean;
}

export type TrackHazardKind = 'milk' | 'honey' | 'turbo';

export interface TrackFeature {
  id: string;
  kind: TrackHazardKind;
  /** Indeks punktu spline'u na torze */
  segIndex: number;
  /** Przesunięcie poprzeczne od osi toru (w px, ujemne = lewa, dodatnie = prawa) */
  lateral: number;
  x: number;
  y: number;
  radius: number;
  angle: number;
}

export interface TrackStarSpawn {
  id: string;
  x: number;
  y: number;
  segIndex: number;
}

export const WORLD_W = 1600;
export const WORLD_H = 1080;
export const TRACK_HALF_WIDTH = 86; // Łączna szerokość toru = 172 px (wygodnie na 4 autka)
export const TOTAL_LAPS = 3;

/**
 * Punkty kontrolne zamkniętego toru na stole kuchennym (kierunek zgodny z ruchem wskazówek zegara).
 * Start/Meta znajduje się na dolnej prostej (około indeksu 0).
 */
const CONTROL_POINTS: Array<{ x: number; y: number }> = [
  { x: 640, y: 860 }, // Start/Meta — dolna prosta
  { x: 1020, y: 860 },
  { x: 1320, y: 800 },
  { x: 1380, y: 540 },
  { x: 1290, y: 260 },
  { x: 1020, y: 190 },
  { x: 840, y: 310 }, // Łagodna szykana przy misce z płatkami
  { x: 680, y: 400 },
  { x: 520, y: 230 },
  { x: 260, y: 210 },
  { x: 200, y: 460 },
  { x: 260, y: 740 },
  { x: 400, y: 855 },
];

function catmullRom(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    0.5 *
    (2 * p1 +
      (-p0 + p2) * t +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
      (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
  );
}

function buildTrackPoints(): { points: TrackPoint[]; totalLength: number } {
  const samplesPerSegment = 16;
  const raw: Array<{ x: number; y: number }> = [];
  const n = CONTROL_POINTS.length;

  for (let i = 0; i < n; i++) {
    const p0 = CONTROL_POINTS[(i - 1 + n) % n];
    const p1 = CONTROL_POINTS[i];
    const p2 = CONTROL_POINTS[(i + 1) % n];
    const p3 = CONTROL_POINTS[(i + 2) % n];

    for (let j = 0; j < samplesPerSegment; j++) {
      const t = j / samplesPerSegment;
      raw.push({
        x: catmullRom(p0.x, p1.x, p2.x, p3.x, t),
        y: catmullRom(p0.y, p1.y, p2.y, p3.y, t),
      });
    }
  }

  const m = raw.length;
  const points: TrackPoint[] = [];
  let s = 0;

  for (let i = 0; i < m; i++) {
    const prev = raw[(i - 1 + m) % m];
    const curr = raw[i];
    const next = raw[(i + 1) % m];

    if (i > 0) {
      s += Math.hypot(curr.x - prev.x, curr.y - prev.y);
    }

    const dx = next.x - prev.x;
    const dy = next.y - prev.y;
    const len = Math.hypot(dx, dy) || 1;
    const tx = dx / len;
    const ty = dy / len;
    // Wektor normalny w prawo od kierunku jazdy
    const nx = -ty;
    const ny = tx;

    points.push({ x: curr.x, y: curr.y, tx, ty, nx, ny, s });
  }

  const closingDist = Math.hypot(raw[0].x - raw[m - 1].x, raw[0].y - raw[m - 1].y);
  return { points, totalLength: s + closingDist };
}

const BUILT = buildTrackPoints();
export const TRACK_POINTS: TrackPoint[] = BUILT.points;
export const TRACK_LENGTH: number = BUILT.totalLength;

/**
 * Zwraca indeks najbliższego punktu osi toru oraz odległość do osi.
 */
export function findNearestTrackPoint(
  x: number,
  y: number,
  hintIndex?: number
): { index: number; dist: number; point: TrackPoint } {
  const n = TRACK_POINTS.length;
  let bestIdx = 0;
  let bestDistSq = Infinity;

  if (hintIndex !== undefined) {
    // Szybkie przeszukiwanie lokalnego okna wokół ostatniego indeksu
    const window = 28;
    for (let offset = -window; offset <= window; offset++) {
      const idx = (hintIndex + offset + n) % n;
      const p = TRACK_POINTS[idx];
      const dx = x - p.x;
      const dy = y - p.y;
      const d2 = dx * dx + dy * dy;
      if (d2 < bestDistSq) {
        bestDistSq = d2;
        bestIdx = idx;
      }
    }
    if (bestDistSq < 260 * 260) {
      return { index: bestIdx, dist: Math.sqrt(bestDistSq), point: TRACK_POINTS[bestIdx] };
    }
  }

  for (let i = 0; i < n; i++) {
    const p = TRACK_POINTS[i];
    const dx = x - p.x;
    const dy = y - p.y;
    const d2 = dx * dx + dy * dy;
    if (d2 < bestDistSq) {
      bestDistSq = d2;
      bestIdx = i;
    }
  }

  return { index: bestIdx, dist: Math.sqrt(bestDistSq), point: TRACK_POINTS[bestIdx] };
}

function pointAt(fraction: number, lateral: number): { x: number; y: number; angle: number; segIndex: number } {
  const n = TRACK_POINTS.length;
  const segIndex = Math.floor(((fraction % 1) + 1) % 1 * n) % n;
  const p = TRACK_POINTS[segIndex];
  return {
    x: p.x + p.nx * lateral,
    y: p.y + p.ny * lateral,
    angle: Math.atan2(p.ty, p.tx),
    segIndex,
  };
}

/**
 * Elementy na torze: pasy Turbo, plamy mleka (poślizg) i miodu (spowolnienie).
 */
export const TRACK_FEATURES: TrackFeature[] = [
  // Pasy Turbo na prostych
  { id: 'turbo_1', kind: 'turbo', ...pointAt(0.06, 0), lateral: 0, radius: 34 },
  { id: 'turbo_2', kind: 'turbo', ...pointAt(0.28, -24), lateral: -24, radius: 34 },
  { id: 'turbo_3', kind: 'turbo', ...pointAt(0.58, 0), lateral: 0, radius: 34 },
  { id: 'turbo_4', kind: 'turbo', ...pointAt(0.82, 22), lateral: 22, radius: 34 },
  // Rozlane mleko (lekki poślizg / drift)
  { id: 'milk_1', kind: 'milk', ...pointAt(0.18, 28), lateral: 28, radius: 38 },
  { id: 'milk_2', kind: 'milk', ...pointAt(0.47, -26), lateral: -26, radius: 40 },
  { id: 'milk_3', kind: 'milk', ...pointAt(0.73, 24), lateral: 24, radius: 36 },
  // Plamy miodu (spowalniają przy zjechaniu z idealnej linii)
  { id: 'honey_1', kind: 'honey', ...pointAt(0.36, 36), lateral: 36, radius: 36 },
  { id: 'honey_2', kind: 'honey', ...pointAt(0.65, -36), lateral: -36, radius: 36 },
  { id: 'honey_3', kind: 'honey', ...pointAt(0.91, -34), lateral: -34, radius: 34 },
];

/**
 * Zestaw gwiazdek do zbierania na każdym okrążeniu.
 */
export function createStarSpawns(): TrackStarSpawn[] {
  const specs: Array<{ f: number; lat: number }> = [
    { f: 0.04, lat: -36 },
    { f: 0.12, lat: 24 },
    { f: 0.21, lat: -30 },
    { f: 0.31, lat: 18 },
    { f: 0.41, lat: -10 },
    { f: 0.50, lat: 28 },
    { f: 0.61, lat: -22 },
    { f: 0.70, lat: -18 },
    { f: 0.79, lat: 30 },
    { f: 0.88, lat: 12 },
    { f: 0.95, lat: -20 },
  ];

  return specs.map((spec, idx) => {
    const pos = pointAt(spec.f, spec.lat);
    return {
      id: `star_${idx}`,
      x: pos.x,
      y: pos.y,
      segIndex: pos.segIndex,
    };
  });
}

/**
 * Kuchenne rekwizyty ustawione na stole (w środku pętli i po bokach toru).
 */
export const KITCHEN_PROPS: KitchenProp[] = [
  // Wnętrze stołu (bezpiecznie odsunięte od osi toru)
  { id: 'bowl_1', kind: 'bowl_cereal', x: 1030, y: 570, radius: 74, rotation: 0.2, labelEn: 'bowl', solid: true },
  { id: 'plate_1', kind: 'plate_cookie', x: 520, y: 635, radius: 70, rotation: -0.15, labelEn: 'cookie', solid: true },
  { id: 'cup_1', kind: 'cup_cocoa', x: 755, y: 625, radius: 46, rotation: 0.6, labelEn: 'cup', solid: true },
  { id: 'jam_1', kind: 'jam_jar', x: 865, y: 550, radius: 36, rotation: -0.25, labelEn: 'jam', solid: true },
  { id: 'salt_1', kind: 'salt', x: 650, y: 545, radius: 22, rotation: 0, labelEn: 'salt', solid: true },
  { id: 'pepper_1', kind: 'pepper', x: 375, y: 525, radius: 22, rotation: 0, labelEn: 'pepper', solid: true },
  { id: 'butter_1', kind: 'butter', x: 385, y: 660, radius: 32, rotation: 0.35, labelEn: 'butter', solid: true },
  { id: 'spoon_1', kind: 'spoon', x: 930, y: 715, radius: 26, rotation: 0.08, labelEn: 'spoon', solid: false },

  // Dekoracje i przeszkody poza torem
  { id: 'plate_2', kind: 'plate_egg', x: 750, y: 120, radius: 66, rotation: 0.1, labelEn: 'egg', solid: true },
  { id: 'toaster_1', kind: 'toaster', x: 1470, y: 155, radius: 56, rotation: -0.35, labelEn: 'toaster', solid: true },
  { id: 'apple_1', kind: 'apple', x: 1495, y: 925, radius: 36, rotation: 0.25, labelEn: 'apple', solid: true },
  { id: 'lemon_1', kind: 'lemon', x: 110, y: 935, radius: 34, rotation: -0.4, labelEn: 'lemon', solid: true },
  { id: 'cup_2', kind: 'cup_cocoa', x: 95, y: 130, radius: 42, rotation: 2.2, labelEn: 'milk', solid: true },
  { id: 'jam_2', kind: 'jam_jar', x: 1505, y: 675, radius: 32, rotation: 0.5, labelEn: 'honey', solid: true },
];
