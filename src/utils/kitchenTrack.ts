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

export const WORLD_W = 2600;
export const WORLD_H = 1800;
export const TRACK_HALF_WIDTH = 94; // Łączna szerokość toru = 188 px (wygodnie na 4 autka)
export const TOTAL_LAPS = 3;

/**
 * Punkty kontrolne zamkniętego, długiego toru na stole kuchennym (zgodnie z ruchem wskazówek zegara).
 * Start/Meta znajduje się na dolnej prostej (indeks 0).
 */
const CONTROL_POINTS: Array<{ x: number; y: number }> = [
  { x: 980, y: 1500 }, // Start/Meta — dolna prosta
  { x: 1540, y: 1500 },
  { x: 2040, y: 1470 },
  { x: 2300, y: 1240 },
  { x: 2290, y: 860 },
  { x: 2000, y: 690 }, // Wjazd w prawą szykanę
  { x: 1750, y: 820 },
  { x: 1560, y: 640 },
  { x: 1820, y: 390 },
  { x: 1700, y: 240 },
  { x: 1260, y: 240 }, // Górna prosta
  { x: 820, y: 280 },
  { x: 650, y: 510 }, // Wjazd w lewy zakręt
  { x: 400, y: 390 },
  { x: 250, y: 610 },
  { x: 260, y: 1020 },
  { x: 460, y: 1180 }, // Esy przed powrotem na prostą startową
  { x: 350, y: 1400 },
  { x: 560, y: 1505 },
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
    const window = 34;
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
    if (bestDistSq < 300 * 300) {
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
  const segIndex = Math.floor((((fraction % 1) + 1) % 1) * n) % n;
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
  { id: 'turbo_1', kind: 'turbo', ...pointAt(0.05, 0), lateral: 0, radius: 36 },
  { id: 'turbo_2', kind: 'turbo', ...pointAt(0.18, -22), lateral: -22, radius: 36 },
  { id: 'turbo_3', kind: 'turbo', ...pointAt(0.36, 18), lateral: 18, radius: 36 },
  { id: 'turbo_4', kind: 'turbo', ...pointAt(0.55, 0), lateral: 0, radius: 36 },
  { id: 'turbo_5', kind: 'turbo', ...pointAt(0.75, -18), lateral: -18, radius: 36 },
  { id: 'turbo_6', kind: 'turbo', ...pointAt(0.92, 0), lateral: 0, radius: 36 },
  // Rozlane mleko (lekki poślizg / drift)
  { id: 'milk_1', kind: 'milk', ...pointAt(0.12, 32), lateral: 32, radius: 42 },
  { id: 'milk_2', kind: 'milk', ...pointAt(0.29, -30), lateral: -30, radius: 42 },
  { id: 'milk_3', kind: 'milk', ...pointAt(0.47, 26), lateral: 26, radius: 40 },
  { id: 'milk_4', kind: 'milk', ...pointAt(0.66, -28), lateral: -28, radius: 42 },
  { id: 'milk_5', kind: 'milk', ...pointAt(0.84, 28), lateral: 28, radius: 40 },
  // Plamy miodu (spowalniają przy zjechaniu z idealnej linii)
  { id: 'honey_1', kind: 'honey', ...pointAt(0.24, 38), lateral: 38, radius: 38 },
  { id: 'honey_2', kind: 'honey', ...pointAt(0.42, -38), lateral: -38, radius: 38 },
  { id: 'honey_3', kind: 'honey', ...pointAt(0.61, 36), lateral: 36, radius: 38 },
  { id: 'honey_4', kind: 'honey', ...pointAt(0.79, 38), lateral: 38, radius: 38 },
  { id: 'honey_5', kind: 'honey', ...pointAt(0.96, -38), lateral: -38, radius: 36 },
];

/**
 * Zestaw gwiazdek do zbierania na każdym okrążeniu (odnawiają się co okrążenie).
 */
export function createStarSpawns(): TrackStarSpawn[] {
  const specs: Array<{ f: number; lat: number }> = [
    { f: 0.03, lat: -36 },
    { f: 0.09, lat: 24 },
    { f: 0.15, lat: -26 },
    { f: 0.21, lat: 20 },
    { f: 0.27, lat: -14 },
    { f: 0.33, lat: 26 },
    { f: 0.39, lat: -28 },
    { f: 0.44, lat: 18 },
    { f: 0.50, lat: -22 },
    { f: 0.57, lat: 28 },
    { f: 0.63, lat: -24 },
    { f: 0.69, lat: 14 },
    { f: 0.74, lat: -28 },
    { f: 0.80, lat: 26 },
    { f: 0.86, lat: -20 },
    { f: 0.90, lat: 28 },
    { f: 0.94, lat: -16 },
    { f: 0.98, lat: 18 },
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
  // Wielka wyspa środkowa
  { id: 'bowl_1', kind: 'bowl_cereal', x: 1180, y: 840, radius: 98, rotation: 0.2, labelEn: 'bowl', solid: true },
  { id: 'plate_1', kind: 'plate_cookie', x: 860, y: 1110, radius: 86, rotation: -0.15, labelEn: 'cookie', solid: true },
  { id: 'cup_1', kind: 'cup_cocoa', x: 1410, y: 1110, radius: 60, rotation: 0.5, labelEn: 'cup', solid: true },
  { id: 'jam_1', kind: 'jam_jar', x: 1090, y: 1170, radius: 46, rotation: -0.25, labelEn: 'jam', solid: true },
  { id: 'salt_1', kind: 'salt', x: 960, y: 740, radius: 28, rotation: 0, labelEn: 'salt', solid: true },
  { id: 'pepper_1', kind: 'pepper', x: 1380, y: 700, radius: 28, rotation: 0, labelEn: 'pepper', solid: true },
  { id: 'butter_1', kind: 'butter', x: 640, y: 890, radius: 44, rotation: 0.35, labelEn: 'butter', solid: true },
  { id: 'spoon_1', kind: 'spoon', x: 1620, y: 1330, radius: 28, rotation: 0.08, labelEn: 'spoon', solid: false },
  { id: 'apple_mid', kind: 'apple', x: 1200, y: 560, radius: 44, rotation: 0.3, labelEn: 'apple', solid: true },

  // Rekwizyty w zakolach i poza torem
  { id: 'plate_2', kind: 'plate_egg', x: 2210, y: 310, radius: 92, rotation: 0.1, labelEn: 'egg', solid: true },
  { id: 'toaster_1', kind: 'toaster', x: 2040, y: 1070, radius: 64, rotation: -0.2, labelEn: 'toaster', solid: true },
  { id: 'lemon_1', kind: 'lemon', x: 2430, y: 1590, radius: 46, rotation: -0.4, labelEn: 'lemon', solid: true },
  { id: 'cup_2', kind: 'cup_cocoa', x: 200, y: 190, radius: 56, rotation: 2.2, labelEn: 'milk', solid: true },
  { id: 'jam_2', kind: 'jam_jar', x: 185, y: 1620, radius: 42, rotation: 0.5, labelEn: 'honey', solid: true },
  { id: 'plate_3', kind: 'plate_cookie', x: 2430, y: 610, radius: 64, rotation: 0.6, labelEn: 'cookie', solid: true },
];
