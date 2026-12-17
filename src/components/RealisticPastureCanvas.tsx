import React, { useEffect, useRef, useState } from 'react';
import { playGoatVoice, playGrassCrunch, playPastureBirdChirp } from '../utils/goatAudio';

type GoatBreed =
  | 'royal_boer'
  | 'pinto_boer'
  | 'black_white'
  | 'saanen_white'
  | 'golden_tan'
  | 'white_kid';

type GoatBehavior = 'walking' | 'grazing' | 'drinking' | 'resting' | 'looking';

interface GoatEntity {
  id: string;
  breed: GoatBreed;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  facing: 1 | -1;
  scale: number;
  behavior: GoatBehavior;
  timer: number;
  stridePhase: number;
  headAngle: number; // 0 = head up, ~0.95 = head down grazing/drinking
  targetHeadAngle: number;
  chewPhase: number;
  bellAngle: number;
  blinkTimer: number;
  earTwitch: number;
  breathOffset: number;
  speed: number;
  preferredZone: 'grass' | 'water' | 'any';
  isLying?: boolean;
}

interface GrassPatch {
  x: number;
  y: number;
  radius: number;
  bitten: number;
  swayOffset: number;
  isFresh?: boolean;
}

interface WaterRipple {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  kind: 'grass' | 'water' | 'butterfly';
  size: number;
  color?: string;
}

const LOGICAL_W = 800;
const LOGICAL_H = 450;

// Wooden farm feeding rack stocked with fresh green Napier grass & golden hay
const FEED_RACK = {
  x: 168,
  y: 320,
};

// Stone-lined farm drinking pond & wooden water spout on right foreground
const WATER_POOL = {
  cx: 625,
  cy: 344,
  rx: 88,
  ry: 28,
  spoutX: 696,
  spoutY: 302,
};

interface MeadowBlade {
  x: number;
  y: number;
  h: number;
  lean: number;
  color: string;
}

// Pre-generate static meadow blade positions once for crisp, zero-jitter lush field texture
const MEADOW_BLADES: MeadowBlade[] = (() => {
  const colors = ['#3f6212', '#4d7c0f', '#65a30d', '#4ea822', '#2f8524', '#84cc16'];
  const list: MeadowBlade[] = [];
  for (let i = 0; i < 480; i++) {
    const seed1 = Math.sin(i * 12.9898) * 43758.5453;
    const r1 = seed1 - Math.floor(seed1);
    const seed2 = Math.sin(i * 78.233) * 43758.5453;
    const r2 = seed2 - Math.floor(seed2);
    const seed3 = Math.sin(i * 39.425) * 43758.5453;
    const r3 = seed3 - Math.floor(seed3);

    const y = 262 + r2 * (LOGICAL_H - 266);
    const depth = (y - 262) / (LOGICAL_H - 262);
    list.push({
      x: r1 * LOGICAL_W,
      y,
      h: 7 + depth * 13 + r3 * 6,
      lean: (r3 - 0.5) * 6,
      color: colors[i % colors.length],
    });
  }
  return list;
})();

export interface RealisticPastureCanvasProps {
  className?: string;
  heightClass?: string;
  showFooterBar?: boolean;
  soundEnabled?: boolean;
}

export const RealisticPastureCanvas: React.FC<RealisticPastureCanvasProps> = ({
  className = 'w-full',
  heightClass = 'h-56 sm:h-60',
  showFooterBar = true,
  soundEnabled = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const soundEnabledRef = useRef<boolean>(soundEnabled);
  soundEnabledRef.current = soundEnabled;
  const [activityHint, setActivityHint] = useState<'grazing' | 'drinking' | 'fed'>('grazing');

  const stateRef = useRef<{
    goats: GoatEntity[];
    patches: GrassPatch[];
    ripples: WaterRipple[];
    particles: Particle[];
    time: number;
    nextAudioCheck: number;
    bgGoats: { x: number; dir: 1 | -1; phase: number }[];
  } | null>(null);

  if (!stateRef.current) {
    stateRef.current = {
      time: 0,
      nextAudioCheck: 1.4,
      bgGoats: [
        { x: 260, dir: 1, phase: 0 },
        { x: 350, dir: -1, phase: 1.8 },
        { x: 470, dir: 1, phase: 2.6 },
        { x: 585, dir: -1, phase: 3.4 },
      ],
      patches: [
        { x: 115, y: 345, radius: 34, bitten: 0, swayOffset: 0.2 },
        { x: 220, y: 382, radius: 38, bitten: 0, swayOffset: 1.1 },
        { x: 340, y: 342, radius: 32, bitten: 0, swayOffset: 2.3 },
        { x: 430, y: 396, radius: 40, bitten: 0, swayOffset: 0.7 },
        { x: 492, y: 348, radius: 32, bitten: 0, swayOffset: 1.9 },
        { x: 280, y: 424, radius: 36, bitten: 0, swayOffset: 2.8 },
        { x: 742, y: 396, radius: 34, bitten: 0, swayOffset: 3.4 },
      ],
      ripples: [
        {
          x: WATER_POOL.cx - 12,
          y: WATER_POOL.cy + 2,
          radius: 4,
          maxRadius: 28,
          alpha: 0.65,
        },
      ],
      particles: [
        {
          x: 240,
          y: 310,
          vx: 18,
          vy: -6,
          life: 0,
          maxLife: 99,
          kind: 'butterfly',
          size: 4,
          color: '#fde047',
        },
        {
          x: 520,
          y: 295,
          vx: -15,
          vy: 5,
          life: 0,
          maxLife: 99,
          kind: 'butterfly',
          size: 3.5,
          color: '#ffffff',
        },
      ],
      goats: [
        // 1. Hero Royal Boer Buck (Centerpiece white body, warm chestnut head, brass bell)
        {
          id: 'royal-boer-hero',
          breed: 'royal_boer',
          x: 378,
          y: 362,
          targetX: 340,
          targetY: 348,
          facing: 1,
          scale: 1.24,
          behavior: 'looking',
          timer: 1.8,
          stridePhase: 0,
          headAngle: 0.04,
          targetHeadAngle: 0.04,
          chewPhase: 0.2,
          bellAngle: 0.05,
          blinkTimer: 2.8,
          earTwitch: 0,
          breathOffset: 0,
          speed: 38,
          preferredZone: 'any',
        },
        // 2. Left Pinto Brown & White Boer Doe (grazing lush left grass)
        {
          id: 'pinto-boer-left',
          breed: 'pinto_boer',
          x: 158,
          y: 356,
          targetX: 118,
          targetY: 348,
          facing: -1,
          scale: 1.0,
          behavior: 'grazing',
          timer: 4.8,
          stridePhase: 1.2,
          headAngle: 0.94,
          targetHeadAngle: 0.94,
          chewPhase: 0.5,
          bellAngle: 0.1,
          blinkTimer: 1.9,
          earTwitch: 0,
          breathOffset: 1.1,
          speed: 40,
          preferredZone: 'grass',
        },
        // 3. Black & White Dairy Goat (drinking at water pond on right)
        {
          id: 'black-white-drink',
          breed: 'black_white',
          x: 530,
          y: 344,
          targetX: 530,
          targetY: 344,
          facing: 1,
          scale: 0.96,
          behavior: 'drinking',
          timer: 5.2,
          stridePhase: 2.1,
          headAngle: 0.9,
          targetHeadAngle: 0.9,
          chewPhase: 0,
          bellAngle: 0,
          blinkTimer: 3.1,
          earTwitch: 0,
          breathOffset: 2.4,
          speed: 42,
          preferredZone: 'water',
        },
        // 4. Golden-Tan Goat (walking / grazing center-left grass)
        {
          id: 'golden-tan',
          breed: 'golden_tan',
          x: 248,
          y: 392,
          targetX: 222,
          targetY: 384,
          facing: -1,
          scale: 0.95,
          behavior: 'grazing',
          timer: 4.1,
          stridePhase: 0.6,
          headAngle: 0.92,
          targetHeadAngle: 0.92,
          chewPhase: 1.4,
          bellAngle: 0,
          blinkTimer: 2.2,
          earTwitch: 0,
          breathOffset: 3.3,
          speed: 41,
          preferredZone: 'grass',
        },
        // 5. Adult White Saanen Doe (standing/drinking on right edge of pond)
        {
          id: 'saanen-doe',
          breed: 'saanen_white',
          x: 718,
          y: 364,
          targetX: 718,
          targetY: 364,
          facing: -1,
          scale: 0.92,
          behavior: 'drinking',
          timer: 4.0,
          stridePhase: 1.5,
          headAngle: 0.88,
          targetHeadAngle: 0.88,
          chewPhase: 0,
          bellAngle: 0,
          blinkTimer: 1.5,
          earTwitch: 0,
          breathOffset: 4.1,
          speed: 40,
          preferredZone: 'water',
        },
        // 6. Second Royal Boer Goat (midground near barn fence, walking & grazing)
        {
          id: 'royal-boer-mid',
          breed: 'royal_boer',
          x: 288,
          y: 312,
          targetX: 486,
          targetY: 332,
          facing: 1,
          scale: 0.78,
          behavior: 'walking',
          timer: 5.5,
          stridePhase: 0.3,
          headAngle: 0.14,
          targetHeadAngle: 0.14,
          chewPhase: 0,
          bellAngle: 0,
          blinkTimer: 3.4,
          earTwitch: 0,
          breathOffset: 2.0,
          speed: 36,
          preferredZone: 'any',
        },
        // 7. Resting White Saanen Kid (left foreground, sitting & nibbling grass like photo)
        {
          id: 'white-kid-rest',
          breed: 'white_kid',
          x: 118,
          y: 412,
          targetX: 118,
          targetY: 412,
          facing: 1,
          scale: 0.72,
          behavior: 'resting',
          timer: 6.0,
          stridePhase: 0,
          headAngle: 0.12,
          targetHeadAngle: 0.12,
          chewPhase: 0,
          bellAngle: 0,
          blinkTimer: 2.0,
          earTwitch: 0,
          breathOffset: 0.8,
          speed: 45,
          preferredZone: 'grass',
          isLying: true,
        },
        // 8. Playful White Saanen Kid (walking & nibbling clover near center-right foreground)
        {
          id: 'white-kid-play',
          breed: 'white_kid',
          x: 470,
          y: 412,
          targetX: 432,
          targetY: 398,
          facing: -1,
          scale: 0.7,
          behavior: 'walking',
          timer: 3.6,
          stridePhase: 0.9,
          headAngle: 0.18,
          targetHeadAngle: 0.18,
          chewPhase: 0,
          bellAngle: 0,
          blinkTimer: 2.6,
          earTwitch: 0,
          breathOffset: 1.7,
          speed: 48,
          preferredZone: 'grass',
        },
        // 9. Cute Spotted Baby Boer Kid eating fresh grass beside feeding rack
        {
          id: 'pinto-kid-eat',
          breed: 'pinto_boer',
          x: 215,
          y: 342,
          targetX: 205,
          targetY: 334,
          facing: -1,
          scale: 0.64,
          behavior: 'grazing',
          timer: 5.1,
          stridePhase: 0.4,
          headAngle: 0.82,
          targetHeadAngle: 0.82,
          chewPhase: 1.2,
          bellAngle: 0,
          blinkTimer: 1.8,
          earTwitch: 0,
          breathOffset: 2.2,
          speed: 46,
          preferredZone: 'grass',
        },
        // 10. Young Golden-Tan Kid grazing lush foreground clover
        {
          id: 'tan-kid-graze',
          breed: 'golden_tan',
          x: 560,
          y: 416,
          targetX: 528,
          targetY: 404,
          facing: -1,
          scale: 0.66,
          behavior: 'grazing',
          timer: 4.5,
          stridePhase: 1.1,
          headAngle: 0.9,
          targetHeadAngle: 0.9,
          chewPhase: 0.9,
          bellAngle: 0,
          blinkTimer: 2.9,
          earTwitch: 0,
          breathOffset: 1.5,
          speed: 47,
          preferredZone: 'grass',
        },
        // 11. Mature Black & White Dairy Buck grazing right edge meadow
        {
          id: 'dairy-buck-right',
          breed: 'black_white',
          x: 752,
          y: 404,
          targetX: 735,
          targetY: 398,
          facing: -1,
          scale: 1.02,
          behavior: 'grazing',
          timer: 5.4,
          stridePhase: 0.7,
          headAngle: 0.92,
          targetHeadAngle: 0.92,
          chewPhase: 0.3,
          bellAngle: 0.08,
          blinkTimer: 3.3,
          earTwitch: 0,
          breathOffset: 2.9,
          speed: 39,
          preferredZone: 'grass',
        },
      ],
    };
  }

  const triggerDropGrass = (lx?: number, ly?: number) => {
    const st = stateRef.current;
    if (!st) return;

    const gx = lx !== undefined ? Math.max(60, Math.min(520, lx)) : 120 + Math.random() * 360;
    const gy = ly !== undefined ? Math.max(310, Math.min(LOGICAL_H - 20, ly)) : 335 + Math.random() * 82;

    if (st.patches.length > 11) {
      const idx = st.patches.findIndex((p) => p.isFresh);
      if (idx >= 0) st.patches.splice(idx, 1);
    }
    st.patches.push({
      x: gx,
      y: gy,
      radius: 36,
      bitten: 0,
      swayOffset: Math.random() * Math.PI * 2,
      isFresh: true,
    });

    for (let i = 0; i < 12; i++) {
      st.particles.push({
        x: gx + (Math.random() - 0.5) * 26,
        y: gy - 6,
        vx: (Math.random() - 0.5) * 44,
        vy: -24 - Math.random() * 28,
        life: 0,
        maxLife: 0.7,
        kind: 'grass',
        size: 3.2,
      });
    }

    // Call 2 nearest standing goats to graze here
    const sorted = [...st.goats]
      .filter((g) => !g.isLying)
      .sort((a, b) => Math.hypot(a.x - gx, a.y - gy) - Math.hypot(b.x - gx, b.y - gy));

    sorted.slice(0, 2).forEach((g, idx) => {
      const standLeft = idx === 0 ? g.x <= gx : gx > 260;
      g.behavior = 'walking';
      g.preferredZone = 'grass';
      g.targetX = standLeft ? gx - 34 : gx + 34;
      g.targetY = gy + (idx === 0 ? 0 : 8);
      g.facing = standLeft ? 1 : -1;
      g.timer = 7;
    });

    if (soundEnabledRef.current) {
      playGrassCrunch();
      if (Math.random() < 0.7) {
        playGoatVoice(Math.random() < 0.4 ? 'kid' : 'adult');
      }
    }

    setActivityHint('fed');
  };

  const triggerWaterSplash = (lx?: number) => {
    const st = stateRef.current;
    if (!st) return;

    const rx =
      lx !== undefined
        ? Math.max(WATER_POOL.cx - 56, Math.min(WATER_POOL.cx + 56, lx))
        : WATER_POOL.cx + (Math.random() - 0.5) * 42;

    st.ripples.push({
      x: rx,
      y: WATER_POOL.cy + (Math.random() - 0.5) * 10,
      radius: 3,
      maxRadius: 36,
      alpha: 0.92,
    });
    for (let i = 0; i < 10; i++) {
      st.particles.push({
        x: rx + (Math.random() - 0.5) * 28,
        y: WATER_POOL.cy - 2,
        vx: (Math.random() - 0.5) * 48,
        vy: -24 - Math.random() * 32,
        life: 0,
        maxLife: 0.6,
        kind: 'water',
        size: 2.5 + Math.random() * 2,
      });
    }

    const candidates = st.goats.filter((g) => !g.isLying && g.behavior !== 'drinking');
    const chosen = candidates[0] || st.goats[0];
    if (chosen) {
      const drinkLeft = chosen.x <= WATER_POOL.cx;
      chosen.behavior = 'walking';
      chosen.preferredZone = 'water';
      chosen.targetX = drinkLeft ? WATER_POOL.cx - WATER_POOL.rx - 14 : WATER_POOL.cx + WATER_POOL.rx + 12;
      chosen.targetY = WATER_POOL.cy + 4;
      chosen.facing = drinkLeft ? 1 : -1;
      chosen.timer = 7;
    }

    if (soundEnabledRef.current) {
      playGoatVoice('adult');
    }

    setActivityHint('drinking');
  };

  const handleCanvasClick = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const lx = ((clientX - rect.left) / rect.width) * LOGICAL_W;
    const ly = ((clientY - rect.top) / rect.height) * LOGICAL_H;

    const nearWater =
      Math.hypot((lx - WATER_POOL.cx) / (WATER_POOL.rx + 28), (ly - WATER_POOL.cy) / (WATER_POOL.ry + 36)) <= 1.25;

    if (nearWater) {
      triggerWaterSplash(lx);
    } else {
      triggerDropGrass(lx, ly);
    }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let animId = 0;
    let lastTs = performance.now();
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = container.getBoundingClientRect();
      const w = Math.max(300, Math.round(rect.width));
      const h = Math.max(190, Math.round(rect.height));
      canvas.width = w * dpr;
      canvas.height = h * dpr;
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    const pickNextTask = (goat: GoatEntity, st: NonNullable<typeof stateRef.current>) => {
      if (goat.isLying) {
        goat.behavior = 'resting';
        goat.timer = 4.5 + Math.random() * 3;
        return;
      }

      const wantWater =
        goat.preferredZone === 'water' ||
        (goat.preferredZone === 'any' && Math.random() < 0.34);

      if (wantWater) {
        const leftBusy = st.goats.some(
          (o) =>
            o.id !== goat.id &&
            (o.behavior === 'drinking' || o.preferredZone === 'water') &&
            o.x < WATER_POOL.cx
        );
        const drinkLeft = !leftBusy;
        goat.behavior = 'walking';
        goat.preferredZone = 'water';
        goat.targetX = drinkLeft
          ? WATER_POOL.cx - WATER_POOL.rx - 14
          : WATER_POOL.cx + WATER_POOL.rx + 12;
        goat.targetY = WATER_POOL.cy + (Math.random() - 0.5) * 14;
        goat.facing = drinkLeft ? 1 : -1;
        goat.timer = 7.5;
      } else {
        const patch = st.patches[Math.floor(Math.random() * st.patches.length)];
        const standLeft = goat.x <= patch.x;
        goat.behavior = 'walking';
        goat.preferredZone = 'grass';
        goat.targetX = Math.max(60, Math.min(520, patch.x + (standLeft ? -34 : 34)));
        goat.targetY = Math.max(308, Math.min(LOGICAL_H - 18, patch.y + (Math.random() - 0.5) * 12));
        goat.facing = patch.x >= goat.targetX ? 1 : -1;
        goat.timer = 7.5;
      }
    };

    const update = (dt: number) => {
      const st = stateRef.current;
      if (!st) return;

      st.time += dt;

      // Ambient farm goat voices, munching & bird chirps when Sound ON
      if (soundEnabledRef.current && st.time >= st.nextAudioCheck) {
        st.nextAudioCheck = st.time + 2.6 + Math.random() * 2.4;
        const roll = Math.random();
        if (roll < 0.45) {
          playGoatVoice(Math.random() < 0.35 ? 'kid' : 'adult');
        } else if (roll < 0.78) {
          playGrassCrunch();
        } else {
          playPastureBirdChirp();
        }
      }

      // Update background fence goats walking calmly inside paddock
      for (const bg of st.bgGoats) {
        bg.x += bg.dir * 12 * dt;
        bg.phase += dt * 4;
        if (bg.x > 610) bg.dir = -1;
        if (bg.x < 210) bg.dir = 1;
      }

      // Continuous water spout ripples
      if (Math.random() < dt * 2.2) {
        st.ripples.push({
          x: WATER_POOL.spoutX - 18 + (Math.random() - 0.5) * 8,
          y: WATER_POOL.cy - 6 + (Math.random() - 0.5) * 6,
          radius: 2,
          maxRadius: 22 + Math.random() * 10,
          alpha: 0.65,
        });
      }

      // Grass regrowth
      for (const patch of st.patches) {
        if (patch.bitten > 0) {
          patch.bitten = Math.max(0, patch.bitten - dt * 0.06);
        }
      }

      // Update ripples
      for (let i = st.ripples.length - 1; i >= 0; i--) {
        const r = st.ripples[i];
        r.radius += dt * 24;
        r.alpha -= dt * 0.5;
        if (r.alpha <= 0 || r.radius >= r.maxRadius) {
          st.ripples.splice(i, 1);
        }
      }

      // Update particles & butterflies
      for (let i = st.particles.length - 1; i >= 0; i--) {
        const p = st.particles[i];
        if (p.kind === 'butterfly') {
          p.x += p.vx * dt + Math.sin(st.time * 3 + i) * 12 * dt;
          p.y += Math.sin(st.time * 5 + i * 2) * 16 * dt;
          if (p.x > LOGICAL_W - 20) p.vx = -Math.abs(p.vx);
          if (p.x < 20) p.vx = Math.abs(p.vx);
          continue;
        }
        p.life += dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 85 * dt;
        if (p.life >= p.maxLife) {
          st.particles.splice(i, 1);
        }
      }

      // Update goats
      for (const goat of st.goats) {
        goat.timer -= dt;
        goat.blinkTimer -= dt;
        if (goat.blinkTimer < -0.14) {
          goat.blinkTimer = 2.4 + Math.random() * 3.0;
        }
        goat.earTwitch =
          Math.sin(st.time * 4.4 + goat.x * 0.05) > 0.94 ? Math.sin(st.time * 28) * 0.16 : 0;

        if (goat.behavior === 'walking') {
          goat.targetHeadAngle = 0.12;
          const dx = goat.targetX - goat.x;
          const dy = goat.targetY - goat.y;
          const dist = Math.hypot(dx, dy);

          if (dist > 4 && goat.timer > 0) {
            const step = Math.min(dist, goat.speed * dt);
            goat.x += (dx / dist) * step;
            goat.y += (dy / dist) * step;
            if (Math.abs(dx) > 2) {
              goat.facing = dx >= 0 ? 1 : -1;
            }
            goat.stridePhase += dt * (goat.speed * 0.22);
            goat.bellAngle = Math.sin(goat.stridePhase) * 0.24;
          } else {
            const nearPool =
              Math.abs(goat.x - WATER_POOL.cx) < WATER_POOL.rx + 36 &&
              Math.abs(goat.y - WATER_POOL.cy) < 34;

            if (nearPool && goat.preferredZone === 'water') {
              goat.behavior = 'drinking';
              goat.facing = goat.x <= WATER_POOL.cx ? 1 : -1;
              goat.timer = 4.5 + Math.random() * 2.2;
            } else {
              goat.behavior = 'grazing';
              goat.timer = 4.4 + Math.random() * 2.6;
            }
          }
        } else if (goat.behavior === 'grazing') {
          const lift = goat.timer < 0.75 ? 0.25 : 0.95;
          goat.targetHeadAngle = lift + Math.sin(st.time * 3.3) * 0.06;
          goat.chewPhase += dt * 11;
          goat.bellAngle = Math.sin(st.time * 3.5) * 0.08 + 0.14;

          const muzzleX = goat.x + goat.facing * 42 * goat.scale;
          const muzzleY = goat.y + 4;
          for (const patch of st.patches) {
            if (Math.hypot(patch.x - muzzleX, patch.y - muzzleY) < patch.radius + 14) {
              patch.bitten = Math.min(0.6, patch.bitten + dt * 0.15);
            }
          }
          if (Math.random() < dt * 2.6) {
            st.particles.push({
              x: muzzleX + (Math.random() - 0.5) * 10,
              y: muzzleY - 4,
              vx: (Math.random() - 0.5) * 26,
              vy: -20 - Math.random() * 18,
              life: 0,
              maxLife: 0.48,
              kind: 'grass',
              size: 2.8,
            });
          }

          if (goat.timer <= 0) {
            goat.behavior = 'looking';
            goat.timer = 1.6 + Math.random() * 1.4;
            goat.preferredZone = 'any';
          }
        } else if (goat.behavior === 'drinking') {
          const sip = Math.sin(st.time * 4.5) * 0.07;
          goat.targetHeadAngle = 0.9 + sip;
          goat.chewPhase += dt * 7.5;
          goat.bellAngle = 0.16 + Math.sin(st.time * 2.4) * 0.05;

          const splashX =
            goat.x < WATER_POOL.cx ? WATER_POOL.cx - WATER_POOL.rx + 28 : WATER_POOL.cx + WATER_POOL.rx - 28;
          if (Math.random() < dt * 2.5) {
            st.ripples.push({
              x: splashX + (Math.random() - 0.5) * 12,
              y: WATER_POOL.cy + (Math.random() - 0.5) * 8,
              radius: 2,
              maxRadius: 28,
              alpha: 0.85,
            });
            if (Math.random() < 0.65) {
              st.particles.push({
                x: splashX,
                y: WATER_POOL.cy - 2,
                vx: (Math.random() - 0.5) * 26,
                vy: -22 - Math.random() * 18,
                life: 0,
                maxLife: 0.45,
                kind: 'water',
                size: 2.3,
              });
            }
          }

          if (goat.timer <= 0) {
            goat.behavior = 'looking';
            goat.timer = 1.4 + Math.random() * 1.2;
            goat.preferredZone = 'grass';
          }
        } else if (goat.behavior === 'resting') {
          // Lying kid chewing cud / dipping head occasionally to nibble foreground clover
          goat.targetHeadAngle = Math.sin(st.time * 0.7) > 0.25 ? 0.62 : 0.06;
          goat.chewPhase += dt * 6;
          if (goat.timer <= 0) {
            goat.timer = 4 + Math.random() * 3;
          }
        } else {
          goat.targetHeadAngle = 0.04;
          goat.chewPhase += dt * 4.5;
          goat.bellAngle *= 0.92;
          if (goat.timer <= 0) {
            pickNextTask(goat, st);
          }
        }

        goat.headAngle += (goat.targetHeadAngle - goat.headAngle) * Math.min(1, dt * 6);
      }
    };

    const drawBackground = (t: number, bgGoats: { x: number; dir: 1 | -1; phase: number }[]) => {
      // 1. Natural Morning Sky
      const skyGrad = ctx.createLinearGradient(0, 0, 0, 265);
      skyGrad.addColorStop(0, '#1d8cd8');
      skyGrad.addColorStop(0.45, '#7cc9f7');
      skyGrad.addColorStop(0.82, '#dff3fe');
      skyGrad.addColorStop(1, '#fefbe8');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, LOGICAL_W, 265);

      // Sun & soft volumetric rays
      const sunX = 708;
      const sunY = 58;
      const sunGlow = ctx.createRadialGradient(sunX, sunY, 6, sunX, sunY, 195);
      sunGlow.addColorStop(0, 'rgba(255, 255, 244, 1)');
      sunGlow.addColorStop(0.2, 'rgba(254, 243, 170, 0.58)');
      sunGlow.addColorStop(0.6, 'rgba(254, 249, 210, 0.16)');
      sunGlow.addColorStop(1, 'rgba(254, 249, 210, 0)');
      ctx.fillStyle = sunGlow;
      ctx.beginPath();
      ctx.arc(sunX, sunY, 195, 0, Math.PI * 2);
      ctx.fill();

      // Feathered Natural Clouds
      const drawSoftCloud = (cx: number, cy: number, s: number) => {
        ctx.save();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.86)';
        const puffs = [
          [0, 0, 22],
          [20, -6, 18],
          [40, 2, 15],
          [-20, 4, 16],
          [12, 6, 17],
        ];
        ctx.beginPath();
        for (const [px, py, pr] of puffs) {
          ctx.moveTo(cx + px * s + pr * s, cy + py * s);
          ctx.arc(cx + px * s, cy + py * s, pr * s, 0, Math.PI * 2);
        }
        ctx.fill();
        ctx.restore();
      };
      drawSoftCloud(((240 + t * 5) % (LOGICAL_W + 180)) - 90, 54, 1.1);
      drawSoftCloud(((520 + t * 3.5) % (LOGICAL_W + 180)) - 90, 74, 0.8);

      // Birds
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.8;
      ctx.lineCap = 'round';
      for (let b = 0; b < 3; b++) {
        const bx = 610 + b * 28 + Math.sin(t * 0.7 + b) * 10;
        const by = 48 + b * 12 + Math.cos(t * 1.2 + b) * 4;
        const flap = Math.sin(t * 6.0 + b * 1.2) * 4;
        ctx.beginPath();
        ctx.moveTo(bx - 9, by + flap);
        ctx.quadraticCurveTo(bx - 3, by - 5, bx, by);
        ctx.quadraticCurveTo(bx + 3, by - 5, bx + 9, by + flap);
        ctx.stroke();
      }

      // Distant Misty Mountain / Rolling Pasture Ridge
      const hillGrad = ctx.createLinearGradient(0, 190, 0, 265);
      hillGrad.addColorStop(0, '#6ee7b7');
      hillGrad.addColorStop(1, '#34d399');
      ctx.fillStyle = hillGrad;
      ctx.beginPath();
      ctx.moveTo(0, 218);
      ctx.quadraticCurveTo(180, 188, 390, 210);
      ctx.quadraticCurveTo(600, 182, LOGICAL_W, 206);
      ctx.lineTo(LOGICAL_W, 265);
      ctx.lineTo(0, 265);
      ctx.closePath();
      ctx.fill();

      // Distant Background Trees (soft atmospheric depth)
      const drawTreeMass = (tx: number, ty: number, scale: number) => {
        const layers = [
          { dx: 0, dy: 0, r: 28, c: '#166534' },
          { dx: -22, dy: 6, r: 24, c: '#14532d' },
          { dx: 24, dy: 6, r: 24, c: '#15803d' },
          { dx: -10, dy: -16, r: 22, c: '#16a34a' },
          { dx: 14, dy: -14, r: 20, c: '#22c55e' },
        ];
        for (const l of layers) {
          ctx.fillStyle = l.c;
          ctx.beginPath();
          ctx.arc(tx + l.dx * scale, ty + l.dy * scale, l.r * scale, 0, Math.PI * 2);
          ctx.fill();
        }
      };
      drawTreeMass(188, 212, 0.9);
      drawTreeMass(628, 202, 1.05);

      // Iconic Open-Sided Blue-Roofed Timber Barn (Exact match to user photo)
      // Shaded barn interior
      ctx.fillStyle = '#2d1407';
      ctx.fillRect(195, 176, 420, 82);
      // Warm sunlit hay inside stalls
      const hayGrad = ctx.createLinearGradient(0, 208, 0, 256);
      hayGrad.addColorStop(0, '#92400e');
      hayGrad.addColorStop(1, '#b45309');
      ctx.fillStyle = hayGrad;
      ctx.fillRect(212, 212, 386, 44);

      // Horizontal barn wood rafters & timber columns
      ctx.fillStyle = '#78350f';
      ctx.fillRect(204, 186, 404, 7);
      for (let px = 208; px <= 596; px += 64) {
        ctx.fillStyle = '#6c310d';
        ctx.fillRect(px, 168, 10, 90);
        ctx.fillStyle = '#a16207';
        ctx.fillRect(px, 168, 3.5, 90);
        // Diagonal timber brace
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(px + 5, 198);
        ctx.lineTo(px + 20, 184);
        ctx.stroke();
      }

      // Corrugated Royal Blue Metal Barn Roof
      const roofGrad = ctx.createLinearGradient(0, 112, 0, 184);
      roofGrad.addColorStop(0, '#0284c7');
      roofGrad.addColorStop(0.45, '#0ea5e9');
      roofGrad.addColorStop(1, '#0369a1');
      ctx.fillStyle = roofGrad;
      ctx.beginPath();
      ctx.moveTo(156, 178);
      ctx.lineTo(405, 108);
      ctx.lineTo(664, 174);
      ctx.lineTo(648, 186);
      ctx.lineTo(405, 122);
      ctx.lineTo(170, 186);
      ctx.closePath();
      ctx.fill();

      // Main roof front face
      ctx.fillStyle = '#0284c7';
      ctx.beginPath();
      ctx.moveTo(174, 180);
      ctx.lineTo(405, 118);
      ctx.lineTo(646, 180);
      ctx.closePath();
      ctx.fill();

      // Roof ridges & sunlit shimmer
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.35)';
      ctx.lineWidth = 1.6;
      for (let rx = 196; rx < 630; rx += 22) {
        ctx.beginPath();
        ctx.moveTo(405, 118);
        ctx.lineTo(rx, 180);
        ctx.stroke();
      }

      // Left Mature Farm Tree with Realistic Textured Bark & Leafy Crown
      ctx.fillStyle = '#5c2d12';
      ctx.beginPath();
      ctx.moveTo(42, 272);
      ctx.quadraticCurveTo(58, 200, 44, 128);
      ctx.lineTo(74, 128);
      ctx.quadraticCurveTo(72, 205, 76, 272);
      ctx.closePath();
      ctx.fill();
      // Bark branches
      ctx.strokeStyle = '#4a240e';
      ctx.lineWidth = 9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(58, 165);
      ctx.quadraticCurveTo(96, 130, 128, 112);
      ctx.moveTo(52, 146);
      ctx.quadraticCurveTo(24, 124, 8, 108);
      ctx.stroke();

      // Organic sunlit leaf crown (hundreds of dappled leaves)
      const crownCenters = [
        [24, 98, 42, '#14532d'],
        [72, 92, 46, '#15803d'],
        [124, 102, 38, '#15803d'],
        [52, 56, 44, '#16a34a'],
        [102, 66, 38, '#22c55e'],
        [16, 62, 36, '#16a34a'],
        [68, 36, 34, '#4ade80'],
        [114, 52, 28, '#84cc16'],
        [36, 42, 28, '#4ade80'],
      ] as const;
      for (const [lx, ly, lr, lc] of crownCenters) {
        ctx.fillStyle = lc;
        ctx.beginPath();
        ctx.arc(lx, ly, lr, 0, Math.PI * 2);
        ctx.fill();
      }
      // Subtle sunlit leaf highlights
      ctx.fillStyle = 'rgba(190, 242, 100, 0.35)';
      for (let i = 0; i < 24; i++) {
        const lx = 12 + ((i * 37) % 140);
        const ly = 24 + ((i * 29) % 88);
        ctx.beginPath();
        ctx.ellipse(lx, ly, 7, 4, i * 0.6, 0, Math.PI * 2);
        ctx.fill();
      }

      // Right Tropical Banana Leaves & Trees
      drawTreeMass(755, 164, 1.3);
      for (let f = 0; f < 4; f++) {
        ctx.save();
        ctx.translate(778, 224);
        ctx.rotate(-0.45 - f * 0.25);
        ctx.fillStyle = f % 2 === 0 ? '#22c55e' : '#4ade80';
        ctx.beginPath();
        ctx.ellipse(-34, 0, 38, 10, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#15803d';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(-68, 0);
        ctx.stroke();
        ctx.restore();
      }

      // Lush Continuous Meadow Field Gradient
      const meadowGrad = ctx.createLinearGradient(0, 248, 0, LOGICAL_H);
      meadowGrad.addColorStop(0, '#74b816');
      meadowGrad.addColorStop(0.24, '#5c9a12');
      meadowGrad.addColorStop(0.62, '#477a12');
      meadowGrad.addColorStop(1, '#325a0e');
      ctx.fillStyle = meadowGrad;
      ctx.fillRect(0, 248, LOGICAL_W, LOGICAL_H - 248);

      // Sunlit center pasture glow
      const sunField = ctx.createRadialGradient(390, 345, 30, 390, 345, 340);
      sunField.addColorStop(0, 'rgba(190, 242, 100, 0.4)');
      sunField.addColorStop(1, 'rgba(163, 230, 53, 0)');
      ctx.fillStyle = sunField;
      ctx.fillRect(0, 248, LOGICAL_W, LOGICAL_H - 248);

      // Tree shade under left canopy
      ctx.fillStyle = 'rgba(20, 65, 25, 0.22)';
      ctx.beginPath();
      ctx.ellipse(90, 305, 115, 28, 0, 0, Math.PI * 2);
      ctx.fill();

      // Background white Saanen herd strolling gently behind the wooden fence
      for (const bg of bgGoats) {
        const gy = 250;
        const bob = Math.abs(Math.sin(bg.phase)) * 1.4;
        ctx.save();
        ctx.translate(bg.x, gy - bob);
        ctx.scale(bg.dir, 1);
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.ellipse(0, -10, 14, 8.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(12, -18, 5.5, 4, -0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(-9, -4, 2.5, 9);
        ctx.fillRect(6, -4, 2.5, 9);
        ctx.restore();
      }

      // Split-Rail Wooden Paddock Fence across midground
      ctx.fillStyle = '#78350f';
      ctx.fillRect(0, 244, LOGICAL_W, 5.5);
      ctx.fillRect(0, 260, LOGICAL_W, 5.5);
      ctx.fillStyle = '#b45309';
      ctx.fillRect(0, 244, LOGICAL_W, 2.2);
      ctx.fillRect(0, 260, LOGICAL_W, 2.2);
      for (let fx = 24; fx < LOGICAL_W; fx += 64) {
        ctx.fillStyle = '#6c310d';
        ctx.fillRect(fx, 230, 9, 48);
        ctx.fillStyle = '#a16207';
        ctx.fillRect(fx, 230, 3.5, 48);
      }

      // Natural Meadow Grass Texture Blades across the entire pasture
      ctx.lineWidth = 1.6;
      ctx.lineCap = 'round';
      const windWave = Math.sin(t * 1.8) * 2.2;
      for (const b of MEADOW_BLADES) {
        ctx.strokeStyle = b.color;
        ctx.beginPath();
        ctx.moveTo(b.x, b.y);
        ctx.quadraticCurveTo(b.x + b.lean * 0.5, b.y - b.h * 0.6, b.x + b.lean + windWave, b.y - b.h);
        ctx.stroke();
      }

      // Lush swaying flowering bushes & tropical shrubs along left & right fence borders (gacpala)
      const drawLushShrub = (sx: number, sy: number, scale: number, seed: number) => {
        const sway = Math.sin(t * 2.1 + seed) * 2.5;
        ctx.fillStyle = 'rgba(20, 65, 25, 0.25)';
        ctx.beginPath();
        ctx.ellipse(sx, sy + 4 * scale, 32 * scale, 9 * scale, 0, 0, Math.PI * 2);
        ctx.fill();

        const puffs = [
          [-16, -10, 18, '#14532d'],
          [14, -9, 17, '#15803d'],
          [0, -18, 21, '#16a34a'],
          [-8, -22, 15, '#22c55e'],
          [10, -20, 14, '#4ade80'],
        ] as const;
        for (const [ox, oy, r, col] of puffs) {
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.arc(sx + ox * scale + sway * 0.4, sy + oy * scale, r * scale, 0, Math.PI * 2);
          ctx.fill();
        }
        // Small wild pasture blossoms
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(sx - 6 * scale + sway * 0.4, sy - 16 * scale, 2.2 * scale, 0, Math.PI * 2);
        ctx.arc(sx + 8 * scale + sway * 0.4, sy - 12 * scale, 2 * scale, 0, Math.PI * 2);
        ctx.fill();
      };
      drawLushShrub(34, 286, 1.05, 0.4);
      drawLushShrub(768, 286, 1.1, 1.9);
      drawLushShrub(782, 434, 0.9, 2.7);
      drawLushShrub(24, 434, 0.85, 1.2);
    };

    const drawFeedRack = (t: number) => {
      const { x, y } = FEED_RACK;
      const sway = Math.sin(t * 2.2) * 2.2;

      // Ground contact shadow
      ctx.fillStyle = 'rgba(20, 55, 20, 0.28)';
      ctx.beginPath();
      ctx.ellipse(x, y + 6, 48, 12, 0, 0, Math.PI * 2);
      ctx.fill();

      // Fresh chopped green Napier grass & hay piled inside wooden rack
      for (let i = -30; i <= 30; i += 5) {
        ctx.strokeStyle = i % 10 === 0 ? '#84cc16' : '#22c55e';
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x + i, y - 16);
        ctx.quadraticCurveTo(x + i + sway * 0.5, y - 28, x + i + (i * 0.15) + sway, y - 34);
        ctx.stroke();
      }
      ctx.fillStyle = '#eab308';
      ctx.beginPath();
      ctx.ellipse(x, y - 17, 34, 9, 0, 0, Math.PI * 2);
      ctx.fill();

      // Wooden V-shaped slatted hay & fodder trough
      ctx.fillStyle = '#78350f';
      ctx.fillRect(x - 36, y - 18, 6, 24);
      ctx.fillRect(x + 30, y - 18, 6, 24);
      ctx.fillStyle = '#92400e';
      ctx.beginPath();
      ctx.moveTo(x - 40, y - 22);
      ctx.lineTo(x + 40, y - 22);
      ctx.lineTo(x + 32, y - 6);
      ctx.lineTo(x - 32, y - 6);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(x - 38, y - 16);
      ctx.lineTo(x + 38, y - 16);
      ctx.moveTo(x - 34, y - 10);
      ctx.lineTo(x + 34, y - 10);
      ctx.stroke();
    };

    const drawGrassPatch = (patch: GrassPatch, t: number) => {
      const sway = Math.sin(t * 2.5 + patch.swayOffset) * 3.5;
      const heightScale = 1 - patch.bitten * 0.42;

      // Soft grass shadow on ground
      ctx.fillStyle = 'rgba(20, 60, 20, 0.22)';
      ctx.beginPath();
      ctx.ellipse(patch.x, patch.y + 4, patch.radius, 9, 0, 0, Math.PI * 2);
      ctx.fill();

      // Rich natural grass clump (organic varied curves, olive-to-emerald palette)
      const offsets = [-22, -16, -11, -6, -1, 4, 9, 14, 20];
      offsets.forEach((ox, idx) => {
        const bh = (16 + ((idx * 7) % 12)) * heightScale;
        const curve = (idx % 2 === 0 ? -1 : 1) * (4 + (idx % 3) * 2);
        ctx.strokeStyle = patch.isFresh
          ? idx % 2 === 0
            ? '#4ade80'
            : '#22c55e'
          : idx % 3 === 0
          ? '#4d7c0f'
          : idx % 3 === 1
          ? '#65a30d'
          : '#22c55e';
        ctx.lineWidth = 2.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(patch.x + ox, patch.y + 2);
        ctx.quadraticCurveTo(
          patch.x + ox + curve * 0.4 + sway * 0.4,
          patch.y - bh * 0.55,
          patch.x + ox + curve + sway,
          patch.y - bh
        );
        ctx.stroke();
      });

      // Tiny white clover flowers on natural grass patch
      if (!patch.isFresh) {
        ctx.fillStyle = '#fefce8';
        ctx.beginPath();
        ctx.arc(patch.x - 10, patch.y - 6, 2.1, 0, Math.PI * 2);
        ctx.arc(patch.x + 12, patch.y - 4, 1.9, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const drawWaterPool = (t: number, ripples: WaterRipple[]) => {
      const { cx, cy, rx, ry, spoutX, spoutY } = WATER_POOL;

      // Wet lush bank around stone pool
      ctx.fillStyle = 'rgba(20, 65, 25, 0.34)';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 4, rx + 18, ry + 11, 0, 0, Math.PI * 2);
      ctx.fill();

      // Natural Farm Stone Border Rocks
      const stones = 18;
      for (let i = 0; i < stones; i++) {
        const ang = (i / stones) * Math.PI * 2;
        const sx = cx + Math.cos(ang) * (rx + 2);
        const sy = cy + Math.sin(ang) * (ry + 2);
        const sr = 10 + ((i * 5) % 6);
        const stoneGrad = ctx.createRadialGradient(sx - 3, sy - 3, 2, sx, sy, sr);
        stoneGrad.addColorStop(0, '#d6d3d1');
        stoneGrad.addColorStop(0.6, '#78716c');
        stoneGrad.addColorStop(1, '#44403c');
        ctx.fillStyle = stoneGrad;
        ctx.beginPath();
        ctx.ellipse(sx, sy, sr, sr * 0.65, ang * 0.3, 0, Math.PI * 2);
        ctx.fill();
      }

      // Clear Sky-Reflecting Water Surface
      const waterGrad = ctx.createRadialGradient(cx - 12, cy - 6, 8, cx, cy, rx);
      waterGrad.addColorStop(0, '#7dd3fc');
      waterGrad.addColorStop(0.55, '#0ea5e9');
      waterGrad.addColorStop(1, '#0369a1');
      ctx.fillStyle = waterGrad;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx - 4, ry - 3, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx - 4, ry - 3, 0, 0, Math.PI * 2);
      ctx.clip();

      // Soft sunlit water shimmer bands
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
      ctx.lineWidth = 1.6;
      for (let i = 0; i < 4; i++) {
        const sx = cx - 42 + i * 26 + Math.sin(t * 2.2 + i) * 5;
        const sy = cy - 8 + (i % 2) * 8;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + 18, sy);
        ctx.stroke();
      }

      // Expanding Ripples
      for (const r of ripples) {
        ctx.strokeStyle = `rgba(224, 242, 254, ${r.alpha})`;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.ellipse(r.x, r.y, r.radius, r.radius * 0.35, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();

      // Rustic Bamboo / Wooden Water Spout pouring clear water into pool
      ctx.fillStyle = '#5c2d12';
      ctx.fillRect(spoutX + 8, spoutY, 8, 42);
      ctx.save();
      ctx.translate(spoutX + 12, spoutY + 8);
      ctx.rotate(-0.22);
      ctx.fillStyle = '#a16207';
      ctx.fillRect(-30, -4, 34, 8);
      ctx.fillStyle = '#78350f';
      ctx.fillRect(-30, 1, 34, 3);
      ctx.restore();

      // Trickling water arc from spout into pond
      const flowShift = (t * 20) % 10;
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.85)';
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 4]);
      ctx.lineDashOffset = -flowShift;
      ctx.beginPath();
      ctx.moveTo(spoutX - 16, spoutY + 14);
      ctx.quadraticCurveTo(spoutX - 24, spoutY + 26, spoutX - 24, cy - 6);
      ctx.stroke();
      ctx.setLineDash([]);
    };

    const drawRealisticGoat = (goat: GoatEntity, t: number) => {
      const palettes: Record<
        GoatBreed,
        {
          coatTop: string;
          coatMid: string;
          coatBelly: string;
          head: string;
          headShadow: string;
          ear: string;
          patch?: string;
          blaze: boolean;
          collar?: string;
          bell?: boolean;
          horns: boolean;
          beard: boolean;
          dorsal?: string;
        }
      > = {
        royal_boer: {
          coatTop: '#fdfcf9',
          coatMid: '#f2efe9',
          coatBelly: '#d8d2c7',
          head: '#a84816',
          headShadow: '#722c0c',
          ear: '#b9541c',
          blaze: true,
          collar: '#4a1d0b',
          bell: true,
          horns: true,
          beard: true,
        },
        pinto_boer: {
          coatTop: '#a34419',
          coatMid: '#853512',
          coatBelly: '#5e230b',
          head: '#933c15',
          headShadow: '#61240a',
          ear: '#a84b1f',
          patch: '#f7f4ee',
          blaze: true,
          collar: '#3e1a0a',
          bell: true,
          horns: true,
          beard: true,
        },
        black_white: {
          coatTop: '#2a2a2e',
          coatMid: '#1d1d21',
          coatBelly: '#111113',
          head: '#1e1e22',
          headShadow: '#0d0d0f',
          ear: '#27272a',
          patch: '#f4f2ec',
          blaze: true,
          collar: '#52525b',
          bell: false,
          horns: true,
          beard: true,
        },
        saanen_white: {
          coatTop: '#ffffff',
          coatMid: '#f4f2ec',
          coatBelly: '#dcd8cf',
          head: '#fdfcf8',
          headShadow: '#e2ddd4',
          ear: '#f5f2eb',
          blaze: false,
          horns: true,
          beard: false,
        },
        golden_tan: {
          coatTop: '#df9f57',
          coatMid: '#c4833b',
          coatBelly: '#9c6223',
          head: '#cf8c42',
          headShadow: '#9e6223',
          ear: '#b87630',
          patch: '#f8f0e0',
          blaze: true,
          horns: true,
          beard: true,
          dorsal: '#78350f',
        },
        white_kid: {
          coatTop: '#ffffff',
          coatMid: '#f7f5f0',
          coatBelly: '#e3dfd7',
          head: '#ffffff',
          headShadow: '#e5e2da',
          ear: '#f5f2eb',
          blaze: false,
          horns: false,
          beard: false,
        },
      };

      const pal = palettes[goat.breed];
      const isWalking = goat.behavior === 'walking';
      const bob = isWalking ? Math.abs(Math.sin(goat.stridePhase * 2)) * 2.5 : 0;
      const breathe = Math.sin(t * 2.1 + goat.breathOffset) * 0.9;

      // Realistic soft contact shadow under hooves/body
      ctx.fillStyle = 'rgba(18, 45, 18, 0.34)';
      ctx.beginPath();
      ctx.ellipse(
        goat.x,
        goat.y + 6 * goat.scale,
        38 * goat.scale,
        10 * goat.scale,
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();

      ctx.save();
      ctx.translate(goat.x, goat.y - bob);
      ctx.scale(goat.facing * goat.scale, goat.scale);

      // LYING / RESTING GOAT POSE (like the resting white kids in the user's photo!)
      if (goat.isLying) {
        // Folded tucked legs under belly
        ctx.fillStyle = pal.coatBelly;
        ctx.beginPath();
        ctx.ellipse(-8, -4, 14, 5, 0.1, 0, Math.PI * 2);
        ctx.ellipse(14, -4, 10, 4.5, -0.15, 0, Math.PI * 2);
        ctx.fill();

        // Resting oval torso with natural fur gradient
        const bodyGrad = ctx.createLinearGradient(0, -32, 0, -2);
        bodyGrad.addColorStop(0, pal.coatTop);
        bodyGrad.addColorStop(0.65, pal.coatMid);
        bodyGrad.addColorStop(1, pal.coatBelly);
        ctx.fillStyle = bodyGrad;
        ctx.beginPath();
        ctx.ellipse(0, -16, 26, 15 + breathe * 0.4, -0.05, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // STANDING / WALKING ARTICULATED LEGS
        const drawLeg = (hipX: number, hipY: number, phase: number, isFar: boolean, isBack: boolean) => {
          const swing = isWalking ? Math.sin(phase) * 0.4 : 0;
          const lift = isWalking ? Math.max(0, Math.cos(phase)) * 4.5 : 0;
          const footX = hipX + Math.sin(swing) * 14 + (isBack ? -2 : 1);
          const footY = hipY + 30 - lift;
          const kneeX = (hipX + footX) / 2 + (isBack ? -3.5 : 2.5);
          const kneeY = (hipY + footY) / 2;

          // Upper thigh/shoulder muscle taper
          ctx.strokeStyle = isFar ? pal.coatBelly : pal.coatMid;
          ctx.lineWidth = isBack ? 7.2 : 6.4;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.beginPath();
          ctx.moveTo(hipX, hipY);
          ctx.lineTo(kneeX, kneeY);
          ctx.stroke();

          // Lower shin taper
          ctx.lineWidth = 4.6;
          ctx.beginPath();
          ctx.moveTo(kneeX, kneeY);
          ctx.lineTo(footX, footY);
          ctx.stroke();

          // Subtle brown knee marking on Royal Boer (matching user photo!)
          if (goat.breed === 'royal_boer' && !isFar && !isBack) {
            ctx.fillStyle = '#a84816';
            ctx.beginPath();
            ctx.ellipse(kneeX, kneeY, 2.8, 3.8, 0, 0, Math.PI * 2);
            ctx.fill();
          }

          // Pastern & Cloven Hoof
          ctx.fillStyle = '#292524';
          ctx.beginPath();
          ctx.moveTo(footX - 2.6, footY - 1);
          ctx.lineTo(footX + 3.8, footY - 1);
          ctx.lineTo(footX + 4.4, footY + 2.4);
          ctx.lineTo(footX - 2.2, footY + 2.4);
          ctx.closePath();
          ctx.fill();
        };

        // Far legs (shaded slightly darker)
        drawLeg(-18, -22, goat.stridePhase + Math.PI, true, true);
        drawLeg(18, -22, goat.stridePhase, true, false);

        // Tail wagging naturally
        const tailWag = Math.sin(t * 6.5 + goat.x) * 0.25;
        ctx.save();
        ctx.translate(-29, -35);
        ctx.rotate(-0.45 + tailWag);
        ctx.fillStyle = pal.coatTop;
        ctx.beginPath();
        ctx.ellipse(0, -5, 3.2, 7.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Sculpted Real Goat Torso (gentle dip at withers, rounded rump, deep brisket)
        const bodyGrad = ctx.createLinearGradient(0, -50, 0, -14);
        bodyGrad.addColorStop(0, pal.coatTop);
        bodyGrad.addColorStop(0.62, pal.coatMid);
        bodyGrad.addColorStop(1, pal.coatBelly);
        ctx.fillStyle = bodyGrad;
        ctx.beginPath();
        ctx.moveTo(-28, -32);
        ctx.bezierCurveTo(-29, -44, -18, -48, -6, -45); // rump to back
        ctx.bezierCurveTo(6, -43, 14, -46, 22, -44); // withers
        ctx.bezierCurveTo(30, -42, 32, -32, 29, -22); // chest brisket
        ctx.bezierCurveTo(25, -14, 10, -14, -4, -15 + breathe * 0.5); // belly
        ctx.bezierCurveTo(-20, -16, -27, -21, -28, -32);
        ctx.closePath();
        ctx.fill();

        // Natural irregular coat patches (not oval stickers!)
        if (pal.patch) {
          ctx.fillStyle = pal.patch;
          ctx.beginPath();
          ctx.moveTo(-14, -36);
          ctx.bezierCurveTo(-6, -42, 6, -38, 10, -29);
          ctx.bezierCurveTo(13, -21, 5, -15, -6, -16);
          ctx.bezierCurveTo(-16, -17, -20, -28, -14, -36);
          ctx.closePath();
          ctx.fill();

          ctx.beginPath();
          ctx.ellipse(-20, -25, 6.5, 5, 0.4, 0, Math.PI * 2);
          ctx.fill();
        }

        // Dorsal ridge stripe for Golden-Tan goat
        if (pal.dorsal) {
          ctx.strokeStyle = pal.dorsal;
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(-22, -43);
          ctx.quadraticCurveTo(0, -43, 20, -43);
          ctx.stroke();
        }

        // Sunlit Rim Light along Spine
        ctx.strokeStyle = 'rgba(255, 252, 235, 0.48)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-22, -44);
        ctx.quadraticCurveTo(2, -43, 22, -43);
        ctx.stroke();

        // Near legs
        drawLeg(-15, -22, goat.stridePhase, false, true);
        drawLeg(20, -22, goat.stridePhase + Math.PI, false, false);
      }

      // Articulated Neck & Head Pivot (smoothly bends all the way down to grass or water!)
      const neckPivotX = goat.isLying ? 18 : 22;
      const neckPivotY = goat.isLying ? -20 : -36;
      ctx.save();
      ctx.translate(neckPivotX, neckPivotY);
      ctx.rotate(goat.headAngle);

      // Muscular Neck with Fur Gradient
      const neckGrad = ctx.createLinearGradient(-4, -22, 16, 8);
      neckGrad.addColorStop(0, goat.breed === 'royal_boer' ? pal.head : pal.coatTop);
      neckGrad.addColorStop(0.55, goat.breed === 'royal_boer' ? '#b85c2a' : pal.coatMid);
      neckGrad.addColorStop(1, pal.coatMid);
      ctx.fillStyle = neckGrad;
      ctx.beginPath();
      ctx.moveTo(-6, 9);
      ctx.quadraticCurveTo(-2, -10, 7, -24);
      ctx.lineTo(19, -20);
      ctx.quadraticCurveTo(16, 2, 7, 12);
      ctx.closePath();
      ctx.fill();

      // Fluffy chest fur wisps
      ctx.strokeStyle = pal.coatTop;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(8, 2);
      ctx.lineTo(11, 7);
      ctx.moveTo(10, -2);
      ctx.lineTo(13, 3);
      ctx.stroke();

      // Leather Collar & Metallic Brass Bell (matching user photo!)
      if (pal.collar) {
        ctx.strokeStyle = pal.collar;
        ctx.lineWidth = 4.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(2, -10);
        ctx.lineTo(16, -6);
        ctx.stroke();

        // Brass stud dots on collar
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(6, -8.8, 0.9, 0, Math.PI * 2);
        ctx.arc(10, -7.7, 0.9, 0, Math.PI * 2);
        ctx.fill();

        if (pal.bell) {
          ctx.save();
          ctx.translate(12, -5);
          ctx.rotate(-goat.headAngle * 0.65 + goat.bellAngle);
          const bellGrad = ctx.createLinearGradient(-5, 0, 5, 11);
          bellGrad.addColorStop(0, '#fef08a');
          bellGrad.addColorStop(0.45, '#eab308');
          bellGrad.addColorStop(1, '#92400e');
          ctx.fillStyle = bellGrad;
          ctx.beginPath();
          ctx.moveTo(-3.5, 1.5);
          ctx.lineTo(3.5, 1.5);
          ctx.lineTo(5.5, 10.5);
          ctx.lineTo(-5.5, 10.5);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#78350f';
          ctx.beginPath();
          ctx.arc(0, 11.2, 1.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // Sculpted Real Goat Head Assembly
      ctx.save();
      ctx.translate(14, -23);
      ctx.rotate(-goat.headAngle * 0.22);

      const jawDrop =
        goat.behavior === 'grazing' ||
        goat.behavior === 'drinking' ||
        goat.behavior === 'looking' ||
        goat.behavior === 'resting'
          ? Math.max(0, Math.sin(goat.chewPhase)) * 2.1
          : 0;

      // Swept-back Textured Horns (natural bone/amber color with ridges)
      if (pal.horns) {
        ctx.strokeStyle = '#6b533b';
        ctx.lineWidth = 3.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-2, -6);
        ctx.quadraticCurveTo(-11, -17, -20, -12);
        ctx.stroke();

        ctx.strokeStyle = '#c2a684';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(1, -6);
        ctx.quadraticCurveTo(-7, -15.5, -16, -11.5);
        ctx.stroke();
      }

      // Goat Head Contour (Roman nose & tapered muzzle)
      const headGrad = ctx.createLinearGradient(-6, -10, 22, 8);
      headGrad.addColorStop(0, pal.head);
      headGrad.addColorStop(1, pal.headShadow);
      ctx.fillStyle = headGrad;
      ctx.beginPath();
      ctx.moveTo(-6, -4);
      ctx.quadraticCurveTo(4, -11, 13, -6);
      ctx.quadraticCurveTo(19, -3, 24, 1.5);
      ctx.quadraticCurveTo(25, 6.2, 19, 7.8);
      ctx.lineTo(3, 6.8 + jawDrop * 0.45);
      ctx.quadraticCurveTo(-6, 6, -6, -4);
      ctx.closePath();
      ctx.fill();

      // White Facial Blaze & Muzzle Strip (exact match to Boer & Black/White goats in photo!)
      if (pal.blaze) {
        ctx.fillStyle = '#faf8f5';
        ctx.beginPath();
        ctx.moveTo(6, -6.5);
        ctx.lineTo(23.5, 1.5);
        ctx.lineTo(20.5, 6.5);
        ctx.lineTo(9.5, 1.0);
        ctx.closePath();
        ctx.fill();
      }

      // Goat Chin & Goatee Beard
      ctx.fillStyle = pal.headShadow;
      ctx.beginPath();
      ctx.ellipse(14, 7.2 + jawDrop, 5.2, 2.0, 0.1, 0, Math.PI * 2);
      ctx.fill();
      if (pal.beard) {
        ctx.fillStyle = goat.breed === 'royal_boer' ? '#9a3412' : pal.headShadow;
        ctx.beginPath();
        ctx.moveTo(10, 8 + jawDrop);
        ctx.lineTo(13, 14 + jawDrop);
        ctx.lineTo(16, 8 + jawDrop);
        ctx.closePath();
        ctx.fill();
      }

      // Soft Pink-Beige Nose & Nostril
      ctx.fillStyle = '#f3a6b0';
      ctx.beginPath();
      ctx.ellipse(22.5, 3.6, 2.3, 1.8, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#881337';
      ctx.beginPath();
      ctx.arc(22.2, 3.9, 0.65, 0, Math.PI * 2);
      ctx.fill();

      // Realistic Goat Eye (Amber iris + horizontal goat pupil + glint + blink)
      if (goat.blinkTimer > 0) {
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.ellipse(8.2, -2.1, 2.4, 2.0, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#09090b';
        ctx.fillRect(6.9, -2.7, 2.7, 1.25);
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(8.9, -2.7, 0.6, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.strokeStyle = '#18181b';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(6.2, -2.1);
        ctx.lineTo(10.2, -2.1);
        ctx.stroke();
      }

      // Expressive Floppy Boer Ear (or upright Saanen ear for white kids/does)
      ctx.save();
      ctx.translate(-1.5, -2.5);
      const isFloppy = goat.breed !== 'white_kid' && goat.breed !== 'saanen_white';
      if (isFloppy) {
        ctx.rotate(0.28 + goat.earTwitch);
        ctx.fillStyle = pal.ear;
        ctx.beginPath();
        ctx.ellipse(-2, 7.8, 4.2, 9.6, 0.22, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(253, 164, 175, 0.42)';
        ctx.beginPath();
        ctx.ellipse(-1.8, 8.8, 2.0, 6.2, 0.22, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.rotate(-0.4 + goat.earTwitch);
        ctx.fillStyle = pal.ear;
        ctx.beginPath();
        ctx.ellipse(-5.5, -1, 6.8, 2.8, -0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(253, 164, 175, 0.45)';
        ctx.beginPath();
        ctx.ellipse(-5.2, -0.8, 4.2, 1.4, -0.25, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      ctx.restore(); // end head
      ctx.restore(); // end neck
      ctx.restore(); // end goat
    };

    const drawParticles = (particles: Particle[], t: number) => {
      for (const p of particles) {
        if (p.kind === 'butterfly') {
          const wing = Math.abs(Math.sin(t * 14 + p.x * 0.1)) * p.size;
          ctx.fillStyle = p.color || '#fde047';
          ctx.beginPath();
          ctx.ellipse(p.x - 1.5, p.y, wing, p.size * 0.85, -0.3, 0, Math.PI * 2);
          ctx.ellipse(p.x + 1.5, p.y, wing, p.size * 0.85, 0.3, 0, Math.PI * 2);
          ctx.fill();
          continue;
        }
        const fade = Math.max(0, 1 - p.life / p.maxLife);
        if (p.kind === 'grass') {
          ctx.fillStyle = `rgba(74, 222, 128, ${fade})`;
          ctx.fillRect(p.x, p.y, p.size, p.size * 1.6);
        } else {
          ctx.fillStyle = `rgba(186, 230, 253, ${fade})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };

    const renderFrame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;

      if (!reducedMotion) {
        update(dt);
      }

      const st = stateRef.current;
      if (!st) return;

      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      ctx.save();
      ctx.scale(w / LOGICAL_W, h / LOGICAL_H);

      drawBackground(st.time, st.bgGoats);

      type Drawable =
        | { kind: 'pool'; y: number }
        | { kind: 'rack'; y: number }
        | { kind: 'patch'; y: number; patch: GrassPatch }
        | { kind: 'goat'; y: number; goat: GoatEntity };

      const drawList: Drawable[] = [
        { kind: 'pool', y: WATER_POOL.cy + 4 },
        { kind: 'rack', y: FEED_RACK.y + 4 },
        ...st.patches.map((patch) => ({ kind: 'patch' as const, y: patch.y, patch })),
        ...st.goats.map((goat) => ({ kind: 'goat' as const, y: goat.y, goat })),
      ];

      drawList.sort((a, b) => a.y - b.y);

      for (const item of drawList) {
        if (item.kind === 'pool') {
          drawWaterPool(st.time, st.ripples);
        } else if (item.kind === 'rack') {
          drawFeedRack(st.time);
        } else if (item.kind === 'patch') {
          drawGrassPatch(item.patch, st.time);
        } else {
          drawRealisticGoat(item.goat, st.time);
        }
      }

      drawParticles(st.particles, st.time);
      ctx.restore();

      animId = requestAnimationFrame(renderFrame);
    };

    animId = requestAnimationFrame(renderFrame);

    return () => {
      cancelAnimationFrame(animId);
      ro.disconnect();
    };
  }, []);

  return (
    <div className={`w-full select-none ${className}`}>
      <div
        ref={containerRef}
        className={`relative w-full ${heightClass} overflow-hidden bg-[#dcfce7]`}
      >
        <canvas
          ref={canvasRef}
          onClick={(e) => handleCanvasClick(e.clientX, e.clientY)}
          className="w-full h-full block cursor-pointer"
          aria-label="Royal Goat Farm live herd pasture with Boer, Saanen, dairy goats and baby kids eating green grass and drinking water"
        />
      </div>
      {showFooterBar && (
        <div className="px-3.5 py-2 bg-[#f5fbf6] border-b border-[#e2efe5] flex items-center justify-between gap-2 text-[11px]">
          <span className="text-[#4a6353] font-medium truncate">
            {activityHint === 'drinking'
              ? 'Goats drinking fresh water at pool'
              : activityHint === 'fed'
              ? 'Fresh grass dropped · Herd grazing'
              : '11 Boer, Saanen & baby kids grazing green fodder'}
          </span>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => triggerDropGrass()}
              className="px-2.5 py-1 rounded-lg bg-[#e6f5ea] hover:bg-[#d1eed9] active:scale-95 text-[#14532d] font-bold transition"
            >
              Drop Grass
            </button>
            <button
              type="button"
              onClick={() => triggerWaterSplash()}
              className="px-2.5 py-1 rounded-lg bg-[#e0f2fe] hover:bg-[#bae6fd] active:scale-95 text-[#0369a1] font-bold transition"
            >
              Pour Water
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
