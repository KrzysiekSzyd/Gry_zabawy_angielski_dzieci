import React, { useEffect, useRef, useState } from 'react';
import Phaser from 'phaser';
import { Fuel, Star, ArrowRight, ArrowUp, RotateCcw, Flag, Zap, Pause, Play } from 'lucide-react';
import { AvatarConfig, CarOption, PhysicsLevel } from '../types/game';
import { playSfx } from '../utils/audio';

interface CarDriveGameProps {
  playerName: string;
  playerAvatar: AvatarConfig;
  car: CarOption;
  fuelPercent: number; // np. 40 - 100
  physicsLevel: PhysicsLevel;
  compactMode?: boolean;
  onFinish: (starsCollected: number) => void;
}

interface SimpleParticle {
  obj: Phaser.GameObjects.Arc | Phaser.GameObjects.Rectangle;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  gravity: number;
}

interface FloatingLabel {
  text: Phaser.GameObjects.Text;
  vy: number;
  life: number;
  maxLife: number;
}

interface CollectibleItem {
  sprite: Phaser.GameObjects.Image;
  baseY: number;
  phase: number;
  collected: boolean;
}

const CANVAS_W = 860;
const CANVAS_H = 440;
const SEG_W = 60;
const NUM_SEGS = 175;
const TRACK_START_X = 180;
const TRACK_END_X = (NUM_SEGS - 8) * SEG_W; // ~10 020 px

export const CarDriveGame: React.FC<CarDriveGameProps> = ({
  playerName,
  playerAvatar,
  car,
  fuelPercent,
  physicsLevel,
  compactMode = false,
  onFinish,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const controlsRef = useRef({ gas: false, brake: false, jump: false });
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;

  // Krótszy, dynamiczny rajd na Planszy Przygody (~48-80s) i pełny w trybie samodzielnym (~60-115s)
  const totalSeconds = compactMode
    ? Math.max(48, Math.round((fuelPercent / 100) * 80))
    : Math.max(60, Math.round((fuelPercent / 100) * 115));
  const fuelLeftRef = useRef(totalSeconds);
  const [fuelLeft, setFuelLeft] = useState(totalSeconds);
  const [stars, setStars] = useState(0);
  const [lap, setLap] = useState(1);
  const [progressPercent, setProgressPercent] = useState(0);
  const [turboActive, setTurboActive] = useState(false);
  const [bannerText, setBannerText] = useState<string | null>(null);
  const [isPaused, setIsPaused] = useState(false);
  const isPausedRef = useRef(false);
  const pauseSyncRef = useRef<((paused: boolean) => void) | null>(null);

  const starsRef = useRef(0);
  const finishedRef = useRef(false);
  const bannerTimerRef = useRef<number | null>(null);

  const applyPause = (nextPaused: boolean) => {
    if (finishedRef.current && nextPaused) return;
    isPausedRef.current = nextPaused;
    setIsPaused(nextPaused);
    if (nextPaused) {
      controlsRef.current = { gas: false, brake: false, jump: false };
    }
    pauseSyncRef.current?.(nextPaused);
  };

  const applyPauseRef = useRef(applyPause);
  applyPauseRef.current = applyPause;

  const showBanner = (msg: string) => {
    setBannerText(msg);
    if (bannerTimerRef.current) {
      window.clearTimeout(bannerTimerRef.current);
    }
    bannerTimerRef.current = window.setTimeout(() => {
      setBannerText(null);
    }, 1900);
  };

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (finishedRef.current || isPausedRef.current) return;
      fuelLeftRef.current = Math.max(0, fuelLeftRef.current - 1);
      setFuelLeft(fuelLeftRef.current);

      if (fuelLeftRef.current <= 0 && !finishedRef.current) {
        finishedRef.current = true;
        window.clearInterval(timer);
        playSfx('win');
        onFinishRef.current(starsRef.current);
      }
    }, 1000);

    const handleVisibilityChange = () => {
      if (document.hidden && !finishedRef.current) {
        applyPauseRef.current(true);
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (bannerTimerRef.current) {
        window.clearTimeout(bannerTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!containerRef.current) return;

    const carColorNum = parseInt(car.colorHex.replace('#', ''), 16);
    const accentColorNum = parseInt(car.accentHex.replace('#', ''), 16);
    const skinColorNum = parseInt(playerAvatar.skinColor.replace('#', ''), 16);
    const hairColorNum = parseInt(playerAvatar.hairColor.replace('#', ''), 16);

    const isIllustratedDriver =
      playerAvatar.characterPreset === 'lili' || playerAvatar.characterPreset === 'laura';
    const driverHatOffsetY = playerAvatar.characterPreset === 'laura' ? -33 : -32;

    class DriveScene extends Phaser.Scene {
      chassis!: Phaser.Physics.Matter.Image;
      carVisual!: Phaser.GameObjects.Image;
      driverHeadSprite?: Phaser.GameObjects.Image;
      driverHatSprite?: Phaser.GameObjects.Image;
      wheelBack!: Phaser.Physics.Matter.Image;
      wheelFront!: Phaser.Physics.Matter.Image;
      suspensionGfx!: Phaser.GameObjects.Graphics;

      cursors?: Phaser.Types.Input.Keyboard.CursorKeys;
      spaceKey?: Phaser.Input.Keyboard.Key;

      lastGroundedTime = 0;
      lastJumpTime = 0;
      turboUntil = 0;
      inMudUntil = 0;
      lastMudSfx = 0;
      lastBoostBodyId = -1;
      lastBoostTime = 0;
      upsideDownMs = 0;

      currentLap = 1;
      lapFinishing = false;
      startGroundY = 335;
      lastHudProgress = -1;
      lastHudTurbo = false;

      lapBodies: MatterJS.BodyType[] = [];
      lapObjects: Phaser.GameObjects.GameObject[] = [];
      starItems: CollectibleItem[] = [];
      fuelItems: CollectibleItem[] = [];
      particles: SimpleParticle[] = [];
      floatingLabels: FloatingLabel[] = [];
      crateHitCooldowns = new Map<number, number>();

      constructor() {
        super('DriveScene');
      }

      preload() {
        if (isIllustratedDriver) {
          const headFile =
            playerAvatar.characterPreset === 'laura' ? 'laura_head.png' : 'lili_head.png';
          this.load.image('driver_portrait', `${import.meta.env.BASE_URL}avatars/${headFile}`);
        }
      }

      create() {
        this.createProceduralTextures();
        this.createParallaxBackdrop();

        // Warstwa zawieszenia i karoserii
        this.suspensionGfx = this.add.graphics().setDepth(9);

        // Tworzenie auta (3-punktowe zawieszenie trójkątowe)
        this.createCar(TRACK_START_X, this.startGroundY - 48);

        // Pierwsze okrążenie
        this.buildLap(1);

        // Pozycjonowanie auta tuż nad startem pierwszego okrążenia
        this.resetCarToStart();

        // Kamera i granice świata
        const worldWidth = NUM_SEGS * SEG_W;
        this.cameras.main.setBounds(0, -140, worldWidth, CANVAS_H + 220);
        this.cameras.main.startFollow(this.chassis, true, 0.14, 0.12, -160, 45);

        // Graniczne ściany lewa / prawa
        this.matter.add.rectangle(-40, 200, 80, 900, { isStatic: true, label: 'wall' });
        this.matter.add.rectangle(worldWidth + 40, 200, 80, 900, { isStatic: true, label: 'wall' });

        // Zdarzenia fizyczne Matter.js
        this.matter.world.on('collisionstart', this.handleCollisionStart, this);
        this.matter.world.on('collisionactive', this.handleCollisionActive, this);
        this.matter.world.on('afterupdate', this.handleAfterUpdate, this);

        if (this.input.keyboard) {
          this.cursors = this.input.keyboard.createCursorKeys();
          this.spaceKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
        }

        let pausedAt = 0;
        pauseSyncRef.current = (paused: boolean) => {
          if (paused) {
            pausedAt = this.time.now;
            this.matter.world.pause();
          } else {
            if (pausedAt > 0) {
              const dtPaused = Math.max(0, this.time.now - pausedAt);
              this.turboUntil += dtPaused;
              this.inMudUntil += dtPaused;
              this.lastGroundedTime += dtPaused;
              this.lastJumpTime += dtPaused;
              this.lastBoostTime += dtPaused;
              pausedAt = 0;
            }
            this.matter.world.resume();
          }
        };
        if (isPausedRef.current) {
          pauseSyncRef.current(true);
        }

        this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
          pauseSyncRef.current = null;
          this.matter.world.off('collisionstart', this.handleCollisionStart, this);
          this.matter.world.off('collisionactive', this.handleCollisionActive, this);
          this.matter.world.off('afterupdate', this.handleAfterUpdate, this);
        });
      }

      createProceduralTextures() {
        // 1. Przezroczysty hitbox podwozia (108x28)
        const hb = this.make.graphics({ x: 0, y: 0 });
        hb.fillStyle(0x000000, 0);
        hb.fillRect(0, 0, 108, 28);
        hb.generateTexture('chassis_hitbox', 108, 28);
        hb.destroy();

        // 2. Wizualna karoseria (136x76, origin 0.5 / 0.66 -> oś podwozia w (68, 50))
        const cg = this.make.graphics({ x: 0, y: 0 });
        this.drawCarBodyTexture(cg);
        cg.generateTexture('car_visual', 136, 76);
        cg.destroy();

        // 3. Koło (40x40, r = 20) z wyraźnym bieżnikiem i szprychami
        const wg = this.make.graphics({ x: 0, y: 0 });
        wg.fillStyle(0x0f172a, 1);
        wg.fillCircle(20, 20, 20);
        // Kostki bieżnika
        wg.fillStyle(0x334155, 1);
        for (let a = 0; a < 8; a++) {
          const rad = (a * Math.PI) / 4;
          wg.fillCircle(20 + Math.cos(rad) * 17, 20 + Math.sin(rad) * 17, 3);
        }
        // Felga
        wg.fillStyle(0xe2e8f0, 1);
        wg.fillCircle(20, 20, 12);
        // 5 szprych
        wg.lineStyle(2.5, 0x475569, 1);
        for (let a = 0; a < 5; a++) {
          const rad = (a * Math.PI * 2) / 5;
          wg.lineBetween(20, 20, 20 + Math.cos(rad) * 11, 20 + Math.sin(rad) * 11);
        }
        wg.fillStyle(carColorNum, 1);
        wg.fillCircle(20, 20, 4.5);
        wg.generateTexture('wheel', 40, 40);
        wg.destroy();

        // 4. Drewniana skrzynia (38x38)
        const cr = this.make.graphics({ x: 0, y: 0 });
        cr.fillStyle(0xd97706, 1);
        cr.fillRoundedRect(0, 0, 38, 38, 4);
        cr.lineStyle(4, 0x78350f, 1);
        cr.strokeRoundedRect(2, 2, 34, 34, 3);
        cr.lineBetween(4, 4, 34, 34);
        cr.lineBetween(34, 4, 4, 34);
        cr.fillStyle(0x92400e, 1);
        cr.fillRect(6, 17, 26, 4);
        cr.generateTexture('crate', 38, 38);
        cr.destroy();

        // 5. Kłoda (34x34, r = 17)
        const lg = this.make.graphics({ x: 0, y: 0 });
        lg.fillStyle(0x78350f, 1);
        lg.fillCircle(17, 17, 17);
        lg.fillStyle(0xd97706, 1);
        lg.fillCircle(17, 17, 13);
        lg.lineStyle(2, 0xb45309, 1);
        lg.strokeCircle(17, 17, 8);
        lg.strokeCircle(17, 17, 4);
        lg.generateTexture('log', 34, 34);
        lg.destroy();

        // 6. Głaz z mchem (46x46, r = 23)
        const bg = this.make.graphics({ x: 0, y: 0 });
        bg.fillStyle(0x475569, 1);
        bg.fillCircle(23, 23, 23);
        bg.fillStyle(0x64748b, 1);
        bg.fillCircle(20, 20, 18);
        bg.fillStyle(0x94a3b8, 1);
        bg.fillCircle(15, 14, 7);
        bg.fillStyle(0x22c55e, 1);
        bg.fillRoundedRect(10, 2, 24, 9, 4);
        bg.generateTexture('boulder', 46, 46);
        bg.destroy();

        // 7. Rampa (130x22)
        const rg = this.make.graphics({ x: 0, y: 0 });
        rg.fillStyle(0x92400e, 1);
        rg.fillRoundedRect(0, 0, 130, 22, 5);
        rg.fillStyle(0xf59e0b, 1);
        rg.fillRect(0, 0, 130, 6);
        rg.lineStyle(3, 0xfef08a, 1);
        for (let sx = 18; sx <= 102; sx += 28) {
          rg.lineBetween(sx, 8, sx + 10, 14);
          rg.lineBetween(sx + 10, 14, sx, 19);
        }
        rg.generateTexture('ramp', 130, 22);
        rg.destroy();

        // 8. Pas Turbo (110x16)
        const bp = this.make.graphics({ x: 0, y: 0 });
        bp.fillStyle(0xea580c, 0.92);
        bp.fillRoundedRect(0, 0, 110, 16, 6);
        bp.lineStyle(3, 0xfef08a, 1);
        for (let sx = 14; sx <= 88; sx += 22) {
          bp.lineBetween(sx, 3, sx + 10, 8);
          bp.lineBetween(sx + 10, 8, sx, 13);
        }
        bp.generateTexture('boost_pad', 110, 16);
        bp.destroy();

        // 9. Kałuża błota (130x18)
        const mp = this.make.graphics({ x: 0, y: 0 });
        mp.fillStyle(0x713f12, 0.95);
        mp.fillRoundedRect(0, 4, 130, 14, 7);
        mp.fillStyle(0x854d0e, 0.9);
        mp.fillEllipse(35, 8, 34, 8);
        mp.fillEllipse(92, 9, 40, 9);
        mp.generateTexture('mud_patch', 130, 18);
        mp.destroy();

        // 10. Gwiazdka (34x34)
        const sg = this.make.graphics({ x: 0, y: 0 });
        const starPts: Phaser.Math.Vector2[] = [];
        for (let k = 0; k < 10; k++) {
          const r = k % 2 === 0 ? 15 : 6.8;
          const a = -Math.PI / 2 + (k * Math.PI) / 5;
          starPts.push(new Phaser.Math.Vector2(17 + Math.cos(a) * r, 17 + Math.sin(a) * r));
        }
        sg.fillStyle(0xfacc15, 1);
        sg.fillPoints(starPts, true);
        sg.lineStyle(2, 0xd97706, 1);
        sg.strokePoints(starPts, true);
        sg.fillStyle(0xfef9c3, 1);
        sg.fillCircle(14, 13, 3);
        sg.generateTexture('star_item', 34, 34);
        sg.destroy();

        // 11. Kanister paliwa (32x36)
        const fg = this.make.graphics({ x: 0, y: 0 });
        fg.fillStyle(0xef4444, 1);
        fg.fillRoundedRect(3, 8, 26, 26, 5);
        fg.fillStyle(0xfacc15, 1);
        fg.fillRoundedRect(18, 2, 10, 8, 2);
        fg.lineStyle(3, 0x991b1b, 1);
        fg.strokeRoundedRect(3, 8, 26, 26, 5);
        fg.lineStyle(2.5, 0xfef08a, 1);
        fg.lineBetween(9, 15, 23, 27);
        fg.lineBetween(23, 15, 9, 27);
        fg.generateTexture('fuel_can', 32, 36);
        fg.destroy();

        // 12. Flaga METY (72x140)
        const mg = this.make.graphics({ x: 0, y: 0 });
        mg.fillStyle(0xe2e8f0, 1);
        mg.fillRect(8, 10, 7, 130);
        mg.fillStyle(0xfacc15, 1);
        mg.fillCircle(11.5, 10, 6);
        // Szachownica flagi
        for (let row = 0; row < 4; row++) {
          for (let col = 0; col < 5; col++) {
            mg.fillStyle((row + col) % 2 === 0 ? 0x0f172a : 0xffffff, 1);
            mg.fillRect(15 + col * 11, 14 + row * 10, 11, 10);
          }
        }
        mg.lineStyle(2, 0x0f172a, 1);
        mg.strokeRect(15, 14, 55, 40);
        mg.generateTexture('finish_gate', 72, 140);
        mg.destroy();

        // 13. Osobna czapka kierowcy (dla ilustrowanych postaci Lili i Laury w kabinie)
        if (isIllustratedDriver && playerAvatar.hat !== 'hat_none') {
          const hg = this.make.graphics({ x: 0, y: 0 });
          if (playerAvatar.hat === 'hat_cap') {
            hg.fillStyle(0x2563eb, 1);
            hg.fillEllipse(12, 10, 18, 7);
            hg.fillRect(14, 9, 10, 3);
          } else if (playerAvatar.hat === 'hat_helmet') {
            hg.fillStyle(0xef4444, 1);
            hg.fillEllipse(14, 10, 20, 11);
            hg.fillStyle(0xffffff, 1);
            hg.fillRect(12, 5, 4, 7);
          } else if (playerAvatar.hat === 'hat_crown') {
            hg.fillStyle(0xf59e0b, 1);
            hg.fillTriangle(6, 12, 9, 4, 12, 12);
            hg.fillTriangle(11, 12, 14, 3, 17, 12);
            hg.fillTriangle(16, 12, 19, 4, 22, 12);
          } else if (playerAvatar.hat === 'hat_winter') {
            hg.fillStyle(0x06b6d4, 1);
            hg.fillEllipse(14, 10, 18, 8);
            hg.fillStyle(0xffffff, 1);
            hg.fillCircle(14, 5, 3.2);
          }
          hg.generateTexture('driver_hat', 28, 18);
          hg.destroy();
        }
      }

      drawCarBodyTexture(cg: Phaser.GameObjects.Graphics) {
        // Oś podwozia = (68, 50). Koła będą na x = 32 i x = 104, y ≈ 68.
        // Okno + Awatar dziecka za kierownicą (rysowany przed obramowaniem kabiny)
        if (car.id === 'buggy') {
          // Terenowy łazik
          cg.fillStyle(0x1e293b, 1);
          cg.fillRoundedRect(10, 38, 116, 22, 8);
          cg.fillStyle(carColorNum, 1);
          cg.fillRoundedRect(14, 34, 108, 22, 8);
          // Pasek akcentowy
          cg.fillStyle(accentColorNum, 1);
          cg.fillRect(18, 42, 98, 5);
          // Klatka bezpieczeństwa + okno
          cg.lineStyle(5, 0x334155, 1);
          cg.strokeRoundedRect(36, 10, 52, 28, 8);
          cg.fillStyle(0xe0f2fe, 0.72);
          cg.fillRoundedRect(39, 13, 46, 23, 6);
          // Reflektory na dachu
          cg.fillStyle(0xfef08a, 1);
          cg.fillCircle(82, 9, 5);
          cg.fillCircle(120, 41, 4.5);
        } else if (car.id === 'fox') {
          // Sportowa rajdówka z tylnym spojlerem
          cg.fillStyle(carColorNum, 1);
          cg.fillRoundedRect(10, 36, 118, 20, 9);
          cg.fillRoundedRect(34, 15, 58, 26, 10);
          // Tylny spojler
          cg.fillStyle(0x1e293b, 1);
          cg.fillRect(12, 23, 6, 15);
          cg.fillRoundedRect(4, 19, 22, 6, 3);
          // Pasek wyścigowy
          cg.fillStyle(accentColorNum, 1);
          cg.fillRect(16, 44, 106, 5);
          // Okno kabiny
          cg.fillStyle(0xe0f2fe, 0.85);
          cg.fillRoundedRect(42, 18, 44, 18, 7);
          cg.fillStyle(0xfef08a, 1);
          cg.fillCircle(123, 43, 4.5);
        } else {
          // Błękitny Grom (wyprawowy van / monster-camper)
          cg.fillStyle(carColorNum, 1);
          cg.fillRoundedRect(12, 12, 106, 46, 11);
          // Bagażnik dachowy
          cg.fillStyle(0x334155, 1);
          cg.fillRoundedRect(26, 7, 56, 6, 3);
          cg.fillStyle(accentColorNum, 1);
          cg.fillRect(14, 39, 102, 6);
          // Duże okno pasażerskie
          cg.fillStyle(0xe0f2fe, 0.88);
          cg.fillRoundedRect(26, 17, 74, 20, 6);
          cg.fillStyle(0xfef08a, 1);
          cg.fillCircle(116, 42, 5);
        }

        // Mini awatar kierowcy w kabinie (dla Lili i Laury używamy oryginalnego sprite'a na warstwie wyżej)
        if (!isIllustratedDriver) {
          const ax = 64;
          const ay = 27;
          // Włosy
          cg.fillStyle(hairColorNum, 1);
          cg.fillCircle(ax, ay - 2, 9.5);
          // Twarz
          cg.fillStyle(skinColorNum, 1);
          cg.fillCircle(ax, ay, 8.2);
          // Grzywka
          cg.fillStyle(hairColorNum, 1);
          cg.fillEllipse(ax, ay - 6.5, 13, 5);
          // Oczy i uśmiech
          cg.fillStyle(0x0f172a, 1);
          cg.fillCircle(ax - 2.5, ay - 0.5, 1.3);
          cg.fillCircle(ax + 3.2, ay - 0.5, 1.3);
          cg.lineStyle(1.4, 0x0f172a, 1);
          cg.lineBetween(ax - 2, ay + 3.5, ax + 3, ay + 3.5);

          // Czapka awatara (jeśli ma założoną)
          if (playerAvatar.hat === 'hat_cap') {
            cg.fillStyle(0x2563eb, 1);
            cg.fillEllipse(ax, ay - 7.5, 16, 6);
            cg.fillRect(ax + 2, ay - 7.5, 9, 2.5);
          } else if (playerAvatar.hat === 'hat_helmet') {
            cg.fillStyle(0xef4444, 1);
            cg.fillEllipse(ax, ay - 5.5, 18, 10);
            cg.fillStyle(0xffffff, 1);
            cg.fillRect(ax - 2, ay - 10, 4, 6);
          } else if (playerAvatar.hat === 'hat_crown') {
            cg.fillStyle(0xf59e0b, 1);
            cg.fillTriangle(ax - 6, ay - 6, ax - 3, ay - 13, ax, ay - 6);
            cg.fillTriangle(ax - 2, ay - 6, ax + 1, ay - 14, ax + 4, ay - 6);
            cg.fillTriangle(ax + 2, ay - 6, ax + 5, ay - 13, ax + 7, ay - 6);
          } else if (playerAvatar.hat === 'hat_winter') {
            cg.fillStyle(0x06b6d4, 1);
            cg.fillEllipse(ax, ay - 7, 16, 7);
            cg.fillStyle(0xffffff, 1);
            cg.fillCircle(ax, ay - 11.5, 3);
          }
        }

        // Wycięcia nadkoli (ciemny łuk)
        cg.fillStyle(0x0f172a, 0.85);
        cg.fillCircle(32, 57, 14);
        cg.fillCircle(104, 57, 14);
      }

      createParallaxBackdrop() {
        // Gradient nieba (nieruchome)
        const sky = this.add.graphics().setScrollFactor(0).setDepth(-20);
        sky.fillGradientStyle(0x38bdf8, 0x38bdf8, 0xe0f2fe, 0xfef9c3, 1);
        sky.fillRect(0, 0, CANVAS_W, CANVAS_H);

        // Słońce
        const sun = this.add.graphics().setScrollFactor(0).setDepth(-19);
        sun.fillStyle(0xfde047, 0.35);
        sun.fillCircle(745, 76, 48);
        sun.fillStyle(0xfacc15, 0.95);
        sun.fillCircle(745, 76, 30);

        // Dalekie góry (scrollFactor 0.12)
        const mtns = this.add.graphics().setScrollFactor(0.12).setDepth(-15);
        mtns.fillStyle(0x93c5fd, 0.75);
        for (let x = -150; x < 3200; x += 260) {
          mtns.fillTriangle(x, CANVAS_H, x + 140, 150 + (x % 3) * 20, x + 310, CANVAS_H);
        }

        // Chmury (scrollFactor 0.18)
        const clouds = this.add.graphics().setScrollFactor(0.18).setDepth(-12);
        clouds.fillStyle(0xffffff, 0.85);
        for (let i = 0; i < 16; i++) {
          const cx = i * 240 + 60;
          const cy = 62 + (i % 3) * 28;
          clouds.fillCircle(cx, cy, 22);
          clouds.fillCircle(cx + 22, cy - 8, 26);
          clouds.fillCircle(cx + 46, cy + 2, 20);
        }

        // Daleki las świerkowy (scrollFactor 0.30)
        const forestBg = this.add.graphics().setScrollFactor(0.3).setDepth(-10);
        for (let x = -80; x < 4500; x += 95) {
          const h = 85 + (Math.abs(Math.sin(x * 0.05)) * 55);
          forestBg.fillStyle(0x10b981, 0.55);
          forestBg.fillTriangle(x, CANVAS_H, x + 38, CANVAS_H - h, x + 76, CANVAS_H);
        }
      }

      createCar(spawnX: number, spawnY: number) {
        const group = this.matter.world.nextGroup(true);

        this.chassis = this.matter.add.image(spawnX, spawnY, 'chassis_hitbox', undefined, {
          collisionFilter: { group },
          chamfer: { radius: 8 },
          density: 0.0032,
          friction: 0.2,
          frictionAir: 0.005,
          restitution: 0.04,
          label: 'chassis',
        });
        this.chassis.setDepth(10);

        this.carVisual = this.add.image(spawnX, spawnY, 'car_visual').setOrigin(0.5, 0.66).setDepth(11);

        if (isIllustratedDriver && this.textures.exists('driver_portrait')) {
          const headSize = playerAvatar.characterPreset === 'laura' ? 28 : 26;
          this.driverHeadSprite = this.add
            .image(spawnX - 4, spawnY - 22, 'driver_portrait')
            .setDisplaySize(headSize, headSize)
            .setDepth(11.4);
          if (this.textures.exists('driver_hat')) {
            this.driverHatSprite = this.add
              .image(spawnX - 4, spawnY + driverHatOffsetY, 'driver_hat')
              .setDepth(11.6);
          }
        }

        this.wheelBack = this.matter.add.image(spawnX - 36, spawnY + 18, 'wheel', undefined, {
          collisionFilter: { group },
          shape: { type: 'circle', radius: 20 },
          friction: 0.95,
          frictionStatic: 1.0,
          frictionAir: 0.004,
          restitution: 0.08,
          density: 0.0042,
          label: 'wheel',
        });
        this.wheelBack.setDepth(12);

        this.wheelFront = this.matter.add.image(spawnX + 36, spawnY + 18, 'wheel', undefined, {
          collisionFilter: { group },
          shape: { type: 'circle', radius: 20 },
          friction: 0.95,
          frictionStatic: 1.0,
          frictionAir: 0.004,
          restitution: 0.08,
          density: 0.0042,
          label: 'wheel',
        });
        this.wheelFront.setDepth(12);

        // 3-punktowe zawieszenie trójkątowe dla obu kół (zero napięcia na starcie)
        const attachWheel = (wheel: Phaser.Physics.Matter.Image, dir: -1 | 1) => {
          const wx = dir * 36;
          const chassisBody = this.chassis.body as MatterJS.BodyType;
          const wheelBody = wheel.body as MatterJS.BodyType;

          // 1. Pionowy amortyzator
          this.matter.add.constraint(chassisBody, wheelBody, 28, car.suspensionStiffness, {
            pointA: { x: wx, y: -10 },
            pointB: { x: 0, y: 0 },
            damping: 0.28,
          });
          // 2. Sztywny wahacz wzdłużny (blokuje rozjeżdżanie się kół!)
          this.matter.add.constraint(chassisBody, wheelBody, Math.hypot(36, 6), 0.92, {
            pointA: { x: 0, y: 12 },
            pointB: { x: 0, y: 0 },
            damping: 0.14,
          });
          // 3. Zewnętrzny stabilizator (ogranicza zwisanie koła w locie)
          this.matter.add.constraint(chassisBody, wheelBody, Math.hypot(14, 18), 0.24, {
            pointA: { x: dir * 50, y: 0 },
            pointB: { x: 0, y: 0 },
            damping: 0.2,
          });
        };

        attachWheel(this.wheelBack, -1);
        attachWheel(this.wheelFront, 1);
      }

      resetCarToStart() {
        const sx = TRACK_START_X;
        const sy = this.startGroundY - 48;
        this.chassis.setPosition(sx, sy);
        this.chassis.setAngle(0);
        this.chassis.setVelocity(0, 0);
        this.chassis.setAngularVelocity(0);

        this.wheelBack.setPosition(sx - 36, sy + 18);
        this.wheelBack.setVelocity(0, 0);
        this.wheelBack.setAngularVelocity(0);

        this.wheelFront.setPosition(sx + 36, sy + 18);
        this.wheelFront.setVelocity(0, 0);
        this.wheelFront.setAngularVelocity(0);

        this.carVisual.setPosition(sx, sy).setRotation(0);
        if (this.driverHeadSprite) {
          this.driverHeadSprite.setPosition(sx - 4, sy - 22).setRotation(0);
        }
        if (this.driverHatSprite) {
          this.driverHatSprite.setPosition(sx - 4, sy + driverHatOffsetY).setRotation(0);
        }
        this.upsideDownMs = 0;
        this.lastGroundedTime = this.time.now;
      }

      clearLap() {
        for (const body of this.lapBodies) {
          this.matter.world.remove(body);
        }
        this.lapBodies = [];

        for (const obj of this.lapObjects) {
          if (obj && obj.scene) {
            obj.destroy();
          }
        }
        this.lapObjects = [];
        this.starItems = [];
        this.fuelItems = [];
        this.crateHitCooldowns.clear();
      }

      buildLap(lapNumber: number) {
        this.clearLap();
        this.lapFinishing = false;

        // 1. Gładka krzywa wysokości terenu
        const ys: number[] = [];
        const baseAmp = physicsLevel === 1 ? 30 : physicsLevel === 2 ? 50 : 70;
        const amp = baseAmp + Math.min(18, (lapNumber - 1) * 6);
        const phaseOffset = (lapNumber - 1) * 1.7;

        for (let i = 0; i <= NUM_SEGS; i++) {
          const wave =
            326 +
            Math.sin(i * 0.14 + phaseOffset) * (amp * 0.55) +
            Math.sin(i * 0.31 + phaseOffset * 1.9) * (amp * 0.28) +
            Math.cos(i * 0.07 + phaseOffset * 0.6) * (amp * 0.22);

          // Płynne wypłaszczenie na starcie i mecie
          let y = wave;
          if (i <= 7) {
            y = 335;
          } else if (i < 15) {
            const blend = (i - 7) / 8;
            y = Phaser.Math.Linear(335, wave, blend);
          } else if (i >= 164) {
            y = 330;
          } else if (i > 156) {
            const blend = (164 - i) / 8;
            y = Phaser.Math.Linear(330, wave, blend);
          }

          ys.push(Phaser.Math.Clamp(y, 205, 385));
        }

        this.startGroundY = ys[3];

        // 2. Dekoracje trasy (drzewa, tabliczki dystansu) w tle
        const decoGfx = this.add.graphics().setDepth(1);
        this.lapObjects.push(decoGfx);

        for (let i = 4; i < NUM_SEGS - 4; i += 5) {
          const tx = i * SEG_W + 20;
          const ty = ys[i];
          // Pień + korona sosny
          decoGfx.fillStyle(0x78350f, 1);
          decoGfx.fillRect(tx - 5, ty - 48, 10, 52);
          decoGfx.fillStyle(0x15803d, 1);
          decoGfx.fillTriangle(tx - 26, ty - 34, tx, ty - 95, tx + 26, ty - 34);
          decoGfx.fillStyle(0x16a34a, 1);
          decoGfx.fillTriangle(tx - 20, ty - 58, tx, ty - 112, tx + 20, ty - 58);
        }

        // Tabliczki dystansu (25%, 50%, 75%)
        const milestones = [
          { seg: Math.round(NUM_SEGS * 0.25), label: '25%' },
          { seg: Math.round(NUM_SEGS * 0.5), label: '50%' },
          { seg: Math.round(NUM_SEGS * 0.75), label: '75%' },
        ];
        for (const ms of milestones) {
          const sx = ms.seg * SEG_W;
          const sy = ys[ms.seg];
          decoGfx.fillStyle(0x78350f, 1);
          decoGfx.fillRect(sx - 3, sy - 58, 6, 62);
          decoGfx.fillStyle(0xfef3c7, 1);
          decoGfx.fillRoundedRect(sx - 24, sy - 78, 48, 24, 6);
          decoGfx.lineStyle(2, 0xd97706, 1);
          decoGfx.strokeRoundedRect(sx - 24, sy - 78, 48, 24, 6);
          const signTxt = this.add
            .text(sx, sy - 66, ms.label, {
              fontSize: '13px',
              fontStyle: 'bold',
              color: '#92400e',
            })
            .setOrigin(0.5)
            .setDepth(2);
          this.lapObjects.push(signTxt);
        }

        // 3. Fizyczne segmenty podłoża z wektorem normalnym (zero schodków!)
        const thick = 160;
        const halfT = thick / 2;

        for (let i = 0; i < NUM_SEGS; i++) {
          const x0 = i * SEG_W;
          const y0 = ys[i];
          const x1 = (i + 1) * SEG_W;
          const y1 = ys[i + 1];
          const dx = x1 - x0;
          const dy = y1 - y0;
          const angle = Math.atan2(dy, dx);
          const length = Math.hypot(dx, dy) + 4;

          const mx = (x0 + x1) / 2;
          const my = (y0 + y1) / 2;
          const nx = -Math.sin(angle);
          const ny = Math.cos(angle);

          const body = this.matter.add.rectangle(mx + nx * halfT, my + ny * halfT, length, thick, {
            isStatic: true,
            angle,
            friction: 0.95,
            restitution: 0.02,
            label: 'ground',
          });
          this.lapBodies.push(body);
        }

        // 4. Wizualny gładki wielokąt terenu
        const terrainGfx = this.add.graphics().setDepth(4);
        this.lapObjects.push(terrainGfx);

        const earthPoly: Phaser.Math.Vector2[] = [];
        for (let i = 0; i <= NUM_SEGS; i++) {
          earthPoly.push(new Phaser.Math.Vector2(i * SEG_W, ys[i]));
        }
        earthPoly.push(new Phaser.Math.Vector2(NUM_SEGS * SEG_W, 650));
        earthPoly.push(new Phaser.Math.Vector2(0, 650));

        terrainGfx.fillStyle(0x78350f, 1);
        terrainGfx.fillPoints(earthPoly, true);

        const grassPoly: Phaser.Math.Vector2[] = [];
        for (let i = 0; i <= NUM_SEGS; i++) {
          grassPoly.push(new Phaser.Math.Vector2(i * SEG_W, ys[i]));
        }
        for (let i = NUM_SEGS; i >= 0; i--) {
          grassPoly.push(new Phaser.Math.Vector2(i * SEG_W, ys[i] + 18));
        }
        terrainGfx.fillStyle(0x059669, 1);
        terrainGfx.fillPoints(grassPoly, true);

        terrainGfx.lineStyle(7, 0x22c55e, 1);
        terrainGfx.beginPath();
        terrainGfx.moveTo(0, ys[0]);
        for (let i = 1; i <= NUM_SEGS; i++) {
          terrainGfx.lineTo(i * SEG_W, ys[i]);
        }
        terrainGfx.strokePath();

        // Kępki trawy
        terrainGfx.fillStyle(0x4ade80, 0.9);
        for (let i = 2; i < NUM_SEGS - 1; i += 3) {
          const gx = i * SEG_W + 15;
          const gy = ys[i];
          terrainGfx.fillTriangle(gx - 5, gy, gx, gy - 8, gx + 5, gy);
        }

        // 5. Rozmieszczenie przeszkód, ramp, skrzyń, turbo, błota, gwiazdek i kanistrów
        const occupiedSegs = new Set<number>();
        const markZone = (centerSeg: number, radiusSegs: number) => {
          for (let s = centerSeg - radiusSegs; s <= centerSeg + radiusSegs; s++) {
            occupiedSegs.add(s);
          }
        };
        const isZoneFree = (centerSeg: number, radiusSegs: number) => {
          for (let s = centerSeg - radiusSegs; s <= centerSeg + radiusSegs; s++) {
            if (occupiedSegs.has(s)) return false;
          }
          return true;
        };

        const addCollectibleStar = (x: number, y: number, phase = 0) => {
          const sp = this.add.image(x, y, 'star_item').setDepth(8);
          this.lapObjects.push(sp);
          this.starItems.push({ sprite: sp, baseY: y, phase, collected: false });
        };

        // Rampy + łuk 4-5 gwiazdek w locie
        for (let seg = 24; seg < NUM_SEGS - 18; seg += 34) {
          if (!isZoneFree(seg, 3)) continue;
          markZone(seg, 3);

          const rx = seg * SEG_W;
          const ry = ys[seg] - 9;
          const ramp = this.matter.add.image(rx, ry, 'ramp', undefined, {
            isStatic: true,
            angle: -0.24,
            friction: 0.25,
            restitution: 0.04,
            label: 'ramp',
          });
          ramp.setDepth(6);
          this.lapObjects.push(ramp);

          // Łuk gwiazdek za rampą
          for (let k = 0; k < 4; k++) {
            const sx = rx + 95 + k * 48;
            const arcOffset = Math.sin(((k + 0.5) / 4) * Math.PI) * 85 + 32;
            const groundBelow = ys[Math.min(NUM_SEGS, Math.round(sx / SEG_W))];
            addCollectibleStar(sx, groundBelow - arcOffset, k * 0.7);
          }
        }

        // Pasy Turbo Boost
        for (let seg = 16; seg < NUM_SEGS - 16; seg += 32) {
          if (!isZoneFree(seg, 2)) continue;
          markZone(seg, 2);

          const bx = seg * SEG_W;
          const by = ys[seg] - 6;
          const slope = Math.atan2(ys[seg + 1] - ys[seg], SEG_W);
          const pad = this.matter.add.image(bx, by, 'boost_pad', undefined, {
            isStatic: true,
            isSensor: true,
            angle: slope,
            label: 'boost',
          });
          pad.setDepth(6);
          this.lapObjects.push(pad);
        }

        // Stosy drewnianych skrzyń (dynamiczne do rozwalania!)
        for (let seg = 31; seg < NUM_SEGS - 16; seg += 25) {
          if (!isZoneFree(seg, 2)) continue;
          markZone(seg, 2);

          const cx = seg * SEG_W;
          const cy = ys[seg];
          const stackPositions = [
            { x: cx - 20, y: cy - 20 },
            { x: cx + 20, y: cy - 20 },
            { x: cx, y: cy - 58 },
          ];
          for (const pos of stackPositions) {
            const crate = this.matter.add.image(pos.x, pos.y, 'crate', undefined, {
              density: 0.0014,
              friction: 0.65,
              restitution: 0.14,
              label: 'crate',
            });
            crate.setDepth(7);
            this.lapObjects.push(crate);
          }
          addCollectibleStar(cx, cy - 102, seg * 0.2);
        }

        // Kłody (poziom 1) lub głazy (poziom 2-3)
        const obstacleSpacing = physicsLevel === 1 ? 26 : physicsLevel === 2 ? 20 : 16;
        for (let seg = 19; seg < NUM_SEGS - 15; seg += obstacleSpacing) {
          if (!isZoneFree(seg, 2)) continue;
          markZone(seg, 2);

          const ox = seg * SEG_W;
          if (physicsLevel === 1) {
            const log = this.matter.add.image(ox, ys[seg] - 12, 'log', undefined, {
              isStatic: true,
              shape: { type: 'circle', radius: 17 },
              friction: 0.6,
              restitution: 0.1,
              label: 'obstacle',
            });
            log.setDepth(7);
            this.lapObjects.push(log);
            addCollectibleStar(ox, ys[seg] - 68, seg * 0.3);
          } else {
            const isRollingBoulder = physicsLevel === 3 && seg % 2 === 0;
            const boulder = this.matter.add.image(ox, ys[seg] - 18, 'boulder', undefined, {
              isStatic: !isRollingBoulder,
              shape: { type: 'circle', radius: 23 },
              density: 0.008,
              friction: 0.85,
              restitution: 0.12,
              label: 'obstacle',
            });
            boulder.setDepth(7);
            this.lapObjects.push(boulder);
            addCollectibleStar(ox, ys[seg] - 80, seg * 0.3);
            addCollectibleStar(ox + 34, ys[seg] - 88, seg * 0.3 + 0.5);
          }
        }

        // Kałuże błota na poziomie 2 i 3
        if (physicsLevel >= 2) {
          for (let seg = 28; seg < NUM_SEGS - 16; seg += 29) {
            if (!isZoneFree(seg, 2)) continue;
            markZone(seg, 2);

            const mx = seg * SEG_W;
            const my = ys[seg] - 5;
            const slope = Math.atan2(ys[seg + 1] - ys[seg], SEG_W);
            const mud = this.matter.add.image(mx, my, 'mud_patch', undefined, {
              isStatic: true,
              isSensor: true,
              angle: slope,
              label: 'mud',
            });
            mud.setDepth(5);
            this.lapObjects.push(mud);
          }
        }

        // Regularne gwiazdki na wolnych wzgórzach i dolinkach
        for (let seg = 9; seg < NUM_SEGS - 11; seg += 6) {
          if (occupiedSegs.has(seg)) continue;
          const sx = seg * SEG_W + 20;
          const sy = ys[seg] - (seg % 12 === 0 ? 78 : 38);
          addCollectibleStar(sx, sy, seg * 0.4);
        }

        // 2 Kanistry paliwa na okrążenie (ok. 35% i 70% trasy)
        for (const frac of [0.36, 0.71]) {
          const fSeg = Math.round(NUM_SEGS * frac);
          const fx = fSeg * SEG_W;
          const fy = ys[fSeg] - 42;
          const can = this.add.image(fx, fy, 'fuel_can').setDepth(8);
          this.lapObjects.push(can);
          this.fuelItems.push({ sprite: can, baseY: fy, phase: fSeg, collected: false });
        }

        // Flaga METY
        const finishGate = this.add.image(TRACK_END_X, ys[NUM_SEGS - 8] - 66, 'finish_gate').setDepth(5);
        this.lapObjects.push(finishGate);
      }

      isWheelBody(body: MatterJS.BodyType): boolean {
        return body === this.wheelBack.body || body === this.wheelFront.body;
      }

      isCarBody(body: MatterJS.BodyType): boolean {
        return body === this.chassis.body || this.isWheelBody(body);
      }

      handleCollisionStart(event: Phaser.Physics.Matter.Events.CollisionStartEvent) {
        const now = this.time.now;
        for (const pair of event.pairs) {
          const a = pair.bodyA;
          const b = pair.bodyB;
          const wheelHit = this.isWheelBody(a) ? b : this.isWheelBody(b) ? a : null;
          const carHit = this.isCarBody(a) ? b : this.isCarBody(b) ? a : null;

          if (wheelHit) {
            if (
              wheelHit.label === 'ground' ||
              wheelHit.label === 'ramp' ||
              wheelHit.label === 'obstacle' ||
              wheelHit.label === 'crate'
            ) {
              this.lastGroundedTime = now;
            }
            if (wheelHit.label === 'mud') {
              this.inMudUntil = now + 220;
              if (now - this.lastMudSfx > 380) {
                this.lastMudSfx = now;
                playSfx('mud');
                this.spawnBurst(this.chassis.x, this.chassis.y + 18, 6, 0x854d0e, 2.2, 4.5);
              }
            }
          }

          if (carHit) {
            if (carHit.label === 'boost') {
              if (this.lastBoostBodyId !== carHit.id || now - this.lastBoostTime > 1500) {
                this.lastBoostBodyId = carHit.id;
                this.lastBoostTime = now;
                this.turboUntil = now + 1500;
                playSfx('boost');
                this.spawnBurst(this.chassis.x - 36, this.chassis.y + 6, 12, 0xf97316, 3.5, 6);
                this.spawnFloatingText(this.chassis.x, this.chassis.y - 48, '⚡ TURBO!', '#ea580c');
              }
            } else if (carHit.label === 'crate') {
              const lastHit = this.crateHitCooldowns.get(carHit.id) ?? 0;
              const speed = Math.hypot(
                (this.chassis.body as MatterJS.BodyType).velocity.x,
                (this.chassis.body as MatterJS.BodyType).velocity.y
              );
              if (speed > 2.2 && now - lastHit > 400) {
                this.crateHitCooldowns.set(carHit.id, now);
                playSfx('smash');
                this.spawnBurst(carHit.position.x, carHit.position.y, 7, 0xd97706, 2.8, 5, true);
              }
            }
          }
        }
      }

      handleCollisionActive(event: Phaser.Physics.Matter.Events.CollisionActiveEvent) {
        const now = this.time.now;
        for (const pair of event.pairs) {
          const a = pair.bodyA;
          const b = pair.bodyB;
          const wheelHit = this.isWheelBody(a) ? b : this.isWheelBody(b) ? a : null;
          if (!wheelHit) continue;

          if (
            wheelHit.label === 'ground' ||
            wheelHit.label === 'ramp' ||
            wheelHit.label === 'obstacle' ||
            wheelHit.label === 'crate'
          ) {
            this.lastGroundedTime = now;
          } else if (wheelHit.label === 'mud') {
            this.inMudUntil = now + 220;
          }
        }
      }

      handleAfterUpdate() {
        // Idealna synchronizacja wizualnej karoserii i widocznych wahaczy z fizyką Matter.js
        this.carVisual.setPosition(this.chassis.x, this.chassis.y).setRotation(this.chassis.rotation);

        this.suspensionGfx.clear();
        const cos = Math.cos(this.chassis.rotation);
        const sin = Math.sin(this.chassis.rotation);

        const toWorld = (lx: number, ly: number) => ({
          x: this.chassis.x + lx * cos - ly * sin,
          y: this.chassis.y + lx * sin + ly * cos,
        });

        if (this.driverHeadSprite) {
          const headPos = toWorld(-4, -22);
          this.driverHeadSprite
            .setPosition(headPos.x, headPos.y)
            .setRotation(this.chassis.rotation);
        }
        if (this.driverHatSprite) {
          const hatPos = toWorld(-4, driverHatOffsetY);
          this.driverHatSprite
            .setPosition(hatPos.x, hatPos.y)
            .setRotation(this.chassis.rotation);
        }

        // Wahacze i sprężyny do obu kół
        for (const dir of [-1, 1] as const) {
          const wheel = dir === -1 ? this.wheelBack : this.wheelFront;
          const pivot = toWorld(0, 12);
          const strutTop = toWorld(dir * 36, -6);

          // Sztywny wahacz
          this.suspensionGfx.lineStyle(5, 0x334155, 1);
          this.suspensionGfx.lineBetween(pivot.x, pivot.y, wheel.x, wheel.y);

          // Sprężyna amortyzatora
          this.suspensionGfx.lineStyle(3, 0xfbbf24, 1);
          this.suspensionGfx.lineBetween(strutTop.x, strutTop.y, wheel.x, wheel.y);
        }
      }

      spawnBurst(
        x: number,
        y: number,
        count: number,
        color: number,
        minSpeed: number,
        maxSpeed: number,
        square = false
      ) {
        for (let i = 0; i < count; i++) {
          const angle = Phaser.Math.FloatBetween(-Math.PI, 0);
          const speed = Phaser.Math.FloatBetween(minSpeed, maxSpeed);
          const obj = square
            ? this.add.rectangle(x, y, 7, 7, color).setDepth(13)
            : this.add.circle(x, y, Phaser.Math.Between(3, 6), color).setDepth(13);
          this.particles.push({
            obj,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 1,
            life: 0,
            maxLife: Phaser.Math.Between(320, 560),
            gravity: 0.14,
          });
        }
      }

      spawnFloatingText(x: number, y: number, message: string, colorHex: string) {
        const text = this.add
          .text(x, y, message, {
            fontSize: '18px',
            fontStyle: 'bold',
            color: colorHex,
            stroke: '#ffffff',
            strokeThickness: 4,
          })
          .setOrigin(0.5)
          .setDepth(20);
        this.floatingLabels.push({
          text,
          vy: -1.1,
          life: 0,
          maxLife: 750,
        });
      }

      update(time: number, delta: number) {
        if (isPausedRef.current || finishedRef.current) return;
        const goRight = Boolean(controlsRef.current.gas || this.cursors?.right.isDown);
        const goLeft = Boolean(controlsRef.current.brake || this.cursors?.left.isDown);
        const wantJump = Boolean(
          controlsRef.current.jump || this.cursors?.up.isDown || this.spaceKey?.isDown
        );

        const isGrounded = time - this.lastGroundedTime < 180;
        const isTurbo = time < this.turboUntil;
        const inMud = time < this.inMudUntil;

        if (isTurbo !== this.lastHudTurbo) {
          this.lastHudTurbo = isTurbo;
          setTurboActive(isTurbo);
        }

        // Napęd kół (płynne rozpędzanie bez tłumienia zjazdu z górki)
        const targetSpin = car.maxSpeed * (isTurbo ? 1.38 : 1) * (inMud ? 0.58 : 1);
        const accel = isGrounded ? 0.032 : 0.018;

        const wBack = (this.wheelBack.body as MatterJS.BodyType).angularVelocity;
        const wFront = (this.wheelFront.body as MatterJS.BodyType).angularVelocity;
        const chassisBody = this.chassis.body as MatterJS.BodyType;

        if (goRight || isTurbo) {
          if (wBack < targetSpin) {
            this.wheelBack.setAngularVelocity(Math.min(targetSpin, wBack + accel));
          }
          if (wFront < targetSpin) {
            this.wheelFront.setAngularVelocity(Math.min(targetSpin, wFront + accel));
          }
          // Delikatny ciąg przy kontakcie z podłożem ułatwia podjazdy pod strome górki
          if (isGrounded && chassisBody.velocity.x < 12) {
            const forceMag = inMud ? 0.0018 : isTurbo ? 0.0065 : 0.0038;
            const ang = this.chassis.rotation;
            this.chassis.applyForce(
              new Phaser.Math.Vector2(Math.cos(ang) * forceMag, Math.sin(ang) * forceMag)
            );
          }

          if (isTurbo && Math.random() < 0.65) {
            this.spawnBurst(this.chassis.x - 42, this.chassis.y + 8, 1, 0xf97316, 1.5, 3);
          } else if (isGrounded && Math.random() < 0.28) {
            this.spawnBurst(
              this.wheelBack.x - 8,
              this.wheelBack.y + 14,
              1,
              inMud ? 0x854d0e : 0xd6d3d1,
              0.8,
              2
            );
          }
        } else if (goLeft) {
          const revSpin = -0.3 * (inMud ? 0.6 : 1);
          if (wBack > revSpin) {
            this.wheelBack.setAngularVelocity(Math.max(revSpin, wBack - 0.028));
          }
          if (wFront > revSpin) {
            this.wheelFront.setAngularVelocity(Math.max(revSpin, wFront - 0.028));
          }
        }

        // Delikatna kontrola przechyłu w locie (bez dzikich salt)
        if (!isGrounded) {
          if (goRight && this.chassis.angle > -30) {
            this.chassis.setAngularVelocity(chassisBody.angularVelocity - 0.004);
          } else if (goLeft && this.chassis.angle < 30) {
            this.chassis.setAngularVelocity(chassisBody.angularVelocity + 0.004);
          } else {
            this.chassis.setAngularVelocity(chassisBody.angularVelocity * 0.94);
          }
        }

        // Skok CAŁEGO auta jednocześnie (podwozie + oba koła!) -> zero rozkładania się zawieszenia
        if (wantJump && isGrounded && time - this.lastJumpTime > 450) {
          this.lastJumpTime = time;
          this.lastGroundedTime = 0;
          const vy = -car.jumpPower;
          this.chassis.setVelocityY(vy);
          this.wheelBack.setVelocityY(vy);
          this.wheelFront.setVelocityY(vy);
          playSfx('jump');
          this.spawnBurst(this.wheelBack.x, this.wheelBack.y + 16, 5, 0xe7e5e4, 1.2, 3.2);
          this.spawnBurst(this.wheelFront.x, this.wheelFront.y + 16, 5, 0xe7e5e4, 1.2, 3.2);
        }

        // Bezpieczne auto-prostowanie wszystkich 3 ciał razem
        if (Math.abs(this.chassis.angle) > 105) {
          this.upsideDownMs += delta;
          if (this.upsideDownMs > 450) {
            this.upsideDownMs = 0;
            const cx = this.chassis.x;
            const cy = this.chassis.y - 48;
            this.chassis.setPosition(cx, cy);
            this.chassis.setAngle(0);
            this.chassis.setVelocity(0, -1.5);
            this.chassis.setAngularVelocity(0);

            this.wheelBack.setPosition(cx - 36, cy + 18);
            this.wheelBack.setVelocity(0, -1.5);
            this.wheelBack.setAngularVelocity(0);

            this.wheelFront.setPosition(cx + 36, cy + 18);
            this.wheelFront.setVelocity(0, -1.5);
            this.wheelFront.setAngularVelocity(0);
          }
        } else {
          this.upsideDownMs = 0;
        }

        // Zbieranie gwiazdek
        for (const item of this.starItems) {
          if (item.collected) continue;
          item.sprite.y = item.baseY + Math.sin(time * 0.0045 + item.phase) * 5;
          const dist = Phaser.Math.Distance.Between(
            this.chassis.x,
            this.chassis.y,
            item.sprite.x,
            item.sprite.y
          );
          if (dist < 58) {
            item.collected = true;
            this.spawnBurst(item.sprite.x, item.sprite.y, 7, 0xfacc15, 1.5, 4);
            this.spawnFloatingText(item.sprite.x, item.sprite.y - 16, '+1 ⭐', '#d97706');
            item.sprite.destroy();
            starsRef.current += 1;
            setStars(starsRef.current);
            playSfx('star');
          }
        }

        // Zbieranie kanistrów paliwa (+5s/6s + krótkie TURBO)
        for (const item of this.fuelItems) {
          if (item.collected) continue;
          item.sprite.y = item.baseY + Math.sin(time * 0.004 + item.phase) * 4;
          const dist = Phaser.Math.Distance.Between(
            this.chassis.x,
            this.chassis.y,
            item.sprite.x,
            item.sprite.y
          );
          if (dist < 60) {
            item.collected = true;
            const bonusSec = compactMode ? 5 : 6;
            const turboDuration = compactMode ? 1800 : 1500;
            this.turboUntil = Math.max(this.turboUntil, time + turboDuration);
            this.spawnBurst(item.sprite.x, item.sprite.y, 8, 0x10b981, 1.5, 4.2);
            this.spawnFloatingText(
              item.sprite.x,
              item.sprite.y - 18,
              `+${bonusSec}s ⛽ TURBO!`,
              '#059669'
            );
            item.sprite.destroy();
            fuelLeftRef.current += bonusSec;
            setFuelLeft(fuelLeftRef.current);
            playSfx('fuel');
            showBanner(`⛽ +${bonusSec}s paliwa i krótkie TURBO!`);
          }
        }

        // Aktualizacja paska postępu do METY
        const pct = Phaser.Math.Clamp(
          Math.round(((this.chassis.x - TRACK_START_X) / (TRACK_END_X - TRACK_START_X)) * 100),
          0,
          100
        );
        if (pct !== this.lastHudProgress) {
          this.lastHudProgress = pct;
          setProgressPercent(pct);
        }

        // Przekroczenie linii METY -> bonus +5 ⭐ i kolejne okrążenie
        if (!this.lapFinishing && this.chassis.x >= TRACK_END_X) {
          this.lapFinishing = true;
          starsRef.current += 5;
          setStars(starsRef.current);
          playSfx('lap');
          this.spawnBurst(this.chassis.x, this.chassis.y - 30, 20, 0xfacc15, 2.5, 6.5, true);
          this.spawnBurst(this.chassis.x, this.chassis.y - 30, 15, 0xec4899, 2.5, 6.5, true);
          this.spawnFloatingText(this.chassis.x, this.chassis.y - 60, '🏁 META! +5 ⭐', '#059669');
          showBanner(`🏁 Okrążenie ${this.currentLap} ukończone! Bonus +5 ⭐!`);

          const finishedLap = this.currentLap;
          this.currentLap = finishedLap + 1;

          this.time.delayedCall(950, () => {
            if (finishedRef.current) return;
            setLap(this.currentLap);
            this.buildLap(this.currentLap);
            this.resetCarToStart();
            setProgressPercent(0);
          });
        }

        // Aktualizacja lekkich cząsteczek
        for (let i = this.particles.length - 1; i >= 0; i--) {
          const p = this.particles[i];
          p.life += delta;
          if (p.life >= p.maxLife) {
            p.obj.destroy();
            this.particles.splice(i, 1);
            continue;
          }
          p.vy += p.gravity;
          p.obj.x += p.vx;
          p.obj.y += p.vy;
          p.obj.alpha = 1 - p.life / p.maxLife;
        }

        // Aktualizacja unoszących się napisów
        for (let i = this.floatingLabels.length - 1; i >= 0; i--) {
          const fl = this.floatingLabels[i];
          fl.life += delta;
          if (fl.life >= fl.maxLife) {
            fl.text.destroy();
            this.floatingLabels.splice(i, 1);
            continue;
          }
          fl.text.y += fl.vy;
          fl.text.alpha = 1 - fl.life / fl.maxLife;
        }
      }
    }

    const game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: containerRef.current,
      width: CANVAS_W,
      height: CANVAS_H,
      backgroundColor: '#7dd3fc',
      scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH,
      },
      physics: {
        default: 'matter',
        matter: {
          gravity: { x: 0, y: 1.35 },
          positionIterations: 10,
          velocityIterations: 8,
          constraintIterations: 4,
        },
      },
      scene: [DriveScene],
    });

    return () => {
      game.destroy(true);
    };
  }, [car, physicsLevel, playerAvatar, compactMode]);

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div className="space-y-3">
      {/* Pasek statusu jazdy */}
      <div className="bg-white rounded-2xl p-3 sm:p-4 shadow-sm border border-sky-100 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="text-2xl">{car.emoji}</span>
            <div>
              <p className="text-[11px] font-bold text-slate-500 uppercase">
                Kierowca • {car.namePl}
              </p>
              <p className="font-extrabold text-slate-800 leading-tight">{playerName}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            {turboActive && (
              <span className="inline-flex items-center gap-1 bg-orange-500 text-white px-2.5 py-1 rounded-xl text-xs font-black animate-pulse">
                <Zap className="w-3.5 h-3.5 fill-current" />
                TURBO!
              </span>
            )}

            <div className="flex items-center gap-1.5 bg-amber-100 text-amber-900 px-3 py-1.5 rounded-xl font-black text-sm">
              <Star className="w-4 h-4 fill-amber-400 text-amber-500" />
              {stars}
            </div>

            <div className="flex items-center gap-1.5 bg-emerald-100 text-emerald-900 px-3 py-1.5 rounded-xl font-black text-sm">
              <Fuel className="w-4 h-4 text-emerald-600" />
              {formatTime(fuelLeft)}
            </div>

            <button
              type="button"
              onClick={() => {
                playSfx('click');
                applyPause(!isPaused);
              }}
              className={`inline-flex items-center gap-1 text-xs font-extrabold px-3 py-2 rounded-xl transition ${
                isPaused
                  ? 'bg-amber-400 hover:bg-amber-500 text-amber-950'
                  : 'bg-sky-100 hover:bg-sky-200 text-sky-800'
              }`}
            >
              {isPaused ? (
                <Play className="w-3.5 h-3.5 fill-current" />
              ) : (
                <Pause className="w-3.5 h-3.5" />
              )}
              {isPaused ? 'Wznów' : 'Pauza'}
            </button>

            <button
              type="button"
              onClick={() => {
                if (!finishedRef.current) {
                  finishedRef.current = true;
                  playSfx('win');
                  onFinishRef.current(starsRef.current);
                }
              }}
              className="text-xs font-bold px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600"
            >
              Zakończ turę
            </button>
          </div>
        </div>

        {/* Pasek postępu do METY */}
        <div className="flex items-center gap-2.5 text-xs font-bold text-slate-600">
          <span className="inline-flex items-center gap-1 bg-sky-100 text-sky-800 px-2.5 py-0.5 rounded-full shrink-0">
            <Flag className="w-3.5 h-3.5" />
            Okrążenie {lap}
          </span>
          <div className="relative flex-1 h-3 bg-slate-100 rounded-full overflow-hidden border border-slate-200">
            <div
              className="h-full bg-gradient-to-r from-emerald-400 to-sky-500 transition-all duration-150"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <span className="shrink-0 text-slate-700 font-black">🏁 {progressPercent}%</span>
        </div>
      </div>

      {/* Okno gry Phaser z ewentualnym banerem bonusowym i pauzą */}
      <div className="relative max-w-4xl mx-auto">
        {bannerText && (
          <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 z-10 bg-amber-400 text-amber-950 px-4 py-1.5 rounded-full font-black text-xs sm:text-sm shadow-lg border-2 border-white whitespace-nowrap">
            {bannerText}
          </div>
        )}
        {isPaused && (
          <div className="absolute inset-0 z-20 rounded-3xl bg-slate-950/60 backdrop-blur-[2px] flex flex-col items-center justify-center gap-3 p-4 text-center">
            <p className="text-xl sm:text-2xl font-black text-white drop-shadow">
              ⏸️ Jazda wstrzymana
            </p>
            <button
              type="button"
              onClick={() => {
                playSfx('click');
                applyPause(false);
              }}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white font-black text-base shadow-xl active:scale-95"
            >
              <Play className="w-5 h-5 fill-current" />
              Wznów jazdę
            </button>
          </div>
        )}
        <div
          ref={containerRef}
          style={{ aspectRatio: `${CANVAS_W} / ${CANVAS_H}` }}
          className="w-full rounded-3xl overflow-hidden shadow-lg border-4 border-white bg-sky-200"
        />
      </div>

      {/* Duże przyciski dotykowe dla telefonu (obsługa wielodotyku + klawiatura) */}
      <div className="flex items-center justify-between gap-3 max-w-xl mx-auto select-none">
        <button
          type="button"
          onContextMenu={(e) => e.preventDefault()}
          onPointerDown={(e) => {
            e.preventDefault();
            controlsRef.current.brake = true;
          }}
          onPointerUp={() => (controlsRef.current.brake = false)}
          onPointerLeave={() => (controlsRef.current.brake = false)}
          onPointerCancel={() => (controlsRef.current.brake = false)}
          className="touch-none select-none flex-1 py-4 rounded-2xl bg-slate-200 active:bg-slate-300 font-black text-slate-700 flex items-center justify-center gap-2 shadow"
        >
          <RotateCcw className="w-5 h-5" />
          Cofnij
        </button>

        <button
          type="button"
          onContextMenu={(e) => e.preventDefault()}
          onPointerDown={(e) => {
            e.preventDefault();
            controlsRef.current.jump = true;
          }}
          onPointerUp={() => (controlsRef.current.jump = false)}
          onPointerLeave={() => (controlsRef.current.jump = false)}
          onPointerCancel={() => (controlsRef.current.jump = false)}
          className="touch-none select-none flex-1 py-4 rounded-2xl bg-sky-500 active:bg-sky-600 text-white font-black flex items-center justify-center gap-2 shadow-lg shadow-sky-200"
        >
          <ArrowUp className="w-6 h-6" />
          SKOK!
        </button>

        <button
          type="button"
          onContextMenu={(e) => e.preventDefault()}
          onPointerDown={(e) => {
            e.preventDefault();
            controlsRef.current.gas = true;
          }}
          onPointerUp={() => (controlsRef.current.gas = false)}
          onPointerLeave={() => (controlsRef.current.gas = false)}
          onPointerCancel={() => (controlsRef.current.gas = false)}
          className="touch-none select-none flex-[1.5] py-4 rounded-2xl bg-emerald-500 active:bg-emerald-600 text-white font-black text-lg flex items-center justify-center gap-2 shadow-lg shadow-emerald-200"
        >
          GAZ!
          <ArrowRight className="w-6 h-6" />
        </button>
      </div>
      <p className="text-center text-xs text-slate-500 font-medium">
        Jedź do flagi 🏁, rozwalaj skrzynie, skacz z ramp nad przeszkodami i łap ⛽ paliwo! (Klawiatura: ← → ↑ Spacja)
      </p>
    </div>
  );
};
