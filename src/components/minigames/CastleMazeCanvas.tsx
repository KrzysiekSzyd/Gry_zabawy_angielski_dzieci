import React, { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp } from 'lucide-react';
import { AvatarConfig, PhysicsLevel } from '../../types/game';
import { CastleMazeLayout, MazeCoord, findMazePath } from './castleMazeGenerator';

interface CastleMazeCanvasProps {
  layout: CastleMazeLayout;
  playerAvatar: AvatarConfig;
  physicsLevel: PhysicsLevel;
  unlockedGateIds: number[];
  collectedStarIds: string[];
  paused: boolean;
  compassTrigger: number;
  pushBackTrigger: number;
  onReachGate: (gateId: number) => void;
  onCollectStar: (starId: string) => void;
  onReachGoal: () => void;
  onGhostBump: () => void;
}

interface SparkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

export const CastleMazeCanvas: React.FC<CastleMazeCanvasProps> = ({
  layout,
  playerAvatar,
  physicsLevel,
  unlockedGateIds,
  collectedStarIds,
  paused,
  compassTrigger,
  pushBackTrigger,
  onReachGate,
  onCollectStar,
  onReachGoal,
  onGhostBump,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fogCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [activeDpad, setActiveDpad] = useState<'up' | 'down' | 'left' | 'right' | null>(null);

  const playerPosRef = useRef<{ x: number; y: number }>({
    x: layout.start.c + 0.5,
    y: layout.start.r + 0.5,
  });
  const safePosRef = useRef<{ x: number; y: number }>({
    x: layout.start.c + 0.5,
    y: layout.start.r + 0.5,
  });

  const keysPressedRef = useRef<Set<string>>(new Set());
  const dpadDirRef = useRef<{ dx: number; dy: number }>({ dx: 0, dy: 0 });
  const pointerTargetRef = useRef<{ x: number; y: number } | null>(null);

  const unlockedSetRef = useRef<Set<number>>(new Set(unlockedGateIds));
  const collectedSetRef = useRef<Set<string>>(new Set(collectedStarIds));
  const pausedRef = useRef<boolean>(paused);
  const goalTriggeredRef = useRef<boolean>(false);
  const gateCooldownUntilRef = useRef<number>(0);
  const invulnerableUntilRef = useRef<number>(0);
  const visitedRef = useRef<Set<string>>(new Set());
  const particlesRef = useRef<SparkParticle[]>([]);
  const prevUnlockedLenRef = useRef<number>(unlockedGateIds.length);
  const prevCollectedLenRef = useRef<number>(collectedStarIds.length);

  const compassPathRef = useRef<MazeCoord[]>([]);
  const compassUntilRef = useRef<number>(0);

  const headImgRef = useRef<HTMLImageElement | null>(null);
  const avatarRef = useRef<AvatarConfig>(playerAvatar);
  avatarRef.current = playerAvatar;

  const callbacksRef = useRef({
    onReachGate,
    onCollectStar,
    onReachGoal,
    onGhostBump,
  });
  callbacksRef.current = {
    onReachGate,
    onCollectStar,
    onReachGoal,
    onGhostBump,
  };

  const spawnBurst = (cx: number, cy: number, colors: string[], count: number) => {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 0.8 + Math.random() * 2.1;
      particlesRef.current.push({
        x: cx,
        y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.35,
        color: colors[i % colors.length],
        size: 3 + Math.random() * 3.5,
      });
    }
  };

  // Reset stanu pozycji przy nowym układzie labiryntu
  useEffect(() => {
    playerPosRef.current = { x: layout.start.c + 0.5, y: layout.start.r + 0.5 };
    safePosRef.current = { x: layout.start.c + 0.5, y: layout.start.r + 0.5 };
    goalTriggeredRef.current = false;
    gateCooldownUntilRef.current = 0;
    invulnerableUntilRef.current = 0;
    compassPathRef.current = [];
    compassUntilRef.current = 0;
    particlesRef.current = [];
    visitedRef.current = new Set([`${layout.start.c},${layout.start.r}`]);
  }, [layout]);

  // Synchronizacja odblokowanych bram + wybuch iskier
  useEffect(() => {
    const prevLen = prevUnlockedLenRef.current;
    if (unlockedGateIds.length > prevLen) {
      const newestId = unlockedGateIds[unlockedGateIds.length - 1];
      const gate = layout.gates.find((g) => g.id === newestId);
      if (gate) {
        spawnBurst(
          gate.c + 0.5,
          gate.r + 0.5,
          ['#fbbf24', '#a855f7', '#fde047', '#ffffff'],
          24
        );
      }
    }
    prevUnlockedLenRef.current = unlockedGateIds.length;
    unlockedSetRef.current = new Set(unlockedGateIds);
  }, [unlockedGateIds, layout.gates]);

  // Synchronizacja zebranych gwiazdek + iskierki
  useEffect(() => {
    const prevLen = prevCollectedLenRef.current;
    if (collectedStarIds.length > prevLen) {
      const newestId = collectedStarIds[collectedStarIds.length - 1];
      const st = layout.stars.find((s) => s.id === newestId);
      if (st) {
        spawnBurst(st.c + 0.5, st.r + 0.5, ['#fbbf24', '#fef08a', '#f59e0b'], 14);
      }
    }
    prevCollectedLenRef.current = collectedStarIds.length;
    collectedSetRef.current = new Set(collectedStarIds);
  }, [collectedStarIds, layout.stars]);

  // Pauza (gdy modal zaklęcia jest otwarty) natychmiast zeruje wszystkie wejścia
  useEffect(() => {
    pausedRef.current = paused;
    if (paused) {
      keysPressedRef.current.clear();
      dpadDirRef.current = { dx: 0, dy: 0 };
      pointerTargetRef.current = null;
      setActiveDpad(null);
    }
  }, [paused]);

  // Cofnięcie od bramy po kliknięciu „Wróć do korytarza”
  useEffect(() => {
    if (pushBackTrigger === 0) return;
    gateCooldownUntilRef.current = performance.now() + 750;
    playerPosRef.current = { ...safePosRef.current };
    keysPressedRef.current.clear();
    dpadDirRef.current = { dx: 0, dy: 0 };
    pointerTargetRef.current = null;
  }, [pushBackTrigger]);

  // Iskierka-kompas prowadząca do kolejnej bramy lub do Skrzyni
  useEffect(() => {
    if (compassTrigger === 0) return;
    const curCell: MazeCoord = {
      c: Math.max(0, Math.min(layout.cols - 1, Math.floor(playerPosRef.current.x))),
      r: Math.max(0, Math.min(layout.rows - 1, Math.floor(playerPosRef.current.y))),
    };
    const nextLockedGate = layout.gates.find((g) => !unlockedSetRef.current.has(g.id));
    const target: MazeCoord = nextLockedGate
      ? { c: nextLockedGate.c, r: nextLockedGate.r }
      : layout.goal;
    compassPathRef.current = findMazePath(layout, curCell, target);
    compassUntilRef.current = performance.now() + 4500;
  }, [compassTrigger, layout]);

  // Ładowanie obrazka głowy Lili / Laury (raz per zmiana presetu)
  useEffect(() => {
    if (playerAvatar.characterPreset === 'lili' || playerAvatar.characterPreset === 'laura') {
      const img = new Image();
      img.src =
        playerAvatar.characterPreset === 'lili'
          ? `${import.meta.env.BASE_URL}avatars/lili_head.png`
          : `${import.meta.env.BASE_URL}avatars/laura_head.png`;
      headImgRef.current = img;
    } else {
      headImgRef.current = null;
    }
  }, [playerAvatar.characterPreset]);

  // Obsługa klawiatury (bez blokowania pól wpisywania w QuestionSolver!)
  useEffect(() => {
    const mapKeyToCode = (e: KeyboardEvent): string | null => {
      const k = e.key.toLowerCase();
      if (e.key === 'ArrowUp' || k === 'w') return 'up';
      if (e.key === 'ArrowDown' || k === 's') return 'down';
      if (e.key === 'ArrowLeft' || k === 'a') return 'left';
      if (e.key === 'ArrowRight' || k === 'd') return 'right';
      return null;
    };

    const isInputFocused = () => {
      const el = document.activeElement;
      if (!el) return false;
      const tag = el.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (pausedRef.current || isInputFocused()) return;
      const dir = mapKeyToCode(e);
      if (!dir) return;
      e.preventDefault();
      keysPressedRef.current.add(dir);
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const dir = mapKeyToCode(e);
      if (!dir) return;
      keysPressedRef.current.delete(dir);
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  // Główna pętla fizyki ruchu i rysowania Canvas 2D
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTs = performance.now();

    const playerRadius = 0.25;
    const wallHalf = 0.08;
    const margin = playerRadius + wallHalf;
    const pillarRadius = 0.11;
    const pillarMinDist = playerRadius + pillarRadius;

    const getCellSafe = (c: number, r: number) => {
      const cc = Math.max(0, Math.min(layout.cols - 1, c));
      const rr = Math.max(0, Math.min(layout.rows - 1, r));
      return layout.grid[rr][cc];
    };

    const resolveMazeCollision = (nx: number, ny: number): { x: number; y: number } => {
      let x = Math.max(margin, Math.min(layout.cols - margin, nx));
      let y = Math.max(margin, Math.min(layout.rows - margin, ny));

      const cc = Math.max(0, Math.min(layout.cols - 1, Math.floor(x)));
      const rr = Math.max(0, Math.min(layout.rows - 1, Math.floor(y)));
      const cell = getCellSafe(cc, rr);

      if (cell.walls.w && x - cc < margin) x = cc + margin;
      if (cell.walls.e && cc + 1 - x < margin) x = cc + 1 - margin;
      if (cell.walls.n && y - rr < margin) y = rr + margin;
      if (cell.walls.s && rr + 1 - y < margin) y = rr + 1 - margin;

      // Kolizje ze słupkami narożnymi (dają miękki ślizg na zakrętach — corner assist)
      const corners = [
        { cx: cc, cy: rr },
        { cx: cc + 1, cy: rr },
        { cx: cc, cy: rr + 1 },
        { cx: cc + 1, cy: rr + 1 },
      ];
      for (const corner of corners) {
        const dx = x - corner.cx;
        const dy = y - corner.cy;
        const dist = Math.hypot(dx, dy);
        if (dist > 0.0001 && dist < pillarMinDist) {
          const push = pillarMinDist - dist;
          x += (dx / dist) * push;
          y += (dy / dist) * push;
        }
      }

      // Blokada przejścia fizycznego za zamkniętą bramę
      for (const gate of layout.gates) {
        if (unlockedSetRef.current.has(gate.id)) continue;
        const gx = gate.c + 0.5;
        const gy = gate.r + 0.5;
        const dx = x - gx;
        const dy = y - gy;
        const dist = Math.hypot(dx, dy);
        if (dist > 0.0001 && dist < 0.46) {
          x = gx + (dx / dist) * 0.46;
          y = gy + (dy / dist) * 0.46;
        }
      }

      return {
        x: Math.max(margin, Math.min(layout.cols - margin, x)),
        y: Math.max(margin, Math.min(layout.rows - margin, y)),
      };
    };

    const stepAndRender = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;

      // Dopasuj rozmiar HiDPI Canvas do kontenera
      const rect = container.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const targetW = Math.max(260, Math.round(rect.width * dpr));
      const targetH = Math.max(180, Math.round(rect.height * dpr));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const w = canvas.width;
      const h = canvas.height;
      const pad = 10 * dpr;
      const cellSize = Math.min((w - pad * 2) / layout.cols, (h - pad * 2) / layout.rows);
      const offsetX = (w - cellSize * layout.cols) / 2;
      const offsetY = (h - cellSize * layout.rows) / 2;

      // Aktualizacja ruchu gracza i zdarzeń jeśli nie ma pauzy
      if (!pausedRef.current) {
        let vx = 0;
        let vy = 0;
        if (keysPressedRef.current.has('left')) vx -= 1;
        if (keysPressedRef.current.has('right')) vx += 1;
        if (keysPressedRef.current.has('up')) vy -= 1;
        if (keysPressedRef.current.has('down')) vy += 1;

        if (vx === 0 && vy === 0) {
          vx = dpadDirRef.current.dx;
          vy = dpadDirRef.current.dy;
        }

        if (vx === 0 && vy === 0 && pointerTargetRef.current) {
          const p = playerPosRef.current;
          const dx = pointerTargetRef.current.x - p.x;
          const dy = pointerTargetRef.current.y - p.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 0.1) {
            vx = dx / dist;
            vy = dy / dist;
          }
        }

        const len = Math.hypot(vx, vy);
        if (len > 0.01) {
          vx /= len;
          vy /= len;
          const speed = 3.15;
          const p = playerPosRef.current;

          // Delikatne prowadzenie środkiem korytarza na skrętach
          const curC = Math.max(0, Math.min(layout.cols - 1, Math.floor(p.x)));
          const curR = Math.max(0, Math.min(layout.rows - 1, Math.floor(p.y)));
          if (Math.abs(vx) > 0.85 && Math.abs(vy) < 0.2) {
            const centerOffset = curR + 0.5 - p.y;
            if (Math.abs(centerOffset) < 0.24) vy += centerOffset * 1.4;
          } else if (Math.abs(vy) > 0.85 && Math.abs(vx) < 0.2) {
            const centerOffset = curC + 0.5 - p.x;
            if (Math.abs(centerOffset) < 0.24) vx += centerOffset * 1.4;
          }

          const stepX = resolveMazeCollision(p.x + vx * speed * dt, p.y);
          const stepY = resolveMazeCollision(stepX.x, p.y + vy * speed * dt);
          playerPosRef.current = stepY;
        }

        const curPos = playerPosRef.current;
        const curCellC = Math.max(0, Math.min(layout.cols - 1, Math.floor(curPos.x)));
        const curCellR = Math.max(0, Math.min(layout.rows - 1, Math.floor(curPos.y)));

        // Zapis bezpiecznej pozycji poza zamkniętymi bramami
        const nearAnyGate = layout.gates.some(
          (g) => Math.hypot(curPos.x - (g.c + 0.5), curPos.y - (g.r + 0.5)) < 0.72
        );
        if (!nearAnyGate) {
          safePosRef.current = { x: curPos.x, y: curPos.y };
        }

        // Odkrywanie mgły wojny w promieniu pochodni
        for (let r = 0; r < layout.rows; r++) {
          for (let c = 0; c < layout.cols; c++) {
            const d = Math.hypot(c + 0.5 - curPos.x, r + 0.5 - curPos.y);
            if (d <= 1.68) {
              visitedRef.current.add(`${c},${r}`);
            }
          }
        }

        // Sprawdzanie zamkniętych bram
        for (const gate of layout.gates) {
          if (unlockedSetRef.current.has(gate.id)) continue;
          const gx = gate.c + 0.5;
          const gy = gate.r + 0.5;
          if (Math.hypot(curPos.x - gx, curPos.y - gy) < 0.56) {
            if (now > gateCooldownUntilRef.current) {
              gateCooldownUntilRef.current = now + 900;
              callbacksRef.current.onReachGate(gate.id);
              break;
            }
          }
        }

        // Zbieranie gwiazdek w korytarzach
        for (const star of layout.stars) {
          if (collectedSetRef.current.has(star.id)) continue;
          if (Math.hypot(curPos.x - (star.c + 0.5), curPos.y - (star.r + 0.5)) < 0.42) {
            collectedSetRef.current.add(star.id);
            callbacksRef.current.onCollectStar(star.id);
          }
        }

        // Patrole na poziomie 3 (Wyboista!)
        if (physicsLevel === 3 && layout.patrols.length > 0 && now > invulnerableUntilRef.current) {
          for (const patrol of layout.patrols) {
            const pPos = getPatrolPosition(patrol.path, patrol.speed, now / 1000);
            if (Math.hypot(curPos.x - pPos.x, curPos.y - pPos.y) < 0.4) {
              invulnerableUntilRef.current = now + 2200;
              const backPath = findMazePath(layout, { c: curCellC, r: curCellR }, layout.start);
              const jumpIdx = Math.min(backPath.length - 1, 2);
              const fallbackCoord = backPath[jumpIdx] || layout.start;
              playerPosRef.current = { x: fallbackCoord.c + 0.5, y: fallbackCoord.r + 0.5 };
              pointerTargetRef.current = null;
              spawnBurst(curPos.x, curPos.y, ['#c084fc', '#f472b6', '#ffffff'], 12);
              callbacksRef.current.onGhostBump();
              break;
            }
          }
        }

        // Wejście do Sali Tronowej (po otwarciu wszystkich bram)
        const allGatesUnlocked = layout.gates.every((g) => unlockedSetRef.current.has(g.id));
        if (
          allGatesUnlocked &&
          !goalTriggeredRef.current &&
          Math.hypot(curPos.x - (layout.goal.c + 0.5), curPos.y - (layout.goal.r + 0.5)) < 0.46
        ) {
          goalTriggeredRef.current = true;
          spawnBurst(
            layout.goal.c + 0.5,
            layout.goal.r + 0.5,
            ['#fbbf24', '#f43f5e', '#38bdf8', '#34d399', '#ffffff'],
            36
          );
          callbacksRef.current.onReachGoal();
        }
      }

      // Aktualizacja iskier
      particlesRef.current = particlesRef.current.filter((pt) => {
        pt.life += dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        return pt.life < pt.maxLife;
      });

      // === RYSOWANIE SCENY ZAMKU ===
      ctx.clearRect(0, 0, w, h);

      // Tło zewnętrzne zamku
      const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
      bgGrad.addColorStop(0, '#1e293b');
      bgGrad.addColorStop(1, '#334155');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      const toPxX = (gx: number) => offsetX + gx * cellSize;
      const toPxY = (gy: number) => offsetY + gy * cellSize;

      // Kafle posadzki
      for (let r = 0; r < layout.rows; r++) {
        for (let c = 0; c < layout.cols; c++) {
          const x = toPxX(c);
          const y = toPxY(r);
          const isStart = c === layout.start.c && r === layout.start.r;
          const isGoal = c === layout.goal.c && r === layout.goal.r;

          if (isGoal) {
            ctx.fillStyle = '#581c87';
          } else if (isStart) {
            ctx.fillStyle = '#d1fae5';
          } else {
            ctx.fillStyle = (c + r) % 2 === 0 ? '#fef3c7' : '#fde68a';
          }
          ctx.fillRect(x, y, cellSize + 0.5, cellSize + 0.5);

          // Delikatna fuga posadzki
          ctx.strokeStyle = 'rgba(146, 64, 14, 0.14)';
          ctx.lineWidth = Math.max(1, dpr * 0.8);
          ctx.strokeRect(x, y, cellSize, cellSize);

          if (isGoal) {
            // Złote obramowanie Sali Tronowej
            ctx.fillStyle = '#9333ea';
            ctx.fillRect(
              x + cellSize * 0.14,
              y + cellSize * 0.14,
              cellSize * 0.72,
              cellSize * 0.72
            );
            ctx.strokeStyle = '#fbbf24';
            ctx.lineWidth = Math.max(2, cellSize * 0.06);
            ctx.strokeRect(
              x + cellSize * 0.14,
              y + cellSize * 0.14,
              cellSize * 0.72,
              cellSize * 0.72
            );
          } else if (isStart) {
            ctx.fillStyle = '#059669';
            ctx.font = `bold ${Math.round(cellSize * 0.24)}px sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('START', x + cellSize / 2, y + cellSize * 0.82);
          }
        }
      }

      // Ciepły blask pochodni na murach
      const flicker = 0.9 + Math.sin(now * 0.008) * 0.1;
      for (const tc of layout.torchCoords) {
        const tx = toPxX(tc.c + 0.5);
        const ty = toPxY(tc.r + 0.5);
        const tg = ctx.createRadialGradient(tx, ty, 0, tx, ty, cellSize * 0.85 * flicker);
        tg.addColorStop(0, 'rgba(251, 191, 36, 0.26)');
        tg.addColorStop(1, 'rgba(251, 191, 36, 0)');
        ctx.fillStyle = tg;
        ctx.beginPath();
        ctx.arc(tx, ty, cellSize * 0.85, 0, Math.PI * 2);
        ctx.fill();
      }

      // Iskierka-kompas (podpowiedź drogi)
      if (now < compassUntilRef.current && compassPathRef.current.length > 1) {
        const path = compassPathRef.current;
        ctx.save();
        ctx.strokeStyle = 'rgba(245, 158, 11, 0.85)';
        ctx.lineWidth = Math.max(3, cellSize * 0.1);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.setLineDash([cellSize * 0.18, cellSize * 0.16]);
        ctx.lineDashOffset = -(now * 0.04);
        ctx.beginPath();
        path.forEach((pt, idx) => {
          const px = toPxX(pt.c + 0.5);
          const py = toPxY(pt.r + 0.5);
          if (idx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.stroke();
        ctx.restore();

        const prog = ((now * 0.0014) % 1) * (path.length - 1);
        const i0 = Math.floor(prog);
        const i1 = Math.min(path.length - 1, i0 + 1);
        const frac = prog - i0;
        const sx = toPxX(path[i0].c + 0.5 + (path[i1].c - path[i0].c) * frac);
        const sy = toPxY(path[i0].r + 0.5 + (path[i1].r - path[i0].r) * frac);
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(sx, sy, cellSize * 0.13, 0, Math.PI * 2);
        ctx.fill();
      }

      // Gwiazdki do zebrania w korytarzach
      for (let i = 0; i < layout.stars.length; i++) {
        const star = layout.stars[i];
        if (collectedSetRef.current.has(star.id)) continue;
        const sx = toPxX(star.c + 0.5);
        const sy = toPxY(star.r + 0.5) + Math.sin(now * 0.005 + i) * cellSize * 0.05;
        ctx.save();
        ctx.font = `${Math.round(cellSize * 0.44)}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('⭐', sx, sy);
        ctx.restore();
      }

      // Magiczne Bramy (3 na ścieżce do Sali Tronowej)
      for (const gate of layout.gates) {
        const unlocked = unlockedSetRef.current.has(gate.id);
        const gx = toPxX(gate.c + 0.5);
        const gy = toPxY(gate.r + 0.5);

        if (unlocked) {
          // Otwarty rozświetlony łuk
          ctx.fillStyle = 'rgba(16, 185, 129, 0.22)';
          ctx.beginPath();
          ctx.arc(gx, gy, cellSize * 0.36, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#059669';
          ctx.font = `bold ${Math.round(cellSize * 0.28)}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('✓', gx, gy);
        } else {
          // Zamknięta magiczna krata + pulsująca kłódka
          const pulse = 1 + Math.sin(now * 0.006 + gate.id) * 0.06;
          ctx.save();
          ctx.strokeStyle = '#7c3aed';
          ctx.lineWidth = Math.max(3, cellSize * 0.09);
          ctx.lineCap = 'round';
          if (gate.orientation === 'horizontal') {
            for (let b = -1; b <= 1; b++) {
              ctx.beginPath();
              ctx.moveTo(gx + b * cellSize * 0.18, gy - cellSize * 0.38);
              ctx.lineTo(gx + b * cellSize * 0.18, gy + cellSize * 0.38);
              ctx.stroke();
            }
            ctx.strokeStyle = '#f59e0b';
            ctx.beginPath();
            ctx.moveTo(gx - cellSize * 0.36, gy);
            ctx.lineTo(gx + cellSize * 0.36, gy);
            ctx.stroke();
          } else {
            for (let b = -1; b <= 1; b++) {
              ctx.beginPath();
              ctx.moveTo(gx - cellSize * 0.38, gy + b * cellSize * 0.18);
              ctx.lineTo(gx + cellSize * 0.38, gy + b * cellSize * 0.18);
              ctx.stroke();
            }
            ctx.strokeStyle = '#f59e0b';
            ctx.beginPath();
            ctx.moveTo(gx, gy - cellSize * 0.36);
            ctx.lineTo(gx, gy + cellSize * 0.36);
            ctx.stroke();
          }

          ctx.translate(gx, gy);
          ctx.scale(pulse, pulse);
          ctx.fillStyle = '#fef3c7';
          ctx.strokeStyle = '#b45309';
          ctx.lineWidth = Math.max(2, cellSize * 0.05);
          ctx.beginPath();
          ctx.arc(0, 0, cellSize * 0.25, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.font = `bold ${Math.round(cellSize * 0.3)}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('🔒', 0, 1);
          ctx.restore();
        }
      }

      // Wielka Skrzynia Skarbów w Sali Tronowej
      {
        const gx = toPxX(layout.goal.c + 0.5);
        const gy = toPxY(layout.goal.r + 0.5);
        const allOpen = layout.gates.every((g) => unlockedSetRef.current.has(g.id));
        const glowRadius = cellSize * (0.55 + Math.sin(now * 0.006) * 0.08);
        const gGrad = ctx.createRadialGradient(gx, gy, 0, gx, gy, glowRadius);
        gGrad.addColorStop(0, allOpen ? 'rgba(250, 204, 21, 0.7)' : 'rgba(192, 132, 252, 0.4)');
        gGrad.addColorStop(1, 'rgba(250, 204, 21, 0)');
        ctx.fillStyle = gGrad;
        ctx.beginPath();
        ctx.arc(gx, gy, glowRadius, 0, Math.PI * 2);
        ctx.fill();

        ctx.font = `${Math.round(cellSize * 0.56)}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(allOpen ? '👑' : '🧰', gx, gy);
      }

      // Kamienne mury zamku (efekt 3D + narożne słupki)
      const wallThick = Math.max(4, cellSize * 0.16);
      const drawWallSegment = (x1: number, y1: number, x2: number, y2: number) => {
        ctx.lineCap = 'round';
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = wallThick + 2 * dpr;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();

        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = wallThick * 0.75;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();

        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = Math.max(1.5, wallThick * 0.25);
        ctx.beginPath();
        ctx.moveTo(x1, y1 - dpr);
        ctx.lineTo(x2, y2 - dpr);
        ctx.stroke();
      };

      for (let r = 0; r < layout.rows; r++) {
        for (let c = 0; c < layout.cols; c++) {
          const cell = layout.grid[r][c];
          const x1 = toPxX(c);
          const y1 = toPxY(r);
          const x2 = toPxX(c + 1);
          const y2 = toPxY(r + 1);
          if (cell.walls.n) drawWallSegment(x1, y1, x2, y1);
          if (cell.walls.w) drawWallSegment(x1, y1, x1, y2);
          if (r === layout.rows - 1 && cell.walls.s) drawWallSegment(x1, y2, x2, y2);
          if (c === layout.cols - 1 && cell.walls.e) drawWallSegment(x2, y1, x2, y2);
        }
      }

      // Patrole na poziomie 3 (duszek / smoczek)
      if (physicsLevel === 3) {
        for (const patrol of layout.patrols) {
          const pPos = getPatrolPosition(patrol.path, patrol.speed, now / 1000);
          const px = toPxX(pPos.x);
          const py = toPxY(pPos.y) + Math.sin(now * 0.008) * cellSize * 0.05;
          ctx.fillStyle = 'rgba(168, 85, 247, 0.25)';
          ctx.beginPath();
          ctx.arc(px, py, cellSize * 0.34, 0, Math.PI * 2);
          ctx.fill();
          ctx.font = `${Math.round(cellSize * 0.5)}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(patrol.emoji, px, py);
        }
      }

      // Wskaźnik ciągnięcia palcem / myszą
      const p = playerPosRef.current;
      const pPxX = toPxX(p.x);
      const pPxY = toPxY(p.y);
      if (pointerTargetRef.current && !pausedRef.current) {
        const tx = toPxX(pointerTargetRef.current.x);
        const ty = toPxY(pointerTargetRef.current.y);
        ctx.save();
        ctx.strokeStyle = 'rgba(16, 185, 129, 0.7)';
        ctx.lineWidth = Math.max(2, dpr * 2);
        ctx.setLineDash([4 * dpr, 4 * dpr]);
        ctx.beginPath();
        ctx.moveTo(pPxX, pPxY);
        ctx.lineTo(tx, ty);
        ctx.stroke();
        ctx.fillStyle = 'rgba(16, 185, 129, 0.85)';
        ctx.beginPath();
        ctx.arc(tx, ty, 4.5 * dpr, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Płynna mgła wojny / światło pochodni dla physicsLevel >= 2
      if (physicsLevel >= 2) {
        if (!fogCanvasRef.current) {
          fogCanvasRef.current = document.createElement('canvas');
        }
        const fogCanvas = fogCanvasRef.current;
        if (fogCanvas.width !== canvas.width || fogCanvas.height !== canvas.height) {
          fogCanvas.width = canvas.width;
          fogCanvas.height = canvas.height;
        }
        const fogCtx = fogCanvas.getContext('2d');
        if (fogCtx) {
          fogCtx.globalCompositeOperation = 'source-over';
          fogCtx.clearRect(0, 0, fogCanvas.width, fogCanvas.height);
          fogCtx.fillStyle = 'rgba(15, 23, 42, 0.88)';
          fogCtx.fillRect(0, 0, fogCanvas.width, fogCanvas.height);

          fogCtx.globalCompositeOperation = 'destination-out';
          for (const key of visitedRef.current) {
            const [vcStr, vrStr] = key.split(',');
            const vx = toPxX(Number(vcStr) + 0.5);
            const vy = toPxY(Number(vrStr) + 0.5);
            const vr = cellSize * 0.98;
            const vGrad = fogCtx.createRadialGradient(vx, vy, cellSize * 0.12, vx, vy, vr);
            vGrad.addColorStop(0, 'rgba(0, 0, 0, 0.52)');
            vGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
            fogCtx.fillStyle = vGrad;
            fogCtx.beginPath();
            fogCtx.arc(vx, vy, vr, 0, Math.PI * 2);
            fogCtx.fill();
          }

          const innerR = cellSize * 0.72;
          const outerR = cellSize * 2.55;
          const cutGrad = fogCtx.createRadialGradient(pPxX, pPxY, innerR, pPxX, pPxY, outerR);
          cutGrad.addColorStop(0, 'rgba(0, 0, 0, 1)');
          cutGrad.addColorStop(0.55, 'rgba(0, 0, 0, 0.75)');
          cutGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          fogCtx.fillStyle = cutGrad;
          fogCtx.beginPath();
          fogCtx.arc(pPxX, pPxY, outerR, 0, Math.PI * 2);
          fogCtx.fill();

          fogCtx.globalCompositeOperation = 'source-over';
          ctx.drawImage(fogCanvas, 0, 0);
        }

        // Ciepła poświata pochodni wokół gracza
        const torchR = cellSize * 2.2;
        const torchGrad = ctx.createRadialGradient(pPxX, pPxY, cellSize * 0.25, pPxX, pPxY, torchR);
        torchGrad.addColorStop(0, 'rgba(253, 224, 71, 0.2)');
        torchGrad.addColorStop(0.6, 'rgba(251, 146, 60, 0.08)');
        torchGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
        ctx.fillStyle = torchGrad;
        ctx.beginPath();
        ctx.arc(pPxX, pPxY, torchR, 0, Math.PI * 2);
        ctx.fill();

        // Ostrzegawcza poświata pobliskich patroli (poziom 3) nad mgłą
        if (physicsLevel === 3) {
          for (const patrol of layout.patrols) {
            const pPos = getPatrolPosition(patrol.path, patrol.speed, now / 1000);
            const dist = Math.hypot(pPos.x - p.x, pPos.y - p.y);
            if (dist > 1.15 && dist <= 2.75) {
              const px = toPxX(pPos.x);
              const py = toPxY(pPos.y) + Math.sin(now * 0.008) * cellSize * 0.05;
              const pulse = 0.65 + Math.sin(now * 0.012) * 0.25;
              const warnR = cellSize * 0.52;
              const warnGrad = ctx.createRadialGradient(px, py, cellSize * 0.08, px, py, warnR);
              warnGrad.addColorStop(0, `rgba(251, 146, 60, ${0.48 * pulse})`);
              warnGrad.addColorStop(0.55, `rgba(168, 85, 247, ${0.34 * pulse})`);
              warnGrad.addColorStop(1, 'rgba(168, 85, 247, 0)');
              ctx.fillStyle = warnGrad;
              ctx.beginPath();
              ctx.arc(px, py, warnR, 0, Math.PI * 2);
              ctx.fill();

              const eyeOffset = cellSize * 0.08;
              const eyeR = Math.max(1.8, cellSize * 0.055);
              ctx.fillStyle = '#fde047';
              ctx.beginPath();
              ctx.arc(px - eyeOffset, py - eyeOffset * 0.4, eyeR, 0, Math.PI * 2);
              ctx.arc(px + eyeOffset, py - eyeOffset * 0.4, eyeR, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }
      }

      // Awatar gracza
      const blinkSkip =
        now < invulnerableUntilRef.current && Math.floor(now / 120) % 2 === 0;
      if (!blinkSkip) {
        drawPlayerToken(
          ctx,
          pPxX,
          pPxY,
          cellSize * 0.34,
          avatarRef.current,
          headImgRef.current
        );
      }

      // Cząsteczki iskier
      for (const pt of particlesRef.current) {
        const alpha = Math.max(0, 1 - pt.life / pt.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(toPxX(pt.x), toPxY(pt.y), pt.size * dpr, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      rafId = window.requestAnimationFrame(stepAndRender);
    };

    rafId = window.requestAnimationFrame(stepAndRender);
    return () => window.cancelAnimationFrame(rafId);
  }, [layout, physicsLevel]);

  // Przeliczanie punktu dotyku na współrzędne siatki labiryntu
  const updatePointerToMaze = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const rect = container.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = canvas.width;
    const h = canvas.height;
    const pad = 10 * dpr;
    const cellSize = Math.min((w - pad * 2) / layout.cols, (h - pad * 2) / layout.rows);
    const offsetX = (w - cellSize * layout.cols) / 2;
    const offsetY = (h - cellSize * layout.rows) / 2;

    const px = (clientX - rect.left) * dpr;
    const py = (clientY - rect.top) * dpr;
    const gx = Math.max(0.2, Math.min(layout.cols - 0.2, (px - offsetX) / cellSize));
    const gy = Math.max(0.2, Math.min(layout.rows - 0.2, (py - offsetY) / cellSize));
    pointerTargetRef.current = { x: gx, y: gy };
  };

  const setDpadDirection = (dir: 'up' | 'down' | 'left' | 'right' | null) => {
    setActiveDpad(dir);
    if (dir === 'up') dpadDirRef.current = { dx: 0, dy: -1 };
    else if (dir === 'down') dpadDirRef.current = { dx: 0, dy: 1 };
    else if (dir === 'left') dpadDirRef.current = { dx: -1, dy: 0 };
    else if (dir === 'right') dpadDirRef.current = { dx: 1, dy: 0 };
    else dpadDirRef.current = { dx: 0, dy: 0 };
  };

  return (
    <div className="space-y-3">
      {/* Plansza 2D labiryntu */}
      <div
        ref={containerRef}
        onPointerDown={(e) => {
          if (paused) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          updatePointerToMaze(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (paused || !pointerTargetRef.current) return;
          updatePointerToMaze(e.clientX, e.clientY);
        }}
        onPointerUp={() => {
          pointerTargetRef.current = null;
        }}
        onPointerCancel={() => {
          pointerTargetRef.current = null;
        }}
        style={{ aspectRatio: `${layout.cols} / ${layout.rows}` }}
        className="touch-none select-none w-full max-h-[45vh] sm:max-h-[460px] mx-auto rounded-2xl overflow-hidden border-3 border-amber-400/70 shadow-xl bg-slate-800"
      >
        <canvas ref={canvasRef} className="w-full h-full block" />
      </div>

      {/* Duży D-pad pod telefon + wskazówka klawiatury */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-2.5 bg-slate-50 rounded-2xl p-2.5 border border-slate-200">
        <div className="text-center sm:text-left text-xs font-bold text-slate-600">
          👆 Prowadź palcem po mapie, przyciskami albo strzałkami / WASD
        </div>

        <div className="grid grid-cols-3 gap-1.5 select-none touch-none shrink-0">
          <div />
          <button
            type="button"
            aria-label="Idź w górę"
            onPointerDown={(e) => {
              e.preventDefault();
              setDpadDirection('up');
            }}
            onPointerUp={() => setDpadDirection(null)}
            onPointerCancel={() => setDpadDirection(null)}
            onPointerLeave={() => setDpadDirection(null)}
            className={`w-14 h-12 rounded-xl border-2 flex items-center justify-center shadow-xs transition ${
              activeDpad === 'up'
                ? 'bg-amber-400 border-amber-600 text-amber-950 scale-95'
                : 'bg-white border-amber-300 text-slate-800 hover:bg-amber-50'
            }`}
          >
            <ArrowUp className="w-6 h-6" />
          </button>
          <div />

          <button
            type="button"
            aria-label="Idź w lewo"
            onPointerDown={(e) => {
              e.preventDefault();
              setDpadDirection('left');
            }}
            onPointerUp={() => setDpadDirection(null)}
            onPointerCancel={() => setDpadDirection(null)}
            onPointerLeave={() => setDpadDirection(null)}
            className={`w-14 h-12 rounded-xl border-2 flex items-center justify-center shadow-xs transition ${
              activeDpad === 'left'
                ? 'bg-amber-400 border-amber-600 text-amber-950 scale-95'
                : 'bg-white border-amber-300 text-slate-800 hover:bg-amber-50'
            }`}
          >
            <ArrowLeft className="w-6 h-6" />
          </button>
          <button
            type="button"
            aria-label="Idź w dół"
            onPointerDown={(e) => {
              e.preventDefault();
              setDpadDirection('down');
            }}
            onPointerUp={() => setDpadDirection(null)}
            onPointerCancel={() => setDpadDirection(null)}
            onPointerLeave={() => setDpadDirection(null)}
            className={`w-14 h-12 rounded-xl border-2 flex items-center justify-center shadow-xs transition ${
              activeDpad === 'down'
                ? 'bg-amber-400 border-amber-600 text-amber-950 scale-95'
                : 'bg-white border-amber-300 text-slate-800 hover:bg-amber-50'
            }`}
          >
            <ArrowDown className="w-6 h-6" />
          </button>
          <button
            type="button"
            aria-label="Idź w prawo"
            onPointerDown={(e) => {
              e.preventDefault();
              setDpadDirection('right');
            }}
            onPointerUp={() => setDpadDirection(null)}
            onPointerCancel={() => setDpadDirection(null)}
            onPointerLeave={() => setDpadDirection(null)}
            className={`w-14 h-12 rounded-xl border-2 flex items-center justify-center shadow-xs transition ${
              activeDpad === 'right'
                ? 'bg-amber-400 border-amber-600 text-amber-950 scale-95'
                : 'bg-white border-amber-300 text-slate-800 hover:bg-amber-50'
            }`}
          >
            <ArrowRight className="w-6 h-6" />
          </button>
        </div>
      </div>
    </div>
  );
};

function getPatrolPosition(
  path: MazeCoord[],
  speed: number,
  tSec: number
): { x: number; y: number } {
  if (path.length === 0) return { x: 0.5, y: 0.5 };
  if (path.length === 1) return { x: path[0].c + 0.5, y: path[0].r + 0.5 };
  const segCount = path.length - 1;
  const totalCycle = segCount * 2;
  const raw = (tSec * speed) % totalCycle;
  const pos = raw <= segCount ? raw : totalCycle - raw;
  const i0 = Math.min(segCount - 1, Math.floor(pos));
  const frac = pos - i0;
  return {
    x: path[i0].c + 0.5 + (path[i0 + 1].c - path[i0].c) * frac,
    y: path[i0].r + 0.5 + (path[i0 + 1].r - path[i0].r) * frac,
  };
}

function drawPlayerToken(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  avatar: AvatarConfig,
  headImg: HTMLImageElement | null
) {
  ctx.save();

  // Miękki cień pod pionkiem
  ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + r * 0.85, r * 0.88, r * 0.35, 0, 0, Math.PI * 2);
  ctx.fill();

  // Zewnętrzny złoty pierścień
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = Math.max(2, r * 0.16);
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Wnętrze kółka (portret lub wektorowa buzia)
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.86, 0, Math.PI * 2);
  ctx.clip();

  ctx.fillStyle = avatar.characterPreset === 'laura' ? '#fef3c7' : '#dbeafe';
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

  if (headImg && headImg.complete && headImg.naturalWidth > 0) {
    ctx.drawImage(headImg, cx - r * 0.9, cy - r * 0.88, r * 1.8, r * 1.8);
  } else {
    // Własny awatar wektorowy
    ctx.fillStyle = avatar.hairColor || '#78350f';
    ctx.beginPath();
    ctx.arc(cx, cy - r * 0.08, r * 0.62, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = avatar.skinColor || '#fed7aa';
    ctx.beginPath();
    ctx.arc(cx, cy + r * 0.06, r * 0.48, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(cx - r * 0.16, cy + r * 0.02, r * 0.07, 0, Math.PI * 2);
    ctx.arc(cx + r * 0.16, cy + r * 0.02, r * 0.07, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#be123c';
    ctx.lineWidth = Math.max(1.5, r * 0.08);
    ctx.beginPath();
    ctx.arc(cx, cy + r * 0.14, r * 0.18, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  }
  ctx.restore();

  // Czapka nad kółkiem
  if (avatar.hat === 'hat_crown') {
    ctx.fillStyle = '#fbbf24';
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = Math.max(1.2, r * 0.08);
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.52, cy - r * 0.72);
    ctx.lineTo(cx - r * 0.56, cy - r * 1.18);
    ctx.lineTo(cx - r * 0.18, cy - r * 0.92);
    ctx.lineTo(cx, cy - r * 1.28);
    ctx.lineTo(cx + r * 0.18, cy - r * 0.92);
    ctx.lineTo(cx + r * 0.56, cy - r * 1.18);
    ctx.lineTo(cx + r * 0.52, cy - r * 0.72);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (avatar.hat === 'hat_cap') {
    ctx.fillStyle = '#2563eb';
    ctx.beginPath();
    ctx.arc(cx, cy - r * 0.72, r * 0.55, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(cx - r * 0.25, cy - r * 0.78, r * 0.95, r * 0.16);
  } else if (avatar.hat === 'hat_helmet') {
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(cx, cy - r * 0.72, r * 0.6, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(cx - r * 0.1, cy - r * 1.32, r * 0.2, r * 0.58);
  } else if (avatar.hat === 'hat_winter') {
    ctx.fillStyle = '#06b6d4';
    ctx.beginPath();
    ctx.arc(cx, cy - r * 0.72, r * 0.55, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(cx, cy - r * 1.32, r * 0.18, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}
