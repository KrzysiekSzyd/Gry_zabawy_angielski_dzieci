import { BoardNodeDef, BoardSessionState, NodeProgress } from '../types/game';

export const BOARD_WIDTH = 1200;
export const BOARD_HEIGHT = 860;
export const DEFAULT_TURN_ENERGY = 3;
export const KEYS_REQUIRED_FOR_CASTLE = 3;

export const BOARD_NODES: BoardNodeDef[] = [
  {
    id: 'camp',
    namePl: 'Obóz Odkrywców',
    shortLabel: 'Obóz',
    subtitlePl: 'Bezpieczna baza wyprawy. Wybierz dowolną ścieżkę i ruszaj w drogę!',
    emoji: '⛺',
    kind: 'camp',
    x: 600,
    y: 755,
    themeColor: '#10b981',
  },
  {
    id: 'pine_trail',
    namePl: 'Sosnowy Zakręt',
    shortLabel: 'Zakręt',
    subtitlePl: 'Mini-gra „Leśny Koszyk”: łap spadające angielskie słówka do koszyka i unikaj szyszek!',
    emoji: '🌲',
    kind: 'meadow',
    x: 285,
    y: 620,
    themeColor: '#16a34a',
  },
  {
    id: 'car_rally',
    namePl: 'Kuchenny Rajd',
    shortLabel: 'Rajd',
    subtitlePl: 'Zbuduj auto, zatankuj paliwo i ścigaj się 3 okrążenia po stole kuchennym!',
    emoji: '🚗',
    kind: 'car_rally',
    x: 185,
    y: 385,
    givesKey: true,
    themeColor: '#f97316',
  },
  {
    id: 'owl_crossroad',
    namePl: 'Polana Sowy',
    shortLabel: 'Polana Sowy',
    subtitlePl: 'Mini-gra „Nocna Latarka”: poświeć latarką w ciemności i znajdź obrazek ze słuchu!',
    emoji: '🦉',
    kind: 'owl_crossroad',
    x: 595,
    y: 535,
    themeColor: '#8b5cf6',
  },
  {
    id: 'river_bend',
    namePl: 'Brzeg Rzeki',
    shortLabel: 'Brzeg',
    subtitlePl: 'Mini-gra „Łowienie Rybek”: zarzuć wędkę na przepływające słowa i unikaj starych butów!',
    emoji: '🌊',
    kind: 'meadow',
    x: 925,
    y: 615,
    themeColor: '#0284c7',
  },
  {
    id: 'bridge',
    namePl: 'Most nad Rzeką',
    shortLabel: 'Most',
    subtitlePl: 'Fizyczne budowanie mostu (Matter.js): zdobądź materiały z angielskiego, połóż kratownicę i przetestuj przejazd auta!',
    emoji: '🌉',
    kind: 'bridge',
    x: 1005,
    y: 375,
    givesKey: true,
    themeColor: '#0ea5e9',
  },
  {
    id: 'airport',
    namePl: 'Chmurne Lotnisko',
    shortLabel: 'Lotnisko',
    subtitlePl: 'Lot samolotem 3D zza ogona (Three.js): wlatuj w bramki z angielskimi słówkami, zbieraj gwiazdki i omijaj chmury burzowe!',
    emoji: '✈️',
    kind: 'airport',
    x: 350,
    y: 195,
    givesKey: true,
    themeColor: '#2563eb',
  },
  {
    id: 'sunny_meadow',
    namePl: 'Słoneczna Łąka',
    shortLabel: 'Łąka',
    subtitlePl: 'Mini-gra „Motylkowe Pary”: połącz kolorowe motylki z kwiatkami i angielskimi słówkami!',
    emoji: '🌻',
    kind: 'meadow',
    x: 610,
    y: 315,
    themeColor: '#eab308',
  },
  {
    id: 'snowballs',
    namePl: 'Śnieżne Wzgórze',
    shortLabel: 'Śnieżki',
    subtitlePl: 'Bitwa na śnieżki (Phaser + Matter.js): celuj procą pod wiatr, burz lodowe forty i trafiaj bałwanki z właściwym słowem!',
    emoji: '❄️',
    kind: 'snowballs',
    x: 855,
    y: 195,
    givesKey: true,
    themeColor: '#06b6d4',
  },
  {
    id: 'castle',
    namePl: 'Zamek Skarbów',
    shortLabel: 'Zamek',
    subtitlePl: 'Finał wyprawy! Zbierz 3 Klucze, przejdź Labirynt Zamku Skarbów z 3 Magicznymi Bramami i otwórz Wielką Skrzynię!',
    emoji: '🏰',
    kind: 'castle',
    x: 600,
    y: 95,
    themeColor: '#d97706',
  },
];

export const BOARD_EDGES: [string, string][] = [
  ['camp', 'pine_trail'],
  ['camp', 'owl_crossroad'],
  ['camp', 'river_bend'],
  ['pine_trail', 'car_rally'],
  ['pine_trail', 'owl_crossroad'],
  ['car_rally', 'airport'],
  ['car_rally', 'sunny_meadow'],
  ['car_rally', 'owl_crossroad'],
  ['owl_crossroad', 'sunny_meadow'],
  ['owl_crossroad', 'river_bend'],
  ['owl_crossroad', 'bridge'],
  ['river_bend', 'bridge'],
  ['bridge', 'sunny_meadow'],
  ['bridge', 'snowballs'],
  ['airport', 'sunny_meadow'],
  ['airport', 'castle'],
  ['sunny_meadow', 'snowballs'],
  ['sunny_meadow', 'castle'],
  ['snowballs', 'castle'],
];

export interface BoardDecoration {
  x: number;
  y: number;
  emoji: string;
  scale: number;
}

export const BOARD_DECORATIONS: BoardDecoration[] = [
  { x: 110, y: 740, emoji: '🌲', scale: 1.25 },
  { x: 185, y: 790, emoji: '🌳', scale: 1.1 },
  { x: 420, y: 760, emoji: '🌿', scale: 0.95 },
  { x: 775, y: 770, emoji: '🌲', scale: 1.15 },
  { x: 1085, y: 735, emoji: '🌳', scale: 1.25 },
  { x: 90, y: 515, emoji: '🌲', scale: 1.3 },
  { x: 410, y: 455, emoji: '🌳', scale: 1.15 },
  { x: 775, y: 470, emoji: '🌿', scale: 1.0 },
  { x: 1110, y: 505, emoji: '🌲', scale: 1.2 },
  { x: 145, y: 215, emoji: '🌲', scale: 1.25 },
  { x: 485, y: 175, emoji: '🏔️', scale: 1.35 },
  { x: 725, y: 160, emoji: '🏔️', scale: 1.35 },
  { x: 1055, y: 205, emoji: '🌲', scale: 1.2 },
  { x: 1035, y: 95, emoji: '🏔️', scale: 1.4 },
  { x: 205, y: 95, emoji: '☁️', scale: 1.3 },
];

export function getBoardNode(id: string): BoardNodeDef | undefined {
  return BOARD_NODES.find((n) => n.id === id);
}

export function getNeighborIds(nodeId: string): string[] {
  const neighbors: string[] = [];
  for (const [a, b] of BOARD_EDGES) {
    if (a === nodeId) neighbors.push(b);
    else if (b === nodeId) neighbors.push(a);
  }
  return neighbors;
}

export function createInitialBoardSession(teamIds: string[]): BoardSessionState {
  const playerPositions: Record<string, string> = {};
  teamIds.forEach((id) => {
    playerPositions[id] = 'camp';
  });

  const nodeProgress: Record<string, NodeProgress> = {};
  BOARD_NODES.forEach((n) => {
    nodeProgress[n.id] = { stars: 0, visits: 0, keyCollected: false };
  });

  return {
    teamIds,
    activeTurnIndex: 0,
    energyLeft: DEFAULT_TURN_ENERGY,
    maxEnergy: DEFAULT_TURN_ENERGY,
    turnNumber: 1,
    plantedMushroomThisTurn: false,
    playerPositions,
    nodeProgress,
    mushrooms: [],
  };
}
