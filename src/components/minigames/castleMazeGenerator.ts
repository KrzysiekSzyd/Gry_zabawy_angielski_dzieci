import { PhysicsLevel } from '../../types/game';

export interface MazeCoord {
  c: number;
  r: number;
}

export interface MazeCell {
  c: number;
  r: number;
  walls: {
    n: boolean;
    e: boolean;
    s: boolean;
    w: boolean;
  };
}

export interface MazeGate {
  id: number;
  c: number;
  r: number;
  orientation: 'horizontal' | 'vertical';
}

export interface MazeStar {
  id: string;
  c: number;
  r: number;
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
  patrols: MazePatrol[];
  torchCoords: MazeCoord[];
}

function keyOf(c: number, r: number): string {
  return `${c},${r}`;
}

function shuffleArr<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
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

function pickThreeGateIndices(pathLen: number): number[] {
  if (pathLen < 5) {
    const mid = Math.max(1, Math.min(pathLen - 2, 1));
    return [mid];
  }

  const minIdx = 1;
  const maxIdx = pathLen - 2;
  const targets = [
    Math.round((pathLen - 1) * 0.26),
    Math.round((pathLen - 1) * 0.54),
    Math.round((pathLen - 1) * 0.8),
  ];

  const minGap = pathLen >= 10 ? 2 : 1;
  const chosen: number[] = [];

  for (let i = 0; i < targets.length; i++) {
    let idx = Math.max(minIdx, Math.min(maxIdx, targets[i]));
    if (i > 0 && idx - chosen[i - 1] < minGap) {
      idx = chosen[i - 1] + minGap;
    }
    chosen.push(idx);
  }

  // Wyrównaj od końca w razie gdyby ostatni wyszedł poza maxIdx
  if (chosen[2] > maxIdx) {
    chosen[2] = maxIdx;
    if (chosen[1] > chosen[2] - minGap) chosen[1] = Math.max(minIdx + minGap, chosen[2] - minGap);
    if (chosen[0] > chosen[1] - minGap) chosen[0] = Math.max(minIdx, chosen[1] - minGap);
  }

  return Array.from(new Set(chosen)).sort((a, b) => a - b);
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
      const distStart = Math.abs(c - start.c) + Math.abs(r - start.r);
      if (!usedInPatrol.has(keyOf(c, r)) && distStart >= 3) {
        candidates.push({ c, r });
      }
    }
  }

  const emojis = ['👻', '🐉'];
  const patrols: MazePatrol[] = [];

  for (const seed of shuffleArr(candidates)) {
    if (patrols.length >= desiredCount) break;
    if (usedInPatrol.has(keyOf(seed.c, seed.r))) continue;

    // Zbuduj prosty spacer 3–5 komórek po otwartych przejściach z dala od bram/startu/celu
    const path: MazeCoord[] = [seed];
    const localVisited = new Set<string>([keyOf(seed.c, seed.r)]);
    let cur = seed;
    for (let step = 0; step < 4; step++) {
      const nextChoices = shuffleArr(getOpenNeighbors(grid, cur)).filter((n) => {
        const nk = keyOf(n.c, n.r);
        const distStart = Math.abs(n.c - start.c) + Math.abs(n.r - start.r);
        return !usedInPatrol.has(nk) && !localVisited.has(nk) && distStart >= 2;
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
        speed: idx === 0 ? 1.55 : 1.8,
      });
    }
  }

  return patrols;
}

export function generateCastleMaze(physicsLevel: PhysicsLevel): CastleMazeLayout {
  const cfg =
    physicsLevel === 1
      ? { cols: 7, rows: 5, starCount: 4, patrolCount: 0, torchCount: 5 }
      : physicsLevel === 2
        ? { cols: 9, rows: 7, starCount: 6, patrolCount: 0, torchCount: 6 }
        : { cols: 11, rows: 8, starCount: 7, patrolCount: 2, torchCount: 8 };

  const start: MazeCoord = { c: 0, r: cfg.rows - 1 };

  let bestGrid = buildPerfectGrid(cfg.cols, cfg.rows, start);
  let bestGoal: MazeCoord = { c: cfg.cols - 1, r: 0 };
  let bestSolutionPath: MazeCoord[] = [];

  for (let attempt = 0; attempt < 12; attempt++) {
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
      if (cur.r <= Math.floor(cfg.rows / 2) && curDist > maxTopDist) {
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

    if (bestSolutionPath.length >= (physicsLevel === 1 ? 10 : 14)) {
      break;
    }
  }

  const gateIndices = pickThreeGateIndices(bestSolutionPath.length);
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
    };
  });

  const reserved = new Set<string>([
    keyOf(start.c, start.r),
    keyOf(bestGoal.c, bestGoal.r),
    ...gates.map((g) => keyOf(g.c, g.r)),
  ]);
  const solutionSet = new Set(bestSolutionPath.map((p) => keyOf(p.c, p.r)));

  const deadEndsOffPath: MazeCoord[] = [];
  const otherOffPath: MazeCoord[] = [];
  const onPathExtras: MazeCoord[] = [];

  for (let r = 0; r < cfg.rows; r++) {
    for (let c = 0; c < cfg.cols; c++) {
      const k = keyOf(c, r);
      if (reserved.has(k)) continue;
      const cell = bestGrid[r][c];
      const closedWalls =
        Number(cell.walls.n) +
        Number(cell.walls.e) +
        Number(cell.walls.s) +
        Number(cell.walls.w);
      if (!solutionSet.has(k)) {
        if (closedWalls >= 3) deadEndsOffPath.push({ c, r });
        else otherOffPath.push({ c, r });
      } else {
        onPathExtras.push({ c, r });
      }
    }
  }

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

  const patrols = buildPatrolPaths(bestGrid, reserved, start, cfg.patrolCount);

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
    solutionPath: bestSolutionPath,
    gates,
    stars,
    patrols,
    torchCoords,
  };
}
