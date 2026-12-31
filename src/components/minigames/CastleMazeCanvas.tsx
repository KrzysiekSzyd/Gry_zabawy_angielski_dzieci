import React, { useEffect, useRef, useState } from 'react';
import { AvatarConfig, PhysicsLevel } from '../../types/game';
import {
  CastleMazeLayout,
  MazeCoord,
  MazeTrapKind,
  MazeZoneId,
  findMazePath,
} from './castleMazeGenerator';

const JOYSTICK_SIZE = 124;
const JOYSTICK_MAX_R = 38;

interface CastleMazeCanvasProps {
  layout: CastleMazeLayout;
  playerAvatar: AvatarConfig;
  physicsLevel: PhysicsLevel;
  unlockedGateIds: number[];
  collectedStarIds: string[];
  usedRuneIds: string[];
  usedLanternIds: string[];
  paused: boolean;
  compassTrigger: number;
  pushBackTrigger: number;
  onReachGate: (gateId: number) => void;
  onCollectStar: (starId: string) => void;
  onTriggerRune: (runeId: string) => void;
  onTriggerLantern: (lanternId: string) => void;
  onZoneChange: (zone: MazeZoneId) => void;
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

const ZONE_TILE_COLORS: Record<MazeZoneId, [string, string, string]> = {
  // [even, odd, gridBorder]
  0: ['#ecfdf5', '#d1fae5', 'rgba(5, 150, 105, 0.14)'], // Dziedziniec Wejściowy
  1: ['#fef3c7', '#fde68a', 'rgba(146, 64, 14, 0.15)'], // Stara Biblioteka
  2: ['#e0f2fe', '#bae6fd', 'rgba(3, 105, 161, 0.14)'], // Komnaty Kryształów
  3: ['#ffe4e6', '#fecdd3', 'rgba(159, 18, 57, 0.16)'], // Sala Tronowa
};

const ZONE_MINIMAP_COLORS: Record<MazeZoneId, string> = {
  0: '#6ee7b7',
  1: '#fcd34d',
  2: '#7dd3fc',
  3: '#fda4af',
};

const TRAP_ICON: Record<MazeTrapKind, string> = {
  lock: '🔒',
  mirror: '🪞',
  password: '🛡️',
};

export const CastleMazeCanvas: React.FC<CastleMazeCanvasProps> = ({
  layout,
  playerAvatar,
  physicsLevel,
  unlockedGateIds,
  collectedStarIds,
  usedRuneIds,
  usedLanternIds,
  paused,
  compassTrigger,
  pushBackTrigger,
  onReachGate,
  onCollectStar,
  onTriggerRune,
  onTriggerLantern,
  onZoneChange,
  onReachGoal,
  onGhostBump,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fogCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const joystickBaseRef = useRef<HTMLDivElement | null>(null);

  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });
  const [speedBoostActive, setSpeedBoostActive] = useState(false);
  const [lanternBoostActive, setLanternBoostActive] = useState(false);

  const playerPosRef = useRef<{ x: number; y: number }>({
    x: layout.start.c + 0.5,
    y: layout.start.r + 0.5,
  });
  const safePosRef = useRef<{ x: number; y: number }>({
    x: layout.start.c + 0.5,
    y: layout.start.r + 0.5,
  });
  const cameraRef = useRef<{ x: number; y: number }>({
    x: layout.start.c + 0.5,
    y: layout.start.r + 0.5,
  });
  const currentViewTransformRef = useRef<{
    cellSize: number;
    offsetX: number;
    offsetY: number;
    dpr: number;
  }>({ cellSize: 56, offsetX: 0, offsetY: 0, dpr: 1 });

  const keysPressedRef = useRef<Set<string>>(new Set());
  const joystickVecRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const activeJoystickPointerRef = useRef<number | null>(null);
  const pointerTargetRef = useRef<{ x: number; y: number } | null>(null);

  const unlockedSetRef = useRef<Set<number>>(new Set(unlockedGateIds));
  const collectedSetRef = useRef<Set<string>>(new Set(collectedStarIds));
  const usedRunesSetRef = useRef<Set<string>>(new Set(usedRuneIds));
  const usedLanternsSetRef = useRef<Set<string>>(new Set(usedLanternIds));

  const pausedRef = useRef<boolean>(paused);
  const goalTriggeredRef = useRef<boolean>(false);
  const gateCooldownUntilRef = useRef<number>(0);
  const invulnerableUntilRef = useRef<number>(0);
  const speedBoostUntilRef = useRef<number>(0);
  const lanternBoostUntilRef = useRef<number>(0);
  const lastZoneRef = useRef<MazeZoneId>(0);
  const lastTrailAtRef = useRef<number>(0);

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
    onTriggerRune,
    onTriggerLantern,
    onZoneChange,
    onReachGoal,
    onGhostBump,
  });
  callbacksRef.current = {
    onReachGate,
    onCollectStar,
    onTriggerRune,
    onTriggerLantern,
    onZoneChange,
    onReachGoal,
    onGhostBump,
  };

  const spawnBurst = (cx: number, cy: number, colors: string[], count: number) => {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 0.8 + Math.random() * 2.2;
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

  // Reset stanu przy nowym labiryncie
  useEffect(() => {
    const startX = layout.start.c + 0.5;
    const startY = layout.start.r + 0.5;
    playerPosRef.current = { x: startX, y: startY };
    safePosRef.current = { x: startX, y: startY };
    cameraRef.current = { x: startX, y: startY };
    goalTriggeredRef.current = false;
    gateCooldownUntilRef.current = 0;
    invulnerableUntilRef.current = 0;
    speedBoostUntilRef.current = 0;
    lanternBoostUntilRef.current = 0;
    setSpeedBoostActive(false);
    setLanternBoostActive(false);
    compassPathRef.current = [];
    compassUntilRef.current = 0;
    particlesRef.current = [];
    visitedRef.current = new Set([`${layout.start.c},${layout.start.r}`]);
    lastZoneRef.current = 0;
    callbacksRef.current.onZoneChange(0);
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
          ['#fbbf24', '#38bdf8', '#a855f7', '#fde047', '#ffffff'],
          28
        );
      }
    }
    prevUnlockedLenRef.current = unlockedGateIds.length;
    unlockedSetRef.current = new Set(unlockedGateIds);
  }, [unlockedGateIds, layout.gates]);

  // Synchronizacja zebranych gwiazdek
  useEffect(() => {
    const prevLen = prevCollectedLenRef.current;
    if (collectedStarIds.length > prevLen) {
      const newestId = collectedStarIds[collectedStarIds.length - 1];
      const st = layout.stars.find((s) => s.id === newestId);
      if (st) {
        spawnBurst(st.c + 0.5, st.r + 0.5, ['#fbbf24', '#fef08a', '#f59e0b'], 16);
      }
    }
    prevCollectedLenRef.current = collectedStarIds.length;
    collectedSetRef.current = new Set(collectedStarIds);
  }, [collectedStarIds, layout.stars]);

  useEffect(() => {
    usedRunesSetRef.current = new Set(usedRuneIds);
  }, [usedRuneIds]);

  useEffect(() => {
    usedLanternsSetRef.current = new Set(usedLanternIds);
  }, [usedLanternIds]);

  // Pauza (gdy modal zagadki-pułapki jest otwarty) natychmiast zeruje wejścia
  useEffect(() => {
    pausedRef.current = paused;
    if (paused) {
      keysPressedRef.current.clear();
      joystickVecRef.current = { x: 0, y: 0 };
      activeJoystickPointerRef.current = null;
      pointerTargetRef.current = null;
      setKnobOffset({ x: 0, y: 0 });
    }
  }, [paused]);

  // Cofnięcie od bramy po kliknięciu „Cofnij się do korytarza”
  useEffect(() => {
    if (pushBackTrigger === 0) return;
    gateCooldownUntilRef.current = performance.now() + 800;
    playerPosRef.current = { ...safePosRef.current };
    keysPressedRef.current.clear();
    joystickVecRef.current = { x: 0, y: 0 };
    pointerTargetRef.current = null;
    setKnobOffset({ x: 0, y: 0 });
  }, [pushBackTrigger]);

  // Iskierka-kompas prowadząca do kolejnej bramy lub Sali Tronowej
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
    compassUntilRef.current = performance.now() + 5500;
  }, [compassTrigger, layout]);

  // Ładowanie portretu Lili / Laury / Koniczynki / Kotka
  useEffect(() => {
    if (
      playerAvatar.characterPreset === 'lili' ||
      playerAvatar.characterPreset === 'laura' ||
      playerAvatar.characterPreset === 'koniczynka' ||
      playerAvatar.characterPreset === 'kotek'
    ) {
      const img = new Image();
      img.src =
        playerAvatar.characterPreset === 'lili'
          ? `${import.meta.env.BASE_URL}avatars/lili_head.png`
          : playerAvatar.characterPreset === 'laura'
            ? `${import.meta.env.BASE_URL}avatars/laura_head.png`
            : playerAvatar.characterPreset === 'koniczynka'
              ? `${import.meta.env.BASE_URL}avatars/koniczynka_head.png`
              : `${import.meta.env.BASE_URL}avatars/kotek_head.png`;
      headImgRef.current = img;
    } else {
      headImgRef.current = null;
    }
  }, [playerAvatar.characterPreset]);

  // Obsługa klawiatury (nie blokuje inputów w QuestionSolver!)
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

  // Główna pętla fizyki, kamery i renderowania Canvas 2D
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTs = performance.now();

    const playerRadius = 0.24;
    const wallHalf = 0.08;
    const margin = playerRadius + wallHalf;
    const pillarRadius = 0.1;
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

      // Miękki ślizg na narożnikach (corner assist)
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

      // Fizyczna blokada przed zamkniętą zagadką-pułapką
      for (const gate of layout.gates) {
        if (unlockedSetRef.current.has(gate.id)) continue;
        const gx = gate.c + 0.5;
        const gy = gate.r + 0.5;
        const dx = x - gx;
        const dy = y - gy;
        const dist = Math.hypot(dx, dy);
        if (dist > 0.0001 && dist < 0.45) {
          x = gx + (dx / dist) * 0.45;
          y = gy + (dy / dist) * 0.45;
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

      // Dopasowanie HiDPI canvasa do dużego okna gry
      const rect = container.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const targetW = Math.max(260, Math.round(rect.width * dpr));
      const targetH = Math.max(200, Math.round(rect.height * dpr));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const w = canvas.width;
      const h = canvas.height;
      const cssW = w / dpr;

      // Czytelny stały rozmiar korytarza (kamera płynnie śledzi bohatera!)
      const desiredVisibleCols = cssW < 520 ? 5.6 : cssW < 760 ? 7.6 : 9.4;
      const cellSize = Math.max(
        38 * dpr,
        Math.min(78 * dpr, w / desiredVisibleCols)
      );

      const isSpeedBoosted = now < speedBoostUntilRef.current;
      const isLanternBoosted = now < lanternBoostUntilRef.current;
      setSpeedBoostActive((prev) => (prev === isSpeedBoosted ? prev : isSpeedBoosted));
      setLanternBoostActive((prev) => (prev === isLanternBoosted ? prev : isLanternBoosted));

      if (!pausedRef.current) {
        let vx = 0;
        let vy = 0;
        if (keysPressedRef.current.has('left')) vx -= 1;
        if (keysPressedRef.current.has('right')) vx += 1;
        if (keysPressedRef.current.has('up')) vy -= 1;
        if (keysPressedRef.current.has('down')) vy += 1;

        if (vx === 0 && vy === 0) {
          vx = joystickVecRef.current.x;
          vy = joystickVecRef.current.y;
        }

        if (vx === 0 && vy === 0 && pointerTargetRef.current) {
          const p = playerPosRef.current;
          const dx = pointerTargetRef.current.x - p.x;
          const dy = pointerTargetRef.current.y - p.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 0.12) {
            vx = dx / dist;
            vy = dy / dist;
          }
        }

        const mag = Math.hypot(vx, vy);
        if (mag > 0.08) {
          const normMag = Math.min(1, mag);
          vx = (vx / mag) * normMag;
          vy = (vy / mag) * normMag;
          const baseSpeed = 3.35;
          const speed = isSpeedBoosted ? baseSpeed * 1.48 : baseSpeed;
          const p = playerPosRef.current;

          // Delikatne centrowanie w korytarzu na prostych odcinkach
          const curC = Math.max(0, Math.min(layout.cols - 1, Math.floor(p.x)));
          const curR = Math.max(0, Math.min(layout.rows - 1, Math.floor(p.y)));
          if (Math.abs(vx) > 0.78 && Math.abs(vy) < 0.28) {
            const offset = curR + 0.5 - p.y;
            if (Math.abs(offset) < 0.25) vy += offset * 1.45;
          } else if (Math.abs(vy) > 0.78 && Math.abs(vx) < 0.28) {
            const offset = curC + 0.5 - p.x;
            if (Math.abs(offset) < 0.25) vx += offset * 1.45;
          }

          const stepX = resolveMazeCollision(p.x + vx * speed * dt, p.y);
          const stepY = resolveMazeCollision(stepX.x, p.y + vy * speed * dt);
          playerPosRef.current = stepY;

          // Iskierki podczas przyspieszenia z runy ⚡
          if (isSpeedBoosted && now - lastTrailAtRef.current > 85) {
            lastTrailAtRef.current = now;
            particlesRef.current.push({
              x: stepY.x + (Math.random() - 0.5) * 0.16,
              y: stepY.y + (Math.random() - 0.5) * 0.16,
              vx: (Math.random() - 0.5) * 0.4,
              vy: (Math.random() - 0.5) * 0.4,
              life: 0,
              maxLife: 0.32,
              color: Math.random() > 0.5 ? '#38bdf8' : '#fde047',
              size: 2.5 + Math.random() * 2,
            });
          }
        }

        const curPos = playerPosRef.current;
        const curCellC = Math.max(0, Math.min(layout.cols - 1, Math.floor(curPos.x)));
        const curCellR = Math.max(0, Math.min(layout.rows - 1, Math.floor(curPos.y)));
        const curCell = layout.grid[curCellR][curCellC];

        if (curCell.zone !== lastZoneRef.current) {
          lastZoneRef.current = curCell.zone;
          callbacksRef.current.onZoneChange(curCell.zone);
        }

        // Bezpieczna pozycja z dala od zamkniętych bram
        const nearAnyGate = layout.gates.some(
          (g) => Math.hypot(curPos.x - (g.c + 0.5), curPos.y - (g.r + 0.5)) < 0.72
        );
        if (!nearAnyGate) {
          safePosRef.current = { x: curPos.x, y: curPos.y };
        }

        // Odkrywanie minimapy i mgły pochodni
        const revealR = isLanternBoosted ? 2.6 : 1.85;
        for (let r = 0; r < layout.rows; r++) {
          for (let c = 0; c < layout.cols; c++) {
            const d = Math.hypot(c + 0.5 - curPos.x, r + 0.5 - curPos.y);
            if (d <= revealR) {
              visitedRef.current.add(`${c},${r}`);
            }
          }
        }

        // Sprawdzanie kontaktu z 3 zagadkami-pułapkami
        for (const gate of layout.gates) {
          if (unlockedSetRef.current.has(gate.id)) continue;
          const gx = gate.c + 0.5;
          const gy = gate.r + 0.5;
          if (Math.hypot(curPos.x - gx, curPos.y - gy) < 0.55) {
            if (now > gateCooldownUntilRef.current) {
              gateCooldownUntilRef.current = now + 950;
              callbacksRef.current.onReachGate(gate.id);
              break;
            }
          }
        }

        // Gwiazdki ⭐
        for (const star of layout.stars) {
          if (collectedSetRef.current.has(star.id)) continue;
          if (Math.hypot(curPos.x - (star.c + 0.5), curPos.y - (star.r + 0.5)) < 0.42) {
            collectedSetRef.current.add(star.id);
            callbacksRef.current.onCollectStar(star.id);
          }
        }

        // Runy przyspieszenia ⚡
        for (const rune of layout.speedRunes) {
          if (usedRunesSetRef.current.has(rune.id)) continue;
          if (Math.hypot(curPos.x - (rune.c + 0.5), curPos.y - (rune.r + 0.5)) < 0.42) {
            usedRunesSetRef.current.add(rune.id);
            speedBoostUntilRef.current = now + 4500;
            spawnBurst(rune.c + 0.5, rune.r + 0.5, ['#38bdf8', '#fde047', '#ffffff'], 18);
            callbacksRef.current.onTriggerRune(rune.id);
          }
        }

        // Latarnie 🕯️ (powiększają promień pochodni na L2/L3)
        for (const lantern of layout.lanterns) {
          if (usedLanternsSetRef.current.has(lantern.id)) continue;
          if (Math.hypot(curPos.x - (lantern.c + 0.5), curPos.y - (lantern.r + 0.5)) < 0.42) {
            usedLanternsSetRef.current.add(lantern.id);
            lanternBoostUntilRef.current = now + 9000;
            spawnBurst(lantern.c + 0.5, lantern.r + 0.5, ['#fde047', '#fb923c', '#ffffff'], 20);
            callbacksRef.current.onTriggerLantern(lantern.id);
          }
        }

        // Spokojne patrole na poziomie 3
        if (physicsLevel === 3 && layout.patrols.length > 0 && now > invulnerableUntilRef.current) {
          for (const patrol of layout.patrols) {
            const pPos = getPatrolPosition(patrol.path, patrol.speed, now / 1000);
            if (Math.hypot(curPos.x - pPos.x, curPos.y - pPos.y) < 0.39) {
              invulnerableUntilRef.current = now + 2400;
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

        // Finał: Wielka Skrzynia Skarbów w Sali Tronowej
        const allGatesUnlocked = layout.gates.every((g) => unlockedSetRef.current.has(g.id));
        if (
          allGatesUnlocked &&
          !goalTriggeredRef.current &&
          Math.hypot(curPos.x - (layout.goal.c + 0.5), curPos.y - (layout.goal.r + 0.5)) < 0.48
        ) {
          goalTriggeredRef.current = true;
          spawnBurst(
            layout.goal.c + 0.5,
            layout.goal.r + 0.5,
            ['#fbbf24', '#f43f5e', '#38bdf8', '#34d399', '#ffffff'],
            40
          );
          callbacksRef.current.onReachGoal();
        }
      }

      // Płynne śledzenie kamery (lerp + clamp do granic zamku)
      const camLerp = 1 - Math.exp(-9 * dt);
      cameraRef.current.x += (playerPosRef.current.x - cameraRef.current.x) * camLerp;
      cameraRef.current.y += (playerPosRef.current.y - cameraRef.current.y) * camLerp;

      const viewCols = w / cellSize;
      const viewRows = h / cellSize;
      const camX =
        layout.cols <= viewCols
          ? layout.cols / 2
          : Math.max(viewCols / 2, Math.min(layout.cols - viewCols / 2, cameraRef.current.x));
      const camY =
        layout.rows <= viewRows
          ? layout.rows / 2
          : Math.max(viewRows / 2, Math.min(layout.rows - viewRows / 2, cameraRef.current.y));

      const offsetX = w / 2 - camX * cellSize;
      const offsetY = h / 2 - camY * cellSize;
      currentViewTransformRef.current = { cellSize, offsetX, offsetY, dpr };

      // Aktualizacja cząsteczek
      particlesRef.current = particlesRef.current.filter((pt) => {
        pt.life += dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        return pt.life < pt.maxLife;
      });

      // === RYSOWANIE SCENY ===
      ctx.clearRect(0, 0, w, h);

      const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
      bgGrad.addColorStop(0, '#0f172a');
      bgGrad.addColorStop(1, '#1e293b');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      const toPxX = (gx: number) => offsetX + gx * cellSize;
      const toPxY = (gy: number) => offsetY + gy * cellSize;

      // Zakres widocznych komórek (culling dla świetnej wydajności)
      const cMin = Math.max(0, Math.floor(-offsetX / cellSize) - 1);
      const cMax = Math.min(layout.cols - 1, Math.ceil((w - offsetX) / cellSize) + 1);
      const rMin = Math.max(0, Math.floor(-offsetY / cellSize) - 1);
      const rMax = Math.min(layout.rows - 1, Math.ceil((h - offsetY) / cellSize) + 1);

      // Kafle stref zamku
      for (let r = rMin; r <= rMax; r++) {
        for (let c = cMin; c <= cMax; c++) {
          const cell = layout.grid[r][c];
          const x = toPxX(c);
          const y = toPxY(r);
          const isStart = c === layout.start.c && r === layout.start.r;
          const isGoal = c === layout.goal.c && r === layout.goal.r;
          const [evenCol, oddCol, borderCol] = ZONE_TILE_COLORS[cell.zone];

          if (isGoal) {
            ctx.fillStyle = '#581c87';
          } else if (isStart) {
            ctx.fillStyle = '#a7f3d0';
          } else {
            ctx.fillStyle = (c + r) % 2 === 0 ? evenCol : oddCol;
          }
          ctx.fillRect(x, y, cellSize + 0.6, cellSize + 0.6);

          ctx.strokeStyle = borderCol;
          ctx.lineWidth = Math.max(1, dpr * 0.8);
          ctx.strokeRect(x, y, cellSize, cellSize);

          // Dywan królewski w Sali Tronowej
          if (cell.zone === 3 && !isGoal) {
            ctx.fillStyle = 'rgba(190, 18, 60, 0.22)';
            ctx.fillRect(
              x + cellSize * 0.24,
              y + cellSize * 0.24,
              cellSize * 0.52,
              cellSize * 0.52
            );
          }

          if (isGoal) {
            ctx.fillStyle = '#9333ea';
            ctx.fillRect(x + cellSize * 0.12, y + cellSize * 0.12, cellSize * 0.76, cellSize * 0.76);
            ctx.strokeStyle = '#fbbf24';
            ctx.lineWidth = Math.max(2, cellSize * 0.06);
            ctx.strokeRect(x + cellSize * 0.12, y + cellSize * 0.12, cellSize * 0.76, cellSize * 0.76);
          } else if (isStart) {
            ctx.fillStyle = '#065f46';
            ctx.font = `900 ${Math.round(cellSize * 0.21)}px sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('START', x + cellSize / 2, y + cellSize * 0.84);
          }
        }
      }

      // Ciepłe pochodnie na ścianach
      const flicker = 0.9 + Math.sin(now * 0.008) * 0.1;
      for (const tc of layout.torchCoords) {
        if (tc.c < cMin - 1 || tc.c > cMax + 1 || tc.r < rMin - 1 || tc.r > rMax + 1) continue;
        const tx = toPxX(tc.c + 0.5);
        const ty = toPxY(tc.r + 0.5);
        const tg = ctx.createRadialGradient(tx, ty, 0, tx, ty, cellSize * 0.95 * flicker);
        tg.addColorStop(0, 'rgba(251, 191, 36, 0.25)');
        tg.addColorStop(1, 'rgba(251, 191, 36, 0)');
        ctx.fillStyle = tg;
        ctx.beginPath();
        ctx.arc(tx, ty, cellSize * 0.95, 0, Math.PI * 2);
        ctx.fill();
      }

      // Przytulne dekoracje zamkowe (w rogach komórek, subtelne)
      for (const prop of layout.props) {
        if (prop.c < cMin || prop.c > cMax || prop.r < rMin || prop.r > rMax) continue;
        const px = toPxX(prop.c + 0.22);
        const py = toPxY(prop.r + 0.24);
        ctx.save();
        ctx.globalAlpha = 0.72;
        ctx.font = `${Math.round(cellSize * 0.26)}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(prop.emoji, px, py);
        ctx.restore();
      }

      // Iskierka-kompas (złota linia do najbliższej zagadki lub Skrzyni)
      if (now < compassUntilRef.current && compassPathRef.current.length > 1) {
        const path = compassPathRef.current;
        ctx.save();
        ctx.strokeStyle = 'rgba(245, 158, 11, 0.9)';
        ctx.lineWidth = Math.max(3, cellSize * 0.09);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.setLineDash([cellSize * 0.18, cellSize * 0.15]);
        ctx.lineDashOffset = -(now * 0.045);
        ctx.beginPath();
        path.forEach((pt, idx) => {
          const px = toPxX(pt.c + 0.5);
          const py = toPxY(pt.r + 0.5);
          if (idx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.stroke();
        ctx.restore();

        const prog = ((now * 0.0011) % 1) * (path.length - 1);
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

      // Runy przyspieszenia ⚡
      for (let i = 0; i < layout.speedRunes.length; i++) {
        const rune = layout.speedRunes[i];
        if (usedRunesSetRef.current.has(rune.id)) continue;
        if (rune.c < cMin || rune.c > cMax || rune.r < rMin || rune.r > rMax) continue;
        const rx = toPxX(rune.c + 0.5);
        const ry = toPxY(rune.r + 0.5);
        const pulse = 1 + Math.sin(now * 0.007 + i) * 0.12;
        ctx.save();
        ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
        ctx.beginPath();
        ctx.arc(rx, ry, cellSize * 0.28 * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = `${Math.round(cellSize * 0.36)}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('⚡', rx, ry);
        ctx.restore();
      }

      // Latarnie 🕯️ (L2–L3)
      for (let i = 0; i < layout.lanterns.length; i++) {
        const lantern = layout.lanterns[i];
        if (usedLanternsSetRef.current.has(lantern.id)) continue;
        if (lantern.c < cMin || lantern.c > cMax || lantern.r < rMin || lantern.r > rMax) continue;
        const lx = toPxX(lantern.c + 0.5);
        const ly = toPxY(lantern.r + 0.5) + Math.sin(now * 0.005 + i) * cellSize * 0.04;
        ctx.save();
        ctx.fillStyle = 'rgba(251, 191, 36, 0.32)';
        ctx.beginPath();
        ctx.arc(lx, ly, cellSize * 0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = `${Math.round(cellSize * 0.38)}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('🕯️', lx, ly);
        ctx.restore();
      }

      // Ukryte gwiazdki ⭐
      for (let i = 0; i < layout.stars.length; i++) {
        const star = layout.stars[i];
        if (collectedSetRef.current.has(star.id)) continue;
        if (star.c < cMin || star.c > cMax || star.r < rMin || star.r > rMax) continue;
        const sx = toPxX(star.c + 0.5);
        const sy = toPxY(star.r + 0.5) + Math.sin(now * 0.005 + i) * cellSize * 0.05;
        ctx.save();
        ctx.font = `${Math.round(cellSize * 0.42)}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('⭐', sx, sy);
        ctx.restore();
      }

      // 3 różne zagadki-pułapki
      for (const gate of layout.gates) {
        if (gate.c < cMin - 1 || gate.c > cMax + 1 || gate.r < rMin - 1 || gate.r > rMax + 1) continue;
        const unlocked = unlockedSetRef.current.has(gate.id);
        const gx = toPxX(gate.c + 0.5);
        const gy = toPxY(gate.r + 0.5);

        if (unlocked) {
          ctx.fillStyle = 'rgba(16, 185, 129, 0.22)';
          ctx.beginPath();
          ctx.arc(gx, gy, cellSize * 0.36, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#059669';
          ctx.font = `900 ${Math.round(cellSize * 0.3)}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('✓', gx, gy);
        } else {
          const pulse = 1 + Math.sin(now * 0.006 + gate.id) * 0.07;
          const barColor =
            gate.trapKind === 'lock'
              ? '#7c3aed'
              : gate.trapKind === 'mirror'
                ? '#0284c7'
                : '#b45309';
          const badgeBg =
            gate.trapKind === 'lock'
              ? '#f3e8ff'
              : gate.trapKind === 'mirror'
                ? '#e0f2fe'
                : '#fef3c7';

          ctx.save();
          ctx.strokeStyle = barColor;
          ctx.lineWidth = Math.max(3, cellSize * 0.085);
          ctx.lineCap = 'round';
          if (gate.orientation === 'horizontal') {
            for (let b = -1; b <= 1; b++) {
              ctx.beginPath();
              ctx.moveTo(gx + b * cellSize * 0.19, gy - cellSize * 0.4);
              ctx.lineTo(gx + b * cellSize * 0.19, gy + cellSize * 0.4);
              ctx.stroke();
            }
            ctx.strokeStyle = '#fbbf24';
            ctx.beginPath();
            ctx.moveTo(gx - cellSize * 0.38, gy);
            ctx.lineTo(gx + cellSize * 0.38, gy);
            ctx.stroke();
          } else {
            for (let b = -1; b <= 1; b++) {
              ctx.beginPath();
              ctx.moveTo(gx - cellSize * 0.4, gy + b * cellSize * 0.19);
              ctx.lineTo(gx + cellSize * 0.4, gy + b * cellSize * 0.19);
              ctx.stroke();
            }
            ctx.strokeStyle = '#fbbf24';
            ctx.beginPath();
            ctx.moveTo(gx, gy - cellSize * 0.38);
            ctx.lineTo(gx, gy + cellSize * 0.38);
            ctx.stroke();
          }

          ctx.translate(gx, gy);
          ctx.scale(pulse, pulse);
          ctx.fillStyle = badgeBg;
          ctx.strokeStyle = barColor;
          ctx.lineWidth = Math.max(2, cellSize * 0.055);
          ctx.beginPath();
          ctx.arc(0, 0, cellSize * 0.27, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.font = `bold ${Math.round(cellSize * 0.3)}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(TRAP_ICON[gate.trapKind], 0, 1);
          ctx.restore();
        }
      }

      // Wielka Skrzynia Skarbów w Sali Tronowej
      {
        const gx = toPxX(layout.goal.c + 0.5);
        const gy = toPxY(layout.goal.r + 0.5);
        const allOpen = layout.gates.every((g) => unlockedSetRef.current.has(g.id));
        const glowR = cellSize * (0.6 + Math.sin(now * 0.006) * 0.08);
        const gGrad = ctx.createRadialGradient(gx, gy, 0, gx, gy, glowR);
        gGrad.addColorStop(0, allOpen ? 'rgba(250, 204, 21, 0.72)' : 'rgba(192, 132, 252, 0.42)');
        gGrad.addColorStop(1, 'rgba(250, 204, 21, 0)');
        ctx.fillStyle = gGrad;
        ctx.beginPath();
        ctx.arc(gx, gy, glowR, 0, Math.PI * 2);
        ctx.fill();

        ctx.font = `${Math.round(cellSize * 0.54)}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(allOpen ? '👑' : '🧰', gx, gy);
      }

      // Kamienne mury zamku (3D bevel)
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
        ctx.lineWidth = wallThick * 0.72;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();

        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = Math.max(1.5, wallThick * 0.22);
        ctx.beginPath();
        ctx.moveTo(x1, y1 - dpr);
        ctx.lineTo(x2, y2 - dpr);
        ctx.stroke();
      };

      for (let r = rMin; r <= rMax; r++) {
        for (let c = cMin; c <= cMax; c++) {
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

      // Spokojne patrole na poziomie 3
      if (physicsLevel === 3) {
        for (const patrol of layout.patrols) {
          const pPos = getPatrolPosition(patrol.path, patrol.speed, now / 1000);
          const px = toPxX(pPos.x);
          const py = toPxY(pPos.y) + Math.sin(now * 0.008) * cellSize * 0.05;
          ctx.fillStyle = 'rgba(168, 85, 247, 0.24)';
          ctx.beginPath();
          ctx.arc(px, py, cellSize * 0.34, 0, Math.PI * 2);
          ctx.fill();
          ctx.font = `${Math.round(cellSize * 0.48)}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(patrol.emoji, px, py);
        }
      }

      // Wskaźnik dotyku bezpośrednio na mapie
      const p = playerPosRef.current;
      const pPxX = toPxX(p.x);
      const pPxY = toPxY(p.y);
      if (pointerTargetRef.current && !pausedRef.current) {
        const tx = toPxX(pointerTargetRef.current.x);
        const ty = toPxY(pointerTargetRef.current.y);
        ctx.save();
        ctx.strokeStyle = 'rgba(16, 185, 129, 0.72)';
        ctx.lineWidth = Math.max(2, dpr * 2);
        ctx.setLineDash([4 * dpr, 4 * dpr]);
        ctx.beginPath();
        ctx.moveTo(pPxX, pPxY);
        ctx.lineTo(tx, ty);
        ctx.stroke();
        ctx.fillStyle = 'rgba(16, 185, 129, 0.9)';
        ctx.beginPath();
        ctx.arc(tx, ty, 4.5 * dpr, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Płynna mgła pochodni dla L2/L3 (z bonusem od latarń 🕯️)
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
          fogCtx.fillStyle = isLanternBoosted ? 'rgba(15, 23, 42, 0.64)' : 'rgba(15, 23, 42, 0.84)';
          fogCtx.fillRect(0, 0, fogCanvas.width, fogCanvas.height);

          fogCtx.globalCompositeOperation = 'destination-out';
          for (const key of visitedRef.current) {
            const [vcStr, vrStr] = key.split(',');
            const vc = Number(vcStr);
            const vr = Number(vrStr);
            if (vc < cMin - 1 || vc > cMax + 1 || vr < rMin - 1 || vr > rMax + 1) continue;
            const vx = toPxX(vc + 0.5);
            const vy = toPxY(vr + 0.5);
            const rad = cellSize * 1.05;
            const vGrad = fogCtx.createRadialGradient(vx, vy, cellSize * 0.14, vx, vy, rad);
            vGrad.addColorStop(0, 'rgba(0, 0, 0, 0.58)');
            vGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
            fogCtx.fillStyle = vGrad;
            fogCtx.beginPath();
            fogCtx.arc(vx, vy, rad, 0, Math.PI * 2);
            fogCtx.fill();
          }

          const innerR = cellSize * (isLanternBoosted ? 1.45 : 0.88);
          const outerR = cellSize * (isLanternBoosted ? 3.8 : 2.75);
          const cutGrad = fogCtx.createRadialGradient(pPxX, pPxY, innerR, pPxX, pPxY, outerR);
          cutGrad.addColorStop(0, 'rgba(0, 0, 0, 1)');
          cutGrad.addColorStop(0.58, 'rgba(0, 0, 0, 0.78)');
          cutGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          fogCtx.fillStyle = cutGrad;
          fogCtx.beginPath();
          fogCtx.arc(pPxX, pPxY, outerR, 0, Math.PI * 2);
          fogCtx.fill();

          fogCtx.globalCompositeOperation = 'source-over';
          ctx.drawImage(fogCanvas, 0, 0);
        }

        // Ciepła poświata pochodni wokół gracza
        const torchR = cellSize * (isLanternBoosted ? 3.3 : 2.35);
        const torchGrad = ctx.createRadialGradient(pPxX, pPxY, cellSize * 0.2, pPxX, pPxY, torchR);
        torchGrad.addColorStop(0, 'rgba(253, 224, 71, 0.2)');
        torchGrad.addColorStop(0.6, 'rgba(251, 146, 60, 0.08)');
        torchGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
        ctx.fillStyle = torchGrad;
        ctx.beginPath();
        ctx.arc(pPxX, pPxY, torchR, 0, Math.PI * 2);
        ctx.fill();

        // Ostrzegawcze oczka pobliskich patroli L3 nad mgłą
        if (physicsLevel === 3) {
          for (const patrol of layout.patrols) {
            const pPos = getPatrolPosition(patrol.path, patrol.speed, now / 1000);
            const dist = Math.hypot(pPos.x - p.x, pPos.y - p.y);
            if (dist > 1.2 && dist <= 3.1) {
              const px = toPxX(pPos.x);
              const py = toPxY(pPos.y) + Math.sin(now * 0.008) * cellSize * 0.05;
              const pulse = 0.65 + Math.sin(now * 0.012) * 0.25;
              const warnR = cellSize * 0.5;
              const warnGrad = ctx.createRadialGradient(px, py, cellSize * 0.08, px, py, warnR);
              warnGrad.addColorStop(0, `rgba(251, 146, 60, ${0.46 * pulse})`);
              warnGrad.addColorStop(0.55, `rgba(168, 85, 247, ${0.32 * pulse})`);
              warnGrad.addColorStop(1, 'rgba(168, 85, 247, 0)');
              ctx.fillStyle = warnGrad;
              ctx.beginPath();
              ctx.arc(px, py, warnR, 0, Math.PI * 2);
              ctx.fill();

              const eyeOffset = cellSize * 0.08;
              const eyeR = Math.max(1.8, cellSize * 0.052);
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
      const blinkSkip = now < invulnerableUntilRef.current && Math.floor(now / 120) % 2 === 0;
      if (!blinkSkip) {
        if (isSpeedBoosted) {
          ctx.save();
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
          ctx.lineWidth = Math.max(2, dpr * 2.5);
          ctx.beginPath();
          ctx.arc(pPxX, pPxY, cellSize * 0.4, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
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

      // Kompaktowa minimapa w prawym górnym rogu
      drawMinimap(
        ctx,
        w,
        dpr,
        layout,
        visitedRef.current,
        unlockedSetRef.current,
        playerPosRef.current,
        physicsLevel === 1,
        now
      );

      rafId = window.requestAnimationFrame(stepAndRender);
    };

    rafId = window.requestAnimationFrame(stepAndRender);
    return () => window.cancelAnimationFrame(rafId);
  }, [layout, physicsLevel]);

  // Obsługa kółka sterowania (dokładnie jak w Kuchennym Rajdzie)
  const updateJoystickFromEvent = (clientX: number, clientY: number) => {
    const el = joystickBaseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > JOYSTICK_MAX_R) {
      dx = (dx / dist) * JOYSTICK_MAX_R;
      dy = (dy / dist) * JOYSTICK_MAX_R;
    }
    setKnobOffset({ x: dx, y: dy });
    joystickVecRef.current = {
      x: dx / JOYSTICK_MAX_R,
      y: dy / JOYSTICK_MAX_R,
    };
  };

  const handleJoystickDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (paused) return;
    e.preventDefault();
    pointerTargetRef.current = null;
    activeJoystickPointerRef.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateJoystickFromEvent(e.clientX, e.clientY);
  };

  const handleJoystickMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activeJoystickPointerRef.current !== e.pointerId) return;
    e.preventDefault();
    updateJoystickFromEvent(e.clientX, e.clientY);
  };

  const handleJoystickUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activeJoystickPointerRef.current !== e.pointerId) return;
    activeJoystickPointerRef.current = null;
    setKnobOffset({ x: 0, y: 0 });
    joystickVecRef.current = { x: 0, y: 0 };
  };

  // Bezpośrednie wskazywanie palcem na mapie (opcjonalne)
  const updatePointerToMaze = (clientX: number, clientY: number) => {
    const container = containerRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    const { cellSize, offsetX, offsetY, dpr } = currentViewTransformRef.current;
    const px = (clientX - rect.left) * dpr;
    const py = (clientY - rect.top) * dpr;
    const gx = Math.max(0.2, Math.min(layout.cols - 0.2, (px - offsetX) / cellSize));
    const gy = Math.max(0.2, Math.min(layout.rows - 0.2, (py - offsetY) / cellSize));
    pointerTargetRef.current = { x: gx, y: gy };
  };

  return (
    <div className="space-y-2.5">
      {/* Duże okno kamery labiryntu */}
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
        className="touch-none select-none relative w-full h-[50svh] sm:h-[52svh] min-h-[300px] max-h-[540px] mx-auto rounded-2xl overflow-hidden border-3 border-amber-400/80 shadow-xl bg-slate-900"
      >
        <canvas ref={canvasRef} className="w-full h-full block" />

        {/* Lekkie odznaki aktywnych bonusów w lewym górnym rogu */}
        {(speedBoostActive || lanternBoostActive) && (
          <div className="pointer-events-none absolute top-2 left-2 flex flex-col gap-1">
            {speedBoostActive && (
              <span className="px-2.5 py-1 rounded-full bg-sky-600/95 text-white text-[11px] font-black shadow-md">
                ⚡ Szybki bieg!
              </span>
            )}
            {lanternBoostActive && (
              <span className="px-2.5 py-1 rounded-full bg-amber-400/95 text-amber-950 text-[11px] font-black shadow-md">
                🕯️ Jasna latarnia!
              </span>
            )}
          </div>
        )}
      </div>

      {/* Dedykowany panel sterowania POD planszą — nic nie zasłania labiryntu! */}
      <div className="flex items-center justify-between gap-4 bg-slate-100 rounded-2xl px-4 py-2.5 border border-slate-200 select-none">
        <div
          ref={joystickBaseRef}
          onPointerDown={handleJoystickDown}
          onPointerMove={handleJoystickMove}
          onPointerUp={handleJoystickUp}
          onPointerCancel={handleJoystickUp}
          style={{ width: JOYSTICK_SIZE, height: JOYSTICK_SIZE }}
          className="relative shrink-0 touch-none rounded-full bg-slate-800/90 border-2 border-amber-300/80 flex items-center justify-center shadow-lg cursor-grab active:cursor-grabbing"
          aria-label="Kółko sterowania w labiryncie"
        >
          <span className="absolute top-1.5 text-xs font-black text-amber-100/80 pointer-events-none">▲</span>
          <span className="absolute bottom-1.5 text-xs font-black text-amber-100/80 pointer-events-none">▼</span>
          <span className="absolute left-2 text-xs font-black text-amber-100/80 pointer-events-none">◀</span>
          <span className="absolute right-2 text-xs font-black text-amber-100/80 pointer-events-none">▶</span>

          <div
            style={{
              transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
            }}
            className="w-12 h-12 rounded-full bg-gradient-to-br from-amber-300 to-amber-500 border-2 border-white shadow-lg flex items-center justify-center pointer-events-none"
          >
            <div className="w-4 h-4 rounded-full bg-white/55" />
          </div>
        </div>

        <div className="text-right sm:text-left text-xs font-bold text-slate-600 space-y-1 flex-1 min-w-0">
          <p className="text-slate-800 font-extrabold">
            🕹️ Przesuwaj kółko lub dotykaj mapy
          </p>
          <p className="text-[11px] leading-snug text-slate-500">
            Rozwiąż <span className="text-purple-700 font-black">3 zagadki-pułapki</span> (🔒 🪞 🛡️), zbieraj ⭐ i szukaj run ⚡.
            <span className="hidden sm:inline"> Klawiatura: strzałki / WASD.</span>
          </p>
        </div>
      </div>
    </div>
  );
};

function drawMinimap(
  ctx: CanvasRenderingContext2D,
  canvasW: number,
  dpr: number,
  layout: CastleMazeLayout,
  visited: Set<string>,
  unlockedGates: Set<number>,
  playerPos: { x: number; y: number },
  revealAll: boolean,
  now: number
) {
  const maxMapW = Math.min(138 * dpr, canvasW * 0.34);
  const cell = Math.max(4 * dpr, Math.floor(maxMapW / layout.cols));
  const mapW = cell * layout.cols;
  const mapH = cell * layout.rows;
  const pad = 8 * dpr;
  const x0 = canvasW - mapW - pad;
  const y0 = pad;

  ctx.save();
  ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.65)';
  ctx.lineWidth = Math.max(1.5, dpr * 1.5);
  ctx.beginPath();
  ctx.roundRect(x0 - 4 * dpr, y0 - 4 * dpr, mapW + 8 * dpr, mapH + 8 * dpr, 8 * dpr);
  ctx.fill();
  ctx.stroke();

  for (let r = 0; r < layout.rows; r++) {
    for (let c = 0; c < layout.cols; c++) {
      const seen = revealAll || visited.has(`${c},${r}`);
      if (!seen) {
        ctx.fillStyle = 'rgba(51, 65, 85, 0.55)';
      } else {
        ctx.fillStyle = ZONE_MINIMAP_COLORS[layout.grid[r][c].zone];
      }
      ctx.fillRect(x0 + c * cell, y0 + r * cell, cell - 0.5, cell - 0.5);
    }
  }

  // 3 zagadki-pułapki na minimapie
  for (const gate of layout.gates) {
    const unlocked = unlockedGates.has(gate.id);
    const gx = x0 + (gate.c + 0.5) * cell;
    const gy = y0 + (gate.r + 0.5) * cell;
    ctx.fillStyle = unlocked ? '#10b981' : '#a855f7';
    ctx.beginPath();
    ctx.arc(gx, gy, Math.max(2.4 * dpr, cell * 0.45), 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = Math.max(1, dpr * 0.8);
    ctx.stroke();
  }

  // Cel (Sala Tronowa)
  const tx = x0 + (layout.goal.c + 0.5) * cell;
  const ty = y0 + (layout.goal.r + 0.5) * cell;
  ctx.fillStyle = '#fbbf24';
  ctx.beginPath();
  ctx.arc(tx, ty, Math.max(2.8 * dpr, cell * 0.52), 0, Math.PI * 2);
  ctx.fill();

  // Gracz (pulsujący biało-zielony punkt)
  const px = x0 + playerPos.x * cell;
  const py = y0 + playerPos.y * cell;
  const pr = Math.max(2.6 * dpr, cell * (0.48 + Math.sin(now * 0.01) * 0.1));
  ctx.fillStyle = '#ef4444';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = Math.max(1.2, dpr);
  ctx.beginPath();
  ctx.arc(px, py, pr, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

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

  ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + r * 0.85, r * 0.88, r * 0.35, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = Math.max(2, r * 0.16);
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.86, 0, Math.PI * 2);
  ctx.clip();

  ctx.fillStyle =
    avatar.characterPreset === 'kotek'
      ? '#e0f2fe'
      : avatar.characterPreset === 'koniczynka'
        ? '#ecfccb'
        : avatar.characterPreset === 'laura'
          ? '#fef3c7'
          : '#dbeafe';
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

  if (headImg && headImg.complete && headImg.naturalWidth > 0) {
    ctx.drawImage(headImg, cx - r * 0.9, cy - r * 0.88, r * 1.8, r * 1.8);
  } else {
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
