import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Compass,
  Eye,
  KeyRound,
  Lock,
  Maximize2,
  Navigation,
  Play,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
  Zap,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  BoardNodeDef,
  BoardSessionState,
  MushroomMessage,
  PhysicsLevel,
  PlayerProfile,
} from '../types/game';
import {
  BOARD_DECORATIONS,
  BOARD_EDGES,
  BOARD_HEIGHT,
  BOARD_NODES,
  BOARD_WIDTH,
  KEYS_REQUIRED_FOR_CASTLE,
  createInitialBoardSession,
  getBoardNode,
  getNeighborIds,
} from '../data/boardMap';
import {
  clearBoardSession,
  isSameTeamSet,
  loadBoardSession,
  saveBoardSession,
} from '../utils/storage';
import { playSfx } from '../utils/audio';
import { AvatarView } from './AvatarView';
import { SpiderWebModal } from './SpiderWebModal';
import { OpenMushroomModal, PlantMushroomModal } from './MushroomModal';
import { LocationChallengeModal } from './LocationChallengeModal';
import { WordDictionaryModal } from './WordDictionaryModal';
import { MiniGameErrorBoundary } from './MiniGameErrorBoundary';
import { RiverFishingGame } from './minigames/RiverFishingGame';
import { OwlFlashlightGame } from './minigames/OwlFlashlightGame';
import { PineBasketGame } from './minigames/PineBasketGame';
import { MeadowButterfliesGame } from './minigames/MeadowButterfliesGame';

const Mission1Stage1 = React.lazy(() =>
  import('./Mission1Stage1').then((m) => ({
    default: m.Mission1Stage1,
  }))
);
const AirportFlightGame = React.lazy(() => import('./minigames/AirportFlightGame'));
const BridgeBuilderGame = React.lazy(() => import('./minigames/BridgeBuilderGame'));
const SnowballBattleGame = React.lazy(() => import('./minigames/SnowballBattleGame'));
const CastleMazeGame = React.lazy(() => import('./minigames/CastleMazeGame'));

interface AdventureBoardScreenProps {
  team: PlayerProfile[];
  physicsLevel: PhysicsLevel;
  muted: boolean;
  onToggleMute: () => void;
  onUpdateProfile: (updated: PlayerProfile) => void;
  onExitToMenu: () => void;
}

type PerspectiveMode = 'popup' | 'top';

const OX = BOARD_WIDTH / 2;
const OY = BOARD_HEIGHT / 2;
const STOPOVER_GAME_IDS = new Set([
  'river_bend',
  'owl_crossroad',
  'pine_trail',
  'sunny_meadow',
]);
const LAZY_MINIGAME_IDS = new Set(['airport', 'bridge', 'snowballs', 'castle']);

function getDefaultZoomForWidth(width: number): number {
  if (width < 640) return 0.62;
  if (width < 920) return 0.8;
  return 0.95;
}

export const AdventureBoardScreen: React.FC<AdventureBoardScreenProps> = ({
  team,
  physicsLevel,
  muted,
  onToggleMute,
  onUpdateProfile,
  onExitToMenu,
}) => {
  const [session, setSession] = useState<BoardSessionState>(() => {
    const teamIds = team.map((p) => p.id);
    const saved = loadBoardSession();
    if (saved && isSameTeamSet(saved.teamIds, teamIds)) {
      const activePlayerId = saved.teamIds[saved.activeTurnIndex] || saved.teamIds[0];
      const mappedTurnIndex = Math.max(0, teamIds.indexOf(activePlayerId));
      const nextPositions: Record<string, string> = { ...saved.playerPositions };
      teamIds.forEach((id) => {
        if (!nextPositions[id]) nextPositions[id] = 'camp';
      });
      const nextProgress = { ...saved.nodeProgress };
      BOARD_NODES.forEach((n) => {
        if (!nextProgress[n.id]) {
          nextProgress[n.id] = { stars: 0, visits: 0, keyCollected: false };
        }
      });
      return {
        ...saved,
        teamIds,
        activeTurnIndex: mappedTurnIndex,
        playerPositions: nextPositions,
        nodeProgress: nextProgress,
      };
    }
    return createInitialBoardSession(teamIds);
  });

  useEffect(() => {
    saveBoardSession(session);
  }, [session]);

  const [viewportWidth, setViewportWidth] = useState<number>(() =>
    typeof window !== 'undefined' ? window.innerWidth : 1024
  );

  useEffect(() => {
    const handleResize = () => setViewportWidth(window.innerWidth);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const isNarrowViewport = viewportWidth < 640;

  const [perspective, setPerspective] = useState<PerspectiveMode>('popup');
  const [isDragging, setIsDragging] = useState(false);
  const [isFullMapMode, setIsFullMapMode] = useState(false);
  const [zoomDisplay, setZoomDisplay] = useState(() =>
    Math.round(getDefaultZoomForWidth(typeof window !== 'undefined' ? window.innerWidth : 1024) * 100)
  );

  const [walkingTargetId, setWalkingTargetId] = useState<string | null>(null);
  const [walkOverridePos, setWalkOverridePos] = useState<{ x: number; y: number } | null>(null);

  const [pendingWebTarget, setPendingWebTarget] = useState<BoardNodeDef | null>(null);
  const [plantModalOpen, setPlantModalOpen] = useState(false);
  const [openingMushroom, setOpeningMushroom] = useState<MushroomMessage | null>(null);
  const [activeChallengeNode, setActiveChallengeNode] = useState<BoardNodeDef | null>(null);
  const [activeRallyMode, setActiveRallyMode] = useState(false);
  const [dictionaryOpen, setDictionaryOpen] = useState(false);
  const [handoffPlayer, setHandoffPlayer] = useState<PlayerProfile | null>(null);
  const [toastText, setToastText] = useState<string | null>(null);

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const boardPlaneRef = useRef<HTMLDivElement | null>(null);
  const cameraRef = useRef<{ x: number; y: number; zoom: number }>({
    x: 0,
    y: 0,
    zoom: getDefaultZoomForWidth(typeof window !== 'undefined' ? window.innerWidth : 1024),
  });

  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const dragStateRef = useRef<{
    pointerId: number;
    active: boolean;
    startX: number;
    startY: number;
    startCamX: number;
    startCamY: number;
    lastX: number;
    lastY: number;
    lastTs: number;
    vx: number;
    vy: number;
  } | null>(null);
  const pinchStateRef = useRef<{
    startDist: number;
    startZoom: number;
  } | null>(null);
  const suppressNextClickRef = useRef(false);
  const rafMoveRef = useRef<number | null>(null);
  const inertiaRafRef = useRef<number | null>(null);

  const activePlayer = team[session.activeTurnIndex] || team[0];
  const currentNodeId = session.playerPositions[activePlayer.id] || 'camp';
  const currentNode = getBoardNode(currentNodeId) || BOARD_NODES[0];
  const neighborIds = useMemo(() => getNeighborIds(currentNodeId), [currentNodeId]);
  const neighborNodes = useMemo(
    () =>
      neighborIds
        .map((id) => getBoardNode(id))
        .filter((n): n is BoardNodeDef => Boolean(n)),
    [neighborIds]
  );

  const keysCollectedCount = useMemo(
    () =>
      BOARD_NODES.filter(
        (n) => n.givesKey && session.nodeProgress[n.id]?.keyCollected
      ).length,
    [session.nodeProgress]
  );

  const tiltAngle = perspective === 'popup' ? (isNarrowViewport ? 22 : 32) : 0;

  const stopInertia = useCallback(() => {
    if (inertiaRafRef.current !== null) {
      window.cancelAnimationFrame(inertiaRafRef.current);
      inertiaRafRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      if (rafMoveRef.current !== null) window.cancelAnimationFrame(rafMoveRef.current);
      if (inertiaRafRef.current !== null) window.cancelAnimationFrame(inertiaRafRef.current);
    };
  }, []);

  const clampCamera = useCallback(
    (x: number, y: number, zoom: number, angleDeg = tiltAngle) => {
      const vp = viewportRef.current;
      const vw = vp?.clientWidth || 640;
      const vh = vp?.clientHeight || 440;
      const z = Math.max(0.28, Math.min(1.25, zoom));
      const cosRad = Math.cos((angleDeg * Math.PI) / 180);
      const scaledW = BOARD_WIDTH * z;
      const scaledH = BOARD_HEIGHT * cosRad * z;

      let minX: number;
      let maxX: number;
      if (scaledW <= vw) {
        const centeredX = vw / 2 - OX;
        minX = centeredX - 48;
        maxX = centeredX + 48;
      } else {
        minX = vw - 60 - OX * (1 + z);
        maxX = 60 - OX * (1 - z);
        if (minX > maxX) [minX, maxX] = [maxX, minX];
      }

      let minY: number;
      let maxY: number;
      if (scaledH <= vh) {
        const centeredY = vh / 2 - OY;
        minY = centeredY - 48;
        maxY = centeredY + 48;
      } else {
        minY = vh - 60 - OY * (1 + cosRad * z);
        maxY = 60 - OY * (1 - cosRad * z);
        if (minY > maxY) [minY, maxY] = [maxY, minY];
      }

      return {
        x: Math.max(minX, Math.min(maxX, x)),
        y: Math.max(minY, Math.min(maxY, y)),
        zoom: z,
      };
    },
    [tiltAngle]
  );

  const applyCamera = useCallback(
    (x: number, y: number, zoom: number, animate: boolean, angleDeg = tiltAngle) => {
      const clamped = clampCamera(x, y, zoom, angleDeg);
      cameraRef.current = clamped;
      const plane = boardPlaneRef.current;
      if (plane) {
        plane.style.transition = animate
          ? 'transform 420ms cubic-bezier(0.22, 1, 0.36, 1)'
          : 'none';
        plane.style.transform = `translate3d(${clamped.x}px, ${clamped.y}px, 0) scale(${clamped.zoom}) rotateX(${angleDeg}deg)`;
      }
      return clamped;
    },
    [clampCamera, tiltAngle]
  );

  const centerOnCoords = useCallback(
    (targetX: number, targetY: number, angleDeg = tiltAngle, targetZoom?: number) => {
      stopInertia();
      const vp = viewportRef.current;
      const vw = vp?.clientWidth || 640;
      const vh = vp?.clientHeight || 440;
      const z = targetZoom ?? cameraRef.current.zoom;
      const cosRad = Math.cos((angleDeg * Math.PI) / 180);
      const nextX = vw / 2 - OX - (targetX - OX) * z;
      const nextY = vh / 2 - OY - (targetY - OY) * cosRad * z;
      const applied = applyCamera(nextX, nextY, z, true, angleDeg);
      setZoomDisplay(Math.round(applied.zoom * 100));
    },
    [applyCamera, stopInertia, tiltAngle]
  );

  const fitFullMap = useCallback(() => {
    stopInertia();
    const vp = viewportRef.current;
    const vw = vp?.clientWidth || 640;
    const vh = vp?.clientHeight || 440;
    const cosRad = Math.cos((tiltAngle * Math.PI) / 180);
    const fitZoom = Math.max(
      0.28,
      Math.min(0.95, Math.min((vw - 24) / BOARD_WIDTH, (vh - 24) / (BOARD_HEIGHT * cosRad)))
    );
    centerOnCoords(OX, OY, tiltAngle, fitZoom);
    setIsFullMapMode(true);
  }, [centerOnCoords, stopInertia, tiltAngle]);

  const handleToggleFullMap = () => {
    playSfx('click');
    if (isFullMapMode) {
      const defZoom = getDefaultZoomForWidth(viewportWidth);
      setIsFullMapMode(false);
      centerOnCoords(currentNode.x, Math.max(95, currentNode.y - 110), tiltAngle, defZoom);
    } else {
      fitFullMap();
    }
  };

  const handleStepZoom = (delta: number) => {
    playSfx('click');
    stopInertia();
    setIsFullMapMode(false);
    const vp = viewportRef.current;
    const vw = vp?.clientWidth || 640;
    const vh = vp?.clientHeight || 440;
    const cam = cameraRef.current;
    const zNext = Math.max(0.28, Math.min(1.25, cam.zoom + delta));
    const ratio = zNext / cam.zoom;
    const focalX = vw / 2;
    const focalY = vh / 2;
    const nextX = focalX - OX - (focalX - OX - cam.x) * ratio;
    const nextY = focalY - OY - (focalY - OY - cam.y) * ratio;
    const applied = applyCamera(nextX, nextY, zNext, true, tiltAngle);
    setZoomDisplay(Math.round(applied.zoom * 100));
  };

  // Centruj kamerę na pionku (węższe ekrany automatycznie używają przyjaznego oddalenia)
  useEffect(() => {
    if (isFullMapMode) return;
    const target = walkOverridePos || { x: currentNode.x, y: currentNode.y };
    const preferredZoom = walkOverridePos
      ? cameraRef.current.zoom
      : getDefaultZoomForWidth(viewportWidth);
    centerOnCoords(
      target.x,
      Math.max(95, target.y - (isNarrowViewport ? 95 : 130)),
      tiltAngle,
      preferredZoom
    );
  }, [
    currentNode.x,
    currentNode.y,
    walkOverridePos,
    tiltAngle,
    centerOnCoords,
    viewportWidth,
    isNarrowViewport,
    isFullMapMode,
  ]);

  const showToast = (msg: string) => {
    setToastText(msg);
    window.setTimeout(() => {
      setToastText((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  // Grzybek czekający na bieżącym polu aktywnego gracza (w Solo także z poprzednich tur)
  const collectibleMushroomHere = useMemo(
    () =>
      session.mushrooms.find(
        (m) =>
          m.nodeId === currentNodeId &&
          (team.length === 1 || m.authorId !== activePlayer.id)
      ) || null,
    [session.mushrooms, currentNodeId, team.length, activePlayer.id]
  );

  // Płynne przesuwanie i szczypanie (pinch-to-zoom) z bezpośrednią aktualizacją DOM w rAF
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest('[data-map-hud="true"]')) return;

    stopInertia();
    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (activePointersRef.current.size === 2) {
      const pts = Array.from(activePointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      pinchStateRef.current = {
        startDist: Math.max(10, dist),
        startZoom: cameraRef.current.zoom,
      };
      dragStateRef.current = null;
      suppressNextClickRef.current = true;
      setIsDragging(true);
      setIsFullMapMode(false);
      return;
    }

    if (activePointersRef.current.size === 1) {
      const now = performance.now();
      dragStateRef.current = {
        pointerId: e.pointerId,
        active: false,
        startX: e.clientX,
        startY: e.clientY,
        startCamX: cameraRef.current.x,
        startCamY: cameraRef.current.y,
        lastX: e.clientX,
        lastY: e.clientY,
        lastTs: now,
        vx: 0,
        vy: 0,
      };
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!activePointersRef.current.has(e.pointerId)) return;
    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    // Pinch 2 palcami
    if (activePointersRef.current.size >= 2 && pinchStateRef.current) {
      const pts = Array.from(activePointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const vpRect = viewportRef.current?.getBoundingClientRect();
      const midX = (pts[0].x + pts[1].x) / 2 - (vpRect?.left || 0);
      const midY = (pts[0].y + pts[1].y) / 2 - (vpRect?.top || 0);
      const cam = cameraRef.current;
      const targetZoom = Math.max(
        0.28,
        Math.min(1.25, pinchStateRef.current.startZoom * (dist / pinchStateRef.current.startDist))
      );
      const ratio = targetZoom / cam.zoom;
      const nextX = midX - OX - (midX - OX - cam.x) * ratio;
      const nextY = midY - OY - (midY - OY - cam.y) * ratio;

      if (rafMoveRef.current !== null) window.cancelAnimationFrame(rafMoveRef.current);
      rafMoveRef.current = window.requestAnimationFrame(() => {
        const applied = applyCamera(nextX, nextY, targetZoom, false, tiltAngle);
        setZoomDisplay(Math.round(applied.zoom * 100));
      });
      return;
    }

    const drag = dragStateRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;

    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;

    if (!drag.active) {
      if (Math.hypot(dx, dy) < 8) return;
      drag.active = true;
      suppressNextClickRef.current = true;
      setIsDragging(true);
      setIsFullMapMode(false);
      try {
        viewportRef.current?.setPointerCapture(e.pointerId);
      } catch {
        // Ignoruj gdy środowisko nie wspiera capture dla danego zdarzenia
      }
    }

    const now = performance.now();
    const dtMs = Math.max(4, now - drag.lastTs);
    const stepVx = ((e.clientX - drag.lastX) / dtMs) * 16;
    const stepVy = ((e.clientY - drag.lastY) / dtMs) * 16;
    drag.vx = drag.vx * 0.4 + stepVx * 0.6;
    drag.vy = drag.vy * 0.4 + stepVy * 0.6;
    drag.lastX = e.clientX;
    drag.lastY = e.clientY;
    drag.lastTs = now;

    const targetX = drag.startCamX + dx;
    const targetY = drag.startCamY + dy;

    if (rafMoveRef.current !== null) window.cancelAnimationFrame(rafMoveRef.current);
    rafMoveRef.current = window.requestAnimationFrame(() => {
      applyCamera(targetX, targetY, cameraRef.current.zoom, false, tiltAngle);
    });
  };

  const endPointerInteraction = (e: React.PointerEvent<HTMLDivElement>) => {
    activePointersRef.current.delete(e.pointerId);
    try {
      if (viewportRef.current?.hasPointerCapture(e.pointerId)) {
        viewportRef.current.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignoruj brak capture
    }

    if (activePointersRef.current.size < 2) {
      pinchStateRef.current = null;
    }

    const drag = dragStateRef.current;
    if (drag && drag.pointerId === e.pointerId) {
      const wasActive = drag.active;
      let vx = drag.vx;
      let vy = drag.vy;
      dragStateRef.current = null;
      setIsDragging(false);

      if (wasActive) {
        window.setTimeout(() => {
          suppressNextClickRef.current = false;
        }, 70);

        if (Math.hypot(vx, vy) > 0.35) {
          const stepInertia = () => {
            vx *= 0.91;
            vy *= 0.91;
            if (Math.hypot(vx, vy) < 0.16) {
              inertiaRafRef.current = null;
              return;
            }
            const cur = cameraRef.current;
            applyCamera(cur.x + vx, cur.y + vy, cur.zoom, false, tiltAngle);
            inertiaRafRef.current = window.requestAnimationFrame(stepInertia);
          };
          inertiaRafRef.current = window.requestAnimationFrame(stepInertia);
        }
      }
    } else if (activePointersRef.current.size === 0) {
      setIsDragging(false);
    }
  };

  // Kliknięcie sąsiedniego węzła -> spacer do połowy -> Angielska Pajęczyna (5 pytań)
  const handleMoveToNeighbor = (targetNode: BoardNodeDef) => {
    if (walkingTargetId || pendingWebTarget) return;
    if (session.energyLeft <= 0) {
      playSfx('wrong');
      showToast('Brak energii w tej turze! Zakończ turę, aby odnowić ⚡.');
      return;
    }

    playSfx('click');
    const midX = (currentNode.x + targetNode.x) / 2;
    const midY = (currentNode.y + targetNode.y) / 2;
    setWalkingTargetId(targetNode.id);
    setWalkOverridePos({ x: midX, y: midY });

    window.setTimeout(() => {
      setPendingWebTarget(targetNode);
    }, 580);
  };

  const handleEscapedWeb = () => {
    if (!pendingWebTarget) return;
    const target = pendingWebTarget;
    setPendingWebTarget(null);
    setWalkingTargetId(null);
    setWalkOverridePos(null);

    const mushroomWaiting = session.mushrooms.find(
      (m) =>
        m.nodeId === target.id &&
        (team.length === 1 || m.authorId !== activePlayer.id)
    );

    setSession((prev) => ({
      ...prev,
      energyLeft: Math.max(0, prev.energyLeft - 1),
      playerPositions: {
        ...prev.playerPositions,
        [activePlayer.id]: target.id,
      },
    }));

    if (mushroomWaiting) {
      window.setTimeout(() => setOpeningMushroom(mushroomWaiting), 380);
    } else {
      showToast(`Dotarłeś do: ${target.emoji} ${target.namePl}!`);
    }
  };

  const handleRetreatFromWeb = () => {
    setPendingWebTarget(null);
    setWalkingTargetId(null);
    setWalkOverridePos(null);
    showToast('Wycofano na poprzednie pole (energia zachowana).');
  };

  const handleEnterCurrentLocation = () => {
    if (currentNode.kind === 'camp') return;
    if (currentNode.kind === 'castle' && keysCollectedCount < KEYS_REQUIRED_FOR_CASTLE) {
      playSfx('wrong');
      showToast(
        `Zamek wymaga ${KEYS_REQUIRED_FOR_CASTLE} Kluczy! Zdobądź jeszcze ${
          KEYS_REQUIRED_FOR_CASTLE - keysCollectedCount
        } w lokacjach z 🔑.`
      );
      return;
    }
    if (session.energyLeft <= 0) {
      playSfx('wrong');
      showToast('Brak energii (⚡) na wejście do zadania — zakończ turę!');
      return;
    }

    playSfx('click');
    if (currentNode.kind === 'car_rally') {
      setActiveRallyMode(true);
    } else {
      setActiveChallengeNode(currentNode);
    }
  };

  const recordLocationCompletion = (
    node: BoardNodeDef,
    masteryStars: 1 | 2 | 3
  ) => {
    setSession((prev) => {
      const existing = prev.nodeProgress[node.id] || {
        stars: 0,
        visits: 0,
        keyCollected: false,
      };
      return {
        ...prev,
        energyLeft: Math.max(0, prev.energyLeft - 1),
        nodeProgress: {
          ...prev.nodeProgress,
          [node.id]: {
            stars: Math.max(existing.stars, masteryStars),
            visits: existing.visits + 1,
            keyCollected: existing.keyCollected || Boolean(node.givesKey),
          },
        },
      };
    });
  };

  const handleEndTurn = () => {
    playSfx('click');
    const nextIdx = (session.activeTurnIndex + 1) % team.length;
    const nextPlayer = team[nextIdx];

    setSession((prev) => ({
      ...prev,
      activeTurnIndex: nextIdx,
      energyLeft: prev.maxEnergy,
      turnNumber: prev.turnNumber + 1,
      plantedMushroomThisTurn: false,
    }));

    if (team.length > 1) {
      setHandoffPlayer(nextPlayer);
    } else {
      showToast(`Nowa runda! Energia odnowiona: ⚡ ${session.maxEnergy}/${session.maxEnergy}`);
    }
  };

  const handleResetExpedition = () => {
    if (
      window.confirm(
        'Rozpocząć nową wyprawę na planszy od Obozu? (Zdobyte stroje i gwiazdki bohaterów zostaną zachowane!)'
      )
    ) {
      playSfx('click');
      clearBoardSession();
      const fresh = createInitialBoardSession(team.map((p) => p.id));
      setSession(fresh);
      setWalkingTargetId(null);
      setWalkOverridePos(null);
      setPendingWebTarget(null);
    }
  };

  // Jeśli aktywny gracz właśnie gra w Kuchenny Rajd (wyścig z góry po stole kuchennym)
  if (activeRallyMode) {
    return (
      <MiniGameErrorBoundary
        locationName="Kuchenny Rajd"
        onExit={() => setActiveRallyMode(false)}
      >
        <React.Suspense
          fallback={
            <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-b from-sky-50 to-emerald-50">
              <div className="bg-white rounded-3xl px-8 py-6 shadow-xl border-2 border-sky-200 text-center space-y-2">
                <p className="text-4xl animate-bounce">🚗</p>
                <p className="font-black text-slate-800">
                  ⏳ Ładowanie Kuchennego Rajdu...
                </p>
              </div>
            </div>
          }
        >
          <Mission1Stage1
            team={[activePlayer]}
            physicsLevel={physicsLevel}
            onUpdateProfile={onUpdateProfile}
            onExitToMenu={() => setActiveRallyMode(false)}
            onCompleteSinglePlayer={({ masteryStars }) => {
              recordLocationCompletion(currentNode, masteryStars);
              setActiveRallyMode(false);
              showToast(`Ukończono Kuchenny Rajd! Możesz wracać tu wielokrotnie!`);
            }}
          />
        </React.Suspense>
      </MiniGameErrorBoundary>
    );
  }

  const currentProgress = session.nodeProgress[currentNodeId] || {
    stars: 0,
    visits: 0,
    keyCollected: false,
  };
  const castleLocked =
    currentNode.kind === 'castle' && keysCollectedCount < KEYS_REQUIRED_FOR_CASTLE;
  const isStopoverMiniGame = STOPOVER_GAME_IDS.has(currentNode.id);

  return (
    <div className="min-h-screen bg-gradient-to-b from-sky-100 via-emerald-50 to-amber-50 p-2.5 sm:p-4">
      <div className="max-w-5xl mx-auto space-y-3">
        {/* Górny pasek HUD */}
        <header className="bg-white/95 backdrop-blur-xs rounded-3xl p-3 sm:p-4 shadow-sm border border-emerald-100 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => {
                playSfx('click');
                onExitToMenu();
              }}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs sm:text-sm"
            >
              <ArrowLeft className="w-4 h-4" />
              Drużyna
            </button>

            <div className="flex items-center gap-2.5">
              <AvatarView avatar={activePlayer.avatar} size="sm" />
              <div>
                <p className="text-[11px] font-extrabold uppercase text-emerald-600">
                  Tura {session.turnNumber} •{' '}
                  {team.length > 1 ? `Gracz ${session.activeTurnIndex + 1}/${team.length}` : 'Solo'}
                </p>
                <p className="font-black text-slate-800 text-sm sm:text-base leading-tight">
                  {activePlayer.name}{' '}
                  <span className="text-xs font-bold text-amber-600">
                    (⭐ {activePlayer.stars})
                  </span>
                </p>
              </div>
            </div>
          </div>

          {/* Energia tury + Klucze do Zamku */}
          <div className="flex flex-wrap items-center gap-2">
            <div
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-2xl bg-amber-50 border border-amber-200"
              title="Energia na ruchy i zadania w tej turze"
            >
              <span className="text-xs font-extrabold text-amber-900">Energia:</span>
              <div className="flex items-center gap-0.5">
                {Array.from({ length: session.maxEnergy }).map((_, i) => (
                  <Zap
                    key={i}
                    className={`w-4 h-4 transition ${
                      i < session.energyLeft
                        ? 'fill-amber-400 text-amber-500 scale-105'
                        : 'text-slate-300'
                    }`}
                  />
                ))}
              </div>
              <span className="text-xs font-black text-amber-800 tabular-nums">
                {session.energyLeft}/{session.maxEnergy}
              </span>
            </div>

            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-2xl bg-sky-50 border border-sky-200 text-sky-900 text-xs font-black">
              <KeyRound className="w-4 h-4 text-amber-500" />
              Klucze: {keysCollectedCount}/{KEYS_REQUIRED_FOR_CASTLE}
            </div>
          </div>

          {/* Kontrolki widoku, słowniczka i dźwięku */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                playSfx('click');
                setDictionaryOpen(true);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 font-bold text-xs"
              title="Otwórz słowniczek słówek gracza"
            >
              <BookOpen className="w-3.5 h-3.5" />
              Słowniczek
            </button>
            <button
              type="button"
              onClick={() => {
                playSfx('click');
                setPerspective((p) => (p === 'popup' ? 'top' : 'popup'));
              }}
              className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-800 font-bold text-xs"
              title="Przełącz widok perspektywy"
            >
              <Eye className="w-3.5 h-3.5" />
              {perspective === 'popup' ? '3D Pop-up' : 'Z góry'}
            </button>
            <button
              type="button"
              onClick={() => {
                playSfx('click');
                setIsFullMapMode(false);
                centerOnCoords(
                  currentNode.x,
                  Math.max(95, currentNode.y - (isNarrowViewport ? 95 : 130)),
                  tiltAngle,
                  getDefaultZoomForWidth(viewportWidth)
                );
              }}
              className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700"
              title="Wyśrodkuj na moim pionku"
            >
              <Compass className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              className={`p-2 rounded-xl border transition ${
                muted
                  ? 'bg-slate-100 border-slate-200 text-slate-500'
                  : 'bg-amber-100 border-amber-300 text-amber-800'
              }`}
              title={muted ? 'Włącz dźwięk' : 'Wycisz dźwięk'}
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={handleResetExpedition}
              className="p-2 rounded-xl bg-slate-100 hover:bg-rose-100 text-slate-500 hover:text-rose-600"
              title="Nowa wyprawa od Obozu"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Główna duża scena planszy 2.5D Pop-up */}
        <div
          ref={viewportRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={endPointerInteraction}
          onPointerCancel={endPointerInteraction}
          onClickCapture={(e) => {
            if (suppressNextClickRef.current) {
              e.stopPropagation();
              e.preventDefault();
              suppressNextClickRef.current = false;
            }
          }}
          className={`touch-none relative h-[52vh] min-h-[340px] max-h-[540px] w-full overflow-hidden rounded-3xl border-2 border-emerald-200 shadow-lg select-none ${
            isDragging ? 'cursor-grabbing' : 'cursor-grab'
          }`}
          style={{
            touchAction: 'none',
            background:
              'linear-gradient(180deg, #bae6fd 0%, #e0f2fe 36%, #bbf7d0 74%, #86efac 100%)',
          }}
        >
          {/* Horyzont krainy */}
          <svg
            viewBox="0 0 800 160"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-x-0 top-0 w-full h-36"
          >
            <circle cx="690" cy="36" r="24" fill="#fde68a" opacity="0.95" />
            <path
              d="M0 140 Q120 55 240 115 T490 95 T730 82 L800 105 L800 160 L0 160 Z"
              fill="#93c5fd"
              opacity="0.35"
            />
            <path
              d="M0 150 Q170 72 340 130 T660 105 L800 128 L800 160 L0 160 Z"
              fill="#86efac"
              opacity="0.55"
            />
          </svg>

          {/* Podpowiedź przesuwania mapy */}
          <div className="pointer-events-none absolute bottom-2.5 left-2.5 z-30 flex flex-wrap items-center gap-2 max-w-[65%]">
            <span className="px-2.5 py-1 rounded-full bg-white/90 border border-emerald-200 text-[11px] sm:text-xs font-bold text-slate-700 shadow-xs truncate">
              👆 Przesuwaj palcem • Kliknij pole lub pasek poniżej
            </span>
          </div>

          {/* Pasek kontroli zoomu i pełnej mapy */}
          <div
            data-map-hud="true"
            className="absolute bottom-2.5 right-2.5 z-30 flex items-center gap-1 bg-white/92 border border-emerald-200 rounded-2xl p-1 shadow-md"
          >
            <button
              type="button"
              onClick={() => handleStepZoom(-0.16)}
              className="p-2 rounded-xl hover:bg-emerald-50 active:scale-95 text-slate-700"
              title="Oddal mapę"
              aria-label="Oddal mapę"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <span className="px-1 text-[11px] font-black text-slate-600 tabular-nums hidden sm:inline">
              {zoomDisplay}%
            </span>
            <button
              type="button"
              onClick={() => handleStepZoom(0.16)}
              className="p-2 rounded-xl hover:bg-emerald-50 active:scale-95 text-slate-700"
              title="Przybliż mapę"
              aria-label="Przybliż mapę"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleToggleFullMap}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-extrabold transition ${
                isFullMapMode
                  ? 'bg-emerald-600 text-white'
                  : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800'
              }`}
              title="Pokaż całą mapę krainy"
              aria-label="Cała mapa"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span>Cała mapa</span>
            </button>
          </div>

          {toastText && (
            <div className="pointer-events-none absolute top-3 right-3 z-30 px-3.5 py-2 rounded-2xl bg-slate-900/85 text-white text-xs font-bold shadow-lg max-w-[85%]">
              {toastText}
            </div>
          )}

          {/* Warstwa 3D (bez overflow-hidden żeby działało preserve-3d) */}
          <div className="board-stage-3d relative w-full h-full">
            <div
              ref={boardPlaneRef}
              className="board-plane-3d absolute left-0 top-0"
              style={{
                width: `${BOARD_WIDTH}px`,
                height: `${BOARD_HEIGHT}px`,
                transform: `translate3d(${cameraRef.current.x}px, ${cameraRef.current.y}px, 0) scale(${cameraRef.current.zoom}) rotateX(${tiltAngle}deg)`,
              }}
            >
              {/* Ilustrowana powierzchnia planszy */}
              <div
                className="pointer-events-none absolute inset-0 rounded-[40px] border-4 border-[#5b9b52]"
                style={{
                  background:
                    'radial-gradient(circle at 22% 20%, rgba(219,234,254,0.65), transparent 28%), radial-gradient(circle at 78% 18%, rgba(224,242,254,0.85), transparent 26%), linear-gradient(180deg, #b8e9b2 0%, #8cd47e 45%, #71be67 100%)',
                  boxShadow:
                    '0 18px 0 #4d8a45, 0 28px 38px rgba(15, 23, 42, 0.28)',
                }}
              />

              {/* SVG: Rzeka, strefy i ścieżki */}
              <svg
                viewBox={`0 0 ${BOARD_WIDTH} ${BOARD_HEIGHT}`}
                className="pointer-events-none absolute inset-0 w-full h-full rounded-[40px]"
              >
                {/* Ośnieżony szczyt wokół Zamku i Śnieżnego Wzgórza */}
                <ellipse
                  cx="680"
                  cy="155"
                  rx="310"
                  ry="110"
                  fill="#f0f9ff"
                  opacity="0.72"
                />
                {/* Pas startowy przy Lotnisku */}
                <g transform="translate(265, 165) rotate(-14)">
                  <rect
                    x="0"
                    y="0"
                    width="150"
                    height="32"
                    rx="10"
                    fill="#64748b"
                    opacity="0.55"
                  />
                  <line
                    x1="14"
                    y1="16"
                    x2="136"
                    y2="16"
                    stroke="#f8fafc"
                    strokeWidth="3"
                    strokeDasharray="12 10"
                  />
                </g>

                {/* Rzeka płynąca przez wschodnią część krainy */}
                <path
                  d="M 1140 80 C 960 220, 1120 340, 960 510 C 850 630, 1020 740, 880 860"
                  fill="none"
                  stroke="#38bdf8"
                  strokeWidth="44"
                  strokeLinecap="round"
                  opacity="0.75"
                />
                <path
                  d="M 1140 80 C 960 220, 1120 340, 960 510 C 850 630, 1020 740, 880 860"
                  fill="none"
                  stroke="#e0f2fe"
                  strokeWidth="8"
                  strokeDasharray="16 20"
                  strokeLinecap="round"
                  opacity="0.85"
                />

                {/* Ścieżki pomiędzy lokacjami */}
                {BOARD_EDGES.map(([aId, bId], idx) => {
                  const a = getBoardNode(aId);
                  const b = getBoardNode(bId);
                  if (!a || !b) return null;

                  const midX = (a.x + b.x) / 2;
                  const midY = (a.y + b.y) / 2;
                  const curve = idx % 2 === 0 ? 28 : -28;
                  const cx = midX + (Math.abs(a.x - b.x) < 120 ? curve : 0);
                  const cy = midY + (Math.abs(a.y - b.y) < 120 ? curve : -curve * 0.45);
                  const d = `M ${a.x} ${a.y} Q ${cx} ${cy} ${b.x} ${b.y}`;

                  const isActiveNeighborEdge =
                    session.energyLeft > 0 &&
                    ((aId === currentNodeId && neighborIds.includes(bId)) ||
                      (bId === currentNodeId && neighborIds.includes(aId)));

                  return (
                    <g key={`${aId}_${bId}`}>
                      <path
                        d={d}
                        fill="none"
                        stroke="#92400e"
                        strokeWidth="18"
                        strokeLinecap="round"
                        opacity="0.34"
                      />
                      <path
                        d={d}
                        fill="none"
                        stroke={isActiveNeighborEdge ? '#fef08a' : '#fde68a'}
                        strokeWidth={isActiveNeighborEdge ? '10' : '8'}
                        strokeDasharray="14 12"
                        strokeLinecap="round"
                        opacity={isActiveNeighborEdge ? 1 : 0.85}
                      />
                    </g>
                  );
                })}
              </svg>

              {/* Dekoracje 2.5D Pop-up (drzewka, góry, chmury — bez ciężkiego blur dla płynności mobile) */}
              {BOARD_DECORATIONS.map((dec, idx) => (
                <div
                  key={idx}
                  className="board-preserve-3d pointer-events-none absolute"
                  style={{ left: `${dec.x}px`, top: `${dec.y}px`, zIndex: Math.round(dec.y) }}
                >
                  <div className="absolute left-0 top-0 -translate-x-1/2 -translate-y-1/2 w-8 h-3 rounded-full bg-slate-900/20" />
                  <div
                    className="board-upright-3d absolute left-0 top-0 text-3xl leading-none"
                    style={{
                      transform: `translate(-50%, -100%) rotateX(-${tiltAngle}deg) scale(${dec.scale})`,
                    }}
                  >
                    {dec.emoji}
                  </div>
                </div>
              ))}

              {/* 10 węzłów lokacji */}
              {BOARD_NODES.map((node) => {
                const isCurrent = node.id === currentNodeId;
                const isNeighbor = neighborIds.includes(node.id);
                const canClickToMove =
                  isNeighbor && session.energyLeft > 0 && !walkingTargetId;
                const prog = session.nodeProgress[node.id] || {
                  stars: 0,
                  visits: 0,
                  keyCollected: false,
                };
                const isMajor = node.kind !== 'camp' && node.kind !== 'meadow';
                const nodeMushrooms = session.mushrooms.filter((m) => m.nodeId === node.id);

                return (
                  <div
                    key={node.id}
                    className="board-preserve-3d absolute"
                    style={{
                      left: `${node.x}px`,
                      top: `${node.y}px`,
                      zIndex: Math.round(node.y) + 10,
                    }}
                  >
                    {/* Podstawka na ziemi */}
                    <button
                      type="button"
                      onClick={() => {
                        if (isNeighbor) {
                          handleMoveToNeighbor(node);
                        } else if (isCurrent && node.kind !== 'camp') {
                          handleEnterCurrentLocation();
                        }
                      }}
                      className={`relative -translate-x-1/2 -translate-y-1/2 rounded-full transition ${
                        isMajor ? 'w-20 h-12' : 'w-16 h-10'
                      } ${
                        canClickToMove || (isCurrent && node.kind !== 'camp')
                          ? 'cursor-pointer'
                          : 'cursor-default'
                      }`}
                      style={{
                        background: isCurrent
                          ? '#fef08a'
                          : canClickToMove
                            ? '#fef9c3'
                            : '#f5e6c8',
                        border: isCurrent
                          ? '4px solid #ca8a04'
                          : canClickToMove
                            ? '3px solid #eab308'
                            : '3px solid #92400e',
                        boxShadow: '0 6px 10px rgba(15,23,42,0.25)',
                      }}
                      aria-label={node.namePl}
                    >
                      {canClickToMove && (
                        <span className="node-pulse-ring pointer-events-none absolute left-1/2 top-1/2 w-24 h-14 rounded-full border-3 border-yellow-300" />
                      )}
                    </button>

                    {/* Stojący pionowo znak lokacji */}
                    <div
                      className="board-upright-3d pointer-events-auto absolute left-0 top-0 flex flex-col items-center"
                      style={{
                        transform: `translate(-50%, -100%) rotateX(-${tiltAngle}deg)`,
                        paddingBottom: isCurrent ? '92px' : '16px',
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          if (isNeighbor) {
                            handleMoveToNeighbor(node);
                          } else if (isCurrent && node.kind !== 'camp') {
                            handleEnterCurrentLocation();
                          }
                        }}
                        className={`px-3 py-1 rounded-2xl border-2 shadow-md text-xs sm:text-sm font-black whitespace-nowrap flex items-center gap-1.5 transition ${
                          canClickToMove
                            ? 'bg-amber-50 text-slate-900 border-amber-400 ring-2 ring-yellow-300 hover:scale-105 cursor-pointer'
                            : isCurrent
                              ? 'bg-white text-emerald-900 border-emerald-500 ring-2 ring-emerald-300'
                              : 'bg-white/95 text-slate-800 border-slate-300'
                        }`}
                      >
                        <span className="text-base">
                          {node.kind === 'castle' && keysCollectedCount < KEYS_REQUIRED_FOR_CASTLE
                            ? '🔒'
                            : node.emoji}
                        </span>
                        <span>{node.shortLabel}</span>
                        {node.givesKey && (
                          <span title={prog.keyCollected ? 'Klucz zdobyty!' : 'Klucz do zdobycia'}>
                            {prog.keyCollected ? '🔑' : '🗝️'}
                          </span>
                        )}
                      </button>

                      {/* Status gwiazdek + wielokrotnych wejść */}
                      {(prog.visits > 0 || isMajor) && (
                        <div className="mt-1 px-2 py-0.5 rounded-full bg-slate-900/80 text-white text-[11px] font-extrabold whitespace-nowrap shadow">
                          {'⭐'.repeat(prog.stars)}
                          {'☆'.repeat(3 - prog.stars)}
                          {prog.visits > 0 ? ` ×${prog.visits}` : ''}
                        </div>
                      )}

                      {canClickToMove && (
                        <div className="mt-0.5 px-2 py-0.5 rounded-full bg-indigo-600 text-white text-[11px] font-extrabold whitespace-nowrap shadow">
                          🕸️ Idź (1⚡)
                        </div>
                      )}
                    </div>

                    {/* Grzybki-Wiadomości posadzone przy tym węźle */}
                    {nodeMushrooms.length > 0 && (
                      <div
                        className="board-upright-3d pointer-events-auto absolute left-11 top-2"
                        style={{
                          transform: `translate(-50%, -100%) rotateX(-${tiltAngle}deg)`,
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            const m = nodeMushrooms[0];
                            if (
                              isCurrent &&
                              (team.length === 1 || m.authorId !== activePlayer.id)
                            ) {
                              playSfx('click');
                              setOpeningMushroom(m);
                            } else {
                              showToast(
                                `🍄 Grzybek od ${m.authorName}! Podejdź tutaj w swojej turze, żeby go otworzyć.`
                              );
                            }
                          }}
                          className="flex flex-col items-center group cursor-pointer"
                          title={`Grzybek od ${nodeMushrooms[0].authorName}`}
                        >
                          <span className="text-2xl drop-shadow animate-bounce">🍄</span>
                          <span className="px-1.5 py-0 rounded-full bg-rose-600 text-white text-[10px] font-black shadow">
                            {nodeMushrooms.length > 1
                              ? `×${nodeMushrooms.length}`
                              : nodeMushrooms[0].authorName}
                          </span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Pionki wszystkich graczy z AvatarView */}
              {team.map((player) => {
                const posNodeId = session.playerPositions[player.id] || 'camp';
                const posNode = getBoardNode(posNodeId) || BOARD_NODES[0];
                const isActive = player.id === activePlayer.id;

                const sameSpotPlayers = team.filter(
                  (p) => (session.playerPositions[p.id] || 'camp') === posNodeId
                );
                const spotIdx = sameSpotPlayers.findIndex((p) => p.id === player.id);
                const spreadOffset =
                  sameSpotPlayers.length > 1
                    ? (spotIdx - (sameSpotPlayers.length - 1) / 2) * 34
                    : 0;

                const targetX =
                  isActive && walkOverridePos
                    ? walkOverridePos.x
                    : posNode.x + spreadOffset;
                const targetY =
                  isActive && walkOverridePos
                    ? walkOverridePos.y
                    : posNode.y + (isActive ? 6 : -4);

                return (
                  <div
                    key={player.id}
                    className="board-preserve-3d pointer-events-none absolute"
                    style={{
                      left: `${targetX}px`,
                      top: `${targetY}px`,
                      zIndex: Math.round(targetY) + (isActive ? 40 : 25),
                      transition:
                        'left 550ms cubic-bezier(0.22, 1, 0.36, 1), top 550ms cubic-bezier(0.22, 1, 0.36, 1)',
                    }}
                  >
                    {/* Cień pod pionkiem */}
                    <div className="absolute left-0 top-0 -translate-x-1/2 -translate-y-1/2 w-12 h-4 rounded-full bg-slate-900/30" />

                    {/* Stojący pionowo awatar */}
                    <div
                      className="board-upright-3d absolute left-0 top-0 flex flex-col items-center"
                      style={{
                        transform: `translate(-50%, -100%) rotateX(-${tiltAngle}deg)`,
                      }}
                    >
                      <span
                        className={`mb-0.5 px-2 py-0.5 rounded-full text-[11px] font-black shadow whitespace-nowrap ${
                          isActive
                            ? 'bg-amber-400 text-amber-950 border border-white'
                            : 'bg-white/90 text-slate-700 border border-slate-200'
                        }`}
                      >
                        {isActive ? `▼ ${player.name}` : player.name}
                      </span>
                      <div
                        className={`rounded-full p-0.5 shadow-lg ${
                          isActive
                            ? 'ring-3 ring-amber-400 bg-white'
                            : 'ring-2 ring-white/90 bg-white/90 opacity-90'
                        }`}
                      >
                        <AvatarView avatar={player.avatar} size="sm" />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Pasek szybkiego wyboru sąsiednich pól (wygodny na telefon bez przesuwania mapy) */}
        <section className="bg-white/95 rounded-2xl px-3.5 py-2.5 shadow-xs border border-emerald-100 flex items-center gap-2 overflow-x-auto">
          <span className="inline-flex items-center gap-1 text-xs font-black text-emerald-800 shrink-0">
            <Navigation className="w-3.5 h-3.5 text-emerald-600" />
            Idź obok:
          </span>
          <div className="flex items-center gap-2">
            {neighborNodes.map((n) => {
              const prog = session.nodeProgress[n.id];
              const hasMush = session.mushrooms.some(
                (m) => m.nodeId === n.id && (team.length === 1 || m.authorId !== activePlayer.id)
              );
              return (
                <button
                  key={n.id}
                  type="button"
                  disabled={session.energyLeft <= 0 || Boolean(walkingTargetId)}
                  onClick={() => handleMoveToNeighbor(n)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border-2 text-xs font-extrabold whitespace-nowrap transition shrink-0 ${
                    session.energyLeft > 0
                      ? 'bg-amber-50 hover:bg-amber-100 border-amber-300 text-slate-800 active:scale-95'
                      : 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  <span>{n.emoji}</span>
                  <span>{n.shortLabel}</span>
                  {n.givesKey && !prog?.keyCollected && <span>🗝️</span>}
                  {hasMush && <span>🍄</span>}
                  <span className="text-[11px] font-black text-indigo-700">(1⚡)</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Dolny panel akcji aktualnej tury */}
        <section className="bg-white rounded-3xl p-4 sm:p-5 shadow-sm border border-emerald-100 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
          <div className="space-y-1 min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-2xl">{currentNode.emoji}</span>
              <h2 className="text-lg sm:text-xl font-black text-slate-800">
                {currentNode.namePl}
              </h2>
              {currentNode.kind !== 'camp' && (
                <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 text-xs font-extrabold">
                  {'⭐'.repeat(currentProgress.stars)}
                  {'☆'.repeat(3 - currentProgress.stars)} • Wejścia: {currentProgress.visits}
                </span>
              )}
            </div>
            <p className="text-xs sm:text-sm text-slate-600 font-medium">
              {currentNode.subtitlePl}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {/* Przycisk otwarcia Grzybka-Wiadomości jeśli leży tutaj */}
            {collectibleMushroomHere && (
              <button
                type="button"
                onClick={() => {
                  playSfx('star');
                  setOpeningMushroom(collectibleMushroomHere);
                }}
                className="inline-flex items-center gap-2 px-4 py-3 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white font-black text-sm shadow-md animate-pulse"
              >
                🍄 Otwórz Grzybek od {collectibleMushroomHere.authorName}!
              </button>
            )}

            {/* Przycisk wejścia do lokacji / mini-gry */}
            {currentNode.kind !== 'camp' && (
              <button
                type="button"
                onClick={handleEnterCurrentLocation}
                disabled={session.energyLeft <= 0 && !castleLocked}
                className={`inline-flex items-center gap-2 px-5 py-3 rounded-2xl font-black text-sm shadow-md transition ${
                  castleLocked
                    ? 'bg-slate-200 text-slate-600'
                    : session.energyLeft > 0
                      ? 'bg-emerald-600 hover:bg-emerald-700 text-white active:scale-95'
                      : 'bg-slate-200 text-slate-600 cursor-not-allowed border border-slate-300'
                }`}
              >
                {castleLocked ? (
                  <>
                    <Lock className="w-4 h-4" />
                    Zamek ({keysCollectedCount}/{KEYS_REQUIRED_FOR_CASTLE} 🔑)
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 fill-current" />
                    {currentProgress.visits > 0
                      ? 'Zagraj ponownie (1⚡)'
                      : currentNode.id === 'car_rally'
                        ? '🚗 Jedź na Kuchenny Rajd (1⚡)'
                        : currentNode.id === 'airport'
                          ? '✈️ Startuj samolotem (1⚡)'
                          : currentNode.id === 'bridge'
                            ? '🌉 Zbuduj most (1⚡)'
                            : currentNode.id === 'snowballs'
                              ? '❄️ Bitwa na śnieżki (1⚡)'
                              : currentNode.id === 'castle'
                                ? '🏰 Wejdź do Labiryntu (1⚡)'
                                : isStopoverMiniGame
                                  ? 'Zagraj w mini-grę (1⚡)'
                                  : 'Wejdź do zadania (1⚡)'}
                  </>
                )}
              </button>
            )}

            {/* Sadzenie Grzybka-Wiadomości */}
            <button
              type="button"
              disabled={session.plantedMushroomThisTurn}
              onClick={() => {
                playSfx('click');
                setPlantModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-3 rounded-2xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-800 font-extrabold text-sm disabled:opacity-45"
              title="Zostaw grzybek z wiadomością dla przyjaciela (0 energii)"
            >
              🍄 {session.plantedMushroomThisTurn ? 'Grzybek posadzony' : 'Zostaw Grzybek'}
            </button>

            {/* Zakończenie tury / Podanie telefonu */}
            <button
              type="button"
              onClick={handleEndTurn}
              className={`inline-flex items-center gap-2 px-5 py-3 rounded-2xl font-black text-sm shadow transition ${
                session.energyLeft === 0
                  ? 'bg-amber-400 hover:bg-amber-500 text-amber-950 ring-4 ring-amber-200 animate-pulse'
                  : 'bg-sky-600 hover:bg-sky-700 text-white'
              }`}
            >
              {team.length > 1 ? (
                <>
                  Podaj telefon → {team[(session.activeTurnIndex + 1) % team.length].name}
                  <ArrowRight className="w-4 h-4" />
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Odnów Energię (⚡)
                </>
              )}
            </button>
          </div>
        </section>
      </div>

      {/* Modal 5-pytaniowej Angielskiej Pajęczyny po drodze */}
      {pendingWebTarget && (
        <SpiderWebModal
          player={activePlayer}
          teammates={team.filter((p) => p.id !== activePlayer.id)}
          destinationName={pendingWebTarget.namePl}
          onUpdateProfile={onUpdateProfile}
          onEscaped={handleEscapedWeb}
          onRetreat={handleRetreatFromWeb}
        />
      )}

      {/* Modal sadzenia Grzybka-Wiadomości */}
      {plantModalOpen && (
        <PlantMushroomModal
          author={activePlayer}
          nodeName={currentNode.namePl}
          onClose={() => setPlantModalOpen(false)}
          onPlant={(msg) => {
            const created: MushroomMessage = {
              id: `mush_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
              nodeId: currentNodeId,
              createdAt: Date.now(),
              ...msg,
            };
            setSession((prev) => ({
              ...prev,
              plantedMushroomThisTurn: true,
              mushrooms: [...prev.mushrooms, created],
            }));
            setPlantModalOpen(false);
            showToast(`🍄 Posadzono Grzybek-Niespodziankę na polu ${currentNode.shortLabel}!`);
          }}
        />
      )}

      {/* Modal otwierania Grzybka (znika po przeczytaniu) */}
      {openingMushroom && (
        <OpenMushroomModal
          mushroom={openingMushroom}
          finderName={activePlayer.name}
          onCollect={() => {
            onUpdateProfile({
              ...activePlayer,
              stars: activePlayer.stars + 1,
            });
            setSession((prev) => ({
              ...prev,
              mushrooms: prev.mushrooms.filter((m) => m.id !== openingMushroom.id),
            }));
            setOpeningMushroom(null);
            showToast('✨ Grzybek odczytany (+1 ⭐) i zniknął z mapy!');
          }}
        />
      )}

      {/* 4 Interaktywne Mini-gry przystankowe (Etap C) + Wyzwania dużych lokacji */}
      {activeChallengeNode && STOPOVER_GAME_IDS.has(activeChallengeNode.id) && (
        <MiniGameErrorBoundary
          key={activeChallengeNode.id}
          locationName={activeChallengeNode.namePl}
          onExit={() => setActiveChallengeNode(null)}
        >
          {activeChallengeNode.id === 'river_bend' && (
            <RiverFishingGame
              node={activeChallengeNode}
              player={activePlayer}
              physicsLevel={physicsLevel}
              previousVisits={session.nodeProgress[activeChallengeNode.id]?.visits || 0}
              onUpdateProfile={onUpdateProfile}
              onCancel={() => setActiveChallengeNode(null)}
              onComplete={({ masteryStars }) => {
                recordLocationCompletion(activeChallengeNode, masteryStars);
                const doneName = activeChallengeNode.namePl;
                setActiveChallengeNode(null);
                showToast(`Ukończono: ${doneName}! Możesz tu zagrać ponownie.`);
              }}
            />
          )}

          {activeChallengeNode.id === 'owl_crossroad' && (
            <OwlFlashlightGame
              node={activeChallengeNode}
              player={activePlayer}
              physicsLevel={physicsLevel}
              previousVisits={session.nodeProgress[activeChallengeNode.id]?.visits || 0}
              onUpdateProfile={onUpdateProfile}
              onCancel={() => setActiveChallengeNode(null)}
              onComplete={({ masteryStars }) => {
                recordLocationCompletion(activeChallengeNode, masteryStars);
                const doneName = activeChallengeNode.namePl;
                setActiveChallengeNode(null);
                showToast(`Ukończono: ${doneName}! Możesz tu zagrać ponownie.`);
              }}
            />
          )}

          {activeChallengeNode.id === 'pine_trail' && (
            <PineBasketGame
              node={activeChallengeNode}
              player={activePlayer}
              physicsLevel={physicsLevel}
              previousVisits={session.nodeProgress[activeChallengeNode.id]?.visits || 0}
              onUpdateProfile={onUpdateProfile}
              onCancel={() => setActiveChallengeNode(null)}
              onComplete={({ masteryStars }) => {
                recordLocationCompletion(activeChallengeNode, masteryStars);
                const doneName = activeChallengeNode.namePl;
                setActiveChallengeNode(null);
                showToast(`Ukończono: ${doneName}! Możesz tu zagrać ponownie.`);
              }}
            />
          )}

          {activeChallengeNode.id === 'sunny_meadow' && (
            <MeadowButterfliesGame
              node={activeChallengeNode}
              player={activePlayer}
              physicsLevel={physicsLevel}
              previousVisits={session.nodeProgress[activeChallengeNode.id]?.visits || 0}
              onUpdateProfile={onUpdateProfile}
              onCancel={() => setActiveChallengeNode(null)}
              onComplete={({ masteryStars }) => {
                recordLocationCompletion(activeChallengeNode, masteryStars);
                const doneName = activeChallengeNode.namePl;
                setActiveChallengeNode(null);
                showToast(`Ukończono: ${doneName}! Możesz tu zagrać ponownie.`);
              }}
            />
          )}
        </MiniGameErrorBoundary>
      )}

      {/* Mini-gry dużych lokacji i finału Zamku ładowane leniwie */}
      {activeChallengeNode && LAZY_MINIGAME_IDS.has(activeChallengeNode.id) && (
        <MiniGameErrorBoundary
          key={activeChallengeNode.id}
          locationName={activeChallengeNode.namePl}
          onExit={() => setActiveChallengeNode(null)}
        >
          <Suspense
            fallback={
              <div className="fixed inset-0 z-50 bg-sky-950/75 backdrop-blur-xs flex items-center justify-center p-4">
                <div className="bg-white rounded-3xl px-8 py-6 shadow-2xl border-2 border-sky-200 text-center space-y-2">
                  <p className="text-3xl animate-bounce">{activeChallengeNode.emoji}</p>
                  <p className="font-black text-slate-800 text-base sm:text-lg">
                    ⏳ Ładowanie mini-gry: {activeChallengeNode.namePl}...
                  </p>
                </div>
              </div>
            }
          >
            {activeChallengeNode.id === 'airport' && (
              <AirportFlightGame
                node={activeChallengeNode}
                player={activePlayer}
                physicsLevel={physicsLevel}
                previousVisits={session.nodeProgress[activeChallengeNode.id]?.visits || 0}
                onUpdateProfile={onUpdateProfile}
                onCancel={() => setActiveChallengeNode(null)}
                onComplete={({ masteryStars }) => {
                  recordLocationCompletion(activeChallengeNode, masteryStars);
                  const doneName = activeChallengeNode.namePl;
                  setActiveChallengeNode(null);
                  showToast(`Ukończono: ${doneName}! Możesz tu wrócić w kolejnych turach.`);
                }}
              />
            )}

            {activeChallengeNode.id === 'bridge' && (
              <BridgeBuilderGame
                node={activeChallengeNode}
                player={activePlayer}
                physicsLevel={physicsLevel}
                previousVisits={session.nodeProgress[activeChallengeNode.id]?.visits || 0}
                onUpdateProfile={onUpdateProfile}
                onCancel={() => setActiveChallengeNode(null)}
                onComplete={({ masteryStars }) => {
                  recordLocationCompletion(activeChallengeNode, masteryStars);
                  const doneName = activeChallengeNode.namePl;
                  setActiveChallengeNode(null);
                  showToast(`Ukończono: ${doneName}! Możesz tu wrócić w kolejnych turach.`);
                }}
              />
            )}

            {activeChallengeNode.id === 'snowballs' && (
              <SnowballBattleGame
                node={activeChallengeNode}
                player={activePlayer}
                physicsLevel={physicsLevel}
                previousVisits={session.nodeProgress[activeChallengeNode.id]?.visits || 0}
                onUpdateProfile={onUpdateProfile}
                onCancel={() => setActiveChallengeNode(null)}
                onComplete={({ masteryStars }) => {
                  recordLocationCompletion(activeChallengeNode, masteryStars);
                  const doneName = activeChallengeNode.namePl;
                  setActiveChallengeNode(null);
                  showToast(`Ukończono: ${doneName}! Możesz tu wrócić w kolejnych turach.`);
                }}
              />
            )}

            {activeChallengeNode.id === 'castle' && (
              <CastleMazeGame
                node={activeChallengeNode}
                player={activePlayer}
                physicsLevel={physicsLevel}
                previousVisits={session.nodeProgress[activeChallengeNode.id]?.visits || 0}
                onUpdateProfile={onUpdateProfile}
                onCancel={() => setActiveChallengeNode(null)}
                onComplete={({ masteryStars }) => {
                  recordLocationCompletion(activeChallengeNode, masteryStars);
                  setActiveChallengeNode(null);
                  showToast('👑 Zamek Skarbów zdobyty! Możesz znów przejść nowy labirynt!');
                }}
              />
            )}
          </Suspense>
        </MiniGameErrorBoundary>
      )}

      {activeChallengeNode &&
        !STOPOVER_GAME_IDS.has(activeChallengeNode.id) &&
        !LAZY_MINIGAME_IDS.has(activeChallengeNode.id) && (
          <LocationChallengeModal
            node={activeChallengeNode}
            player={activePlayer}
            previousVisits={session.nodeProgress[activeChallengeNode.id]?.visits || 0}
            onUpdateProfile={onUpdateProfile}
            onCancel={() => setActiveChallengeNode(null)}
            onComplete={({ masteryStars }) => {
              recordLocationCompletion(activeChallengeNode, masteryStars);
              const doneName = activeChallengeNode.namePl;
              setActiveChallengeNode(null);
              showToast(`Ukończono: ${doneName}! Możesz tu wejść ponownie.`);
            }}
          />
        )}

      {/* Słowniczek aktywnego gracza */}
      {dictionaryOpen && (
        <WordDictionaryModal
          profile={activePlayer}
          onClose={() => setDictionaryOpen(false)}
        />
      )}

      {/* Ekran przekazania telefonu kolejnemu graczowi */}
      {handoffPlayer && (
        <div className="fixed inset-0 z-50 bg-emerald-950/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-md p-6 sm:p-8 shadow-2xl border-4 border-amber-300 text-center space-y-5">
            <p className="text-xs font-extrabold uppercase tracking-wider text-emerald-600">
              Zmiana tury • Podaj telefon!
            </p>
            <div className="flex justify-center">
              <AvatarView avatar={handoffPlayer.avatar} size="lg" />
            </div>
            <div>
              <h2 className="text-2xl sm:text-3xl font-black text-slate-800">
                Teraz kolej: {handoffPlayer.name}!
              </h2>
              <p className="text-sm font-bold text-amber-700 mt-1">
                Energia odnowiona: ⚡⚡⚡ ({session.maxEnergy}/{session.maxEnergy})
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                playSfx('win');
                setHandoffPlayer(null);
              }}
              className="w-full px-6 py-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-lg shadow-lg"
            >
              Zaczynam moją turę!
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
