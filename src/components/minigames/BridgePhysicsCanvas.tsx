import React, { useEffect, useRef, useState } from 'react';
import Phaser from 'phaser';
import { Eraser, Lightbulb, Play, RotateCcw, Wrench } from 'lucide-react';
import { AvatarConfig, PhysicsLevel } from '../../types/game';
import { playSfx } from '../../utils/audio';

export type BridgeTool = 'road' | 'strut' | 'erase';

export interface BridgeNodeDef {
  id: string;
  x: number;
  y: number;
  anchor?: boolean;
  level1Anchor?: boolean;
  isRoadLevel?: boolean;
}

export interface BridgeBeamDef {
  id: string;
  a: string;
  b: string;
  kind: 'road' | 'strut';
}

interface BridgePhysicsCanvasProps {
  playerAvatar: AvatarConfig;
  physicsLevel: PhysicsLevel;
  roadBudget: number;
  strutBudget: number;
  onCrossSuccess: (stats: { attempts: number; beamsUsed: number; starsCollected?: number }) => void;
  onAttemptFailed: (reason: string) => void;
}

const CANVAS_W = 860;
const CANVAS_H = 440;
const MAX_BEAM_LEN = 148;

const CAT_GROUND = 0x0001;
const CAT_ROAD = 0x0002;
const CAT_CAR = 0x0004;
const CAT_STRUT = 0x0008;

export const BRIDGE_NODES: BridgeNodeDef[] = [
  // Poziom jezdni (y = 290)
  { id: 'R0', x: 220, y: 290, anchor: true, isRoadLevel: true },
  { id: 'R1', x: 325, y: 290, isRoadLevel: true },
  { id: 'R2', x: 430, y: 290, level1Anchor: true, isRoadLevel: true },
  { id: 'R3', x: 535, y: 290, isRoadLevel: true },
  { id: 'R4', x: 640, y: 290, anchor: true, isRoadLevel: true },

  // Górny pas kratownicy (y = 205)
  { id: 'U0', x: 272, y: 205 },
  { id: 'U1', x: 377, y: 205 },
  { id: 'U2', x: 482, y: 205 },
  { id: 'U3', x: 587, y: 205 },

  // Dolne kotwy na klifach (y = 350)
  { id: 'L_LOW', x: 220, y: 350, anchor: true },
  { id: 'R_LOW', x: 640, y: 350, anchor: true },
];

const HINT_TEMPLATE: { a: string; b: string; kind: 'road' | 'strut' }[] = [
  { a: 'R0', b: 'R1', kind: 'road' },
  { a: 'R1', b: 'R2', kind: 'road' },
  { a: 'R2', b: 'R3', kind: 'road' },
  { a: 'R3', b: 'R4', kind: 'road' },
  { a: 'R0', b: 'U0', kind: 'strut' },
  { a: 'U0', b: 'R1', kind: 'strut' },
  { a: 'R1', b: 'U1', kind: 'strut' },
  { a: 'U1', b: 'R2', kind: 'strut' },
  { a: 'R2', b: 'U2', kind: 'strut' },
  { a: 'U2', b: 'R3', kind: 'strut' },
  { a: 'R3', b: 'U3', kind: 'strut' },
  { a: 'U3', b: 'R4', kind: 'strut' },
  { a: 'U0', b: 'U1', kind: 'strut' },
  { a: 'U1', b: 'U2', kind: 'strut' },
  { a: 'U2', b: 'U3', kind: 'strut' },
];

function getNodeById(id: string): BridgeNodeDef | undefined {
  return BRIDGE_NODES.find((n) => n.id === id);
}

function isNodeAnchor(node: BridgeNodeDef, physicsLevel: PhysicsLevel): boolean {
  return Boolean(node.anchor || (physicsLevel === 1 && node.level1Anchor));
}

function distPointToSegment(
  px: number,
  py: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number
): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

function samePair(b: BridgeBeamDef, aId: string, bId: string): boolean {
  return (b.a === aId && b.b === bId) || (b.a === bId && b.b === aId);
}

export const BridgePhysicsCanvas: React.FC<BridgePhysicsCanvasProps> = ({
  playerAvatar,
  physicsLevel,
  roadBudget,
  strutBudget,
  onCrossSuccess,
  onAttemptFailed,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [tool, setTool] = useState<BridgeTool>('road');
  const [beams, setBeams] = useState<BridgeBeamDef[]>([]);
  const [showHint, setShowHint] = useState(false);
  const [mode, setMode] = useState<'build' | 'test'>('build');
  const [attempts, setAttempts] = useState(0);
  const [testBanner, setTestBanner] = useState<string | null>(null);
  const [testFailedMsg, setTestFailedMsg] = useState<string | null>(null);

  const toolRef = useRef<BridgeTool>(tool);
  toolRef.current = tool;
  const beamsRef = useRef<BridgeBeamDef[]>(beams);
  beamsRef.current = beams;
  const showHintRef = useRef(showHint);
  showHintRef.current = showHint;
  const modeRef = useRef<'build' | 'test'>(mode);
  modeRef.current = mode;
  const budgetsRef = useRef({ roadBudget, strutBudget });
  budgetsRef.current = { roadBudget, strutBudget };
  const attemptsRef = useRef(attempts);
  attemptsRef.current = attempts;

  const callbacksRef = useRef({ onCrossSuccess, onAttemptFailed });
  callbacksRef.current = { onCrossSuccess, onAttemptFailed };

  const startTestFnRef = useRef<(() => void) | null>(null);
  const resetBuildViewFnRef = useRef<(() => void) | null>(null);

  const usedRoads = beams.filter((b) => b.kind === 'road').length;
  const usedStruts = beams.filter((b) => b.kind === 'strut').length;
  const roadsLeft = Math.max(0, roadBudget - usedRoads);
  const strutsLeft = Math.max(0, strutBudget - usedStruts);

  useEffect(() => {
    if (!containerRef.current) return;

    const isIllustratedDriver =
      playerAvatar.characterPreset === 'lili' ||
      playerAvatar.characterPreset === 'laura' ||
      playerAvatar.characterPreset === 'koniczynka' ||
      playerAvatar.characterPreset === 'kotek';

    interface SimConstraintItem {
      beam: BridgeBeamDef;
      constraint: MatterJS.ConstraintType;
      nodeA: MatterJS.BodyType;
      nodeB: MatterJS.BodyType;
      restLen: number;
      overstrainMs: number;
      broken: boolean;
      plankBody?: MatterJS.BodyType;
      plankExtraConstraints?: MatterJS.ConstraintType[];
    }

    class BridgeScene extends Phaser.Scene {
      bgGfx!: Phaser.GameObjects.Graphics;
      bridgeGfx!: Phaser.GameObjects.Graphics;
      uiGfx!: Phaser.GameObjects.Graphics;
      carGfx!: Phaser.GameObjects.Graphics;
      driverHead?: Phaser.GameObjects.Image;

      selectedNodeId: string | null = null;
      dragHoverPos: { x: number; y: number } | null = null;

      simBodies: MatterJS.BodyType[] = [];
      simConstraints: MatterJS.ConstraintType[] = [];
      simBeams: SimConstraintItem[] = [];
      simPins: { body: MatterJS.BodyType; anchored: boolean }[] = [];

      chassis?: Phaser.Physics.Matter.Image;
      wheelBack?: Phaser.Physics.Matter.Image;
      wheelFront?: Phaser.Physics.Matter.Image;
      testFrames = 0;
      stuckFrames = 0;
      bridgeStars: { x: number; y: number; collected: boolean }[] = [
        { x: 325, y: 248, collected: false },
        { x: 430, y: 242, collected: false },
        { x: 535, y: 248, collected: false },
      ];
      testFinished = false;
      waterPhase = 0;

      constructor() {
        super('BridgeScene');
      }

      preload() {
        if (isIllustratedDriver) {
          const headFile =
            playerAvatar.characterPreset === 'laura'
              ? 'laura_head.png'
              : playerAvatar.characterPreset === 'koniczynka'
                ? 'koniczynka_head.png'
                : playerAvatar.characterPreset === 'kotek'
                  ? 'kotek_head.png'
                  : 'lili_head.png';
          this.load.image('bridge_driver', `${import.meta.env.BASE_URL}avatars/${headFile}`);
        }
      }

      create() {
        this.bgGfx = this.add.graphics().setDepth(1);
        this.bridgeGfx = this.add.graphics().setDepth(4);
        this.carGfx = this.add.graphics().setDepth(8);
        this.uiGfx = this.add.graphics().setDepth(10);

        // Statyczne klify po lewej i prawej (zaokrąglone krawędzie dla gładkiego wjazdu na most)
        this.matter.add.rectangle(110, 365, 220, 150, {
          isStatic: true,
          chamfer: { radius: 8 },
          friction: 0.9,
          restitution: 0.02,
          collisionFilter: { category: CAT_GROUND, mask: CAT_CAR },
          label: 'left_cliff',
        });

        this.matter.add.rectangle(750, 365, 220, 150, {
          isStatic: true,
          chamfer: { radius: 8 },
          friction: 0.9,
          restitution: 0.02,
          collisionFilter: { category: CAT_GROUND, mask: CAT_CAR },
          label: 'right_cliff',
        });

        // Flaga mety
        this.add
          .text(715, 232, '🏁 META', {
            fontSize: '16px',
            fontStyle: 'bold',
            color: '#065f46',
            backgroundColor: '#d1fae5',
            padding: { x: 8, y: 4 },
          })
          .setOrigin(0.5)
          .setDepth(5);

        // Obsługa dotyku i myszy w trybie budowania
        this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
          if (modeRef.current !== 'build') return;
          const px = pointer.x;
          const py = pointer.y;

          if (toolRef.current === 'erase') {
            this.tryEraseBeamAt(px, py);
            return;
          }

          const hitNode = this.findNearestNode(px, py, 44);
          if (!hitNode) {
            this.selectedNodeId = null;
            return;
          }

          if (!this.selectedNodeId) {
            this.selectedNodeId = hitNode.id;
            this.dragHoverPos = { x: px, y: py };
            playSfx('click');
          } else if (this.selectedNodeId === hitNode.id) {
            this.selectedNodeId = null;
            this.dragHoverPos = null;
          } else {
            this.tryAddBeam(this.selectedNodeId, hitNode.id, toolRef.current);
            this.selectedNodeId = null;
            this.dragHoverPos = null;
          }
        });

        this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
          if (modeRef.current !== 'build' || !this.selectedNodeId) return;
          this.dragHoverPos = { x: pointer.x, y: pointer.y };
        });

        this.input.on('pointerup', (pointer: Phaser.Input.Pointer) => {
          if (modeRef.current !== 'build' || !this.selectedNodeId) return;
          const hitNode = this.findNearestNode(pointer.x, pointer.y, 44);
          if (hitNode && hitNode.id !== this.selectedNodeId && toolRef.current !== 'erase') {
            this.tryAddBeam(this.selectedNodeId, hitNode.id, toolRef.current);
            this.selectedNodeId = null;
            this.dragHoverPos = null;
          }
        });

        startTestFnRef.current = () => this.startPhysicsTest();
        resetBuildViewFnRef.current = () => this.clearSimulation();
      }

      findNearestNode(x: number, y: number, maxDist: number): BridgeNodeDef | null {
        let best: BridgeNodeDef | null = null;
        let bestD = maxDist;
        for (const n of BRIDGE_NODES) {
          const d = Math.hypot(n.x - x, n.y - y);
          if (d < bestD) {
            bestD = d;
            best = n;
          }
        }
        return best;
      }

      tryAddBeam(aId: string, bId: string, kind: 'road' | 'strut') {
        const na = getNodeById(aId);
        const nb = getNodeById(bId);
        if (!na || !nb) return;

        const len = Math.hypot(nb.x - na.x, nb.y - na.y);
        if (len > MAX_BEAM_LEN) {
          playSfx('wrong');
          setTestBanner('Te punkty są za daleko od siebie — wybierz bliższy punkt!');
          return;
        }

        const current = beamsRef.current;
        if (current.some((b) => samePair(b, aId, bId))) {
          playSfx('click');
          return;
        }

        const countOfKind = current.filter((b) => b.kind === kind).length;
        const limit =
          kind === 'road' ? budgetsRef.current.roadBudget : budgetsRef.current.strutBudget;
        if (countOfKind >= limit) {
          playSfx('wrong');
          setTestBanner(
            kind === 'road'
              ? 'Brak desek drogi — usuń niepotrzebną deskę albo użyj wsporników!'
              : 'Brak wsporników w magazynie!'
          );
          return;
        }

        playSfx('wood');
        setTestBanner(null);
        setBeams((prev) => [
          ...prev,
          { id: `${aId}_${bId}_${Date.now()}`, a: aId, b: bId, kind },
        ]);
      }

      tryEraseBeamAt(x: number, y: number) {
        const current = beamsRef.current;
        let target: BridgeBeamDef | null = null;
        let bestD = 28;

        for (const b of current) {
          const na = getNodeById(b.a);
          const nb = getNodeById(b.b);
          if (!na || !nb) continue;
          const d = distPointToSegment(x, y, na.x, na.y, nb.x, nb.y);
          if (d < bestD) {
            bestD = d;
            target = b;
          }
        }

        if (target) {
          playSfx('click');
          setBeams((prev) => prev.filter((item) => item.id !== target?.id));
        }
      }

      clearSimulation() {
        for (const c of this.simConstraints) {
          this.matter.world.removeConstraint(c);
        }
        this.simConstraints = [];

        for (const b of this.simBodies) {
          this.matter.world.remove(b);
        }
        this.simBodies = [];

        if (this.chassis) {
          this.chassis.destroy();
          this.chassis = undefined;
        }
        if (this.wheelBack) {
          this.wheelBack.destroy();
          this.wheelBack = undefined;
        }
        if (this.wheelFront) {
          this.wheelFront.destroy();
          this.wheelFront = undefined;
        }
        if (this.driverHead) {
          this.driverHead.destroy();
          this.driverHead = undefined;
        }

        this.simBeams = [];
        this.simPins = [];
        this.carGfx.clear();
        this.testFinished = false;
        this.testFrames = 0;
        this.stuckFrames = 0;
      }

      startPhysicsTest() {
        this.clearSimulation();
        this.selectedNodeId = null;
        this.dragHoverPos = null;
        this.testFrames = 0;
        this.stuckFrames = 0;
        this.bridgeStars.forEach((s) => {
          s.collected = false;
        });
        this.testFinished = false;

        // 1. Tworzenie fizycznych pinów dla węzłów mostu
        const nodeBodyMap = new Map<string, MatterJS.BodyType>();
        for (const n of BRIDGE_NODES) {
          const anchored = isNodeAnchor(n, physicsLevel);
          const body = this.matter.add.circle(n.x, n.y, 8, {
            isStatic: anchored,
            density: 0.0012,
            frictionAir: 0.045,
            restitution: 0,
            collisionFilter: { category: CAT_STRUT, mask: 0 },
            label: `node_${n.id}`,
          });
          nodeBodyMap.set(n.id, body);
          this.simBodies.push(body);
          this.simPins.push({ body, anchored });
        }

        // 2. Tworzenie więzów belek oraz desek jezdnych
        for (const beam of beamsRef.current) {
          const na = getNodeById(beam.a);
          const nb = getNodeById(beam.b);
          const bodyA = nodeBodyMap.get(beam.a);
          const bodyB = nodeBodyMap.get(beam.b);
          if (!na || !nb || !bodyA || !bodyB) continue;

          const restLen = Math.hypot(nb.x - na.x, nb.y - na.y);
          const stiffness = beam.kind === 'road' ? 0.98 : 0.97;
          const mainConstraint = this.matter.add.constraint(bodyA, bodyB, restLen, stiffness, {
            damping: 0.22,
          });
          this.simConstraints.push(mainConstraint);

          const item: SimConstraintItem = {
            beam,
            constraint: mainConstraint,
            nodeA: bodyA,
            nodeB: bodyB,
            restLen,
            overstrainMs: 0,
            broken: false,
          };

          if (beam.kind === 'road') {
            const angle = Math.atan2(nb.y - na.y, nb.x - na.x);
            const mx = (na.x + nb.x) / 2 - Math.sin(angle) * 5;
            const my = (na.y + nb.y) / 2 + Math.cos(angle) * 5;
            const plank = this.matter.add.rectangle(mx, my, restLen + 8, 10, {
              angle,
              density: 0.0009,
              friction: 0.95,
              frictionStatic: 1.0,
              frictionAir: 0.02,
              restitution: 0.02,
              chamfer: { radius: 4 },
              collisionFilter: { category: CAT_ROAD, mask: CAT_CAR },
              label: 'road_plank',
            });
            this.simBodies.push(plank);

            const cA = this.matter.add.constraint(bodyA, plank, 0, 0.99, {
              pointA: { x: 0, y: 0 },
              pointB: { x: na.x - mx, y: na.y - my },
              damping: 0.25,
            });
            const cB = this.matter.add.constraint(bodyB, plank, 0, 0.99, {
              pointA: { x: 0, y: 0 },
              pointB: { x: nb.x - mx, y: nb.y - my },
              damping: 0.25,
            });
            this.simConstraints.push(cA, cB);
            item.plankBody = plank;
            item.plankExtraConstraints = [cA, cB];
          }

          this.simBeams.push(item);
        }

        // 3. Tworzenie autka na lewym klifie (x = 92, y = 245)
        const group = -5;
        const cx = 92;
        const cy = 245;

        this.chassis = this.matter.add.image(cx, cy, '__DEFAULT', undefined, {
          shape: { type: 'rectangle', width: 76, height: 22 },
          chamfer: { radius: 6 },
          density: 0.0016,
          friction: 0.2,
          frictionAir: 0.008,
          restitution: 0.04,
          collisionFilter: { group, category: CAT_CAR, mask: CAT_GROUND | CAT_ROAD },
          label: 'bridge_car',
        });
        this.chassis.setVisible(false);

        this.wheelBack = this.matter.add.image(cx - 26, cy + 18, '__DEFAULT', undefined, {
          shape: { type: 'circle', radius: 17 },
          density: 0.0024,
          friction: 0.98,
          frictionStatic: 1.0,
          frictionAir: 0.005,
          restitution: 0.05,
          collisionFilter: { group, category: CAT_CAR, mask: CAT_GROUND | CAT_ROAD },
          label: 'bridge_wheel',
        });
        this.wheelBack.setVisible(false);

        this.wheelFront = this.matter.add.image(cx + 26, cy + 18, '__DEFAULT', undefined, {
          shape: { type: 'circle', radius: 17 },
          density: 0.0024,
          friction: 0.98,
          frictionStatic: 1.0,
          frictionAir: 0.005,
          restitution: 0.05,
          collisionFilter: { group, category: CAT_CAR, mask: CAT_GROUND | CAT_ROAD },
          label: 'bridge_wheel',
        });
        this.wheelFront.setVisible(false);

        const chassisBody = this.chassis.body as MatterJS.BodyType;
        const attachWheel = (wheelBody: MatterJS.BodyType, dir: -1 | 1) => {
          const c1 = this.matter.add.constraint(chassisBody, wheelBody, 18, 0.36, {
            pointA: { x: dir * 26, y: 0 },
            pointB: { x: 0, y: 0 },
            damping: 0.3,
          });
          const c2 = this.matter.add.constraint(chassisBody, wheelBody, Math.hypot(26, 8), 0.9, {
            pointA: { x: 0, y: 10 },
            pointB: { x: 0, y: 0 },
            damping: 0.16,
          });
          this.simConstraints.push(c1, c2);
        };
        attachWheel(this.wheelBack.body as MatterJS.BodyType, -1);
        attachWheel(this.wheelFront.body as MatterJS.BodyType, 1);

        if (isIllustratedDriver && this.textures.exists('bridge_driver')) {
          this.driverHead = this.add
            .image(cx, cy - 16, 'bridge_driver')
            .setDisplaySize(24, 24)
            .setDepth(9);
        }
      }

      drawBackground(delta: number) {
        this.waterPhase += delta * 0.003;
        const g = this.bgGfx;
        g.clear();

        // Niebo
        g.fillStyle(0xe0f2fe, 1);
        g.fillRect(0, 0, CANVAS_W, CANVAS_H);
        g.fillStyle(0xbae6fd, 0.55);
        g.fillRect(0, 0, CANVAS_W, 180);

        // Chmurki w tle
        g.fillStyle(0xffffff, 0.88);
        g.fillCircle(140, 82, 24);
        g.fillCircle(165, 76, 30);
        g.fillCircle(194, 84, 22);
        g.fillCircle(650, 74, 22);
        g.fillCircle(676, 68, 28);
        g.fillCircle(704, 76, 20);

        // Rzeka w dole
        g.fillStyle(0x0284c7, 1);
        g.fillRect(200, 368, 460, 72);
        g.fillStyle(0x38bdf8, 0.75);
        for (let wx = 225; wx < 645; wx += 48) {
          const waveY = 382 + Math.sin(this.waterPhase + wx * 0.05) * 4;
          g.fillRoundedRect(wx, waveY, 32, 6, 3);
        }

        // Lewy i prawy klif skalno-trawiasty
        g.fillStyle(0x78716c, 1);
        g.fillRect(0, 290, 220, 150);
        g.fillRect(640, 290, 220, 150);
        g.fillStyle(0x16a34a, 1);
        g.fillRect(0, 290, 222, 16);
        g.fillRect(638, 290, 222, 16);

        // Kamienny filar dla poziomu 1
        if (physicsLevel === 1) {
          g.fillStyle(0x94a3b8, 1);
          g.fillRect(414, 290, 32, 150);
          g.fillStyle(0x64748b, 1);
          g.fillRect(410, 290, 40, 12);
        }
      }

      update(_time: number, delta: number) {
        this.drawBackground(delta);

        const bg = this.bridgeGfx;
        const ug = this.uiGfx;
        bg.clear();
        ug.clear();
        this.carGfx.clear();

        // Podpowiedź kratownicy Warrena
        if (modeRef.current === 'build' && showHintRef.current) {
          bg.lineStyle(3, 0x3b82f6, 0.35);
          for (const hb of HINT_TEMPLATE) {
            const na = getNodeById(hb.a);
            const nb = getNodeById(hb.b);
            if (na && nb) {
              bg.lineBetween(na.x, na.y, nb.x, nb.y);
            }
          }
        }

        if (modeRef.current === 'build') {
          // Rysuj postawione belki z projektu
          for (const beam of beamsRef.current) {
            const na = getNodeById(beam.a);
            const nb = getNodeById(beam.b);
            if (!na || !nb) continue;
            if (beam.kind === 'road') {
              bg.lineStyle(12, 0x92400e, 1);
              bg.lineBetween(na.x, na.y, nb.x, nb.y);
              bg.lineStyle(4, 0xfbbf24, 0.85);
              bg.lineBetween(na.x, na.y - 3, nb.x, nb.y - 3);
            } else {
              bg.lineStyle(6, 0x475569, 0.92);
              bg.lineBetween(na.x, na.y, nb.x, nb.y);
            }
          }

          // Podgląd linii z aktywnego węzła
          if (this.selectedNodeId && this.dragHoverPos) {
            const sel = getNodeById(this.selectedNodeId);
            if (sel) {
              const dist = Math.hypot(
                this.dragHoverPos.x - sel.x,
                this.dragHoverPos.y - sel.y
              );
              const ok = dist <= MAX_BEAM_LEN;
              ug.lineStyle(4, ok ? 0x10b981 : 0xef4444, 0.75);
              ug.lineBetween(sel.x, sel.y, this.dragHoverPos.x, this.dragHoverPos.y);
            }
          }

          // Rysowanie węzłów
          const selNode = this.selectedNodeId ? getNodeById(this.selectedNodeId) : null;
          for (const n of BRIDGE_NODES) {
            const anchored = isNodeAnchor(n, physicsLevel);
            const isSelected = n.id === this.selectedNodeId;
            const isReachable =
              Boolean(selNode) &&
              n.id !== this.selectedNodeId &&
              Math.hypot(n.x - selNode!.x, n.y - selNode!.y) <= MAX_BEAM_LEN;

            if (isReachable) {
              ug.lineStyle(3, 0x10b981, 0.9);
              ug.strokeCircle(n.x, n.y, 17);
            }
            if (isSelected) {
              ug.lineStyle(4, 0xf59e0b, 1);
              ug.strokeCircle(n.x, n.y, 18);
            }

            ug.fillStyle(anchored ? 0xef4444 : n.isRoadLevel ? 0xf59e0b : 0x38bdf8, 1);
            ug.fillCircle(n.x, n.y, anchored ? 12 : 11);
            ug.lineStyle(2, 0xffffff, 1);
            ug.strokeCircle(n.x, n.y, anchored ? 12 : 11);
          }
          return;
        }

        // TRYB TESTU FIZYCZNEGO
        const breakThreshold = physicsLevel === 2 ? 0.2 : physicsLevel === 3 ? 0.14 : 0.99;

        for (const item of this.simBeams) {
          if (item.broken) continue;
          const ax = item.nodeA.position.x;
          const ay = item.nodeA.position.y;
          const bx = item.nodeB.position.x;
          const by = item.nodeB.position.y;
          const curLen = Math.hypot(bx - ax, by - ay);
          const strain = Math.abs(curLen - item.restLen) / Math.max(1, item.restLen);

          if (physicsLevel >= 2 && strain > breakThreshold) {
            item.overstrainMs += delta;
            if (item.overstrainMs > 150) {
              item.broken = true;
              this.matter.world.removeConstraint(item.constraint);
              if (item.plankExtraConstraints) {
                for (const ec of item.plankExtraConstraints) {
                  this.matter.world.removeConstraint(ec);
                }
              }
              if (item.plankBody) {
                this.matter.world.remove(item.plankBody);
              }
              playSfx('crack');
              continue;
            }
          } else {
            item.overstrainMs = Math.max(0, item.overstrainMs - delta);
          }

          // Kolor naprężenia na żywo
          let color = item.beam.kind === 'road' ? 0x92400e : 0x475569;
          if (strain > 0.12) color = 0xef4444;
          else if (strain > 0.055) color = 0xf59e0b;

          bg.lineStyle(item.beam.kind === 'road' ? 12 : 6, color, 1);
          bg.lineBetween(ax, ay, bx, by);
          if (item.beam.kind === 'road') {
            bg.lineStyle(3, 0xfde68a, 0.7);
            bg.lineBetween(ax, ay - 3, bx, by - 3);
          }
        }

        // Rysowanie węzłów (śrub) podczas testu na ich aktualnych pozycjach
        for (const pin of this.simPins) {
          ug.fillStyle(pin.anchored ? 0xef4444 : 0xf8fafc, 1);
          ug.fillCircle(pin.body.position.x, pin.body.position.y, 5);
        }

        // Napęd i rysowanie autka testowego
        if (this.chassis && this.wheelBack && this.wheelFront) {
          const wb = this.wheelBack.body as MatterJS.BodyType;
          const wf = this.wheelFront.body as MatterJS.BodyType;
          const cb = this.chassis.body as MatterJS.BodyType;
          const cx = this.chassis.x;
          const cy = this.chassis.y;
          const ang = this.chassis.rotation;
          const cos = Math.cos(ang);
          const sin = Math.sin(ang);

          // Rysuj karoserię i koła zawsze (także po zakończeniu próby)
          const cg = this.carGfx;
          cg.save();
          cg.translateCanvas(cx, cy);
          cg.rotateCanvas(ang);
          cg.fillStyle(0xf97316, 1);
          cg.fillRoundedRect(-38, -14, 76, 22, 8);
          cg.fillStyle(0xfed7aa, 1);
          cg.fillRoundedRect(-18, -28, 34, 16, 6);
          cg.restore();

          if (this.driverHead) {
            this.driverHead
              .setPosition(cx + sin * 16, cy - cos * 16)
              .setRotation(ang);
          }

          for (const w of [this.wheelBack, this.wheelFront]) {
            cg.fillStyle(0x1e293b, 1);
            cg.fillCircle(w.x, w.y, 17);
            cg.fillStyle(0xe2e8f0, 1);
            cg.fillCircle(w.x, w.y, 7);
          }

          // Rysowanie i zbieranie 3 złotych gwiazdek nad jezdnią mostu
          for (const st of this.bridgeStars) {
            if (st.collected) continue;
            if (!this.testFinished && Math.hypot(cx - st.x, cy - st.y) < 42) {
              st.collected = true;
              playSfx('star');
              continue;
            }
            const sy = st.y + Math.sin(this.testFrames * 0.08 + st.x) * 4;
            cg.fillStyle(0xfef08a, 0.35);
            cg.fillCircle(st.x, sy, 18);
            cg.fillStyle(0xfacc15, 1);
            cg.lineStyle(2, 0xb45309, 1);
            cg.fillCircle(st.x, sy, 10);
            cg.strokeCircle(st.x, sy, 10);
          }

          if (!this.testFinished) {
            this.testFrames += 1;

            // Płynna jazda w prawo przez cały most
            if (this.testFrames > 16) {
              const targetW = 0.42;
              if (wb.angularVelocity < targetW) {
                this.wheelBack.setAngularVelocity(Math.min(targetW, wb.angularVelocity + 0.038));
              }
              if (wf.angularVelocity < targetW) {
                this.wheelFront.setAngularVelocity(Math.min(targetW, wf.angularVelocity + 0.038));
              }
              if (cb.velocity.x < 5.2) {
                this.chassis.applyForce(new Phaser.Math.Vector2(0.0052, 0));
              }
            }

            // Wykrywanie realnego utknięcia po klatkach fizyki (niezależne od FPS)
            if (this.testFrames > 75 && Math.abs(cb.velocity.x) < 0.18) {
              this.stuckFrames += 1;
            } else {
              this.stuckFrames = 0;
            }

            // Warunek zwycięstwa (przod auta za prawą krawędzią mostu przy fladze META)
            if (cx >= 685 && cy < 320) {
              this.testFinished = true;
              playSfx('win');
              const starsCollected = this.bridgeStars.filter((s) => s.collected).length;
              callbacksRef.current.onCrossSuccess({
                attempts: attemptsRef.current,
                beamsUsed: beamsRef.current.length,
                starsCollected,
              });
              return;
            }

            // Warunek wpadnięcia do wody lub faktycznego zatrzymania w miejscu
            if (cy > 372 || this.stuckFrames > 160 || this.testFrames > 1500) {
              this.testFinished = true;
              playSfx('splash');
              const reason =
                cy > 372
                  ? 'Plusk! Auto wpadło do rzeki — dodaj wsporniki pod drogą (albo kliknij 💡 Podpowiedź)!'
                  : 'Auto utknęło po drodze — wyrównaj deski jezdni i spróbuj ponownie!';
              setTestFailedMsg(reason);
              callbacksRef.current.onAttemptFailed(reason);
            }
          }
        }
      }
    }

    const game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: containerRef.current,
      width: CANVAS_W,
      height: CANVAS_H,
      backgroundColor: '#e0f2fe',
      scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH,
      },
      physics: {
        default: 'matter',
        matter: {
          gravity: { x: 0, y: 1.05 },
          positionIterations: 16,
          velocityIterations: 10,
          constraintIterations: 10,
        },
      },
      scene: [BridgeScene],
    });

    return () => {
      startTestFnRef.current = null;
      resetBuildViewFnRef.current = null;
      game.destroy(true);
    };
  }, [physicsLevel, playerAvatar.characterPreset]);

  const handleStartTest = () => {
    if (usedRoads === 0) {
      playSfx('wrong');
      setTestBanner('Połóż najpierw brązowe deski drogi między brzegami (albo kliknij 💡 Podpowiedź)!');
      return;
    }
    playSfx('click');
    setTestBanner(null);
    setTestFailedMsg(null);
    setAttempts((prev) => prev + 1);
    setMode('test');
    startTestFnRef.current?.();
  };

  const handleBackToBuild = () => {
    playSfx('click');
    setTestFailedMsg(null);
    setMode('build');
    resetBuildViewFnRef.current?.();
  };

  return (
    <div className="space-y-3">
      {/* Pasek narzędzi budowy mostu */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-sky-50 border border-sky-200 rounded-2xl p-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            disabled={mode === 'test'}
            onClick={() => {
              playSfx('click');
              setTool('road');
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl font-black text-xs transition ${
              tool === 'road'
                ? 'bg-amber-600 text-white shadow'
                : 'bg-white text-slate-700 border border-slate-200'
            } disabled:opacity-45`}
          >
            🪵 Droga ({roadsLeft})
          </button>

          <button
            type="button"
            disabled={mode === 'test'}
            onClick={() => {
              playSfx('click');
              setTool('strut');
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl font-black text-xs transition ${
              tool === 'strut'
                ? 'bg-slate-700 text-white shadow'
                : 'bg-white text-slate-700 border border-slate-200'
            } disabled:opacity-45`}
          >
            🔩 Wspornik ({strutsLeft})
          </button>

          <button
            type="button"
            disabled={mode === 'test'}
            onClick={() => {
              playSfx('click');
              setTool('erase');
            }}
            className={`inline-flex items-center gap-1 px-3 py-2 rounded-xl font-bold text-xs transition ${
              tool === 'erase'
                ? 'bg-rose-600 text-white shadow'
                : 'bg-white text-slate-700 border border-slate-200'
            } disabled:opacity-45`}
          >
            <Eraser className="w-3.5 h-3.5" />
            Gumka
          </button>

          <button
            type="button"
            disabled={mode === 'test'}
            onClick={() => {
              playSfx('click');
              setShowHint((h) => !h);
            }}
            className={`inline-flex items-center gap-1 px-3 py-2 rounded-xl font-bold text-xs transition ${
              showHint
                ? 'bg-sky-600 text-white shadow'
                : 'bg-white text-sky-900 border border-sky-200'
            } disabled:opacity-45`}
          >
            <Lightbulb className="w-3.5 h-3.5" />
            Podpowiedź
          </button>

          <button
            type="button"
            disabled={mode === 'test' || beams.length === 0}
            onClick={() => {
              playSfx('click');
              setBeams([]);
            }}
            className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-white border border-slate-200 text-slate-600 font-bold text-xs disabled:opacity-45"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Wyczyść
          </button>
        </div>

        {mode === 'build' ? (
          <button
            type="button"
            onClick={handleStartTest}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs sm:text-sm shadow-md active:scale-95"
          >
            <Play className="w-4 h-4 fill-current" />
            🚗 TESTUJ MOST!
          </button>
        ) : (
          <button
            type="button"
            onClick={handleBackToBuild}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-black text-xs sm:text-sm shadow-md"
          >
            <Wrench className="w-4 h-4" />
            🔧 Popraw most
          </button>
        )}
      </div>

      {/* Plansza Phaser + Matter.js */}
      <div
        ref={containerRef}
        className="w-full aspect-[860/440] rounded-2xl overflow-hidden border-2 border-sky-300 bg-sky-100 touch-none select-none shadow-inner"
      />

      {testFailedMsg ? (
        <div className="p-3 rounded-2xl bg-amber-100 border border-amber-300 flex flex-wrap items-center justify-between gap-2 text-sm font-bold text-amber-950">
          <span>{testFailedMsg}</span>
          <button
            type="button"
            onClick={handleBackToBuild}
            className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-black text-xs shadow"
          >
            🔧 Popraw most
          </button>
        </div>
      ) : testBanner ? (
        <div className="p-2.5 rounded-2xl bg-amber-50 border border-amber-200 text-center text-xs sm:text-sm font-bold text-amber-900">
          {testBanner}
        </div>
      ) : (
        <p className="text-[11px] font-bold text-slate-500 text-center">
          {mode === 'build'
            ? 'Dotknij jednego punktu i potem drugiego (albo przeciągnij palcem), żeby położyć belkę. Trójkąty dają największą wytrzymałość!'
            : 'Próba fizyczna w toku — uważaj na żółte i czerwone naprężenia!'}
        </p>
      )}
    </div>
  );
};
