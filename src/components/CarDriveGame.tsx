import React, { useEffect, useRef, useState } from 'react';
import Phaser from 'phaser';
import { Fuel, Star, ArrowRight, ArrowUp, RotateCcw } from 'lucide-react';
import { CarOption, PhysicsLevel } from '../types/game';
import { playSfx } from '../utils/audio';

interface CarDriveGameProps {
  playerName: string;
  car: CarOption;
  fuelPercent: number; // np. 50 - 100
  physicsLevel: PhysicsLevel;
  onFinish: (starsCollected: number) => void;
}

export const CarDriveGame: React.FC<CarDriveGameProps> = ({
  playerName,
  car,
  fuelPercent,
  physicsLevel,
  onFinish,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const controlsRef = useRef({ gas: false, brake: false, jump: false });

  // Czas jazdy zależny od paliwa: 100% = 150 sekund (2.5 minuty), min 60s
  const totalSeconds = Math.max(60, Math.round((fuelPercent / 100) * 150));
  const [fuelLeft, setFuelLeft] = useState(totalSeconds);
  const [stars, setStars] = useState(0);
  const starsRef = useRef(0);
  const finishedRef = useRef(false);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setFuelLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          if (!finishedRef.current) {
            finishedRef.current = true;
            playSfx('win');
            onFinish(starsRef.current);
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [onFinish]);

  useEffect(() => {
    if (!containerRef.current) return;

    const width = 800;
    const height = 420;
    const carColorNum = parseInt(car.colorHex.replace('#', ''), 16);
    const accentColorNum = parseInt(car.accentHex.replace('#', ''), 16);

    class DriveScene extends Phaser.Scene {
      chassis!: Phaser.Physics.Matter.Image;
      wheelFront!: Phaser.Physics.Matter.Image;
      wheelBack!: Phaser.Physics.Matter.Image;
      cursors?: Phaser.Types.Input.Keyboard.CursorKeys;
      spaceKey?: Phaser.Input.Keyboard.Key;
      starSprites: Phaser.GameObjects.Text[] = [];
      lastJumpTime = 0;

      constructor() {
        super('DriveScene');
      }

      create() {
        this.cameras.main.setBackgroundColor('#bae6fd');

        // Tekstury proceduralne
        const gfx = this.make.graphics({ x: 0, y: 0 });
        // Podwozie auta
        gfx.fillStyle(carColorNum, 1);
        gfx.fillRoundedRect(0, 0, 90, 32, 10);
        gfx.fillStyle(accentColorNum, 1);
        gfx.fillRoundedRect(14, 4, 42, 14, 5);
        gfx.generateTexture('car_body', 90, 32);
        gfx.clear();

        // Koło
        gfx.fillStyle(0x1e293b, 1);
        gfx.fillCircle(18, 18, 18);
        gfx.fillStyle(0x94a3b8, 1);
        gfx.fillCircle(18, 18, 9);
        gfx.generateTexture('wheel', 36, 36);
        gfx.destroy();

        // Chmury i drzewa w tle (dekoracja)
        for (let i = 0; i < 40; i++) {
          const x = i * 320 + Phaser.Math.Between(0, 140);
          this.add.circle(x, Phaser.Math.Between(40, 120), Phaser.Math.Between(22, 38), 0xffffff, 0.75);
          this.add.circle(x + 25, Phaser.Math.Between(40, 120), Phaser.Math.Between(18, 30), 0xffffff, 0.75);
        }

        // Teren Matter.js (długa trasa 12 000 px)
        const segWidth = 140;
        const numSegments = 90;
        let currentY = 330;
        const bumpiness = physicsLevel === 1 ? 12 : physicsLevel === 2 ? 26 : 42;

        for (let i = 0; i < numSegments; i++) {
          const x = i * segWidth;
          const nextY =
            i < 4
              ? 330
              : Phaser.Math.Clamp(
                  currentY + Phaser.Math.Between(-bumpiness, bumpiness),
                  240,
                  365
                );
          const midY = (currentY + nextY) / 2;
          const angle = Math.atan2(nextY - currentY, segWidth);
          const length = Math.hypot(segWidth, nextY - currentY) + 6;

          // Ziemia wizualna
          const rect = this.add.rectangle(x + segWidth / 2, midY + 60, length, 140, 0x10b981);
          rect.setRotation(angle);

          const topLine = this.add.rectangle(x + segWidth / 2, midY - 4, length, 10, 0x059669);
          topLine.setRotation(angle);

          // Fizyka podłoża
          this.matter.add.rectangle(x + segWidth / 2, midY + 60, length, 140, {
            isStatic: true,
            angle,
            friction: 0.9,
            restitution: 0.05,
          });

          // Gwiazdki co kilka segmentów
          if (i > 3 && i % 3 === 0) {
            const starText = this.add
              .text(x + segWidth / 2, midY - Phaser.Math.Between(45, 95), '⭐', {
                fontSize: '30px',
              })
              .setOrigin(0.5);
            this.starSprites.push(starText);
          }

          // Małe kamienie / przeszkody na poziomie 2 i 3
          if (physicsLevel >= 2 && i > 6 && i % 7 === 0) {
            const rockX = x + segWidth / 2;
            const rockY = midY - 14;
            this.add.circle(rockX, rockY, 13, 0x64748b);
            this.matter.add.circle(rockX, rockY, 13, {
              friction: 0.4,
              restitution: 0.3,
              density: 0.002,
            });
          }

          currentY = nextY;
        }

        // Ściany końcowe
        this.matter.add.rectangle(-40, 200, 80, 600, { isStatic: true });
        this.matter.add.rectangle(numSegments * segWidth, 200, 80, 600, { isStatic: true });

        // Samochód
        const group = this.matter.world.nextGroup(true);
        this.chassis = this.matter.add.image(160, 250, 'car_body', undefined, {
          collisionFilter: { group },
          density: 0.003,
          friction: 0.4,
        });
        this.wheelBack = this.matter.add.image(130, 276, 'wheel', undefined, {
          collisionFilter: { group },
          shape: 'circle',
          friction: 0.95,
          restitution: 0.15,
          density: 0.004,
        });
        this.wheelFront = this.matter.add.image(190, 276, 'wheel', undefined, {
          collisionFilter: { group },
          shape: 'circle',
          friction: 0.95,
          restitution: 0.15,
          density: 0.004,
        });

        this.matter.add.constraint(this.chassis.body as MatterJS.BodyType, this.wheelBack.body as MatterJS.BodyType, 28, 0.35, {
          pointA: { x: -28, y: 14 },
        });
        this.matter.add.constraint(this.chassis.body as MatterJS.BodyType, this.wheelFront.body as MatterJS.BodyType, 28, 0.35, {
          pointA: { x: 28, y: 14 },
        });

        this.cameras.main.startFollow(this.chassis, true, 0.12, 0.12, -140, 40);
        this.cameras.main.setBounds(0, 0, numSegments * segWidth, height);

        if (this.input.keyboard) {
          this.cursors = this.input.keyboard.createCursorKeys();
          this.spaceKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
        }
      }

      update(time: number) {
        const goRight = controlsRef.current.gas || this.cursors?.right.isDown;
        const goLeft = controlsRef.current.brake || this.cursors?.left.isDown;
        const wantJump =
          controlsRef.current.jump || this.cursors?.up.isDown || this.spaceKey?.isDown;

        const maxSpeed = physicsLevel === 1 ? 0.24 : 0.3;

        if (goRight) {
          this.wheelFront.setAngularVelocity(maxSpeed);
          this.wheelBack.setAngularVelocity(maxSpeed);
        } else if (goLeft) {
          this.wheelFront.setAngularVelocity(-0.2);
          this.wheelBack.setAngularVelocity(-0.2);
        }

        if (wantJump && time - this.lastJumpTime > 900) {
          this.lastJumpTime = time;
          this.chassis.setVelocityY(-8.5);
          playSfx('jump');
        }

        // Auto-prostowanie gdy auto się przewróci
        if (Math.abs(this.chassis.angle) > 105) {
          this.chassis.setAngle(0);
          this.chassis.setVelocityY(-5);
        }

        // Zbieranie gwiazdek
        for (let i = this.starSprites.length - 1; i >= 0; i--) {
          const s = this.starSprites[i];
          const dist = Phaser.Math.Distance.Between(this.chassis.x, this.chassis.y, s.x, s.y);
          if (dist < 56) {
            s.destroy();
            this.starSprites.splice(i, 1);
            starsRef.current += 1;
            setStars(starsRef.current);
            playSfx('star');
          }
        }
      }
    }

    const game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: containerRef.current,
      width,
      height,
      scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH,
      },
      physics: {
        default: 'matter',
        matter: {
          gravity: { x: 0, y: 1.1 },
        },
      },
      scene: [DriveScene],
    });

    return () => {
      game.destroy(true);
    };
  }, [car.accentHex, car.colorHex, physicsLevel]);

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div className="space-y-4">
      {/* Pasek statusu jazdy */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-2xl p-3.5 shadow-sm border border-sky-100">
        <div className="flex items-center gap-2">
          <span className="text-2xl">{car.emoji}</span>
          <div>
            <p className="text-xs font-bold text-slate-500 uppercase">Kierowca</p>
            <p className="font-extrabold text-slate-800">{playerName}</p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5 bg-amber-100 text-amber-900 px-3 py-1.5 rounded-xl font-black">
            <Star className="w-5 h-5 fill-amber-400 text-amber-500" />
            {stars}
          </div>

          <div className="flex items-center gap-1.5 bg-emerald-100 text-emerald-900 px-3 py-1.5 rounded-xl font-black">
            <Fuel className="w-5 h-5 text-emerald-600" />
            {formatTime(fuelLeft)}
          </div>

          <button
            type="button"
            onClick={() => {
              if (!finishedRef.current) {
                finishedRef.current = true;
                playSfx('win');
                onFinish(starsRef.current);
              }
            }}
            className="text-xs font-bold px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600"
          >
            Zakończ turę
          </button>
        </div>
      </div>

      {/* Okno gry Phaser */}
      <div
        ref={containerRef}
        className="w-full max-w-4xl mx-auto rounded-3xl overflow-hidden shadow-lg border-4 border-white bg-sky-200"
      />

      {/* Duże przyciski dotykowe dla telefonu (oraz podpowiedź klawiatury) */}
      <div className="flex items-center justify-between gap-4 max-w-xl mx-auto select-none">
        <button
          type="button"
          onPointerDown={() => (controlsRef.current.brake = true)}
          onPointerUp={() => (controlsRef.current.brake = false)}
          onPointerLeave={() => (controlsRef.current.brake = false)}
          className="flex-1 py-4 rounded-2xl bg-slate-200 active:bg-slate-300 font-black text-slate-700 flex items-center justify-center gap-2 shadow"
        >
          <RotateCcw className="w-5 h-5" />
          Cofnij
        </button>

        <button
          type="button"
          onPointerDown={() => (controlsRef.current.jump = true)}
          onPointerUp={() => (controlsRef.current.jump = false)}
          onPointerLeave={() => (controlsRef.current.jump = false)}
          className="flex-1 py-4 rounded-2xl bg-sky-500 active:bg-sky-600 text-white font-black flex items-center justify-center gap-2 shadow-lg shadow-sky-200"
        >
          <ArrowUp className="w-6 h-6" />
          SKOK!
        </button>

        <button
          type="button"
          onPointerDown={() => (controlsRef.current.gas = true)}
          onPointerUp={() => (controlsRef.current.gas = false)}
          onPointerLeave={() => (controlsRef.current.gas = false)}
          className="flex-[1.5] py-4 rounded-2xl bg-emerald-500 active:bg-emerald-600 text-white font-black text-lg flex items-center justify-center gap-2 shadow-lg shadow-emerald-200"
        >
          GAZ!
          <ArrowRight className="w-6 h-6" />
        </button>
      </div>
      <p className="text-center text-xs text-slate-500 font-medium">
        Na komputerze możesz też używać strzałek (← → ↑) lub Spacji.
      </p>
    </div>
  );
};
