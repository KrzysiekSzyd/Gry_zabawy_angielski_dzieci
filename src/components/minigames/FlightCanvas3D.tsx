import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp } from 'lucide-react';
import { AvatarConfig, PhysicsLevel, WordItem } from '../../types/game';
import { shuffleArray } from '../../utils/shuffle';

export interface PlaneStyleOption {
  id: string;
  namePl: string;
  nameEn: string;
  emoji: string;
  bodyHex: string;
  wingHex: string;
  stripeHex: string;
  taglinePl: string;
}

export interface FlightGateOption {
  word: WordItem;
  isTarget: boolean;
  eliminated?: boolean;
}

interface FlightCanvas3DProps {
  planeStyle: PlaneStyleOption;
  playerAvatar: AvatarConfig;
  physicsLevel: PhysicsLevel;
  roundKey: number;
  gateOptions: FlightGateOption[];
  showPolishOnGates: boolean;
  finishRun: boolean;
  paused: boolean;
  onGatePass: (word: WordItem, isTarget: boolean) => void;
  onGateMissedAll: () => void;
  onStarPickup: () => void;
  onObstacleHit: () => void;
  onFinishArchPassed: () => void;
}

const LANE_XS = [-6.2, 0, 6.2];
const GATE_COLOR_HEXES = [0x38bdf8, 0xa855f7, 0xf97316];

function disposeMaterial(mat: THREE.Material, skip?: Set<unknown>) {
  if (skip?.has(mat)) return;
  const withMap = mat as { map?: THREE.Texture | null };
  if (withMap.map && !skip?.has(withMap.map)) {
    withMap.map.dispose();
  }
  mat.dispose();
}

function disposeObject3D(root: THREE.Object3D, skip?: Set<unknown>) {
  root.traverse((obj) => {
    const meshLike = obj as {
      geometry?: THREE.BufferGeometry;
      material?: THREE.Material | THREE.Material[];
    };
    if (meshLike.geometry && !skip?.has(meshLike.geometry)) {
      meshLike.geometry.dispose();
    }
    if (meshLike.material) {
      if (Array.isArray(meshLike.material)) {
        for (const m of meshLike.material) {
          disposeMaterial(m, skip);
        }
      } else {
        disposeMaterial(meshLike.material, skip);
      }
    }
  });
}

function makeGateBadgeTexture(
  emoji: string,
  polishText: string | undefined,
  eliminated: boolean
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 256, 256);

    // Karta tła
    ctx.fillStyle = eliminated ? 'rgba(226, 232, 240, 0.72)' : 'rgba(255, 255, 255, 0.96)';
    ctx.strokeStyle = eliminated ? '#94a3b8' : '#0284c7';
    ctx.lineWidth = 10;

    const r = 34;
    ctx.beginPath();
    ctx.moveTo(14 + r, 14);
    ctx.lineTo(242 - r, 14);
    ctx.quadraticCurveTo(242, 14, 242, 14 + r);
    ctx.lineTo(242, 242 - r);
    ctx.quadraticCurveTo(242, 242, 242 - r, 242);
    ctx.lineTo(14 + r, 242);
    ctx.quadraticCurveTo(14, 242, 14, 242 - r);
    ctx.lineTo(14, 14 + r);
    ctx.quadraticCurveTo(14, 14, 14 + r, 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (eliminated) {
      ctx.globalAlpha = 0.45;
    }

    if (polishText) {
      ctx.font = '104px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
      ctx.fillText(emoji, 128, 102);

      const fontSize = polishText.length > 12 ? 23 : polishText.length > 9 ? 26 : 30;
      ctx.font = `900 ${fontSize}px system-ui, -apple-system, sans-serif`;
      ctx.fillStyle = eliminated ? '#64748b' : '#0f172a';
      ctx.fillText(polishText, 128, 198, 206);
    } else {
      ctx.font = '126px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
      ctx.fillText(emoji, 128, 130);
    }

    if (eliminated) {
      ctx.globalAlpha = 0.85;
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.moveTo(52, 52);
      ctx.lineTo(204, 204);
      ctx.moveTo(204, 52);
      ctx.lineTo(52, 204);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeEmojiSpriteTexture(emoji: string, label?: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 256, 160);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (label) {
      ctx.fillStyle = 'rgba(255,255,255,0.95)';
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.roundRect(14, 16, 228, 128, 28);
      ctx.fill();
      ctx.stroke();
      ctx.font = 'bold 42px system-ui, sans-serif';
      ctx.fillStyle = '#b45309';
      ctx.fillText(`${emoji} ${label}`, 128, 82);
    } else {
      ctx.font = '112px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
      ctx.fillText(emoji, 128, 84);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeFallbackPilotTexture(skinHex: string, hairHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = hairHex || '#78350f';
    ctx.beginPath();
    ctx.arc(64, 54, 46, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = skinHex || '#fed7aa';
    ctx.beginPath();
    ctx.arc(64, 68, 36, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(52, 66, 4.5, 0, Math.PI * 2);
    ctx.arc(76, 66, 4.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#9a3412';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(64, 72, 13, 0.2, Math.PI - 0.2);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export const FlightCanvas3D: React.FC<FlightCanvas3DProps> = ({
  planeStyle,
  playerAvatar,
  physicsLevel,
  roundKey,
  gateOptions,
  showPolishOnGates,
  finishRun,
  paused,
  onGatePass,
  onGateMissedAll,
  onStarPickup,
  onObstacleHit,
  onFinishArchPassed,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState(false);

  const callbacksRef = useRef({
    onGatePass,
    onGateMissedAll,
    onStarPickup,
    onObstacleHit,
    onFinishArchPassed,
  });
  callbacksRef.current = {
    onGatePass,
    onGateMissedAll,
    onStarPickup,
    onObstacleHit,
    onFinishArchPassed,
  };

  const pausedRef = useRef(paused);
  pausedRef.current = paused;

  const waveDataRef = useRef({
    roundKey,
    gateOptions,
    showPolishOnGates,
    finishRun,
  });
  waveDataRef.current = {
    roundKey,
    gateOptions,
    showPolishOnGates,
    finishRun,
  };

  const rebuildWaveRef = useRef<(() => void) | null>(null);

  // Sterowanie dotykowe/klawiszowe współdzielone z pętlą Three.js
  const keysRef = useRef({ left: false, right: false, up: false, down: false });
  const pointerTargetRef = useRef<{ active: boolean; x: number; y: number }>({
    active: false,
    x: 0,
    y: 0.4,
  });

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keysRef.current.left = true;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keysRef.current.right = true;
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') keysRef.current.up = true;
      if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') keysRef.current.down = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keysRef.current.left = false;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keysRef.current.right = false;
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') keysRef.current.up = false;
      if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') keysRef.current.down = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError(true);
      return;
    }

    setWebglError(false);
    const onContextLost = (ev: Event) => {
      ev.preventDefault();
      setWebglError(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost, false);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    const initW = container.clientWidth || 720;
    const initH = container.clientHeight || 400;
    renderer.setSize(initW, initH);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x7dd3fc);
    scene.fog = new THREE.FogExp2(0xbae6fd, 0.0062);

    const camera = new THREE.PerspectiveCamera(58, initW / initH, 0.1, 260);
    camera.position.set(0, 3.4, 11.5);
    camera.lookAt(0, 0.6, -24);

    // Oświetlenie nieba
    const hemi = new THREE.HemisphereLight(0xf0f9ff, 0x34d399, 1.15);
    scene.add(hemi);
    const dirLight = new THREE.DirectionalLight(0xfffbeb, 1.25);
    dirLight.position.set(16, 28, 18);
    scene.add(dirLight);

    // Słońce na horyzoncie
    const sunMesh = new THREE.Mesh(
      new THREE.SphereGeometry(7, 20, 20),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    sunMesh.position.set(28, 22, -135);
    scene.add(sunMesh);

    // Ocean w dole
    const seaMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(340, 340),
      new THREE.MeshLambertMaterial({ color: 0x0284c7 })
    );
    seaMesh.rotation.x = -Math.PI / 2;
    seaMesh.position.set(0, -18, -75);
    scene.add(seaMesh);

    // Wyspy i drzewa w dole
    const islands: THREE.Group[] = [];
    const islandGeo = new THREE.CylinderGeometry(7, 9, 1.8, 12);
    const islandMat = new THREE.MeshLambertMaterial({ color: 0x22c55e });
    const sandMat = new THREE.MeshLambertMaterial({ color: 0xfde68a });
    const treeMat = new THREE.MeshLambertMaterial({ color: 0x15803d });

    for (let i = 0; i < 10; i++) {
      const grp = new THREE.Group();
      const sand = new THREE.Mesh(new THREE.CylinderGeometry(8.2, 9.6, 0.9, 12), sandMat);
      sand.position.y = -0.35;
      grp.add(sand);
      const grass = new THREE.Mesh(islandGeo, islandMat);
      grp.add(grass);
      for (let t = 0; t < 3; t++) {
        const cone = new THREE.Mesh(new THREE.ConeGeometry(1.4, 3.8, 7), treeMat);
        cone.position.set((t - 1) * 2.5, 2.4, (t % 2 === 0 ? 1 : -1) * 1.4);
        grp.add(cone);
      }
      const scale = 0.8 + (i % 3) * 0.3;
      grp.scale.set(scale, 1, scale);
      grp.position.set((i % 2 === 0 ? -1 : 1) * (12 + (i * 7) % 24), -17.3, -15 - i * 19);
      scene.add(grp);
      islands.push(grp);
    }

    // Puszyste chmury dekoracyjne 3D
    const decoClouds: THREE.Group[] = [];
    const cloudMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
    const puffGeo = new THREE.SphereGeometry(2.1, 10, 10);

    for (let i = 0; i < 18; i++) {
      const cloud = new THREE.Group();
      for (let p = 0; p < 4; p++) {
        const puff = new THREE.Mesh(puffGeo, cloudMat);
        puff.position.set((p - 1.5) * 1.6, p === 1 || p === 2 ? 0.6 : 0, (p % 2) * 0.8);
        puff.scale.setScalar(p === 1 ? 1.25 : 0.88);
        cloud.add(puff);
      }
      const side = i % 2 === 0 ? -1 : 1;
      cloud.position.set(side * (14 + (i * 5) % 18), -6 + (i * 4) % 18, -12 - i * 11);
      scene.add(cloud);
      decoClouds.push(cloud);
    }

    // Model 3D samolotu gracza (widok zza ogona)
    const planeGroup = new THREE.Group();
    const bodyMat = new THREE.MeshLambertMaterial({ color: planeStyle.bodyHex });
    const wingMat = new THREE.MeshLambertMaterial({ color: planeStyle.wingHex });
    const stripeMat = new THREE.MeshLambertMaterial({ color: planeStyle.stripeHex });
    const darkMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
    const glassMat = new THREE.MeshLambertMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.75,
    });

    const fuselage = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.72, 3.6, 14), bodyMat);
    fuselage.rotation.x = Math.PI / 2;
    planeGroup.add(fuselage);

    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.68, 1.15, 14), stripeMat);
    nose.rotation.x = -Math.PI / 2;
    nose.position.z = -2.35;
    planeGroup.add(nose);

    const mainWing = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.16, 1.15), wingMat);
    mainWing.position.set(0, -0.05, -0.35);
    planeGroup.add(mainWing);

    const wingStripeL = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.18, 1.18), stripeMat);
    wingStripeL.position.set(-2.1, -0.04, -0.35);
    planeGroup.add(wingStripeL);

    const wingStripeR = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.18, 1.18), stripeMat);
    wingStripeR.position.set(2.1, -0.04, -0.35);
    planeGroup.add(wingStripeR);

    const tailWing = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.13, 0.65), wingMat);
    tailWing.position.set(0, 0.18, 1.48);
    planeGroup.add(tailWing);

    const tailFin = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.05, 0.85), stripeMat);
    tailFin.position.set(0, 0.68, 1.42);
    planeGroup.add(tailFin);

    const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.56, 14, 12), glassMat);
    canopy.scale.set(0.95, 0.9, 1.45);
    canopy.position.set(0, 0.52, -0.25);
    planeGroup.add(canopy);

    // Portret pilota w kokpicie
    let pilotTex: THREE.Texture;
    if (
      playerAvatar.characterPreset === 'lili' ||
      playerAvatar.characterPreset === 'laura' ||
      playerAvatar.characterPreset === 'koniczynka' ||
      playerAvatar.characterPreset === 'kotek'
    ) {
      const headFile =
        playerAvatar.characterPreset === 'laura'
          ? 'laura_head.png'
          : playerAvatar.characterPreset === 'koniczynka'
            ? 'koniczynka_head.png'
            : playerAvatar.characterPreset === 'kotek'
              ? 'kotek_head.png'
              : 'lili_head.png';
      pilotTex = new THREE.TextureLoader().load(`${import.meta.env.BASE_URL}avatars/${headFile}`);
      pilotTex.colorSpace = THREE.SRGBColorSpace;
    } else {
      pilotTex = makeFallbackPilotTexture(playerAvatar.skinColor, playerAvatar.hairColor);
    }
    const pilotSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: pilotTex, transparent: true })
    );
    pilotSprite.scale.set(0.88, 0.88, 1);
    pilotSprite.position.set(0, 0.72, -0.25);
    planeGroup.add(pilotSprite);

    // Kółka podwozia
    const wheelGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.16, 10);
    const wheelL = new THREE.Mesh(wheelGeo, darkMat);
    wheelL.rotation.z = Math.PI / 2;
    wheelL.position.set(-0.75, -0.78, -0.35);
    planeGroup.add(wheelL);
    const wheelR = new THREE.Mesh(wheelGeo, darkMat);
    wheelR.rotation.z = Math.PI / 2;
    wheelR.position.set(0.75, -0.78, -0.35);
    planeGroup.add(wheelR);

    // Wirujące 3-łopatowe śmigło na dziobie
    const propeller = new THREE.Group();
    propeller.position.set(0, 0, -2.96);
    const hub = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), darkMat);
    propeller.add(hub);
    for (let b = 0; b < 3; b++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.35, 0.05), darkMat);
      blade.rotation.z = (b * Math.PI * 2) / 3;
      blade.position.set(
        -Math.sin((b * Math.PI * 2) / 3) * 0.6,
        Math.cos((b * Math.PI * 2) / 3) * 0.6,
        0
      );
      propeller.add(blade);
    }
    planeGroup.add(propeller);

    // Płomyki boosta za ogonem
    const boostFlame = new THREE.Mesh(
      new THREE.ConeGeometry(0.32, 1.5, 10),
      new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.85 })
    );
    boostFlame.rotation.x = Math.PI / 2;
    boostFlame.position.set(0, -0.06, 2.5);
    boostFlame.visible = false;
    planeGroup.add(boostFlame);

    scene.add(planeGroup);

    // Dynamiczne grupy dla fali bramek, przeszkód i gwiazdek
    const waveGroup = new THREE.Group();
    scene.add(waveGroup);

    interface ActiveGate {
      x: number;
      y: number;
      radius: number;
      option: FlightGateOption;
    }

    interface ActiveObstacle {
      mesh: THREE.Group;
      x: number;
      y: number;
      z: number;
      radius: number;
      hit: boolean;
    }

    interface ActiveStar {
      mesh: THREE.Mesh;
      x: number;
      y: number;
      z: number;
      collected: boolean;
    }

    let activeGates: ActiveGate[] = [];
    let activeObstacles: ActiveObstacle[] = [];
    let activeStars: ActiveStar[] = [];
    let activeTextures: THREE.Texture[] = [];
    let isFinishArch = false;
    let waveZ = -148;
    let waveResolved = false;

    const flightSpeed = physicsLevel === 1 ? 22 : physicsLevel === 2 ? 28 : 34;
    const ringRadius = physicsLevel === 1 ? 2.45 : physicsLevel === 2 ? 2.2 : 1.98;

    const stormMat = new THREE.MeshLambertMaterial({ color: 0x475569 });
    const balloonColors = [0xef4444, 0xf59e0b, 0xec4899, 0x10b981];
    const starGeo = new THREE.OctahedronGeometry(0.68, 0);
    const starMat = new THREE.MeshLambertMaterial({
      color: 0xfacc15,
      emissive: 0xca8a04,
      emissiveIntensity: 0.45,
    });
    const sharedWaveResources = new Set<unknown>([starGeo, starMat, stormMat]);

    const clearWaveObjects = () => {
      disposeObject3D(waveGroup, sharedWaveResources);
      waveGroup.clear();
      for (const tex of activeTextures) {
        tex.dispose();
      }
      activeTextures = [];
      activeGates = [];
      activeObstacles = [];
      activeStars = [];
    };

    const buildWave = () => {
      clearWaveObjects();
      const { gateOptions: opts, showPolishOnGates: showPl, finishRun: isFinish } =
        waveDataRef.current;

      isFinishArch = isFinish;
      waveZ = isFinish ? -105 : -148;
      waveResolved = false;

      if (isFinish) {
        // Tęczowa Brama Mety
        const archColors = [0xef4444, 0xf97316, 0xfacc15, 0x22c55e, 0x3b82f6];
        archColors.forEach((col, i) => {
          const torus = new THREE.Mesh(
            new THREE.TorusGeometry(4.4 - i * 0.35, 0.24, 12, 36, Math.PI),
            new THREE.MeshLambertMaterial({
              color: col,
              emissive: col,
              emissiveIntensity: 0.35,
            })
          );
          torus.position.set(0, -1.0, 0);
          waveGroup.add(torus);
        });
        const metaTex = makeEmojiSpriteTexture('🏁', 'META!');
        activeTextures.push(metaTex);
        const metaSprite = new THREE.Sprite(
          new THREE.SpriteMaterial({ map: metaTex, transparent: true })
        );
        metaSprite.scale.set(5.4, 3.2, 1);
        metaSprite.position.set(0, 4.7, 0);
        waveGroup.add(metaSprite);
        waveGroup.position.set(0, 0, waveZ);
        return;
      }

      // 3 bramki ze słówkami
      opts.slice(0, 3).forEach((opt, idx) => {
        const gx = LANE_XS[idx] ?? 0;
        const gy = 0.2;
        const ringColor = opt.eliminated ? 0x94a3b8 : GATE_COLOR_HEXES[idx % 3];

        const torus = new THREE.Mesh(
          new THREE.TorusGeometry(ringRadius, 0.24, 14, 34),
          new THREE.MeshLambertMaterial({
            color: ringColor,
            emissive: ringColor,
            emissiveIntensity: opt.eliminated ? 0.05 : 0.4,
            transparent: Boolean(opt.eliminated),
            opacity: opt.eliminated ? 0.4 : 0.96,
          })
        );
        torus.position.set(gx, gy, 0);
        waveGroup.add(torus);

        const badgeTex = makeGateBadgeTexture(
          opt.word.emoji,
          showPl ? opt.word.pl : undefined,
          Boolean(opt.eliminated)
        );
        activeTextures.push(badgeTex);

        const badge = new THREE.Sprite(
          new THREE.SpriteMaterial({ map: badgeTex, transparent: true })
        );
        badge.scale.set(3.8, 3.8, 1);
        badge.position.set(gx, gy + ringRadius + 1.85, 0);
        waveGroup.add(badge);

        activeGates.push({ x: gx, y: gy, radius: ringRadius, option: opt });
      });

      // Złote gwiazdki ⭐ ułożone w efektowną falującą wstęgę na długiej trasie przed bramkami
      const starCount = physicsLevel === 1 ? 5 : 6;
      const ribbonPhase = Math.random() * Math.PI * 2;
      for (let s = 0; s < starCount; s++) {
        const t = s / Math.max(1, starCount - 1);
        const sx = Math.sin(ribbonPhase + t * Math.PI * 1.8) * 4.9;
        const sy = Math.cos(ribbonPhase * 0.7 + t * Math.PI * 1.4) * 1.8 + 0.2;
        const sz = 22 + t * 94; // rozłożone między z=22 a z=116 przed bramkami
        const starMesh = new THREE.Mesh(starGeo, starMat);
        starMesh.position.set(sx, sy, sz);
        waveGroup.add(starMesh);
        activeStars.push({ mesh: starMesh, x: sx, y: sy, z: sz, collected: false });
      }

      // Różnorodne przeszkody między bramkami (zawsze zostawiają bezpieczny korytarz!)
      const obstacleCount = physicsLevel === 1 ? 3 : physicsLevel === 2 ? 4 : 5;
      const obsLanes = shuffleArray([-5.0, -2.5, 0, 2.5, 5.0]);
      const extraSkyEmojis = ['🪁', '🦅', '🛸'];
      for (let o = 0; o < obstacleCount; o++) {
        const ox = obsLanes[o % obsLanes.length];
        const oy = o % 3 === 0 ? 1.85 : o % 3 === 1 ? -1.45 : 0.25;
        const oz = 24 + o * (92 / Math.max(1, obstacleCount));
        const obsGrp = new THREE.Group();
        const obsKind = o % 3;

        if (obsKind === 0) {
          // Kolorowy balon
          const bColor = balloonColors[o % balloonColors.length];
          const bulb = new THREE.Mesh(
            new THREE.SphereGeometry(1.1, 14, 14),
            new THREE.MeshLambertMaterial({ color: bColor })
          );
          bulb.scale.set(1, 1.2, 1);
          obsGrp.add(bulb);
          const basket = new THREE.Mesh(
            new THREE.BoxGeometry(0.6, 0.5, 0.6),
            new THREE.MeshLambertMaterial({ color: 0x92400e })
          );
          basket.position.y = -1.75;
          obsGrp.add(basket);
        } else if (obsKind === 1) {
          // Chmura burzowa ⚡
          for (let c = 0; c < 3; c++) {
            const puff = new THREE.Mesh(new THREE.SphereGeometry(0.95, 10, 10), stormMat);
            puff.position.set((c - 1) * 0.9, c === 1 ? 0.35 : 0, 0);
            obsGrp.add(puff);
          }
          const boltTex = makeEmojiSpriteTexture('⚡');
          activeTextures.push(boltTex);
          const bolt = new THREE.Sprite(
            new THREE.SpriteMaterial({ map: boltTex, transparent: true })
          );
          bolt.scale.set(1.8, 1.15, 1);
          bolt.position.set(0, -1.15, 0.2);
          obsGrp.add(bolt);
        } else {
          // Dodatkowa powietrzna przeszkoda (latawiec / orzeł / spodek)
          const ring = new THREE.Mesh(
            new THREE.TorusGeometry(1.15, 0.14, 10, 24),
            new THREE.MeshLambertMaterial({
              color: 0xf43f5e,
              emissive: 0xbe123c,
              emissiveIntensity: 0.3,
            })
          );
          obsGrp.add(ring);
          const skyTex = makeEmojiSpriteTexture(extraSkyEmojis[o % extraSkyEmojis.length]);
          activeTextures.push(skyTex);
          const skySprite = new THREE.Sprite(
            new THREE.SpriteMaterial({ map: skyTex, transparent: true })
          );
          skySprite.scale.set(2.3, 2.3, 1);
          obsGrp.add(skySprite);
        }

        obsGrp.position.set(ox, oy, oz);
        waveGroup.add(obsGrp);
        activeObstacles.push({
          mesh: obsGrp,
          x: ox,
          y: oy,
          z: oz,
          radius: 1.4,
          hit: false,
        });
      }

      waveGroup.position.set(0, 0, waveZ);
    };

    rebuildWaveRef.current = buildWave;
    buildWave();

    // Stan fizyczny lotu samolotu
    let planeX = 0;
    let planeY = 0.35;
    let vx = 0;
    let vy = 0;
    let invulnUntil = 0;
    let boostUntil = 0;
    let shakePower = 0;

    let rafId = 0;
    let lastTs = performance.now();

    const animate = (now: number) => {
      rafId = window.requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      const nowSec = now / 1000;

      // Śmigło zawsze wiruje
      propeller.rotation.z += dt * 26;

      if (!pausedRef.current) {
        // Sterowanie docelowe lub klawiatura/strzałki
        let desiredVx = 0;
        let desiredVy = 0;
        const speedXY = 12.5;

        if (keysRef.current.left) desiredVx -= speedXY;
        if (keysRef.current.right) desiredVx += speedXY;
        if (keysRef.current.up) desiredVy += speedXY * 0.72;
        if (keysRef.current.down) desiredVy -= speedXY * 0.72;

        if (
          pointerTargetRef.current.active &&
          !keysRef.current.left &&
          !keysRef.current.right &&
          !keysRef.current.up &&
          !keysRef.current.down
        ) {
          desiredVx = THREE.MathUtils.clamp((pointerTargetRef.current.x - planeX) * 7.5, -14, 14);
          desiredVy = THREE.MathUtils.clamp((pointerTargetRef.current.y - planeY) * 7.5, -10, 10);
        }

        vx = THREE.MathUtils.lerp(vx, desiredVx, Math.min(1, dt * 10));
        vy = THREE.MathUtils.lerp(vy, desiredVy, Math.min(1, dt * 10));

        planeX = THREE.MathUtils.clamp(planeX + vx * dt, -7.5, 7.5);
        planeY = THREE.MathUtils.clamp(planeY + vy * dt, -2.6, 3.3);

        planeGroup.position.set(planeX, planeY, 0);
        planeGroup.rotation.z = THREE.MathUtils.lerp(planeGroup.rotation.z, -vx * 0.055, dt * 10);
        planeGroup.rotation.x = THREE.MathUtils.lerp(planeGroup.rotation.x, vy * 0.045, dt * 10);
        planeGroup.rotation.y = THREE.MathUtils.lerp(planeGroup.rotation.y, -vx * 0.02, dt * 10);

        const isBoosting = nowSec < boostUntil;
        boostFlame.visible = isBoosting;
        if (isBoosting) {
          boostFlame.scale.set(1, 0.9 + Math.sin(now * 0.04) * 0.25, 1);
        }

        // Migotanie po zderzeniu
        if (nowSec < invulnUntil) {
          planeGroup.visible = Math.floor(now * 0.018) % 2 === 0;
        } else {
          planeGroup.visible = true;
        }

        const effectiveSpeed = isBoosting ? flightSpeed * 1.25 : flightSpeed;

        // Przesuwanie chmur i wysp w stronę kamery
        for (const isl of islands) {
          isl.position.z += effectiveSpeed * dt * 0.65;
          if (isl.position.z > 24) {
            isl.position.z -= 190;
          }
        }
        for (const cl of decoClouds) {
          cl.position.z += effectiveSpeed * dt * 0.9;
          if (cl.position.z > 20) {
            cl.position.z -= 198;
          }
        }

        // Ruch fali bramek, gwiazdek i przeszkód
        waveZ += effectiveSpeed * dt;
        waveGroup.position.z = waveZ;

        // Zbieranie gwiazdek
        for (const st of activeStars) {
          st.mesh.rotation.y += dt * 3.4;
          if (st.collected) continue;
          const worldZ = waveZ + st.z;
          if (Math.abs(worldZ) < 1.9) {
            const dist2D = Math.hypot(planeX - st.x, planeY - st.y);
            if (dist2D < 2.2) {
              st.collected = true;
              st.mesh.visible = false;
              callbacksRef.current.onStarPickup();
            }
          }
        }

        // Kolizje z przeszkodami (chmura burzowa / balon)
        for (const obs of activeObstacles) {
          if (obs.hit) continue;
          const worldZ = waveZ + obs.z;
          if (Math.abs(worldZ) < 1.8 && nowSec >= invulnUntil) {
            const dist2D = Math.hypot(planeX - obs.x, planeY - obs.y);
            if (dist2D < obs.radius + 0.9) {
              obs.hit = true;
              invulnUntil = nowSec + 1.25;
              shakePower = 0.45;
              callbacksRef.current.onObstacleHit();
            }
          }
        }

        // Przelot przez bramki albo Tęczową Bramę Mety (z = 0)
        if (!waveResolved && waveZ >= -0.45) {
          waveResolved = true;
          if (isFinishArch) {
            callbacksRef.current.onFinishArchPassed();
          } else {
            let matchedGate: ActiveGate | null = null;
            let bestDist = Infinity;
            for (const g of activeGates) {
              if (g.option.eliminated) continue;
              const dx = Math.abs(planeX - g.x);
              const dy = Math.abs(planeY - g.y);
              const d = Math.hypot(dx, dy);
              if (dx <= g.radius + 1.25 && dy <= g.radius + 1.4 && d < bestDist) {
                bestDist = d;
                matchedGate = g;
              }
            }

            if (matchedGate) {
              if (matchedGate.option.isTarget) {
                boostUntil = nowSec + 0.85;
              } else {
                shakePower = 0.35;
              }
              callbacksRef.current.onGatePass(
                matchedGate.option.word,
                matchedGate.option.isTarget
              );
            } else {
              callbacksRef.current.onGateMissedAll();
            }
          }
        }
      }

      // Płynne śledzenie kamery zza ogona samolotu
      shakePower = Math.max(0, shakePower - dt * 1.4);
      const sx = shakePower > 0 ? (Math.random() - 0.5) * shakePower : 0;
      const sy = shakePower > 0 ? (Math.random() - 0.5) * shakePower : 0;

      camera.position.x = THREE.MathUtils.lerp(camera.position.x, planeX * 0.58 + sx, dt * 6);
      camera.position.y = THREE.MathUtils.lerp(camera.position.y, planeY * 0.45 + 3.2 + sy, dt * 6);
      camera.position.z = 11.5;
      camera.lookAt(planeX * 0.65, planeY * 0.55, -28);

      renderer.render(scene, camera);
    };

    rafId = window.requestAnimationFrame(animate);

    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth || 720;
      const h = container.clientHeight || 400;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    return () => {
      rebuildWaveRef.current = null;
      window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      clearWaveObjects();
      disposeObject3D(scene);
      starGeo.dispose();
      starMat.dispose();
      stormMat.dispose();
      pilotTex.dispose();
      renderer.dispose();
      container.innerHTML = '';
    };
  }, [
    planeStyle.id,
    planeStyle.bodyHex,
    planeStyle.wingHex,
    planeStyle.stripeHex,
    physicsLevel,
    playerAvatar.characterPreset,
    playerAvatar.skinColor,
    playerAvatar.hairColor,
  ]);

  // Przebudowa bramek 3D przy zmianie rundy lub podpowiedzi bez restartu sceny Three.js
  useEffect(() => {
    rebuildWaveRef.current?.();
  }, [roundKey, gateOptions, showPolishOnGates, finishRun]);

  const updatePointerTarget = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    const ny = 1 - ((e.clientY - rect.top) / Math.max(1, rect.height)) * 2;
    pointerTargetRef.current = {
      active: true,
      x: THREE.MathUtils.clamp(nx * 8.2, -7.5, 7.5),
      y: THREE.MathUtils.clamp(ny * 3.4 + 0.35, -2.6, 3.3),
    };
  };

  const setDirection = (dir: 'left' | 'right' | 'up' | 'down', pressed: boolean) => {
    keysRef.current[dir] = pressed;
  };

  return (
    <div className="space-y-2.5">
      {webglError ? (
        <div className="w-full h-64 rounded-2xl bg-sky-100 border-2 border-sky-300 flex flex-col items-center justify-center p-6 text-center space-y-2">
          <p className="text-3xl">✈️</p>
          <p className="font-black text-slate-800">
            Twoja przeglądarka zablokowała widok 3D (WebGL).
          </p>
          <p className="text-xs font-semibold text-slate-600">
            Odśwież stronę albo otwórz grę w Chrome / Safari na telefonie lub komputerze.
          </p>
        </div>
      ) : (
        <div
          ref={mountRef}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            updatePointerTarget(e);
          }}
          onPointerMove={(e) => {
            if (pointerTargetRef.current.active) {
              updatePointerTarget(e);
            }
          }}
          onPointerUp={(e) => {
            pointerTargetRef.current.active = false;
            try {
              e.currentTarget.releasePointerCapture(e.pointerId);
            } catch {
              // ignore
            }
          }}
          onPointerCancel={() => {
            pointerTargetRef.current.active = false;
          }}
          className="w-full h-[270px] sm:h-[340px] rounded-2xl overflow-hidden border-2 border-sky-300 bg-sky-200 touch-none select-none cursor-crosshair shadow-inner"
        />
      )}

      {/* Krzyżak kierunkowy (D-pad) pod sceną 3D (wygodny na telefonie obok sterowania palcem) */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="grid grid-cols-3 gap-1.5 w-fit">
          <div aria-hidden="true" />
          <button
            type="button"
            onContextMenu={(e) => e.preventDefault()}
            onPointerDown={() => setDirection('up', true)}
            onPointerUp={() => setDirection('up', false)}
            onPointerLeave={() => setDirection('up', false)}
            onPointerCancel={() => setDirection('up', false)}
            className="min-w-14 h-12 flex items-center justify-center rounded-2xl bg-sky-100 hover:bg-sky-200 active:bg-sky-300 text-sky-900 font-black shadow-xs touch-none select-none"
            aria-label="Leć wyżej"
          >
            <ArrowUp className="w-5 h-5" />
          </button>
          <div aria-hidden="true" />
          <button
            type="button"
            onContextMenu={(e) => e.preventDefault()}
            onPointerDown={() => setDirection('left', true)}
            onPointerUp={() => setDirection('left', false)}
            onPointerLeave={() => setDirection('left', false)}
            onPointerCancel={() => setDirection('left', false)}
            className="min-w-14 h-12 flex items-center justify-center rounded-2xl bg-sky-100 hover:bg-sky-200 active:bg-sky-300 text-sky-900 font-black shadow-xs touch-none select-none"
            aria-label="Leć w lewo"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            onContextMenu={(e) => e.preventDefault()}
            onPointerDown={() => setDirection('down', true)}
            onPointerUp={() => setDirection('down', false)}
            onPointerLeave={() => setDirection('down', false)}
            onPointerCancel={() => setDirection('down', false)}
            className="min-w-14 h-12 flex items-center justify-center rounded-2xl bg-sky-100 hover:bg-sky-200 active:bg-sky-300 text-sky-900 font-black shadow-xs touch-none select-none"
            aria-label="Leć niżej"
          >
            <ArrowDown className="w-5 h-5" />
          </button>
          <button
            type="button"
            onContextMenu={(e) => e.preventDefault()}
            onPointerDown={() => setDirection('right', true)}
            onPointerUp={() => setDirection('right', false)}
            onPointerLeave={() => setDirection('right', false)}
            onPointerCancel={() => setDirection('right', false)}
            className="min-w-14 h-12 flex items-center justify-center rounded-2xl bg-sky-100 hover:bg-sky-200 active:bg-sky-300 text-sky-900 font-black shadow-xs touch-none select-none"
            aria-label="Leć w prawo"
          >
            <ArrowRight className="w-5 h-5" />
          </button>
        </div>

        <p className="text-[11px] font-bold text-slate-500">
          Przesuwaj palcem po niebie, używaj krzyżaka lub strzałek!
        </p>
      </div>
    </div>
  );
};
