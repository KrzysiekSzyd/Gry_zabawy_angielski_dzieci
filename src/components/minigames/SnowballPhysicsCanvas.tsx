import React, { useEffect, useRef } from 'react';
import Phaser from 'phaser';
import { AvatarConfig, PhysicsLevel, WordItem } from '../../types/game';
import { playSfx } from '../../utils/audio';

export interface SnowballTargetOption {
  word: WordItem;
  isTarget: boolean;
}

interface SnowballPhysicsCanvasProps {
  playerAvatar: AvatarConfig;
  physicsLevel: PhysicsLevel;
  roundIndex: number;
  mode?: 'words' | 'basket';
  targets: SnowballTargetOption[];
  windForce: number; // np. -0.18 .. +0.18 (0 na poziomie 1)
  ammoLeft: number;
  roundSolved: boolean;
  showPolishLabels: boolean;
  onSnowballLaunched: () => void;
  onTargetHit: (word: WordItem, isTarget: boolean) => void;
  onBasketScore?: () => void;
  onSnowballSettled: () => void;
}

const CANVAS_W = 860;
const CANVAS_H = 440;
const SLING_X = 185;
const SLING_Y = 266;

interface FortBlockSpec {
  x: number;
  y: number;
  w: number;
  h: number;
  material: 'snow' | 'ice';
}

interface SnowmanSlotSpec {
  x: number;
  y: number;
}

interface FortLayout {
  blocks: FortBlockSpec[];
  snowmen: SnowmanSlotSpec[];
}

const FORT_LAYOUTS: FortLayout[] = [
  // Runda 1: Trzy niskie podiumy ze śniegu i lodu
  {
    blocks: [
      { x: 475, y: 344, w: 68, h: 48, material: 'snow' },
      { x: 615, y: 318, w: 68, h: 100, material: 'ice' },
      { x: 755, y: 344, w: 68, h: 48, material: 'snow' },
      { x: 545, y: 344, w: 30, h: 48, material: 'ice' },
    ],
    snowmen: [
      { x: 475, y: 294 },
      { x: 615, y: 242 },
      { x: 755, y: 294 },
    ],
  },
  // Runda 2: Lodowa brama + wieża
  {
    blocks: [
      { x: 470, y: 332, w: 28, h: 72, material: 'ice' },
      { x: 530, y: 332, w: 28, h: 72, material: 'ice' },
      { x: 500, y: 284, w: 96, h: 22, material: 'snow' },
      { x: 635, y: 344, w: 72, h: 48, material: 'snow' },
      { x: 760, y: 332, w: 44, h: 72, material: 'ice' },
      { x: 760, y: 284, w: 72, h: 22, material: 'snow' },
    ],
    snowmen: [
      { x: 500, y: 247 },
      { x: 635, y: 294 },
      { x: 760, y: 247 },
    ],
  },
  // Runda 3: Schodkowa twierdza
  {
    blocks: [
      { x: 480, y: 344, w: 64, h: 48, material: 'snow' },
      { x: 615, y: 344, w: 64, h: 48, material: 'snow' },
      { x: 615, y: 296, w: 58, h: 46, material: 'ice' },
      { x: 750, y: 344, w: 64, h: 48, material: 'snow' },
      { x: 750, y: 296, w: 60, h: 46, material: 'snow' },
      { x: 750, y: 250, w: 54, h: 42, material: 'ice' },
    ],
    snowmen: [
      { x: 480, y: 294 },
      { x: 615, y: 247 },
      { x: 750, y: 200 },
    ],
  },
  // Runda 4: Podwójny mur ochronny
  {
    blocks: [
      { x: 435, y: 334, w: 24, h: 68, material: 'ice' },
      { x: 510, y: 344, w: 64, h: 48, material: 'snow' },
      { x: 630, y: 318, w: 26, h: 100, material: 'ice' },
      { x: 690, y: 318, w: 26, h: 100, material: 'ice' },
      { x: 660, y: 258, w: 96, h: 20, material: 'snow' },
      { x: 775, y: 344, w: 64, h: 48, material: 'snow' },
    ],
    snowmen: [
      { x: 510, y: 294 },
      { x: 660, y: 222 },
      { x: 775, y: 294 },
    ],
  },
  // Runda 5: Zamek Królowej Śniegu
  {
    blocks: [
      { x: 485, y: 332, w: 26, h: 72, material: 'ice' },
      { x: 545, y: 332, w: 26, h: 72, material: 'ice' },
      { x: 515, y: 284, w: 92, h: 20, material: 'snow' },
      { x: 645, y: 344, w: 68, h: 48, material: 'snow' },
      { x: 645, y: 298, w: 60, h: 44, material: 'ice' },
      { x: 765, y: 332, w: 44, h: 72, material: 'ice' },
      { x: 765, y: 284, w: 70, h: 20, material: 'snow' },
    ],
    snowmen: [
      { x: 515, y: 248 },
      { x: 645, y: 250 },
      { x: 765, y: 248 },
    ],
  },
];

interface SnowmanActor {
  idx: number;
  target: SnowballTargetOption;
  body: MatterJS.BodyType;
  startX: number;
  startY: number;
  hit: boolean;
  cardContainer: Phaser.GameObjects.Container;
  labelTxt: Phaser.GameObjects.Text;
}

interface BlockActor {
  body: MatterJS.BodyType;
  w: number;
  h: number;
  material: 'snow' | 'ice';
}

interface SnowParticle {
  obj: Phaser.GameObjects.Arc;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
}

export const SnowballPhysicsCanvas: React.FC<SnowballPhysicsCanvasProps> = ({
  playerAvatar,
  physicsLevel,
  roundIndex,
  mode = 'words',
  targets,
  windForce,
  ammoLeft,
  roundSolved,
  showPolishLabels,
  onSnowballLaunched,
  onTargetHit,
  onBasketScore,
  onSnowballSettled,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);

  const propsRef = useRef({
    mode,
    targets,
    windForce,
    ammoLeft,
    roundSolved,
    showPolishLabels,
    roundIndex,
  });
  propsRef.current = {
    mode,
    targets,
    windForce,
    ammoLeft,
    roundSolved,
    showPolishLabels,
    roundIndex,
  };

  const callbacksRef = useRef({
    onSnowballLaunched,
    onTargetHit,
    onBasketScore,
    onSnowballSettled,
  });
  callbacksRef.current = {
    onSnowballLaunched,
    onTargetHit,
    onBasketScore,
    onSnowballSettled,
  };

  const rebuildRoundRef = useRef<(() => void) | null>(null);
  const updateLabelsRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    const isIllustrated =
      playerAvatar.characterPreset === 'lili' ||
      playerAvatar.characterPreset === 'laura' ||
      playerAvatar.characterPreset === 'koniczynka' ||
      playerAvatar.characterPreset === 'kotek';

    class SnowballScene extends Phaser.Scene {
      bgGfx!: Phaser.GameObjects.Graphics;
      fortGfx!: Phaser.GameObjects.Graphics;
      slingGfx!: Phaser.GameObjects.Graphics;
      trajGfx!: Phaser.GameObjects.Graphics;
      snowballGfx!: Phaser.GameObjects.Graphics;
      heroHead?: Phaser.GameObjects.Image;

      roundBodies: MatterJS.BodyType[] = [];
      blocks: BlockActor[] = [];
      snowmen: SnowmanActor[] = [];
      particles: SnowParticle[] = [];
      flakes: { x: number; y: number; r: number; spd: number }[] = [];
      basketGoal: { x: number; y: number; halfW: number; h: number } | null = null;
      basketLabelTxt?: Phaser.GameObjects.Text;
      basketScored = false;

      activeSnowball: MatterJS.BodyType | null = null;
      snowballAgeMs = 0;
      stillMs = 0;
      hasThrownInRound = false;
      roundSolvedLocal = false;
      roundAgeMs = 0;
      lastImpactAt = 0;

      isAiming = false;
      dragStart = { x: SLING_X, y: SLING_Y };
      aimPull = { x: 0, y: 0 };

      constructor() {
        super('SnowballScene');
      }

      preload() {
        if (isIllustrated) {
          const headFile =
            playerAvatar.characterPreset === 'laura'
              ? 'laura_head.png'
              : playerAvatar.characterPreset === 'koniczynka'
                ? 'koniczynka_head.png'
                : playerAvatar.characterPreset === 'kotek'
                  ? 'kotek_head.png'
                  : 'lili_head.png';
          this.load.image('snow_hero', `${import.meta.env.BASE_URL}avatars/${headFile}`);
        }
      }

      handleCollisionStart = (event: Phaser.Physics.Matter.Events.CollisionStartEvent) => {
        const now = this.time.now;
        if (now - this.lastImpactAt < 180) return;

        for (const pair of event.pairs) {
          const a = pair.bodyA;
          const b = pair.bodyB;
          const isBallA = a.label === 'snowball';
          const isBallB = b.label === 'snowball';
          if (!isBallA && !isBallB) continue;

          const other = isBallA ? b : a;
          if (other.label === 'fort_ice' || other.label === 'fort_snow') {
            this.lastImpactAt = now;
            playSfx('snowhit');
            const ballBody = isBallA ? a : b;
            this.spawnSnowBurst(
              ballBody.position.x,
              ballBody.position.y,
              other.label === 'fort_ice' ? 0xbae6fd : 0xffffff,
              6
            );
            break;
          }
        }
      };

      create() {
        this.bgGfx = this.add.graphics().setDepth(1);
        this.fortGfx = this.add.graphics().setDepth(4);
        this.slingGfx = this.add.graphics().setDepth(6);
        this.trajGfx = this.add.graphics().setDepth(7);
        this.snowballGfx = this.add.graphics().setDepth(8);

        // Statyczne podłoże (stok po lewej + równina fortu po prawej)
        this.matter.add.rectangle(125, 385, 250, 110, {
          isStatic: true,
          friction: 0.9,
          label: 'left_hill',
        });
        this.matter.add.rectangle(555, 405, 620, 70, {
          isStatic: true,
          friction: 0.95,
          frictionStatic: 1.0,
          label: 'snow_ground',
        });

        // Płatki śniegu w tle
        for (let i = 0; i < 42; i++) {
          this.flakes.push({
            x: Math.random() * CANVAS_W,
            y: Math.random() * CANVAS_H,
            r: 1.5 + Math.random() * 2.5,
            spd: 22 + Math.random() * 30,
          });
        }

        // Portret bohatera przy procy
        if (isIllustrated && this.textures.exists('snow_hero')) {
          this.heroHead = this.add
            .image(SLING_X - 42, SLING_Y + 28, 'snow_hero')
            .setDisplaySize(44, 44)
            .setDepth(5);
        }

        this.matter.world.on('collisionstart', this.handleCollisionStart);
        this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
          this.matter.world.off('collisionstart', this.handleCollisionStart);
        });

        // Obsługa naciągu procy dotykiem i myszą
        this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
          if (
            this.roundSolvedLocal ||
            propsRef.current.roundSolved ||
            this.activeSnowball !== null ||
            propsRef.current.ammoLeft <= 0
          ) {
            return;
          }
          this.isAiming = true;
          const nearSling = Math.hypot(pointer.x - SLING_X, pointer.y - SLING_Y) < 60;
          this.dragStart = nearSling
            ? { x: SLING_X, y: SLING_Y }
            : { x: pointer.x, y: pointer.y };
          this.updateAimFromPointer(pointer.x, pointer.y);
        });

        this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
          if (!this.isAiming) return;
          this.updateAimFromPointer(pointer.x, pointer.y);
        });

        this.input.on('pointerup', () => {
          if (!this.isAiming) return;
          this.isAiming = false;
          this.trajGfx.clear();

          const pullLen = Math.hypot(this.aimPull.x, this.aimPull.y);
          if (pullLen > 16) {
            this.launchSnowball(this.aimPull.x * 0.195, this.aimPull.y * 0.195);
          }
          this.aimPull = { x: 0, y: 0 };
        });

        rebuildRoundRef.current = () => this.buildRound();
        updateLabelsRef.current = () => this.refreshSnowmanLabels();
        this.buildRound();
      }

      updateAimFromPointer(px: number, py: number) {
        let dx = this.dragStart.x - px;
        let dy = this.dragStart.y - py;
        const maxPull = 135;
        const len = Math.hypot(dx, dy);
        if (len > maxPull) {
          dx = (dx / len) * maxPull;
          dy = (dy / len) * maxPull;
        }
        this.aimPull = { x: dx, y: dy };
      }

      clearRoundObjects() {
        if (this.activeSnowball) {
          this.matter.world.remove(this.activeSnowball);
          this.activeSnowball = null;
        }
        for (const b of this.roundBodies) {
          this.matter.world.remove(b);
        }
        this.roundBodies = [];
        this.blocks = [];

        for (const sm of this.snowmen) {
          if (!sm.hit && sm.cardContainer && sm.cardContainer.scene) {
            sm.cardContainer.destroy();
          }
        }
        this.snowmen = [];

        for (const p of this.particles) {
          if (p.obj && p.obj.scene) {
            p.obj.destroy();
          }
        }
        this.particles = [];

        if (this.basketLabelTxt && this.basketLabelTxt.scene) {
          this.basketLabelTxt.destroy();
        }
        this.basketLabelTxt = undefined;
        this.basketGoal = null;
        this.basketScored = false;

        this.hasThrownInRound = false;
        this.roundSolvedLocal = false;
        this.roundAgeMs = 0;
        this.isAiming = false;
        this.aimPull = { x: 0, y: 0 };
        this.trajGfx.clear();
      }

      buildRound() {
        this.clearRoundObjects();

        if (propsRef.current.mode === 'basket') {
          const variant = propsRef.current.roundIndex % 2;
          const bX = variant === 0 ? 668 : 716;
          const bY = variant === 0 ? 336 : 308;
          const halfW = 48;
          const bH = 54;

          // Lekka osłona przed koszyczkiem — wystarczy rzucić ładnym łukiem nad murkiem!
          const barrierSpecs: FortBlockSpec[] =
            variant === 0
              ? [
                  { x: 548, y: 318, w: 30, h: 100, material: 'snow' },
                  { x: 500, y: 344, w: 58, h: 48, material: 'ice' },
                ]
              : [
                  { x: 598, y: 302, w: 28, h: 132, material: 'ice' },
                  { x: 716, y: 352, w: 122, h: 34, material: 'snow' },
                  { x: 525, y: 344, w: 56, h: 48, material: 'snow' },
                ];

          for (const spec of barrierSpecs) {
            const body = this.matter.add.rectangle(spec.x, spec.y, spec.w, spec.h, {
              isStatic: true,
              friction: 0.7,
              restitution: 0.25,
              label: `fort_${spec.material}`,
            });
            this.roundBodies.push(body);
            this.blocks.push({
              body,
              w: spec.w,
              h: spec.h,
              material: spec.material,
            });
          }

          // U-kształtny koszyczek (lewa ścianka, prawa ścianka, dno)
          const wallOpts = { isStatic: true, friction: 0.5, restitution: 0.22, label: 'basket_wall' };
          const leftWall = this.matter.add.rectangle(bX - halfW, bY - bH * 0.1, 10, bH, wallOpts);
          const rightWall = this.matter.add.rectangle(bX + halfW, bY - bH * 0.1, 10, bH, wallOpts);
          const bottomWall = this.matter.add.rectangle(bX, bY + bH * 0.38, halfW * 2, 12, wallOpts);
          this.roundBodies.push(leftWall, rightWall, bottomWall);

          this.basketGoal = { x: bX, y: bY, halfW, h: bH };
          this.basketLabelTxt = this.add
            .text(bX, bY - bH - 18, '🧺 CEL +2⭐', {
              fontSize: '15px',
              fontStyle: 'bold',
              color: '#92400e',
              backgroundColor: '#fef3c7',
              padding: { x: 8, y: 4 },
            })
            .setOrigin(0.5)
            .setDepth(10);
          return;
        }

        const layout =
          FORT_LAYOUTS[propsRef.current.roundIndex % FORT_LAYOUTS.length];

        // Klocki fortu
        for (const spec of layout.blocks) {
          const body = this.matter.add.rectangle(spec.x, spec.y, spec.w, spec.h, {
            density: spec.material === 'ice' ? 0.0018 : 0.0012,
            friction: spec.material === 'ice' ? 0.35 : 0.88,
            frictionStatic: 0.9,
            restitution: 0.05,
            label: `fort_${spec.material}`,
          });
          this.roundBodies.push(body);
          this.blocks.push({
            body,
            w: spec.w,
            h: spec.h,
            material: spec.material,
          });
        }

        // 3 bałwanki z emotkami słówek
        const currentTargets = propsRef.current.targets.slice(0, 3);
        currentTargets.forEach((t, idx) => {
          const slot = layout.snowmen[idx % layout.snowmen.length];
          const body = this.matter.add.rectangle(slot.x, slot.y, 40, 50, {
            density: 0.0015,
            friction: 0.85,
            frictionStatic: 1.0,
            restitution: 0.1,
            label: `snowman_${idx}`,
          });
          this.roundBodies.push(body);

          const cardBg = this.add.graphics();
          cardBg.fillStyle(0xffffff, 0.95);
          cardBg.lineStyle(2.5, 0x0284c7, 1);
          cardBg.fillRoundedRect(-44, -26, 88, 50, 12);
          cardBg.strokeRoundedRect(-44, -26, 88, 50, 12);

          const emojiTxt = this.add
            .text(0, -8, t.word.emoji, {
              fontSize: '26px',
            })
            .setOrigin(0.5);

          const labelTxt = this.add
            .text(0, 15, propsRef.current.showPolishLabels ? t.word.pl : '', {
              fontSize: '11px',
              fontStyle: 'bold',
              color: '#0f172a',
            })
            .setOrigin(0.5);

          const cardContainer = this.add
            .container(slot.x, slot.y - 54, [cardBg, emojiTxt, labelTxt])
            .setDepth(9);

          this.snowmen.push({
            idx,
            target: t,
            body,
            startX: slot.x,
            startY: slot.y,
            hit: false,
            cardContainer,
            labelTxt,
          });
        });
      }

      refreshSnowmanLabels() {
        for (const sm of this.snowmen) {
          if (sm.hit || !sm.labelTxt || !sm.labelTxt.scene || !sm.cardContainer.scene) {
            continue;
          }
          sm.labelTxt.setText(propsRef.current.showPolishLabels ? sm.target.word.pl : '');
        }
      }

      launchSnowball(vx: number, vy: number) {
        playSfx('whoosh');
        this.hasThrownInRound = true;
        this.snowballAgeMs = 0;
        this.stillMs = 0;

        const ball = this.matter.add.circle(SLING_X, SLING_Y, 14, {
          density: 0.006,
          friction: 0.35,
          frictionAir: 0.0025,
          restitution: 0.42,
          label: 'snowball',
        });

        this.matter.setVelocity(ball, vx, vy);
        this.activeSnowball = ball;
        callbacksRef.current.onSnowballLaunched();
      }

      spawnSnowBurst(x: number, y: number, color: number, count = 12) {
        for (let i = 0; i < count; i++) {
          const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
          const spd = 1.6 + Math.random() * 3.6;
          const circle = this.add
            .circle(x, y, 3 + Math.random() * 3, color)
            .setDepth(10);
          this.particles.push({
            obj: circle,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - 1.2,
            life: 0,
            maxLife: 420 + Math.random() * 200,
          });
        }
      }

      drawBackground(delta: number) {
        const bg = this.bgGfx;
        bg.clear();

        bg.fillStyle(0xdbeafe, 1);
        bg.fillRect(0, 0, CANVAS_W, CANVAS_H);

        // Odległe ośnieżone szczyty
        bg.fillStyle(0x93c5fd, 0.55);
        bg.fillTriangle(120, 370, 290, 150, 460, 370);
        bg.fillTriangle(380, 370, 560, 125, 740, 370);
        bg.fillTriangle(620, 370, 790, 165, 920, 370);

        // Białe czapy śnieżne
        bg.fillStyle(0xffffff, 0.85);
        bg.fillTriangle(242, 212, 290, 150, 338, 212);
        bg.fillTriangle(510, 190, 560, 125, 610, 190);
        bg.fillTriangle(742, 224, 790, 165, 836, 224);

        // Ośnieżona ziemia i stok procy
        bg.fillStyle(0xe2e8f0, 1);
        bg.fillRect(0, 330, 250, 110);
        bg.fillRect(245, 370, 615, 70);
        bg.fillStyle(0xffffff, 1);
        bg.fillRect(0, 326, 250, 14);
        bg.fillRect(245, 366, 615, 14);

        // Padający śnieg z wiatrem
        const windPx = propsRef.current.windForce * 220;
        bg.fillStyle(0xffffff, 0.88);
        for (const f of this.flakes) {
          f.y += (f.spd * delta) / 1000;
          f.x += (windPx * delta) / 1000;
          if (f.y > CANVAS_H) {
            f.y = -4;
            f.x = Math.random() * CANVAS_W;
          }
          if (f.x < 0) f.x += CANVAS_W;
          if (f.x > CANVAS_W) f.x -= CANVAS_W;
          bg.fillCircle(f.x, f.y, f.r);
        }
      }

      drawTrajectory() {
        const tg = this.trajGfx;
        tg.clear();
        if (!this.isAiming) return;

        const pullLen = Math.hypot(this.aimPull.x, this.aimPull.y);
        if (pullLen <= 16) return;

        let x = SLING_X;
        let y = SLING_Y;
        let vx = this.aimPull.x * 0.195;
        let vy = this.aimPull.y * 0.195;

        // Zbliżone przyspieszenie do Matter.js (gravity.y=0.9, scale=0.001, dt=16.667ms)
        const gravStep = 0.9 * 0.001 * 277.78;
        const windStep = propsRef.current.windForce * 0.001 * 277.78;
        const drag = 1 - 0.0025;

        tg.fillStyle(0x0284c7, 0.72);
        for (let step = 1; step <= 32; step++) {
          vx = (vx + windStep) * drag;
          vy = (vy + gravStep) * drag;
          x += vx;
          y += vy;
          if (step % 2 === 0 && y < 400 && x < CANVAS_W) {
            const r = Math.max(2.2, 5.2 - step * 0.09);
            tg.fillCircle(x, y, r);
          }
        }
      }

      update(_time: number, delta: number) {
        this.roundAgeMs += delta;
        this.drawBackground(delta);

        // Rysowanie drewnianej procy i gumy
        const sg = this.slingGfx;
        sg.clear();
        sg.lineStyle(9, 0x78350f, 1);
        sg.lineBetween(SLING_X, 328, SLING_X, SLING_Y + 14);
        sg.lineBetween(SLING_X, SLING_Y + 14, SLING_X - 14, SLING_Y - 6);
        sg.lineBetween(SLING_X, SLING_Y + 14, SLING_X + 14, SLING_Y - 6);

        const canAim =
          !propsRef.current.roundSolved &&
          this.activeSnowball === null &&
          propsRef.current.ammoLeft > 0;

        if (canAim) {
          const pullX = this.isAiming ? SLING_X - this.aimPull.x * 0.45 : SLING_X;
          const pullY = this.isAiming ? SLING_Y - this.aimPull.y * 0.45 : SLING_Y;

          sg.lineStyle(4, 0x334155, 1);
          sg.lineBetween(SLING_X - 13, SLING_Y - 5, pullX, pullY);
          sg.lineBetween(SLING_X + 13, SLING_Y - 5, pullX, pullY);

          sg.fillStyle(0xffffff, 1);
          sg.fillCircle(pullX, pullY, 14);
          sg.lineStyle(2, 0x93c5fd, 1);
          sg.strokeCircle(pullX, pullY, 14);
        }

        if (this.isAiming) {
          this.drawTrajectory();
        }

        // Rysowanie klocków fortu (śnieg i lód)
        const fg = this.fortGfx;
        fg.clear();
        for (const blk of this.blocks) {
          const pos = blk.body.position;
          const ang = blk.body.angle;
          fg.save();
          fg.translateCanvas(pos.x, pos.y);
          fg.rotateCanvas(ang);
          if (blk.material === 'ice') {
            fg.fillStyle(0x7dd3fc, 0.88);
            fg.lineStyle(2, 0x0284c7, 0.9);
          } else {
            fg.fillStyle(0xf8fafc, 1);
            fg.lineStyle(2, 0x94a3b8, 0.9);
          }
          fg.fillRoundedRect(-blk.w / 2, -blk.h / 2, blk.w, blk.h, 5);
          fg.strokeRoundedRect(-blk.w / 2, -blk.h / 2, blk.w, blk.h, 5);
          fg.restore();
        }

        // Rysowanie i obsługa śnieżki w locie
        const ballGfx = this.snowballGfx;
        ballGfx.clear();

        if (this.activeSnowball) {
          this.snowballAgeMs += delta;
          const b = this.activeSnowball;

          // Wiatr działający w locie
          if (propsRef.current.windForce !== 0) {
            this.matter.applyForce(b, {
              x: propsRef.current.windForce * b.mass * 0.001,
              y: 0,
            });
          }

          ballGfx.fillStyle(0xffffff, 1);
          ballGfx.fillCircle(b.position.x, b.position.y, 14);
          ballGfx.lineStyle(2.5, 0x38bdf8, 1);
          ballGfx.strokeCircle(b.position.x, b.position.y, 14);

          if (Math.random() < 0.45) {
            this.spawnSnowBurst(b.position.x, b.position.y, 0xffffff, 1);
          }

          // Sprawdź zderzenia z fortami lub bałwankami
          const speed = Math.hypot(b.velocity.x, b.velocity.y);
          if (speed < 0.45 && this.snowballAgeMs > 450) {
            this.stillMs += delta;
          } else {
            this.stillMs = 0;
          }

          const outOfBounds =
            b.position.x > CANVAS_W + 40 ||
            b.position.x < -40 ||
            b.position.y > CANVAS_H + 40;

          if (outOfBounds || this.stillMs > 650 || this.snowballAgeMs > 3800) {
            this.spawnSnowBurst(b.position.x, b.position.y, 0xe0f2fe, 8);
            this.matter.world.remove(b);
            this.activeSnowball = null;
            callbacksRef.current.onSnowballSettled();
          }
        }

        // Rysowanie i dwuprzebiegowa detekcja trafień bałwanków (cel ma priorytet w tej samej klatce)
        const hitsThisFrame: SnowmanActor[] = [];
        for (const sm of this.snowmen) {
          if (sm.hit) continue;
          const pos = sm.body.position;
          const ang = sm.body.angle;

          // Rysunek wesołego bałwanka
          fg.save();
          fg.translateCanvas(pos.x, pos.y);
          fg.rotateCanvas(ang);
          fg.fillStyle(0xffffff, 1);
          fg.lineStyle(2, 0x64748b, 0.8);
          fg.fillCircle(0, 12, 16);
          fg.strokeCircle(0, 12, 16);
          fg.fillCircle(0, -9, 12);
          fg.strokeCircle(0, -9, 12);
          // Szalik
          fg.fillStyle(sm.idx === 0 ? 0xef4444 : sm.idx === 1 ? 0x3b82f6 : 0x10b981, 1);
          fg.fillRoundedRect(-11, 0, 22, 5, 2);
          // Oczy i marchewka
          fg.fillStyle(0x0f172a, 1);
          fg.fillCircle(-4, -12, 2);
          fg.fillCircle(4, -12, 2);
          fg.fillStyle(0xf97316, 1);
          fg.fillTriangle(0, -10, 9, -8, 0, -6);
          fg.restore();

          if (sm.cardContainer.scene) {
            sm.cardContainer.setPosition(pos.x, pos.y - 52);
          }

          if (this.roundSolvedLocal || propsRef.current.roundSolved) {
            continue;
          }

          // Wykrycie trafienia bezpośrednio śnieżką LUB przewrócenia/zrzucenia z fortu
          let hitNow = false;
          if (this.activeSnowball) {
            const distBall = Math.hypot(
              this.activeSnowball.position.x - pos.x,
              this.activeSnowball.position.y - pos.y
            );
            if (distBall < 34) {
              hitNow = true;
            }
          }

          if (
            !hitNow &&
            this.hasThrownInRound &&
            this.roundAgeMs > 300 &&
            (Math.hypot(pos.x - sm.startX, pos.y - sm.startY) > 46 || Math.abs(ang) > 0.72)
          ) {
            hitNow = true;
          }

          if (hitNow) {
            hitsThisFrame.push(sm);
          }
        }

        if (hitsThisFrame.length > 0 && !this.roundSolvedLocal && !propsRef.current.roundSolved) {
          for (const sm of hitsThisFrame) {
            const pos = sm.body.position;
            sm.hit = true;
            if (sm.cardContainer.scene) {
              sm.cardContainer.destroy();
            }
            this.matter.world.remove(sm.body);
            playSfx('snowhit');
            this.spawnSnowBurst(
              pos.x,
              pos.y,
              sm.target.isTarget ? 0xfacc15 : 0xe2e8f0,
              18
            );
          }

          const targetHit = hitsThisFrame.find((sm) => sm.target.isTarget);
          if (targetHit) {
            this.roundSolvedLocal = true;
            callbacksRef.current.onTargetHit(targetHit.target.word, true);
          } else {
            for (const sm of hitsThisFrame) {
              callbacksRef.current.onTargetHit(sm.target.word, false);
            }
          }
        }

        // Rysowanie i sprawdzanie koszyczka w trybie 'basket'
        if (this.basketGoal) {
          const { x: bx, y: by, halfW, h: bh } = this.basketGoal;
          // Złota poświata nad otworem koszyczka
          this.fortGfx.fillStyle(0xfef08a, 0.25);
          this.fortGfx.fillEllipse(bx, by - bh * 0.52, halfW * 1.9, 18);

          // Wiklinowy korpus koszyczka
          this.fortGfx.fillStyle(0xb45309, 1);
          this.fortGfx.lineStyle(3, 0x78350f, 1);
          this.fortGfx.fillRoundedRect(bx - halfW, by - bh * 0.55, halfW * 2, bh * 0.96, 8);
          this.fortGfx.strokeRoundedRect(bx - halfW, by - bh * 0.55, halfW * 2, bh * 0.96, 8);

          // Plecionka (paski)
          this.fortGfx.lineStyle(2, 0xd97706, 0.9);
          for (let py = by - bh * 0.3; py < by + bh * 0.3; py += 12) {
            this.fortGfx.lineBetween(bx - halfW + 4, py, bx + halfW - 4, py);
          }
          for (let px = bx - halfW + 16; px <= bx + halfW - 16; px += 18) {
            this.fortGfx.lineBetween(px, by - bh * 0.52, px, by + bh * 0.36);
          }

          // Jasna obręcz górna
          this.fortGfx.lineStyle(4, 0xfbbf24, 1);
          this.fortGfx.lineBetween(bx - halfW - 4, by - bh * 0.55, bx + halfW + 4, by - bh * 0.55);

          if (
            this.activeSnowball &&
            !this.basketScored &&
            !this.roundSolvedLocal &&
            !propsRef.current.roundSolved
          ) {
            const ballPos = this.activeSnowball.position;
            const inX = Math.abs(ballPos.x - bx) < halfW - 8;
            const inY = ballPos.y > by - bh * 0.45 && ballPos.y < by + bh * 0.32;
            if (inX && inY) {
              this.basketScored = true;
              this.roundSolvedLocal = true;
              playSfx('star');
              this.spawnSnowBurst(bx, by - bh * 0.4, 0xfacc15, 24);
              callbacksRef.current.onBasketScore?.();
            }
          }
        }

        // Cząsteczki śniegu
        for (let i = this.particles.length - 1; i >= 0; i--) {
          const p = this.particles[i];
          p.life += delta;
          if (p.life >= p.maxLife) {
            p.obj.destroy();
            this.particles.splice(i, 1);
            continue;
          }
          p.vy += 0.08;
          p.obj.x += p.vx;
          p.obj.y += p.vy;
          p.obj.alpha = 1 - p.life / p.maxLife;
        }
      }
    }

    const game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: containerRef.current,
      width: CANVAS_W,
      height: CANVAS_H,
      backgroundColor: '#dbeafe',
      scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH,
      },
      physics: {
        default: 'matter',
        matter: {
          gravity: { x: 0, y: 0.9 },
          positionIterations: 8,
          velocityIterations: 6,
        },
      },
      scene: [SnowballScene],
    });

    return () => {
      rebuildRoundRef.current = null;
      updateLabelsRef.current = null;
      game.destroy(true);
    };
  }, [physicsLevel, playerAvatar.characterPreset]);

  useEffect(() => {
    rebuildRoundRef.current?.();
  }, [roundIndex, mode, targets]);

  useEffect(() => {
    updateLabelsRef.current?.();
  }, [showPolishLabels]);

  return (
    <div
      ref={containerRef}
      className="w-full aspect-[860/440] rounded-2xl overflow-hidden border-2 border-cyan-300 bg-sky-100 touch-none select-none cursor-grab active:cursor-grabbing shadow-inner"
    />
  );
};
