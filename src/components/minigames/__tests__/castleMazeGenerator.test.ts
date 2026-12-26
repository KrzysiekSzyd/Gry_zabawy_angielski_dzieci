import { describe, expect, it } from 'vitest';
import {
  CastleMazeLayout,
  MazeCoord,
  findMazePath,
  generateCastleMaze,
} from '../castleMazeGenerator';
import { PhysicsLevel } from '../../../types/game';

function canReachWithoutGate(
  layout: CastleMazeLayout,
  blocked: MazeCoord
): boolean {
  const blockedKey = `${blocked.c},${blocked.r}`;
  const startKey = `${layout.start.c},${layout.start.r}`;
  const goalKey = `${layout.goal.c},${layout.goal.r}`;
  const queue: MazeCoord[] = [layout.start];
  const visited = new Set<string>([startKey]);

  while (queue.length > 0) {
    const cur = queue.shift()!;
    const ck = `${cur.c},${cur.r}`;
    if (ck === goalKey) return true;
    const cell = layout.grid[cur.r][cur.c];
    const neighbors: MazeCoord[] = [];
    if (!cell.walls.n && cur.r > 0) neighbors.push({ c: cur.c, r: cur.r - 1 });
    if (!cell.walls.e && cur.c + 1 < layout.cols) neighbors.push({ c: cur.c + 1, r: cur.r });
    if (!cell.walls.s && cur.r + 1 < layout.rows) neighbors.push({ c: cur.c, r: cur.r + 1 });
    if (!cell.walls.w && cur.c > 0) neighbors.push({ c: cur.c - 1, r: cur.r });

    for (const next of neighbors) {
      const nk = `${next.c},${next.r}`;
      if (nk === blockedKey || visited.has(nk)) continue;
      visited.add(nk);
      queue.push(next);
    }
  }
  return false;
}

describe('castleMazeGenerator', () => {
  const levels: {
    level: PhysicsLevel;
    cols: number;
    rows: number;
    patrols: number;
    lanterns: number;
  }[] = [
    { level: 1, cols: 13, rows: 9, patrols: 0, lanterns: 0 },
    { level: 2, cols: 15, rows: 11, patrols: 0, lanterns: 3 },
    { level: 3, cols: 17, rows: 13, patrols: 2, lanterns: 4 },
  ];

  it.each(levels)(
    'tworzy spójny labirynt $cols×$rows z 4 strefami i 3 obowiązkowymi zagadkami dla physicsLevel=$level',
    ({ level, cols, rows, patrols, lanterns }) => {
      for (let run = 0; run < 4; run++) {
        const layout = generateCastleMaze(level);

        expect(layout.cols).toBe(cols);
        expect(layout.rows).toBe(rows);
        expect(layout.grid).toHaveLength(rows);
        expect(layout.grid[0]).toHaveLength(cols);

        // Symetria ścian i obecność wszystkich 4 stref zamku
        const zonesSeen = new Set<number>();
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const cell = layout.grid[r][c];
            zonesSeen.add(cell.zone);
            if (c + 1 < cols) {
              expect(cell.walls.e).toBe(layout.grid[r][c + 1].walls.w);
            }
            if (r + 1 < rows) {
              expect(cell.walls.s).toBe(layout.grid[r + 1][c].walls.n);
            }
          }
        }
        expect(zonesSeen.size).toBe(4);

        // Poprawna ścieżka BFS od startu do Sali Tronowej
        const path = findMazePath(layout, layout.start, layout.goal);
        expect(path.length).toBeGreaterThanOrEqual(12);
        expect(path[0]).toEqual(layout.start);
        expect(path[path.length - 1]).toEqual(layout.goal);

        for (let i = 1; i < path.length; i++) {
          const prev = path[i - 1];
          const curr = path[i];
          const dc = curr.c - prev.c;
          const dr = curr.r - prev.r;
          expect(Math.abs(dc) + Math.abs(dr)).toBe(1);
          const prevCell = layout.grid[prev.r][prev.c];
          if (dc === 1) expect(prevCell.walls.e).toBe(false);
          if (dc === -1) expect(prevCell.walls.w).toBe(false);
          if (dr === 1) expect(prevCell.walls.s).toBe(false);
          if (dr === -1) expect(prevCell.walls.n).toBe(false);
        }

        // Dokładnie 3 różne zagadki-pułapki, których NIE DA SIĘ ominąć mimo pętli
        expect(layout.gates).toHaveLength(3);
        const gateKeys = new Set(layout.gates.map((g) => `${g.c},${g.r}`));
        const trapKinds = new Set(layout.gates.map((g) => g.trapKind));
        expect(gateKeys.size).toBe(3);
        expect(trapKinds).toEqual(new Set(['lock', 'mirror', 'password']));
        for (const g of layout.gates) {
          expect(g).not.toMatchObject(layout.start);
          expect(g).not.toMatchObject(layout.goal);
          expect(canReachWithoutGate(layout, { c: g.c, r: g.r })).toBe(false);
        }

        // Gwiazdki, runy i latarnie osiągalne ze startu
        expect(layout.stars.length).toBeGreaterThanOrEqual(7);
        for (const star of layout.stars) {
          const toStar = findMazePath(layout, layout.start, { c: star.c, r: star.r });
          expect(toStar[0]).toEqual(layout.start);
          expect(toStar[toStar.length - 1]).toEqual({ c: star.c, r: star.r });
        }

        expect(layout.speedRunes.length).toBeGreaterThanOrEqual(3);
        for (const rune of layout.speedRunes) {
          const toRune = findMazePath(layout, layout.start, { c: rune.c, r: rune.r });
          expect(toRune[toRune.length - 1]).toEqual({ c: rune.c, r: rune.r });
        }

        expect(layout.lanterns).toHaveLength(lanterns);
        for (const lantern of layout.lanterns) {
          const toLantern = findMazePath(layout, layout.start, { c: lantern.c, r: lantern.r });
          expect(toLantern[toLantern.length - 1]).toEqual({ c: lantern.c, r: lantern.r });
        }

        // Patrole na poziomie 3
        expect(layout.patrols).toHaveLength(patrols);
        for (const patrol of layout.patrols) {
          expect(patrol.path.length).toBeGreaterThanOrEqual(3);
          for (const step of patrol.path) {
            expect(gateKeys.has(`${step.c},${step.r}`)).toBe(false);
            expect(step).not.toEqual(layout.start);
            expect(step).not.toEqual(layout.goal);
          }
        }
      }
    }
  );
});
