import { describe, expect, it } from 'vitest';
import { findMazePath, generateCastleMaze } from '../castleMazeGenerator';
import { PhysicsLevel } from '../../../types/game';

describe('castleMazeGenerator', () => {
  const levels: { level: PhysicsLevel; cols: number; rows: number; patrols: number }[] = [
    { level: 1, cols: 7, rows: 5, patrols: 0 },
    { level: 2, cols: 9, rows: 7, patrols: 0 },
    { level: 3, cols: 11, rows: 8, patrols: 2 },
  ];

  it.each(levels)(
    'tworzy spójny labirynt $cols×$rows dla physicsLevel=$level',
    ({ level, cols, rows, patrols }) => {
      for (let run = 0; run < 4; run++) {
        const layout = generateCastleMaze(level);

        expect(layout.cols).toBe(cols);
        expect(layout.rows).toBe(rows);
        expect(layout.grid).toHaveLength(rows);
        expect(layout.grid[0]).toHaveLength(cols);

        // Symetria ścian pomiędzy sąsiednimi komórkami
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const cell = layout.grid[r][c];
            if (c + 1 < cols) {
              expect(cell.walls.e).toBe(layout.grid[r][c + 1].walls.w);
            }
            if (r + 1 < rows) {
              expect(cell.walls.s).toBe(layout.grid[r + 1][c].walls.n);
            }
          }
        }

        // Poprawna ścieżka BFS od startu do Sali Tronowej przez otwarte ściany
        const path = findMazePath(layout, layout.start, layout.goal);
        expect(path.length).toBeGreaterThanOrEqual(4);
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

        // Dokładnie 3 Magiczne Bramy w unikalnych komórkach na ścieżce (poza start/goal)
        expect(layout.gates).toHaveLength(3);
        const pathKeys = new Set(path.map((p) => `${p.c},${p.r}`));
        const gateKeys = new Set(layout.gates.map((g) => `${g.c},${g.r}`));
        expect(gateKeys.size).toBe(3);
        for (const g of layout.gates) {
          const k = `${g.c},${g.r}`;
          expect(pathKeys.has(k)).toBe(true);
          expect(g).not.toMatchObject(layout.start);
          expect(g).not.toMatchObject(layout.goal);
        }

        // Każda ukryta gwiazdka osiągalna ze startu
        expect(layout.stars.length).toBeGreaterThan(0);
        for (const star of layout.stars) {
          const toStar = findMazePath(layout, layout.start, { c: star.c, r: star.r });
          expect(toStar[0]).toEqual(layout.start);
          expect(toStar[toStar.length - 1]).toEqual({ c: star.c, r: star.r });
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
