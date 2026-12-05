import { GravityWorldId, HouseName } from '../types';

export interface GravityWorldConfig {
  id: GravityWorldId;
  name: string;
  shortName: string;
  subtitle: string;
  gravity: number; // m/s^2
  worldWidthM: number;
  worldHeightM: number;
  archerX: number; // meters from left
  archerY: number; // release height in meters
  targetRadiusM: number;
  timeScale: number; // visual simulation speed multiplier (exact physical t is preserved)
  windRange: [number, number]; // horizontal acceleration in m/s^2
  defaultAngle: number;
  defaultVelocity: number;
  theme: {
    skyTop: string;
    skyBottom: string;
    horizonLine: string;
    groundTop: string;
    groundBottom: string;
    hillFar: string;
    hillNear: string;
    gridLine: string;
  };
  lessonHint: string;
}

export interface TargetSpec {
  baseX: number;
  baseY: number;
  radiusM: number;
  moveAxis: 'none' | 'vertical' | 'horizontal';
  moveAmpM: number;
  moveSpeed: number; // rad/s
  phase: number;
  wind: number; // m/s^2 horizontal wind acceleration
}

export interface ProjectileSample {
  x: number;
  y: number;
  vx: number;
  vy: number;
  headingRad: number;
}

export type ShotRing = 'bullseye' | 'inner' | 'outer' | 'miss';

export interface ShotTelemetry {
  arrowIndex: number;
  angleDeg: number;
  velocity: number;
  wind: number;
  gravity: number;
  maxHeightM: number;
  rangeM: number;
  flightTimeS: number;
  ring: ShotRing;
  basePoints: number;
  multiplier: number;
  pointsAwarded: number;
  takeaway: string;
}

export const ARROWS_PER_ROUND = 5;

export const GRAVITY_WORLDS: GravityWorldConfig[] = [
  {
    id: 'earth',
    name: 'Pungambadi Campus',
    shortName: 'Earth',
    subtitle: 'Stationary & moving targets with live Karur breeze',
    gravity: 9.8,
    worldWidthM: 120,
    worldHeightM: 56,
    archerX: 11,
    archerY: 2.2,
    targetRadiusM: 5.4,
    timeScale: 1.18,
    windRange: [-2.2, 2.0],
    defaultAngle: 45,
    defaultVelocity: 29,
    theme: {
      skyTop: '#F4ECDC',
      skyBottom: '#EFE4CE',
      horizonLine: 'rgba(28, 25, 23, 0.14)',
      groundTop: '#DFD2B8',
      groundBottom: '#CFC0A2',
      hillFar: 'rgba(28, 25, 23, 0.06)',
      hillNear: 'rgba(28, 25, 23, 0.11)',
      gridLine: 'rgba(28, 25, 23, 0.06)',
    },
    lessonHint: 'Balanced gravity (9.8 m/s²): near 45° gives maximum horizontal range.',
  },
  {
    id: 'mars',
    name: 'Mars Arena',
    shortName: 'Mars',
    subtitle: 'Elevated mesa targets · Lower gravity extends range',
    gravity: 3.7,
    worldWidthM: 250,
    worldHeightM: 118,
    archerX: 20,
    archerY: 4.5,
    targetRadiusM: 11.2,
    timeScale: 1.85,
    windRange: [-0.9, 0.9],
    defaultAngle: 48,
    defaultVelocity: 28,
    theme: {
      skyTop: '#F4ECDC',
      skyBottom: '#EED8C2',
      horizonLine: 'rgba(255, 115, 0, 0.22)',
      groundTop: '#D9AE8B',
      groundBottom: '#C18B64',
      hillFar: 'rgba(200, 86, 0, 0.10)',
      hillNear: 'rgba(165, 72, 20, 0.18)',
      gridLine: 'rgba(28, 25, 23, 0.06)',
    },
    lessonHint: 'Weaker gravity (3.7 m/s²) lets arrows climb higher to hit elevated mesas.',
  },
  {
    id: 'lunar',
    name: 'Lunar Range',
    shortName: 'Moon',
    subtitle: 'Ultra-long floating arcs · Precision angle control',
    gravity: 1.6,
    worldWidthM: 460,
    worldHeightM: 215,
    archerX: 34,
    archerY: 8,
    targetRadiusM: 20.5,
    timeScale: 3.1,
    windRange: [0, 0],
    defaultAngle: 38,
    defaultVelocity: 25,
    theme: {
      skyTop: '#EDE6D8',
      skyBottom: '#F4ECDC',
      horizonLine: 'rgba(28, 25, 23, 0.18)',
      groundTop: '#CBC4B8',
      groundBottom: '#B5AEA2',
      hillFar: 'rgba(28, 25, 23, 0.08)',
      hillNear: 'rgba(28, 25, 23, 0.14)',
      gridLine: 'rgba(28, 25, 23, 0.06)',
    },
    lessonHint: 'Moon gravity (1.6 m/s²) stretches flight time 6× — dial velocity down carefully.',
  },
];

export const HOUSE_NAMES: HouseName[] = ['Agni', 'Vayu', 'Prithvi', 'Akash'];

export function getWorldById(worldId: GravityWorldId): GravityWorldConfig {
  return GRAVITY_WORLDS.find((w) => w.id === worldId) ?? GRAVITY_WORLDS[0];
}

export function getStudentHouseName(house?: string, admissionNo?: string): HouseName {
  if (house) {
    const normalized = house.toLowerCase();
    if (normalized.includes('agni')) return 'Agni';
    if (normalized.includes('vayu')) return 'Vayu';
    if (normalized.includes('prithvi')) return 'Prithvi';
    if (normalized.includes('akash')) return 'Akash';
  }
  const seed = (admissionNo ?? 'ISH').split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  return HOUSE_NAMES[seed % HOUSE_NAMES.length];
}

export function getSortedHouseLeaderboard(
  leaderboard: Record<HouseName, number>
): { house: HouseName; score: number; rank: number }[] {
  return [...HOUSE_NAMES]
    .map((house) => ({ house, score: leaderboard[house] ?? 0 }))
    .sort((a, b) => b.score - a.score)
    .map((item, idx) => ({ ...item, rank: idx + 1 }));
}

export function getHouseRank(
  leaderboard: Record<HouseName, number>,
  house: HouseName
): number {
  const sorted = getSortedHouseLeaderboard(leaderboard);
  return sorted.find((entry) => entry.house === house)?.rank ?? 1;
}

export function generateRoundTargets(world: GravityWorldConfig): TargetSpec[] {
  if (world.id === 'earth') {
    const winds = [-0.6, 1.1, -1.5, 1.8, -1.2];
    return [
      {
        baseX: 62,
        baseY: 7.5,
        radiusM: world.targetRadiusM,
        moveAxis: 'none',
        moveAmpM: 0,
        moveSpeed: 0,
        phase: 0,
        wind: winds[0],
      },
      {
        baseX: 84,
        baseY: 11.5,
        radiusM: world.targetRadiusM,
        moveAxis: 'none',
        moveAmpM: 0,
        moveSpeed: 0,
        phase: 0,
        wind: winds[1],
      },
      {
        baseX: 74,
        baseY: 14,
        radiusM: world.targetRadiusM,
        moveAxis: 'vertical',
        moveAmpM: 4.8,
        moveSpeed: 1.5,
        phase: 0.4,
        wind: winds[2],
      },
      {
        baseX: 94,
        baseY: 10.5,
        radiusM: world.targetRadiusM,
        moveAxis: 'horizontal',
        moveAmpM: 7.5,
        moveSpeed: 1.25,
        phase: 1.2,
        wind: winds[3],
      },
      {
        baseX: 88,
        baseY: 16.5,
        radiusM: world.targetRadiusM,
        moveAxis: 'vertical',
        moveAmpM: 5.5,
        moveSpeed: 1.85,
        phase: 2.1,
        wind: winds[4],
      },
    ];
  }

  if (world.id === 'mars') {
    const winds = [0.0, -0.5, 0.7, -0.8, 0.6];
    return [
      {
        baseX: 135,
        baseY: 26,
        radiusM: world.targetRadiusM,
        moveAxis: 'none',
        moveAmpM: 0,
        moveSpeed: 0,
        phase: 0,
        wind: winds[0],
      },
      {
        baseX: 175,
        baseY: 42,
        radiusM: world.targetRadiusM,
        moveAxis: 'none',
        moveAmpM: 0,
        moveSpeed: 0,
        phase: 0,
        wind: winds[1],
      },
      {
        baseX: 196,
        baseY: 36,
        radiusM: world.targetRadiusM,
        moveAxis: 'vertical',
        moveAmpM: 10,
        moveSpeed: 1.3,
        phase: 0.5,
        wind: winds[2],
      },
      {
        baseX: 214,
        baseY: 50,
        radiusM: world.targetRadiusM,
        moveAxis: 'none',
        moveAmpM: 0,
        moveSpeed: 0,
        phase: 0,
        wind: winds[3],
      },
      {
        baseX: 185,
        baseY: 54,
        radiusM: world.targetRadiusM,
        moveAxis: 'horizontal',
        moveAmpM: 14,
        moveSpeed: 1.35,
        phase: 1.7,
        wind: winds[4],
      },
    ];
  }

  // Lunar Range (zero atmosphere -> 0.0 m/s wind, long floating arcs)
  return [
    {
      baseX: 245,
      baseY: 46,
      radiusM: world.targetRadiusM,
      moveAxis: 'none',
      moveAmpM: 0,
      moveSpeed: 0,
      phase: 0,
      wind: 0,
    },
    {
      baseX: 330,
      baseY: 72,
      radiusM: world.targetRadiusM,
      moveAxis: 'none',
      moveAmpM: 0,
      moveSpeed: 0,
      phase: 0,
      wind: 0,
    },
    {
      baseX: 375,
      baseY: 88,
      radiusM: world.targetRadiusM,
      moveAxis: 'vertical',
      moveAmpM: 18,
      moveSpeed: 1.15,
      phase: 0.7,
      wind: 0,
    },
    {
      baseX: 405,
      baseY: 60,
      radiusM: world.targetRadiusM,
      moveAxis: 'horizontal',
      moveAmpM: 22,
      moveSpeed: 1.1,
      phase: 1.9,
      wind: 0,
    },
    {
      baseX: 355,
      baseY: 108,
      radiusM: world.targetRadiusM,
      moveAxis: 'vertical',
      moveAmpM: 20,
      moveSpeed: 1.35,
      phase: 2.5,
      wind: 0,
    },
  ];
}

export function getTargetPosition(spec: TargetSpec, elapsedSec: number): { x: number; y: number } {
  if (spec.moveAxis === 'vertical') {
    return {
      x: spec.baseX,
      y: spec.baseY + Math.sin(elapsedSec * spec.moveSpeed + spec.phase) * spec.moveAmpM,
    };
  }
  if (spec.moveAxis === 'horizontal') {
    return {
      x: spec.baseX + Math.sin(elapsedSec * spec.moveSpeed + spec.phase) * spec.moveAmpM,
      y: spec.baseY,
    };
  }
  return { x: spec.baseX, y: spec.baseY };
}

export function computeVelocityComponents(v0: number, angleDeg: number): { vx0: number; vy0: number } {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    vx0: v0 * Math.cos(rad),
    vy0: v0 * Math.sin(rad),
  };
}

/**
 * Exact ICSE projectile kinematics:
 *   x(t) = x0 + v0 * cos(theta) * t + 0.5 * wind * t^2
 *   y(t) = y0 + v0 * sin(theta) * t - 0.5 * g * t^2
 */
export function sampleProjectile(
  t: number,
  v0: number,
  angleDeg: number,
  g: number,
  wind: number,
  x0: number,
  y0: number
): ProjectileSample {
  const { vx0, vy0 } = computeVelocityComponents(v0, angleDeg);
  const x = x0 + vx0 * t + 0.5 * wind * t * t;
  const y = y0 + vy0 * t - 0.5 * g * t * t;
  const vx = vx0 + wind * t;
  const vy = vy0 - g * t;
  return {
    x,
    y,
    vx,
    vy,
    headingRad: Math.atan2(vy, vx),
  };
}

/**
 * Shortest distance from a point (px, py) to segment AB, returning both distance and closest point.
 */
export function closestPointOnSegment(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  px: number,
  py: number
): { dist: number; cx: number; cy: number; t: number } {
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-9) {
    return { dist: Math.hypot(px - ax, py - ay), cx: ax, cy: ay, t: 0 };
  }
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq));
  const cx = ax + t * dx;
  const cy = ay + t * dy;
  return { dist: Math.hypot(px - cx, py - cy), cx, cy, t };
}

export function evaluateRingHit(dist: number, targetRadiusM: number): {
  ring: ShotRing;
  basePoints: number;
} {
  if (dist <= targetRadiusM * 0.34) {
    return { ring: 'bullseye', basePoints: 100 };
  }
  if (dist <= targetRadiusM * 0.68) {
    return { ring: 'inner', basePoints: 60 };
  }
  if (dist <= targetRadiusM * 1.05) {
    return { ring: 'outer', basePoints: 30 };
  }
  return { ring: 'miss', basePoints: 0 };
}

export function getStreakMultiplier(consecutiveHits: number): number {
  if (consecutiveHits <= 1) return 1;
  if (consecutiveHits === 2) return 1.25;
  if (consecutiveHits === 3) return 1.5;
  if (consecutiveHits === 4) return 1.75;
  return 2;
}

export function buildEducationalTakeaway(params: {
  world: GravityWorldConfig;
  angleDeg: number;
  wind: number;
  ring: ShotRing;
  landedShort: boolean;
  overshot: boolean;
  flightTimeS: number;
}): string {
  const { world, angleDeg, wind, ring, landedShort, overshot, flightTimeS } = params;

  if (ring === 'bullseye') {
    if (world.id === 'lunar') {
      return `Bullseye in ${flightTimeS.toFixed(1)}s! Lower lunar gravity (1.6 m/s²) extends your time of flight.`;
    }
    if (world.id === 'mars') {
      return `Direct hit on Mars! Lower gravity (3.7 m/s²) carried your arc cleanly to the elevated mesa.`;
    }
    if (Math.abs(angleDeg - 45) <= 6 && Math.abs(wind) <= 1.2) {
      return 'Near 45° maximizes horizontal range in low wind—textbook ICSE kinematics!';
    }
    if (wind < -0.5) {
      return 'Spot-on wind compensation! You balanced the headwind deceleration with launch speed.';
    }
    return 'Bullseye! Vertical gravity decelerated vy at 9.8 m/s² while vx carried the arrow home.';
  }

  if (ring === 'inner' || ring === 'outer') {
    if (world.id === 'lunar') {
      return 'Good contact! On the Moon (g = 1.6 m/s²), even a 1° angle tweak shifts range significantly.';
    }
    if (Math.abs(wind) >= 1.2) {
      return wind < 0
        ? 'Solid hit! Headwind trims horizontal displacement by ½·w·t²—try +1 m/s for bullseye.'
        : 'Solid hit! Tailwind boosts x(t) by ½·w·t²—ease velocity slightly for bullseye.';
    }
    if (angleDeg > 60) {
      return 'High-arc hit! Larger θ increases Max Height (H) and flight time while shrinking vx.';
    }
    return 'On target! Fine-tune θ by ±1° to lock straight into the golden bullseye ring.';
  }

  // Miss guidance
  if (world.id === 'lunar' && overshot) {
    return 'Lower gravity on the Moon (1.6 m/s²) multiplies range 6×—reduce v₀ or lower θ.';
  }
  if (world.id === 'mars' && landedShort) {
    return 'Mars targets sit higher—increase θ or v₀ so your parabolic peak clears the mesa.';
  }
  if (wind <= -1.0 && landedShort) {
    return 'Headwind opposed vx throughout flight—add launch velocity or steer closer to 45°.';
  }
  if (wind >= 1.0 && overshot) {
    return 'Tailwind added extra horizontal acceleration (+½·w·t²)—dial v₀ down slightly.';
  }
  if (angleDeg >= 68) {
    return 'Steep angles maximize height (H) but cut horizontal speed vx = v₀·cos(θ). Try 35°–52°.';
  }
  if (angleDeg <= 24) {
    return 'Low launch angles cut time of flight (T)—raise θ closer to 45° to extend range.';
  }
  return landedShort
    ? 'Arrow fell short—boost launch velocity (v₀) or aim closer to 45° to maximize range.'
    : 'Overshot the target—lower launch velocity (v₀) or choose a steeper angle to shorten range.';
}

// Lightweight Web Audio API sound FX synthesizer
let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new Ctor();
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

export function playArcherySound(kind: 'release' | 'bullseye' | 'hit' | 'miss', enabled: boolean) {
  if (!enabled) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (kind === 'release') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(190, now);
      osc.frequency.exponentialRampToValueAtTime(85, now + 0.14);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.16);
      return;
    }

    if (kind === 'bullseye') {
      [523.25, 659.25, 783.99].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        const start = now + idx * 0.055;
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.11, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.28);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.29);
      });
      return;
    }

    if (kind === 'hit') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.exponentialRampToValueAtTime(560, now + 0.12);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.19);
      return;
    }

    // miss thud
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(135, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.15);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.17);
  } catch {
    // Ignore audio errors on restricted devices
  }
}
