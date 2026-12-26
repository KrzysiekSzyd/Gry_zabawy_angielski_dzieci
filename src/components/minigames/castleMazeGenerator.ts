import { PhysicsLevel } from '../../types/game';
import { shuffleArray as shuffleArr } from '../../utils/shuffle';

export interface MazeCoord {
  c: number;
  r: number;
}

export interface MazeCell {
  c: number;
  r: number;
  zone: 0 | 1 | 2 | 3;
  walls: {
    n: boolean;
    e: boolean;
    s: boolean;
    w: boolean;
  };
}

export type MazeZoneId = 0 | 1 | 2 | 3;

export type MazeTrapKind = 'lock' | 'mirror' | 'password';

export interface MazeGate {
  id: number;
  c: number;
  r: number;
  orientation: 'horizontal' | 'vertical';
  trapKind: MazeTrapKind;
  zoneFrom: MazeZoneId;
  zoneTo: MazeZoneId;
}

export interface MazeStar {
  id: string;
  c: number;
  r: number;
}

export interface MazeSpeedRune {
  id: string;
  c: number;
  r: number;
}

export interface MazeLantern {
  id: string;
  c: number;
  r: number;
}

export interface MazeProp {
  id: string;
  c: number;
  r: number;
  emoji: string;
  zone: MazeZoneId;
}

export interface MazePatrol {
  id: string;
  path: MazeCoord[];
  emoji: string;
  speed: number;
}

export interface CastleMazeLayout {
  cols: number;
  rows: number;
  grid: MazeCell[][];
  start: MazeCoord;
  goal: MazeCoord;
  solutionPath: MazeCoord[];
  gates: MazeGate[];
  stars: MazeStar[];
  speedRunes: MazeSpeedRune[];
  lanterns: MazeLantern[];
  props: MazeProp[];
  patrols: MazePatrol[];
  torchCoords: MazeCoord[];
}

export const MAZE_ZONE_NAMES_PL: Record<MazeZoneId, string> = {
  0: 'Dziedziniec Wejściowy',
  1: 'Stara Biblioteka',
  2: 'Komnaty Kryształów',
  3: 'Sala Tronowa',
};

export const MAZE_ZONE_EMOJI: Record<MazeZoneId, string> = {
  0: '🌿',
  1: '📚',
  2: '💎',
  3: '👑',
};

function keyOf(c: number, r: number): string {
  return `${c},${r}`;
}

function getOpenNeighbors(grid: MazeCell[][], coord: MazeCoord): MazeCoord[] {
  const rows = grid.length;
  const cols = grid[0]?.length || 0;
  const cell = grid[coord.r][coord.c];
  const out: MazeCoord[] = [];
  if (!cell.walls.n && coord.r > 0) out.push({ c: coord.c, r: coord.r - 1 });
  if (!cell.walls.e && coord.c + 1 < cols) out.push({ c: coord.c + 1, r: coord.r });
  if (!cell.walls.s && coord.r + 1 < rows) out.push({ c: coord.c, r: coord.r + 1 });
  if (!cell.walls.w && coord.c > 0) out.push({ c: coord.c - 1, r: coord.r });
  return out;
}

function buildPerfectGrid(cols: number, rows: number, start: MazeCoord): MazeCell[][] {
  const grid: MazeCell[][] = Array.from({ length: rows }, (_, r) =>
    Array.from({ length: cols }, (_, c) => ({
      c,
      r,
      zone: 0,
      walls: { n: true, e: true, s: true, w: true },
    }))
  );

  const visited = new Set<string>([keyOf(start.c, start.r)]);
  const stack: MazeCoord[] = [start];

  const dirs: {
    dc: number;
    dr: number;
    wall: 'n' | 'e' | 's' | 'w';
    opp: 'n' | 'e' | 's' | 'w';
  }[] = [
    { dc: 0, dr: -1, wall: 'n', opp: 's' },
    { dc: 1, dr: 0, wall: 'e', opp: 'w' },
    { dc: 0, dr: 1, wall: 's', opp: 'n' },
    { dc: -1, dr: 0, wall: 'w', opp: 'e' },
  ];

  while (stack.length > 0) {
    const cur = stack[stack.length - 1];
    const unvisited = shuffleArr(dirs).filter((d) => {
      const nc = cur.c + d.dc;
      const nr = cur.r + d.dr;
      return nc >= 0 && nc < cols && nr >= 0 && nr < rows && !visited.has(keyOf(nc, nr));
    });

    if (unvisited.length === 0) {
      stack.pop();
      continue;
    }

    const pick = unvisited[0];
    const nc = cur.c + pick.dc;
    const nr = cur.r + pick.dr;
    grid[cur.r][cur.c].walls[pick.wall] = false;
    grid[nr][nc].walls[pick.opp] = false;
    visited.add(keyOf(nc, nr));
    stack.push({ c: nc, r: nr });
  }

  return grid;
}

function getDegree(grid: MazeCell[][], coord: MazeCoord): number {
  return getOpenNeighbors(grid, coord).length;
}

/**
 * Wybiera 3 indeksy na głównej ścieżce pod zagadki-pułapki,
 * preferując komórki-przejścia (degree === 2), żeby każda brama
 * czysto rozdzielała sąsiednie strefy zamku.
 */
function pickThreeGateIndices(grid: MazeCell[][], solutionPath: MazeCoord[]): number[] {
  const pathLen = solutionPath.length;
  if (pathLen < 5) {
    return [Math.max(1, Math.min(pathLen - 2, 1))];
  }

  const minIdx = 2;
  const maxIdx = pathLen - 3;
  const ratios = [0.25, 0.52, 0.78];
  const minGap = Math.max(3, Math.floor(pathLen / 6));
  const chosen: number[] = [];

  for (let i = 0; i < ratios.length; i++) {
    const target = Math.round((pathLen - 1) * ratios[i]);
    const lo = i === 0 ? minIdx : chosen[i - 1] + minGap;
    const hi = maxIdx - (ratios.length - 1 - i) * Math.min(minGap, 3);

    let bestIdx = Math.max(lo, Math.min(hi, target));
    let bestScore = Infinity;

    const searchFrom = Math.max(1, Math.min(pathLen - 2, lo));
    const searchTo = Math.max(searchFrom, Math.min(pathLen - 2, hi));

    for (let idx = searchFrom; idx <= searchTo; idx++) {
      const deg = getDegree(grid, solutionPath[idx]);
      const distPenalty = Math.abs(idx - target);
      // Mocna preferencja dla wąskiego gardła (degree === 2)
      const degPenalty = deg === 2 ? 0 : 12;
      const score = distPenalty + degPenalty;
      if (score < bestScore) {
        bestScore = score;
        bestIdx = idx;
      }
    }

    chosen.push(bestIdx);
  }

  // Zabezpieczenie przed nakładaniem indeksów
  const uniqueSorted = Array.from(new Set(chosen)).sort((a, b) => a - b);
  if (uniqueSorted.length < 3) {
    return [
      Math.max(1, Math.round((pathLen - 1) * 0.25)),
      Math.max(2, Math.round((pathLen - 1) * 0.52)),
      Math.min(pathLen - 2, Math.max(3, Math.round((pathLen - 1) * 0.78))),
    ];
  }
  return uniqueSorted;
}

/**
 * Przypisuje każdą komórkę do jednej z 4 stref zamku (0..3),
 * tak aby jedyna droga między kolejnymi strefami prowadziła przez bramę.
 */
function assignZones(
  grid: MazeCell[][],
  start: MazeCoord,
  solutionPath: MazeCoord[],
  gateIndices: number[]
): void {
  const rows = grid.length;
  const cols = grid[0]?.length || 0;
  const gateKeySet = new Set(gateIndices.map((idx) => keyOf(solutionPath[idx].c, solutionPath[idx].r)));
  const visited = new Set<string>();

  const floodZone = (seed: MazeCoord, zone: MazeZoneId) => {
    const sk = keyOf(seed.c, seed.r);
    if (visited.has(sk) || gateKeySet.has(sk)) return;
    const queue: MazeCoord[] = [seed];
    visited.add(sk);
    grid[seed.r][seed.c].zone = zone;

    while (queue.length > 0) {
      const cur = queue.shift()!;
      for (const next of getOpenNeighbors(grid, cur)) {
        const nk = keyOf(next.c, next.r);
        if (visited.has(nk) || gateKeySet.has(nk)) continue;
        visited.add(nk);
        grid[next.r][next.c].zone = zone;
        queue.push(next);
      }
    }
  };

  // Strefa 0: od startu przed pierwszą bramą
  floodZone(start, 0);

  // Strefy 1..3: za każdą kolejną bramą na solutionPath
  gateIndices.forEach((gIdx, i) => {
    const gCoord = solutionPath[gIdx];
    const zoneAfter = Math.min(3, i + 1) as MazeZoneId;
    grid[gCoord.r][gCoord.c].zone = i as MazeZoneId;
    visited.add(keyOf(gCoord.c, gCoord.r));

    const nextCoord = solutionPath[gIdx + 1];
    if (nextCoord) {
      floodZone(nextCoord, zoneAfter);
    }
  });

  // Ewentualne boczne gałęzie odchodzące bezpośrednio od bramy (jeśli brama miała degree > 2)
  // przypisujemy do strefy przed tą bramą, żeby nie otwierały obejścia.
  gateIndices.forEach((gIdx, i) => {
    const gCoord = solutionPath[gIdx];
    const zoneBefore = i as MazeZoneId;
    for (const nb of getOpenNeighbors(grid, gCoord)) {
      const nk = keyOf(nb.c, nb.r);
      if (!visited.has(nk)) {
        floodZone(nb, zoneBefore);
      }
    }
  });

  // Ostatnia siatka bezpieczeństwa dla nieprzypisanych komórek
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (!visited.has(keyOf(c, r))) {
        grid[r][c].zone = 0;
      }
    }
  }
}

/**
 * Dodaje pętle/skróty WYŁĄCZNIE między komórkami tej samej strefy (bez dotykania bram).
 * Dzięki temu labirynt jest ciekawszy do zwiedzania, a 3 zagadki-pułapki
 * pozostają w 100% obowiązkowe do wyjścia!
 */
function addSameZoneLoops(
  grid: MazeCell[][],
  gateKeys: Set<string>,
  start: MazeCoord,
  goal: MazeCoord,
  loopRatio: number
): void {
  const rows = grid.length;
  const cols = grid[0]?.length || 0;
  const specialKeys = new Set([keyOf(start.c, start.r), keyOf(goal.c, goal.r), ...gateKeys]);

  interface WallCandidate {
    c: number;
    r: number;
    nc: number;
    nr: number;
    wall: 'e' | 's';
    opp: 'w' | 'n';
    touchesDeadEnd: boolean;
  }

  const candidates: WallCandidate[] = [];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cell = grid[r][c];
      const ck = keyOf(c, r);
      if (specialKeys.has(ck)) continue;

      if (c + 1 < cols && cell.walls.e) {
        const right = grid[r][c + 1];
        const rk = keyOf(c + 1, r);
        if (!specialKeys.has(rk) && right.zone === cell.zone) {
          const degA = getDegree(grid, { c, r });
          const degB = getDegree(grid, { c: c + 1, r });
          candidates.push({
            c,
            r,
            nc: c + 1,
            nr: r,
            wall: 'e',
            opp: 'w',
            touchesDeadEnd: degA === 1 || degB === 1,
          });
        }
      }

      if (r + 1 < rows && cell.walls.s) {
        const down = grid[r + 1][c];
        const dk = keyOf(c, r + 1);
        if (!specialKeys.has(dk) && down.zone === cell.zone) {
          const degA = getDegree(grid, { c, r });
          const degB = getDegree(grid, { c, r: r + 1 });
          candidates.push({
            c,
            r,
            nc: c,
            nr: r + 1,
            wall: 's',
            opp: 'n',
            touchesDeadEnd: degA === 1 || degB === 1,
          });
        }
      }
    }
  }

  // Trochę priorytetu dla otwierania ślepych zaułków, żeby korytarze płynnie się łączyły
  const ordered = [
    ...shuffleArr(candidates.filter((w) => w.touchesDeadEnd)),
    ...shuffleArr(candidates.filter((w) => !w.touchesDeadEnd)),
  ];

  const openCount = Math.max(1, Math.round(ordered.length * loopRatio));
  for (let i = 0; i < Math.min(openCount, ordered.length); i++) {
    const w = ordered[i];
    grid[w.r][w.c].walls[w.wall] = false;
    grid[w.nr][w.nc].walls[w.opp] = false;
  }
}

export function findMazePath(
  layout: Pick<CastleMazeLayout, 'grid'>,
  from: MazeCoord,
  to: MazeCoord
): MazeCoord[] {
  const startKey = keyOf(from.c, from.r);
  const goalKey = keyOf(to.c, to.r);
  if (startKey === goalKey) return [from];

  const queue: MazeCoord[] = [from];
  const parent = new Map<string, MazeCoord | null>([[startKey, null]]);

  while (queue.length > 0) {
    const cur = queue.shift()!;
    const curKey = keyOf(cur.c, cur.r);
    if (curKey === goalKey) break;

    for (const next of getOpenNeighbors(layout.grid, cur)) {
      const nk = keyOf(next.c, next.r);
      if (!parent.has(nk)) {
        parent.set(nk, cur);
        queue.push(next);
      }
    }
  }

  if (!parent.has(goalKey)) return [from];

  const path: MazeCoord[] = [];
  let trace: MazeCoord | null = to;
  while (trace) {
    path.push(trace);
    trace = parent.get(keyOf(trace.c, trace.r)) || null;
  }
  return path.reverse();
}

function buildPatrolPaths(
  grid: MazeCell[][],
  forbidden: Set<string>,
  start: MazeCoord,
  desiredCount: number
): MazePatrol[] {
  if (desiredCount <= 0) return [];
  const rows = grid.length;
  const cols = grid[0]?.length || 0;
  const usedInPatrol = new Set<string>(forbidden);
  const candidates: MazeCoord[] = [];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cell = grid[r][c];
      const distStart = Math.abs(c - start.c) + Math.abs(r - start.r);
      // Patrole tylko w środkowych strefach zamku (nie przy samym starcie i nie przy Skrzyni)
      if (!usedInPatrol.has(keyOf(c, r)) && distStart >= 4 && cell.zone >= 1 && cell.zone <= 2) {
        candidates.push({ c, r });
      }
    }
  }

  const emojis = ['👻', '🐉'];
  const patrols: MazePatrol[] = [];

  for (const seed of shuffleArr(candidates)) {
    if (patrols.length >= desiredCount) break;
    if (usedInPatrol.has(keyOf(seed.c, seed.r))) continue;

    const seedZone = grid[seed.r][seed.c].zone;
    const path: MazeCoord[] = [seed];
    const localVisited = new Set<string>([keyOf(seed.c, seed.r)]);
    let cur = seed;
    for (let step = 0; step < 5; step++) {
      const nextChoices = shuffleArr(getOpenNeighbors(grid, cur)).filter((n) => {
        const nk = keyOf(n.c, n.r);
        const distStart = Math.abs(n.c - start.c) + Math.abs(n.r - start.r);
        return (
          !usedInPatrol.has(nk) &&
          !localVisited.has(nk) &&
          distStart >= 3 &&
          grid[n.r][n.c].zone === seedZone
        );
      });
      if (nextChoices.length === 0) break;
      cur = nextChoices[0];
      localVisited.add(keyOf(cur.c, cur.r));
      path.push(cur);
    }

    if (path.length >= 3) {
      path.forEach((p) => usedInPatrol.add(keyOf(p.c, p.r)));
      const idx = patrols.length;
      patrols.push({
        id: `patrol_${idx}`,
        path,
        emoji: emojis[idx % emojis.length],
        // Spokojne, przyjazne tempo (nie za szybkie)
        speed: idx === 0 ? 1.15 : 1.32,
      });
    }
  }

  return patrols;
}

const ZONE_PROP_EMOJIS: Record<MazeZoneId, string[]> = {
  0: ['🌿', '🪴', '🛡️', '🚩'],
  1: ['📚', '📜', '🕯️', '🪶'],
  2: ['💎', '🔮', '💠', '⚱️'],
  3: ['🏆', '🚩', '🛡️', '✨'],
};

export function generateCastleMaze(physicsLevel: PhysicsLevel): CastleMazeLayout {
  const cfg =
    physicsLevel === 1
      ? {
          cols: 13,
          rows: 9,
          starCount: 7,
          speedRuneCount: 3,
          lanternCount: 0,
          patrolCount: 0,
          torchCount: 12,
          loopRatio: 0.24,
        }
      : physicsLevel === 2
        ? {
            cols: 15,
            rows: 11,
            starCount: 9,
            speedRuneCount: 4,
            lanternCount: 3,
            patrolCount: 0,
            torchCount: 15,
            loopRatio: 0.26,
          }
        : {
            cols: 17,
            rows: 13,
            starCount: 11,
            speedRuneCount: 5,
            lanternCount: 4,
            patrolCount: 2,
            torchCount: 18,
            loopRatio: 0.28,
          };

  const start: MazeCoord = { c: 0, r: cfg.rows - 1 };

  let bestGrid = buildPerfectGrid(cfg.cols, cfg.rows, start);
  let bestGoal: MazeCoord = { c: cfg.cols - 1, r: 0 };
  let bestSolutionPath: MazeCoord[] = [];

  for (let attempt = 0; attempt < 16; attempt++) {
    const grid = attempt === 0 ? bestGrid : buildPerfectGrid(cfg.cols, cfg.rows, start);
    const distMap = new Map<string, number>([[keyOf(start.c, start.r), 0]]);
    const parentMap = new Map<string, MazeCoord | null>([[keyOf(start.c, start.r), null]]);
    const queue: MazeCoord[] = [start];

    let maxTopDist = -1;
    let topGoal: MazeCoord | null = null;
    let maxAnyDist = -1;
    let anyGoal: MazeCoord = start;

    while (queue.length > 0) {
      const cur = queue.shift()!;
      const curDist = distMap.get(keyOf(cur.c, cur.r)) || 0;

      if (curDist > maxAnyDist) {
        maxAnyDist = curDist;
        anyGoal = cur;
      }
      if (cur.r <= Math.floor(cfg.rows / 2) && cur.c >= Math.floor(cfg.cols / 2) && curDist > maxTopDist) {
        maxTopDist = curDist;
        topGoal = cur;
      }

      for (const next of getOpenNeighbors(grid, cur)) {
        const nk = keyOf(next.c, next.r);
        if (!distMap.has(nk)) {
          distMap.set(nk, curDist + 1);
          parentMap.set(nk, cur);
          queue.push(next);
        }
      }
    }

    const chosenGoal = topGoal || anyGoal;
    const sol: MazeCoord[] = [];
    let trace: MazeCoord | null = chosenGoal;
    while (trace) {
      sol.push(trace);
      trace = parentMap.get(keyOf(trace.c, trace.r)) || null;
    }
    sol.reverse();

    if (sol.length > bestSolutionPath.length) {
      bestGrid = grid;
      bestGoal = chosenGoal;
      bestSolutionPath = sol;
    }

    if (bestSolutionPath.length >= (physicsLevel === 1 ? 26 : physicsLevel === 2 ? 34 : 42)) {
      break;
    }
  }

  const gateIndices = pickThreeGateIndices(bestGrid, bestSolutionPath);
  const trapKinds: MazeTrapKind[] = ['lock', 'mirror', 'password'];

  const gates: MazeGate[] = gateIndices.map((pathIdx, i) => {
    const cell = bestSolutionPath[pathIdx];
    const prev = bestSolutionPath[pathIdx - 1];
    const next = bestSolutionPath[pathIdx + 1];
    const verticalEntry = prev ? prev.c === cell.c : next ? next.c === cell.c : true;
    return {
      id: i,
      c: cell.c,
      r: cell.r,
      orientation: verticalEntry ? 'horizontal' : 'vertical',
      trapKind: trapKinds[i % trapKinds.length],
      zoneFrom: i as MazeZoneId,
      zoneTo: Math.min(3, i + 1) as MazeZoneId,
    };
  });

  // Podziel labirynt na 4 strefy i dodaj pętle wyłącznie wewnątrz stref
  assignZones(bestGrid, start, bestSolutionPath, gateIndices);
  const gateKeys = new Set(gates.map((g) => keyOf(g.c, g.r)));
  addSameZoneLoops(bestGrid, gateKeys, start, bestGoal, cfg.loopRatio);

  // Odśwież najkrótszą ścieżkę po dodaniu pętli (nadal przechodzi przez 3 bramy!)
  const refreshedSolution = findMazePath({ grid: bestGrid }, start, bestGoal);

  const reserved = new Set<string>([
    keyOf(start.c, start.r),
    keyOf(bestGoal.c, bestGoal.r),
    ...gateKeys,
  ]);
  const solutionSet = new Set(refreshedSolution.map((p) => keyOf(p.c, p.r)));

  const deadEndsOffPath: MazeCoord[] = [];
  const otherOffPath: MazeCoord[] = [];
  const onPathExtras: MazeCoord[] = [];

  for (let r = 0; r < cfg.rows; r++) {
    for (let c = 0; c < cfg.cols; c++) {
      const k = keyOf(c, r);
      if (reserved.has(k)) continue;
      const deg = getDegree(bestGrid, { c, r });
      if (!solutionSet.has(k)) {
        if (deg <= 1) deadEndsOffPath.push({ c, r });
        else otherOffPath.push({ c, r });
      } else {
        onPathExtras.push({ c, r });
      }
    }
  }

  // Gwiazdki: mieszanka ukrytych zaułków i bocznych korytarzy
  const starPool = [
    ...shuffleArr(deadEndsOffPath),
    ...shuffleArr(otherOffPath),
    ...shuffleArr(onPathExtras),
  ];
  const stars: MazeStar[] = starPool.slice(0, cfg.starCount).map((coord, idx) => ({
    id: `star_${idx}_${coord.c}_${coord.r}`,
    c: coord.c,
    r: coord.r,
  }));
  const usedItems = new Set<string>([
    ...reserved,
    ...stars.map((s) => keyOf(s.c, s.r)),
  ]);

  // Runy przyspieszenia (⚡) na otwartych korytarzach
  const freeRunes = shuffleArr(
    [...onPathExtras, ...otherOffPath].filter((coord) => !usedItems.has(keyOf(coord.c, coord.r)))
  );
  const speedRunes: MazeSpeedRune[] = freeRunes.slice(0, cfg.speedRuneCount).map((coord, idx) => {
    usedItems.add(keyOf(coord.c, coord.r));
    return {
      id: `rune_${idx}_${coord.c}_${coord.r}`,
      c: coord.c,
      r: coord.r,
    };
  });

  // Latarnie rozjaśniające pochodnię (dla L2–L3)
  const freeLanterns = shuffleArr(
    [...onPathExtras, ...otherOffPath, ...deadEndsOffPath].filter(
      (coord) => !usedItems.has(keyOf(coord.c, coord.r))
    )
  );
  const lanterns: MazeLantern[] = freeLanterns.slice(0, cfg.lanternCount).map((coord, idx) => {
    usedItems.add(keyOf(coord.c, coord.r));
    return {
      id: `lantern_${idx}_${coord.c}_${coord.r}`,
      c: coord.c,
      r: coord.r,
    };
  });

  // Dekoracje zamkowe w rogach komórek (czysto wizualne — nie blokują przejścia)
  const props: MazeProp[] = [];
  const propCandidates: MazeCoord[] = [];
  for (let r = 0; r < cfg.rows; r++) {
    for (let c = 0; c < cfg.cols; c++) {
      const k = keyOf(c, r);
      if (usedItems.has(k)) continue;
      propCandidates.push({ c, r });
    }
  }
  const desiredProps = Math.min(propCandidates.length, Math.round(cfg.cols * cfg.rows * 0.14));
  for (const coord of shuffleArr(propCandidates).slice(0, desiredProps)) {
    const zone = bestGrid[coord.r][coord.c].zone;
    const pool = ZONE_PROP_EMOJIS[zone];
    props.push({
      id: `prop_${coord.c}_${coord.r}`,
      c: coord.c,
      r: coord.r,
      emoji: pool[Math.floor(Math.random() * pool.length)],
      zone,
    });
  }

  // Patrole (tylko na L3 — 2 spokojne duszki)
  const patrols = buildPatrolPaths(bestGrid, reserved, start, cfg.patrolCount);

  // Pochodnie na ścianach
  const torchPool: MazeCoord[] = [];
  for (let r = 0; r < cfg.rows; r++) {
    for (let c = 0; c < cfg.cols; c++) {
      if ((c + r) % 2 === 0 && !reserved.has(keyOf(c, r))) {
        torchPool.push({ c, r });
      }
    }
  }
  const torchCoords = [
    start,
    bestGoal,
    ...shuffleArr(torchPool).slice(0, Math.max(0, cfg.torchCount - 2)),
  ];

  return {
    cols: cfg.cols,
    rows: cfg.rows,
    grid: bestGrid,
    start,
    goal: bestGoal,
    solutionPath: refreshedSolution,
    gates,
    stars,
    speedRunes,
    lanterns,
    props,
    patrols,
    torchCoords,
  };
}
