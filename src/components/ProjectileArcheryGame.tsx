import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  Award,
  Check,
  CheckCircle2,
  Compass,
  Flame,
  Minus,
  Plus,
  RotateCcw,
  Sparkles,
  Target,
  Trophy,
  Volume2,
  VolumeX,
  Wind,
} from 'lucide-react';
import { GravityWorldId, StudentAdmissionNo } from '../types';
import { useSchool } from '../context/SchoolContext';
import {
  ARROWS_PER_ROUND,
  GRAVITY_WORLDS,
  GravityWorldConfig,
  ShotTelemetry,
  TargetSpec,
  buildEducationalTakeaway,
  closestPointOnSegment,
  computeVelocityComponents,
  evaluateRingHit,
  generateRoundTargets,
  getSortedHouseLeaderboard,
  getStreakMultiplier,
  getStudentHouseName,
  getTargetPosition,
  getWorldById,
  playArcherySound,
  sampleProjectile,
} from '../utils/archeryPhysics';

interface ProjectileArcheryGameProps {
  admissionNo: StudentAdmissionNo;
  onClose: () => void;
}

type GameScreen = 'START' | 'PLAYING' | 'SUMMARY';

interface TrailPoint {
  x: number;
  y: number;
}

interface BurstParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

interface FloatingBanner {
  text: string;
  subtext: string;
  x: number;
  y: number;
  color: string;
  life: number;
  maxLife: number;
}

interface ActiveArrowState {
  phase: 'drawing' | 'flying';
  drawElapsed: number;
  flightT: number; // real physical seconds
  v0: number;
  angleDeg: number;
  wind: number;
  x: number;
  y: number;
  headingRad: number;
  maxHeightM: number;
  trail: TrailPoint[];
}

export function ProjectileArcheryGame({
  admissionNo,
  onClose,
}: ProjectileArcheryGameProps) {
  const { state, claimArcherySession } = useSchool();
  const student = state.students[admissionNo];
  const houseName = getStudentHouseName(student?.house, admissionNo);
  const leaderboard = useMemo(
    () => getSortedHouseLeaderboard(state.houseLeaderboard),
    [state.houseLeaderboard]
  );

  const [screen, setScreen] = useState<GameScreen>('START');
  const [selectedWorldId, setSelectedWorldId] = useState<GravityWorldId>('earth');
  const [soundEnabled, setSoundEnabled] = useState(true);

  const world: GravityWorldConfig = useMemo(
    () => getWorldById(selectedWorldId),
    [selectedWorldId]
  );

  // Round state
  const [targets, setTargets] = useState<TargetSpec[]>(() =>
    generateRoundTargets(GRAVITY_WORLDS[0])
  );
  const [arrowIndex, setArrowIndex] = useState(0);
  const [angleDeg, setAngleDeg] = useState(45);
  const [velocity, setVelocity] = useState(29);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [shots, setShots] = useState<ShotTelemetry[]>([]);
  const [isReleasing, setIsReleasing] = useState(false);
  const [xpClaimed, setXpClaimed] = useState(false);
  const [claimFeedback, setClaimFeedback] = useState<{
    bodyGain: number;
    mindGain: number;
    badgeUnlocked: boolean;
  } | null>(null);

  // Canvas & simulation refs (kept out of React render loop for steady 60fps)
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const simElapsedRef = useRef(0);
  const activeArrowRef = useRef<ActiveArrowState | null>(null);
  const ghostTrailRef = useRef<TrailPoint[]>([]);
  const particlesRef = useRef<BurstParticle[]>([]);
  const bannerRef = useRef<FloatingBanner | null>(null);
  const pendingSummaryTimeoutRef = useRef<number | null>(null);

  // Mirror mutable UI inputs into refs for the 60fps loop
  const worldRef = useRef(world);
  const targetsRef = useRef(targets);
  const arrowIndexRef = useRef(arrowIndex);
  const angleRef = useRef(angleDeg);
  const velocityRef = useRef(velocity);
  const streakRef = useRef(streak);
  const soundEnabledRef = useRef(soundEnabled);

  useEffect(() => {
    worldRef.current = world;
  }, [world]);
  useEffect(() => {
    targetsRef.current = targets;
  }, [targets]);
  useEffect(() => {
    arrowIndexRef.current = arrowIndex;
  }, [arrowIndex]);
  useEffect(() => {
    angleRef.current = angleDeg;
  }, [angleDeg]);
  useEffect(() => {
    velocityRef.current = velocity;
  }, [velocity]);
  useEffect(() => {
    streakRef.current = streak;
  }, [streak]);
  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => {
    return () => {
      if (pendingSummaryTimeoutRef.current !== null) {
        window.clearTimeout(pendingSummaryTimeoutRef.current);
      }
    };
  }, []);

  const currentTarget: TargetSpec = targets[Math.min(arrowIndex, targets.length - 1)] ?? targets[0];
  const lastShot = shots.length > 0 ? shots[shots.length - 1] : null;
  const { vx0, vy0 } = useMemo(
    () => computeVelocityComponents(velocity, angleDeg),
    [velocity, angleDeg]
  );

  const startRound = useCallback(
    (targetWorldId: GravityWorldId) => {
      if (pendingSummaryTimeoutRef.current !== null) {
        window.clearTimeout(pendingSummaryTimeoutRef.current);
        pendingSummaryTimeoutRef.current = null;
      }
      const nextWorld = getWorldById(targetWorldId);
      const nextTargets = generateRoundTargets(nextWorld);
      setSelectedWorldId(targetWorldId);
      setTargets(nextTargets);
      setArrowIndex(0);
      setAngleDeg(nextWorld.defaultAngle);
      setVelocity(nextWorld.defaultVelocity);
      setScore(0);
      setStreak(0);
      setBestStreak(0);
      setShots([]);
      setIsReleasing(false);
      setXpClaimed(false);
      setClaimFeedback(null);
      activeArrowRef.current = null;
      ghostTrailRef.current = [];
      particlesRef.current = [];
      bannerRef.current = null;
      simElapsedRef.current = 0;
      setScreen('PLAYING');
    },
    []
  );

  const handleReleaseArrow = useCallback(() => {
    if (screen !== 'PLAYING' || activeArrowRef.current || arrowIndex >= ARROWS_PER_ROUND) {
      return;
    }
    const spec = targetsRef.current[arrowIndexRef.current];
    if (!spec) return;

    setIsReleasing(true);
    playArcherySound('release', soundEnabledRef.current);

    activeArrowRef.current = {
      phase: 'drawing',
      drawElapsed: 0,
      flightT: 0,
      v0: velocityRef.current,
      angleDeg: angleRef.current,
      wind: spec.wind,
      x: worldRef.current.archerX,
      y: worldRef.current.archerY,
      headingRad: (angleRef.current * Math.PI) / 180,
      maxHeightM: worldRef.current.archerY,
      trail: [{ x: worldRef.current.archerX, y: worldRef.current.archerY }],
    };
  }, [arrowIndex, screen]);

  const spawnBurst = useCallback((x: number, y: number, color: string, count: number) => {
    const burst: BurstParticle[] = [];
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = 4 + Math.random() * 14;
      burst.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0,
        maxLife: 0.55 + Math.random() * 0.25,
        color,
        size: 2 + Math.random() * 2.8,
      });
    }
    particlesRef.current = [...particlesRef.current, ...burst];
  }, []);

  // Main 60fps HTML5 Canvas loop
  useEffect(() => {
    if (screen !== 'PLAYING') return;
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    let width = container.clientWidth || 380;
    let height = container.clientHeight || 255;

    const syncCanvasSize = () => {
      if (!canvas || !container) return;
      width = Math.max(280, container.clientWidth);
      height = Math.max(210, container.clientHeight);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
    };

    syncCanvasSize();
    const resizeObserver = new ResizeObserver(syncCanvasSize);
    resizeObserver.observe(container);

    let rafId = 0;
    let lastTimestamp = performance.now();

    const finishShot = (
      arrow: ActiveArrowState,
      finalX: number,
      finalY: number,
      ring: 'bullseye' | 'inner' | 'outer' | 'miss',
      basePoints: number,
      targetPos: { x: number; y: number }
    ) => {
      const w = worldRef.current;
      const curIdx = arrowIndexRef.current;
      const hit = ring !== 'miss';
      const nextStreak = hit ? streakRef.current + 1 : 0;
      const multiplier = hit ? getStreakMultiplier(nextStreak) : 1;
      const pointsAwarded = Math.round(basePoints * multiplier);
      const rangeM = Math.max(0, finalX - w.archerX);
      const landedShort = !hit && finalX < targetPos.x;
      const overshot = !hit && finalX > targetPos.x;

      const takeaway = buildEducationalTakeaway({
        world: w,
        angleDeg: arrow.angleDeg,
        wind: arrow.wind,
        ring,
        landedShort,
        overshot,
        flightTimeS: arrow.flightT,
      });

      const telemetry: ShotTelemetry = {
        arrowIndex: curIdx,
        angleDeg: arrow.angleDeg,
        velocity: arrow.v0,
        wind: arrow.wind,
        gravity: w.gravity,
        maxHeightM: arrow.maxHeightM,
        rangeM,
        flightTimeS: arrow.flightT,
        ring,
        basePoints,
        multiplier,
        pointsAwarded,
        takeaway,
      };

      ghostTrailRef.current = [...arrow.trail, { x: finalX, y: finalY }];
      activeArrowRef.current = null;

      if (ring === 'bullseye') {
        playArcherySound('bullseye', soundEnabledRef.current);
        spawnBurst(finalX, finalY, '#D3D405', 18);
        spawnBurst(finalX, finalY, '#FF7300', 10);
        bannerRef.current = {
          text: `+${pointsAwarded} BULLSEYE!`,
          subtext: multiplier > 1 ? `${multiplier}× Streak Combo` : 'Center 100 pts',
          x: targetPos.x,
          y: targetPos.y + w.targetRadiusM * 1.4,
          color: '#D3D405',
          life: 0,
          maxLife: 1.4,
        };
      } else if (ring === 'inner' || ring === 'outer') {
        playArcherySound('hit', soundEnabledRef.current);
        spawnBurst(finalX, finalY, '#FF7300', 12);
        bannerRef.current = {
          text: `+${pointsAwarded} ${ring === 'inner' ? 'INNER RING' : 'OUTER RING'}`,
          subtext: multiplier > 1 ? `${multiplier}× Streak Combo` : `${basePoints} pts`,
          x: targetPos.x,
          y: targetPos.y + w.targetRadiusM * 1.35,
          color: '#FF7300',
          life: 0,
          maxLife: 1.3,
        };
      } else {
        playArcherySound('miss', soundEnabledRef.current);
        spawnBurst(Math.min(w.worldWidthM - 4, Math.max(4, finalX)), Math.max(0.5, finalY), '#1C1917', 7);
        bannerRef.current = {
          text: landedShort ? 'SHORT' : overshot ? 'OVERSHOT' : 'MISS',
          subtext: `R = ${rangeM.toFixed(1)} m`,
          x: Math.min(w.worldWidthM * 0.85, Math.max(w.worldWidthM * 0.2, finalX)),
          y: Math.min(w.worldHeightM * 0.72, Math.max(w.worldHeightM * 0.18, finalY + w.worldHeightM * 0.12)),
          color: '#1C1917',
          life: 0,
          maxLife: 1.15,
        };
      }

      setShots((prev) => [...prev, telemetry]);
      setScore((prev) => prev + pointsAwarded);
      setStreak(nextStreak);
      setBestStreak((prev) => Math.max(prev, nextStreak));
      setIsReleasing(false);

      const nextArrowIndex = curIdx + 1;
      if (nextArrowIndex >= ARROWS_PER_ROUND) {
        setArrowIndex(nextArrowIndex);
        pendingSummaryTimeoutRef.current = window.setTimeout(() => {
          setScreen('SUMMARY');
        }, 900);
      } else {
        setArrowIndex(nextArrowIndex);
      }
    };

    const tick = (now: number) => {
      const dtReal = Math.min(0.05, Math.max(0.001, (now - lastTimestamp) / 1000));
      lastTimestamp = now;
      simElapsedRef.current += dtReal;

      const w = worldRef.current;
      const spec =
        targetsRef.current[Math.min(arrowIndexRef.current, targetsRef.current.length - 1)] ??
        targetsRef.current[0];
      const targetPos = getTargetPosition(spec, simElapsedRef.current);

      // Update active arrow physics
      const arrow = activeArrowRef.current;
      if (arrow) {
        if (arrow.phase === 'drawing') {
          arrow.drawElapsed += dtReal;
          if (arrow.drawElapsed >= 0.16) {
            arrow.phase = 'flying';
          }
        } else {
          const prevX = arrow.x;
          const prevY = arrow.y;
          const dtPhys = dtReal * w.timeScale;
          arrow.flightT += dtPhys;

          const sample = sampleProjectile(
            arrow.flightT,
            arrow.v0,
            arrow.angleDeg,
            w.gravity,
            arrow.wind,
            w.archerX,
            w.archerY
          );
          arrow.x = sample.x;
          arrow.y = sample.y;
          arrow.headingRad = sample.headingRad;
          if (sample.y > arrow.maxHeightM) {
            arrow.maxHeightM = sample.y;
          }
          arrow.trail.push({ x: sample.x, y: sample.y });

          // Swept segment-circle hit detection against target
          const hitTest = closestPointOnSegment(
            prevX,
            prevY,
            sample.x,
            sample.y,
            targetPos.x,
            targetPos.y
          );
          const evaluated = evaluateRingHit(hitTest.dist, spec.radiusM);

          if (evaluated.ring !== 'miss') {
            finishShot(
              arrow,
              hitTest.cx,
              hitTest.cy,
              evaluated.ring,
              evaluated.basePoints,
              targetPos
            );
          } else if (
            sample.y <= 0 ||
            sample.x > w.worldWidthM + 10 ||
            sample.x < -10 ||
            arrow.flightT > 45
          ) {
            // Interpolate exact ground crossing if y <= 0
            let landX = sample.x;
            let landY = Math.max(0, sample.y);
            if (sample.y <= 0 && prevY > 0) {
              const frac = prevY / (prevY - sample.y);
              landX = prevX + (sample.x - prevX) * frac;
              landY = 0;
            }
            finishShot(arrow, landX, landY, 'miss', 0, targetPos);
          }
        }
      }

      // Update particles & floating banner
      particlesRef.current = particlesRef.current
        .map((p) => ({
          ...p,
          x: p.x + p.vx * dtReal * (w.worldWidthM / 120),
          y: p.y + p.vy * dtReal * (w.worldWidthM / 120),
          vy: p.vy - 24 * dtReal,
          life: p.life + dtReal,
        }))
        .filter((p) => p.life < p.maxLife);

      if (bannerRef.current) {
        bannerRef.current.life += dtReal;
        if (bannerRef.current.life >= bannerRef.current.maxLife) {
          bannerRef.current = null;
        }
      }

      // --- DRAW FRAME ---
      const ctx = canvas.getContext('2d');
      if (ctx) {
        const dpr = canvas.width / width;
        ctx.save();
        ctx.scale(dpr, dpr);

        const groundHeightPx = 30;
        const usableH = height - groundHeightPx;
        const scaleX = width / w.worldWidthM;
        const scaleY = usableH / w.worldHeightM;
        const toPxX = (mx: number) => mx * scaleX;
        const toPxY = (my: number) => usableH - my * scaleY;

        // 1. Sky backdrop
        const skyGrad = ctx.createLinearGradient(0, 0, 0, usableH);
        skyGrad.addColorStop(0, w.theme.skyTop);
        skyGrad.addColorStop(1, w.theme.skyBottom);
        ctx.fillStyle = skyGrad;
        ctx.fillRect(0, 0, width, height);

        // World-specific subtle atmosphere accents
        if (w.id === 'lunar') {
          // Crisp dark horizon band at top for space feel
          const spaceGrad = ctx.createLinearGradient(0, 0, 0, 48);
          spaceGrad.addColorStop(0, 'rgba(28, 25, 23, 0.22)');
          spaceGrad.addColorStop(1, 'rgba(28, 25, 23, 0)');
          ctx.fillStyle = spaceGrad;
          ctx.fillRect(0, 0, width, 48);
          // Subtle stars
          ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
          const stars = [
            [0.14, 14],
            [0.31, 22],
            [0.48, 12],
            [0.64, 26],
            [0.79, 16],
            [0.91, 24],
          ];
          for (const [sx, sy] of stars) {
            ctx.beginPath();
            ctx.arc(width * sx, sy, 1.4, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (w.id === 'mars') {
          // Warm pale sun disc
          ctx.fillStyle = 'rgba(255, 115, 0, 0.14)';
          ctx.beginPath();
          ctx.arc(width * 0.82, 34, 22, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(255, 115, 0, 0.28)';
          ctx.beginPath();
          ctx.arc(width * 0.82, 34, 11, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Pungambadi morning sun glow
          ctx.fillStyle = 'rgba(211, 212, 5, 0.16)';
          ctx.beginPath();
          ctx.arc(width * 0.84, 34, 26, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(255, 115, 0, 0.18)';
          ctx.beginPath();
          ctx.arc(width * 0.84, 34, 13, 0, Math.PI * 2);
          ctx.fill();
        }

        // 2. Scientific coordinate grid
        ctx.strokeStyle = w.theme.gridLine;
        ctx.lineWidth = 1;
        const stepX = w.id === 'earth' ? 20 : w.id === 'mars' ? 50 : 100;
        const stepY = w.id === 'earth' ? 10 : w.id === 'mars' ? 25 : 50;
        for (let gx = stepX; gx < w.worldWidthM; gx += stepX) {
          const px = toPxX(gx);
          ctx.beginPath();
          ctx.moveTo(px, 0);
          ctx.lineTo(px, usableH);
          ctx.stroke();
        }
        for (let gy = stepY; gy < w.worldHeightM; gy += stepY) {
          const py = toPxY(gy);
          ctx.beginPath();
          ctx.moveTo(0, py);
          ctx.lineTo(width, py);
          ctx.stroke();
        }

        // 3. Landscape silhouettes (Pungambadi hills, Mars mesas, Lunar craters)
        if (w.id === 'earth') {
          ctx.fillStyle = w.theme.hillFar;
          ctx.beginPath();
          ctx.moveTo(0, usableH);
          ctx.quadraticCurveTo(width * 0.24, usableH - 42, width * 0.52, usableH - 18);
          ctx.quadraticCurveTo(width * 0.78, usableH - 46, width, usableH - 20);
          ctx.lineTo(width, usableH);
          ctx.closePath();
          ctx.fill();

          // Subtle banyan tree crown silhouette near far left/mid
          ctx.fillStyle = w.theme.hillNear;
          ctx.beginPath();
          ctx.arc(width * 0.28, usableH - 12, 16, Math.PI, 0);
          ctx.arc(width * 0.31, usableH - 15, 13, Math.PI, 0);
          ctx.fill();
        } else if (w.id === 'mars') {
          ctx.fillStyle = w.theme.hillFar;
          ctx.beginPath();
          ctx.moveTo(0, usableH);
          ctx.lineTo(width * 0.18, usableH - 26);
          ctx.lineTo(width * 0.34, usableH - 26);
          ctx.lineTo(width * 0.42, usableH - 10);
          ctx.lineTo(width * 0.58, usableH - 48);
          ctx.lineTo(width * 0.82, usableH - 48);
          ctx.lineTo(width * 0.9, usableH - 18);
          ctx.lineTo(width, usableH - 18);
          ctx.lineTo(width, usableH);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.fillStyle = w.theme.hillFar;
          ctx.beginPath();
          ctx.moveTo(0, usableH);
          ctx.quadraticCurveTo(width * 0.22, usableH - 28, width * 0.44, usableH - 8);
          ctx.quadraticCurveTo(width * 0.68, usableH - 36, width, usableH - 12);
          ctx.lineTo(width, usableH);
          ctx.closePath();
          ctx.fill();
        }

        // 4. Ground strip & meter scale ticks
        const groundGrad = ctx.createLinearGradient(0, usableH, 0, height);
        groundGrad.addColorStop(0, w.theme.groundTop);
        groundGrad.addColorStop(1, w.theme.groundBottom);
        ctx.fillStyle = groundGrad;
        ctx.fillRect(0, usableH, width, groundHeightPx);

        ctx.strokeStyle = w.theme.horizonLine;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(0, usableH);
        ctx.lineTo(width, usableH);
        ctx.stroke();

        ctx.fillStyle = 'rgba(28, 25, 23, 0.62)';
        ctx.font = '600 9.5px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.textAlign = 'center';
        for (let gx = 0; gx <= w.worldWidthM; gx += stepX) {
          const px = toPxX(gx);
          if (px > 14 && px < width - 14) {
            ctx.beginPath();
            ctx.moveTo(px, usableH);
            ctx.lineTo(px, usableH + 5);
            ctx.stroke();
            ctx.fillText(`${gx}m`, px, usableH + 17);
          }
        }

        // 5. Previous shot ghost trail
        if (ghostTrailRef.current.length > 1) {
          ctx.save();
          ctx.strokeStyle = 'rgba(28, 25, 23, 0.22)';
          ctx.lineWidth = 1.5;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ghostTrailRef.current.forEach((pt, idx) => {
            const px = toPxX(pt.x);
            const py = toPxY(pt.y);
            if (idx === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          });
          ctx.stroke();
          ctx.restore();
        }

        // 6. Live dotted trajectory preview & vx / vy vector decomposition (when ready to shoot)
        const archerPxX = toPxX(w.archerX);
        const archerPxY = toPxY(w.archerY);
        const currentAngle = angleRef.current;
        const currentVel = velocityRef.current;
        const { vx0: curVx, vy0: curVy } = computeVelocityComponents(currentVel, currentAngle);

        if (!activeArrowRef.current && arrowIndexRef.current < ARROWS_PER_ROUND) {
          // Dotted initial parabolic preview (short scientific hint arc)
          const previewDuration = w.id === 'earth' ? 0.95 : w.id === 'mars' ? 1.85 : 3.2;
          ctx.save();
          for (let i = 1; i <= 11; i++) {
            const ptT = (previewDuration * i) / 11;
            const pt = sampleProjectile(
              ptT,
              currentVel,
              currentAngle,
              w.gravity,
              spec.wind,
              w.archerX,
              w.archerY
            );
            if (pt.y < 0) break;
            const px = toPxX(pt.x);
            const py = toPxY(pt.y);
            ctx.fillStyle = `rgba(255, 115, 0, ${0.78 - i * 0.055})`;
            ctx.beginPath();
            ctx.arc(px, py, 2.3 - i * 0.08, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();

          // Vector decomposition arrows (vx horizontal, vy vertical)
          const vecScale = 1.38;
          const vxPx = curVx * vecScale;
          const vyPx = curVy * vecScale;

          ctx.save();
          // vx horizontal dashed arrow
          ctx.strokeStyle = 'rgba(28, 25, 23, 0.72)';
          ctx.lineWidth = 1.6;
          ctx.setLineDash([3, 3]);
          ctx.beginPath();
          ctx.moveTo(archerPxX, archerPxY);
          ctx.lineTo(archerPxX + vxPx, archerPxY);
          ctx.stroke();
          // vx arrowhead
          ctx.setLineDash([]);
          ctx.fillStyle = '#1C1917';
          ctx.beginPath();
          ctx.moveTo(archerPxX + vxPx + 4, archerPxY);
          ctx.lineTo(archerPxX + vxPx - 3, archerPxY - 3);
          ctx.lineTo(archerPxX + vxPx - 3, archerPxY + 3);
          ctx.closePath();
          ctx.fill();

          // vy vertical dashed arrow
          ctx.strokeStyle = '#FF7300';
          ctx.lineWidth = 1.6;
          ctx.setLineDash([3, 3]);
          ctx.beginPath();
          ctx.moveTo(archerPxX, archerPxY);
          ctx.lineTo(archerPxX, archerPxY - vyPx);
          ctx.stroke();
          // vy arrowhead
          ctx.setLineDash([]);
          ctx.fillStyle = '#FF7300';
          ctx.beginPath();
          ctx.moveTo(archerPxX, archerPxY - vyPx - 4);
          ctx.lineTo(archerPxX - 3, archerPxY - vyPx + 3);
          ctx.lineTo(archerPxX + 3, archerPxY - vyPx + 3);
          ctx.closePath();
          ctx.fill();

          // Vector labels
          ctx.font = '700 9.5px ui-monospace, SFMono-Regular, Menlo, monospace';
          ctx.textAlign = 'left';
          ctx.fillStyle = '#1C1917';
          ctx.fillText(`vx ${curVx.toFixed(0)}`, archerPxX + vxPx + 6, archerPxY + 3);
          ctx.fillStyle = '#C85600';
          ctx.fillText(`vy ${curVy.toFixed(0)}`, archerPxX + 5, archerPxY - vyPx - 4);
          ctx.restore();
        }

        // 7. Archer Silhouette & Animated Recurve Bow (#1C1917)
        const drawProgress =
          activeArrowRef.current?.phase === 'drawing'
            ? Math.min(1, activeArrowRef.current.drawElapsed / 0.16)
            : activeArrowRef.current?.phase === 'flying'
            ? 0
            : ((currentVel - 15) / 30) * 0.62;

        ctx.save();
        // Archer stance anchored on ground
        ctx.fillStyle = '#1C1917';
        ctx.strokeStyle = '#1C1917';
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        const footY = usableH;
        const bodyX = archerPxX - 4;
        // Legs
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(bodyX - 6, footY);
        ctx.lineTo(bodyX - 1, footY - 12);
        ctx.lineTo(bodyX + 5, footY);
        ctx.stroke();
        // Torso
        ctx.lineWidth = 4.2;
        ctx.beginPath();
        ctx.moveTo(bodyX - 1, footY - 12);
        ctx.lineTo(bodyX, footY - 24);
        ctx.stroke();
        // Head
        ctx.beginPath();
        ctx.arc(bodyX + 1, footY - 29, 4.2, 0, Math.PI * 2);
        ctx.fill();

        // Bow & drawing arm rotated around shoulder/hand
        ctx.translate(archerPxX, archerPxY);
        ctx.rotate((-currentAngle * Math.PI) / 180);

        // Bow limbs
        const flex = drawProgress * 3.2;
        ctx.strokeStyle = '#1C1917';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(6 - flex, -14);
        ctx.quadraticCurveTo(15, 0, 6 - flex, 14);
        ctx.stroke();

        // Bowstring pulling back
        const stringPull = -2 - drawProgress * 10;
        ctx.strokeStyle = 'rgba(28, 25, 23, 0.55)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(6 - flex, -14);
        ctx.lineTo(stringPull, 0);
        ctx.lineTo(6 - flex, 14);
        ctx.stroke();

        // Nocked arrow waiting on bowstring
        if (!activeArrowRef.current || activeArrowRef.current.phase === 'drawing') {
          ctx.strokeStyle = '#FF7300';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(stringPull, 0);
          ctx.lineTo(stringPull + 22, 0);
          ctx.stroke();
          ctx.fillStyle = '#1C1917';
          ctx.beginPath();
          ctx.moveTo(stringPull + 25, 0);
          ctx.lineTo(stringPull + 19, -2.8);
          ctx.lineTo(stringPull + 19, 2.8);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();

        // 8. Target Stand & Concentric Archery Bullseye
        const tgtPxX = toPxX(targetPos.x);
        const tgtPxY = toPxY(targetPos.y);
        const tgtRadiusPx = Math.max(15, Math.min(24, spec.radiusM * ((scaleX + scaleY) * 0.5)));

        // Support pedestal / stand (or floating lunar beacon ring)
        if (w.id === 'lunar') {
          ctx.save();
          ctx.strokeStyle = 'rgba(211, 212, 5, 0.55)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(tgtPxX, tgtPxY + tgtRadiusPx + 6, tgtRadiusPx * 0.75, 3.2, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        } else if (spec.moveAxis === 'none') {
          ctx.save();
          ctx.strokeStyle = 'rgba(28, 25, 23, 0.45)';
          ctx.lineWidth = w.id === 'mars' ? 7 : 3;
          ctx.beginPath();
          ctx.moveTo(tgtPxX, tgtPxY + tgtRadiusPx - 2);
          ctx.lineTo(tgtPxX, usableH);
          ctx.stroke();
          ctx.restore();
        } else {
          // Moving track rail cue
          ctx.save();
          ctx.strokeStyle = 'rgba(28, 25, 23, 0.16)';
          ctx.lineWidth = 2;
          ctx.setLineDash([3, 3]);
          ctx.beginPath();
          if (spec.moveAxis === 'vertical') {
            ctx.moveTo(tgtPxX, toPxY(spec.baseY + spec.moveAmpM));
            ctx.lineTo(tgtPxX, toPxY(spec.baseY - spec.moveAmpM));
          } else {
            ctx.moveTo(toPxX(spec.baseX - spec.moveAmpM), tgtPxY);
            ctx.lineTo(toPxX(spec.baseX + spec.moveAmpM), tgtPxY);
          }
          ctx.stroke();
          ctx.restore();
        }

        // Subtle chartreuse combo aura around target when streak >= 2
        if (streakRef.current >= 2) {
          const pulse = 1 + Math.sin(simElapsedRef.current * 6) * 0.12;
          ctx.save();
          ctx.fillStyle = 'rgba(211, 212, 5, 0.28)';
          ctx.beginPath();
          ctx.arc(tgtPxX, tgtPxY, tgtRadiusPx * 1.32 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // Concentric rings: Outer #1C1917 -> White -> Inner #FF7300 -> Bullseye #D3D405
        ctx.save();
        ctx.shadowColor = 'rgba(28, 25, 23, 0.18)';
        ctx.shadowBlur = 8;
        ctx.fillStyle = '#1C1917';
        ctx.beginPath();
        ctx.arc(tgtPxX, tgtPxY, tgtRadiusPx, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(tgtPxX, tgtPxY, tgtRadiusPx * 0.78, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#FF7300';
        ctx.beginPath();
        ctx.arc(tgtPxX, tgtPxY, tgtRadiusPx * 0.64, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#D3D405';
        ctx.beginPath();
        ctx.arc(tgtPxX, tgtPxY, tgtRadiusPx * 0.34, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#1C1917';
        ctx.beginPath();
        ctx.arc(tgtPxX, tgtPxY, 2.2, 0, Math.PI * 2);
        ctx.fill();

        // Target distance tag below/above target
        ctx.fillStyle = 'rgba(28, 25, 23, 0.65)';
        ctx.font = '700 9.5px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`${Math.round(targetPos.x - w.archerX)}m`, tgtPxX, tgtPxY - tgtRadiusPx - 6);

        // 9. Flying Arrow & Glowing #FF7300 Trail
        if (activeArrowRef.current && activeArrowRef.current.phase === 'flying') {
          const cur = activeArrowRef.current;
          if (cur.trail.length > 1) {
            ctx.save();
            ctx.strokeStyle = '#FF7300';
            ctx.lineWidth = 3;
            ctx.lineCap = 'round';
            ctx.shadowColor = 'rgba(255, 115, 0, 0.55)';
            ctx.shadowBlur = 8;
            ctx.beginPath();
            cur.trail.forEach((pt, idx) => {
              const px = toPxX(pt.x);
              const py = toPxY(pt.y);
              if (idx === 0) ctx.moveTo(px, py);
              else ctx.lineTo(px, py);
            });
            ctx.stroke();
            ctx.restore();
          }

          // Arrow shaft oriented along instantaneous velocity tangent
          const px = toPxX(cur.x);
          const py = toPxY(cur.y);
          const canvasAngle = Math.atan2(
            -Math.sin(cur.headingRad) * scaleY,
            Math.cos(cur.headingRad) * scaleX
          );
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(canvasAngle);
          // Shaft
          ctx.strokeStyle = '#1C1917';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(-14, 0);
          ctx.lineTo(7, 0);
          ctx.stroke();
          // Fletching
          ctx.strokeStyle = '#D3D405';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(-14, 0);
          ctx.lineTo(-18, -3.5);
          ctx.moveTo(-14, 0);
          ctx.lineTo(-18, 3.5);
          ctx.stroke();
          // Tip
          ctx.fillStyle = '#FF7300';
          ctx.beginPath();
          ctx.moveTo(11, 0);
          ctx.lineTo(5, -3.2);
          ctx.lineTo(5, 3.2);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }

        // 10. Impact burst particles
        for (const p of particlesRef.current) {
          const alpha = Math.max(0, 1 - p.life / p.maxLife);
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(toPxX(p.x), toPxY(p.y), p.size, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // 11. Floating hit/miss callout banner
        if (bannerRef.current) {
          const b = bannerRef.current;
          const progress = b.life / b.maxLife;
          const alpha = progress < 0.7 ? 1 : Math.max(0, (1 - progress) / 0.3);
          const bx = Math.max(66, Math.min(width - 66, toPxX(b.x)));
          const by = Math.max(28, toPxY(b.y) - progress * 18);

          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.fillStyle = '#1C1917';
          const pillW = 128;
          const pillH = 34;
          ctx.beginPath();
          ctx.roundRect(bx - pillW / 2, by - pillH / 2, pillW, pillH, 12);
          ctx.fill();

          ctx.fillStyle = b.color === '#1C1917' ? '#FFFFFF' : b.color;
          ctx.font = '800 11px Plus Jakarta Sans, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(b.text, bx, by - 2);
          ctx.fillStyle = 'rgba(255,255,255,0.75)';
          ctx.font = '600 9.5px ui-monospace, SFMono-Regular, Menlo, monospace';
          ctx.fillText(b.subtext, bx, by + 11);
          ctx.restore();
        }

        ctx.restore();
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
    };
  }, [screen, spawnBurst]);

  const hitsCount = useMemo(
    () => shots.filter((s) => s.ring !== 'miss').length,
    [shots]
  );
  const accuracyPercent = useMemo(
    () =>
      shots.length > 0 ? Math.round((hitsCount / ARROWS_PER_ROUND) * 100) : 0,
    [hitsCount, shots.length]
  );

  const handleClaimXp = () => {
    if (xpClaimed) return;
    const outcome = claimArcherySession(admissionNo, {
      worldId: selectedWorldId,
      score,
      accuracyPercent,
      hits: hitsCount,
      totalArrows: ARROWS_PER_ROUND,
      bestStreak,
    });
    setXpClaimed(true);
    setClaimFeedback({
      bodyGain: outcome.bodyGain,
      mindGain: outcome.mindGain,
      badgeUnlocked: outcome.badgeUnlocked,
    });
  };

  const completedWorlds = student?.archeryStats?.completedWorlds ?? [];
  const personalHighScore = student?.archeryStats?.highScore ?? 0;
  const hasPhysicsBadge = Boolean(
    student?.badges.some((b) => b.title === 'Physics Archer')
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 18 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      role="dialog"
      aria-modal="true"
      aria-label="Ishethra Projectile Archery Physics Arena"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 md:absolute lg:fixed z-50 bg-[#F4ECDC] lg:bg-[#1C1917]/65 lg:backdrop-blur-sm flex items-stretch lg:items-center justify-center lg:p-6"
    >
      <div className="w-full h-full lg:max-w-4xl lg:h-[min(820px,92vh)] bg-[#F4ECDC] lg:rounded-[28px] lg:border lg:border-black/15 lg:shadow-[0_28px_72px_-12px_rgba(0,0,0,0.5)] flex flex-col overflow-hidden">
      {/* Top Arena Bar with Back to App */}
      <header className="h-[54px] shrink-0 px-3.5 lg:px-5 bg-[#F4ECDC]/90 backdrop-blur-md border-b border-black/[0.06] flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onClose}
          className="min-h-[38px] px-3 rounded-full bg-white/90 hover:bg-white border border-black/[0.08] text-xs font-bold text-[#1C1917] inline-flex items-center gap-1.5 shadow-xs active:scale-[0.96] transition-all whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-3.5 h-3.5 text-[#FF7300]" />
          <span>Back to App</span>
        </button>

        <div className="flex items-center gap-1.5 min-w-0">
          {screen === 'PLAYING' && (
            <button
              type="button"
              onClick={() => setScreen('START')}
              className="min-h-[34px] px-2.5 rounded-full bg-[#1C1917]/8 hover:bg-[#1C1917]/14 text-[11px] font-bold text-[#1C1917] whitespace-nowrap shrink-0"
            >
              {world.shortName} · g={world.gravity}
            </button>
          )}
          <button
            type="button"
            onClick={() => setSoundEnabled((v) => !v)}
            aria-label={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
            className="min-h-[38px] min-w-[38px] rounded-full bg-white/85 border border-black/[0.07] text-[#1C1917] flex items-center justify-center active:scale-[0.95] transition-all shrink-0"
          >
            {soundEnabled ? (
              <Volume2 className="w-4 h-4 text-[#FF7300]" />
            ) : (
              <VolumeX className="w-4 h-4 text-[#6B655E]" />
            )}
          </button>
        </div>
      </header>

      {/* SCREEN 1: START SCREEN & INTER-HOUSE LEADERBOARD */}
      {screen === 'START' && (
        <div className="flex-1 overflow-y-auto no-scrollbar px-4 lg:px-6 pt-4 lg:pt-5 pb-6 space-y-4 lg:space-y-0 lg:grid lg:grid-cols-12 lg:gap-5 lg:items-start">
          <div className="space-y-4 lg:col-span-7">
          {/* Hero Header Card */}
          <section className="relative overflow-hidden bg-[#1C1917] text-white rounded-3xl p-5 shadow-[0_16px_38px_-12px_rgba(28,25,23,0.42)]">
            <div
              aria-hidden="true"
              className="absolute -top-10 -right-10 w-40 h-40 rounded-full bg-[#FF7300]/25 blur-2xl pointer-events-none"
            />
            <div
              aria-hidden="true"
              className="absolute -bottom-12 -left-10 w-36 h-36 rounded-full bg-[#D3D405]/18 blur-2xl pointer-events-none"
            />
            <div className="relative z-10 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-[#D3D405] tracking-wide">
                  ICSE Kinematics Lab · 5 Arrows / Round
                </span>
                {hasPhysicsBadge && (
                  <span className="px-2.5 py-0.5 rounded-full bg-[#D3D405] text-[#1C1917] text-[10px] font-extrabold inline-flex items-center gap-1">
                    <Award className="w-3 h-3" />
                    Physics Archer
                  </span>
                )}
              </div>

              <div>
                <h1 className="font-brand-serif text-[22px] font-bold tracking-wide leading-tight text-white">
                  Ishethra{' '}
                  <span className="font-brand-sans font-semibold text-[#FF7300]">
                    Projectile Archery
                  </span>
                </h1>
                <p className="text-xs text-white/70 mt-1 leading-relaxed">
                  Master angle (θ), launch velocity (v₀), wind, and gravity across 3 arenas to earn Body & Mind XP.
                </p>
              </div>

              <div className="pt-3 border-t border-white/10 grid grid-cols-3 gap-2 tabular-nums">
                <div>
                  <p className="text-[10.5px] text-white/60">Archer</p>
                  <p className="text-xs font-bold text-white truncate mt-0.5">
                    {student?.name}
                  </p>
                </div>
                <div>
                  <p className="text-[10.5px] text-white/60">House</p>
                  <p className="text-xs font-bold text-[#D3D405] mt-0.5">
                    {houseName} House
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[10.5px] text-white/60">High Score</p>
                  <p className="text-sm font-extrabold text-[#FF7300] mt-0.5">
                    {personalHighScore} pts
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* 3 Gravity Worlds Selector */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between px-1">
              <h2 className="text-sm font-bold text-[#1C1917]">
                Select Gravity World
              </h2>
              <span className="text-xs font-semibold text-[#6B655E] tabular-nums">
                {completedWorlds.length}/3 mastered
              </span>
            </div>

            <div className="space-y-2.5">
              {GRAVITY_WORLDS.map((w, idx) => {
                const isSelected = selectedWorldId === w.id;
                const isCleared = completedWorlds.includes(w.id);
                return (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => setSelectedWorldId(w.id)}
                    className={`w-full p-4 rounded-2xl border text-left transition-all active:scale-[0.985] ${
                      isSelected
                        ? 'bg-[#1C1917] text-white border-[#1C1917] shadow-[0_12px_28px_-12px_rgba(28,25,23,0.45)]'
                        : 'bg-white/90 text-[#1C1917] border-black/[0.06] hover:bg-white'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p
                          className={`text-[11px] font-bold tabular-nums ${
                            isSelected ? 'text-[#D3D405]' : 'text-[#C85600]'
                          }`}
                        >
                          World {idx + 1} · {w.shortName} · g = {w.gravity} m/s²
                        </p>
                        <p className="text-sm font-extrabold mt-0.5">{w.name}</p>
                        <p
                          className={`text-xs mt-1 leading-snug ${
                            isSelected ? 'text-white/75' : 'text-[#6B655E]'
                          }`}
                        >
                          {w.subtitle}
                        </p>
                      </div>
                      <div className="shrink-0 flex flex-col items-end gap-1.5">
                        {isCleared && (
                          <span className="px-2 py-0.5 rounded-full bg-[#D3D405] text-[#1C1917] text-[10px] font-extrabold inline-flex items-center gap-0.5">
                            <Check className="w-3 h-3 stroke-[2.6]" />
                            Cleared
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
          </div>

          <div className="space-y-4 lg:col-span-5 lg:sticky lg:top-0">
          {/* Primary Launch Button */}
          <button
            type="button"
            onClick={() => startRound(selectedWorldId)}
            className="w-full min-h-[52px] rounded-2xl bg-[#FF7300] hover:bg-[#E66700] text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 shadow-[0_12px_28px_-8px_rgba(255,115,0,0.55)] active:scale-[0.97] transition-all"
          >
            <Target className="w-4.5 h-4.5" />
            <span>Start 5-Arrow Round · {world.shortName}</span>
          </button>

          {/* Inter-House Leaderboard */}
          <section className="bg-white/90 backdrop-blur-md rounded-3xl border border-black/[0.05] shadow-[0_8px_24px_-10px_rgba(28,25,23,0.08)] p-4.5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Trophy className="w-4 h-4 text-[#FF7300]" />
                <h2 className="text-sm font-bold text-[#1C1917]">
                  Inter-House Leaderboard
                </h2>
              </div>
              <span className="text-[11px] font-semibold text-[#6B655E]">
                Live Campus Standings
              </span>
            </div>

            <div className="space-y-2.5">
              {leaderboard.map((entry) => {
                const maxScore = Math.max(1, leaderboard[0]?.score ?? 1);
                const pct = Math.max(14, Math.round((entry.score / maxScore) * 100));
                const isOwnHouse = entry.house === houseName;
                return (
                  <div key={entry.house} className="space-y-1">
                    <div className="flex items-center justify-between text-xs tabular-nums">
                      <div className="flex items-center gap-2">
                        <span
                          className={`w-5 h-5 rounded-full text-[10px] font-extrabold flex items-center justify-center ${
                            entry.rank === 1
                              ? 'bg-[#D3D405] text-[#1C1917]'
                              : 'bg-[#F4ECDC] text-[#1C1917]'
                          }`}
                        >
                          {entry.rank}
                        </span>
                        <span className="font-bold text-[#1C1917]">
                          {entry.house} House
                        </span>
                        {isOwnHouse && (
                          <span className="text-[10px] font-extrabold text-[#C85600]">
                            · Your House
                          </span>
                        )}
                      </div>
                      <span className="font-extrabold text-[#1C1917]">
                        {entry.score.toLocaleString()} pts
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-[#F4ECDC] overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          isOwnHouse ? 'bg-[#FF7300]' : 'bg-[#1C1917]/75'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
          </div>
        </div>
      )}

      {/* SCREEN 2: LIVE 60FPS PHYSICS CANVAS ARENA */}
      {screen === 'PLAYING' && (
        <div className="flex-1 flex flex-col overflow-y-auto no-scrollbar px-3.5 lg:px-5 pt-2.5 lg:pt-3.5 pb-4 gap-2.5 lg:gap-3.5">
          {/* Sleek #1C1917 Top HUD Strip */}
          <div className="bg-[#1C1917] text-white rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-2 shadow-sm shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <div className="flex items-center gap-1" aria-label={`Arrows remaining: ${Math.max(0, ARROWS_PER_ROUND - arrowIndex)}`}>
                {Array.from({ length: ARROWS_PER_ROUND }).map((_, idx) => {
                  const shot = shots[idx];
                  const isRemaining = idx >= arrowIndex;
                  const dotColor = shot
                    ? shot.ring === 'bullseye'
                      ? 'bg-[#D3D405]'
                      : shot.ring === 'miss'
                      ? 'bg-white/20'
                      : 'bg-[#FF7300]'
                    : isRemaining
                    ? 'bg-white'
                    : 'bg-white/25';
                  return (
                    <span
                      key={idx}
                      className={`w-2.5 h-2.5 rounded-full transition-colors ${dotColor}`}
                    />
                  );
                })}
              </div>
              <span className="text-[11px] font-bold text-white/75 tabular-nums whitespace-nowrap">
                {Math.min(arrowIndex + 1, ARROWS_PER_ROUND)}/{ARROWS_PER_ROUND}
              </span>
            </div>

            <div className="flex items-center gap-2 tabular-nums">
              <span className="text-sm font-extrabold text-white">
                {score} <span className="text-[10px] font-semibold text-white/60">pts</span>
              </span>
              {streak >= 2 && (
                <span className="px-2 py-0.5 rounded-full bg-[#D3D405] text-[#1C1917] text-[10px] font-extrabold inline-flex items-center gap-0.5 shadow-[0_0_12px_rgba(211,212,5,0.6)]">
                  <Flame className="w-3 h-3" />
                  {getStreakMultiplier(streak)}×
                </span>
              )}
            </div>

            <div className="flex items-center gap-1 text-[11px] font-mono tabular-nums text-white/85 whitespace-nowrap shrink-0">
              <Wind className="w-3.5 h-3.5 text-[#D3D405]" />
              <span>
                {currentTarget.wind === 0
                  ? '0.0 m/s'
                  : `${currentTarget.wind > 0 ? '+' : ''}${currentTarget.wind.toFixed(1)} m/s`}
              </span>
            </div>
          </div>

          {/* 60fps HTML5 Physics Canvas Stage */}
          <div
            ref={containerRef}
            className="relative w-full flex-1 min-h-[215px] max-h-[305px] lg:min-h-[330px] lg:max-h-[410px] rounded-3xl overflow-hidden border border-black/[0.08] shadow-[0_10px_28px_-12px_rgba(28,25,23,0.18)] bg-[#F4ECDC]"
          >
            <canvas
              ref={canvasRef}
              className="block w-full h-full"
              aria-label="2D Projectile Archery physics canvas"
            />
            {/* Compact Corner Gravity & Wind Direction Indicator */}
            <div className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-xl bg-[#1C1917]/82 backdrop-blur-xs text-white text-[10px] font-mono tabular-nums flex items-center gap-2 pointer-events-none">
              <span>g = {world.gravity} m/s²</span>
              <span className="text-white/40">|</span>
              <span className="text-[#D3D405]">
                {currentTarget.wind === 0
                  ? 'Vacuum'
                  : currentTarget.wind > 0
                  ? 'Tailwind →'
                  : '← Headwind'}
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-2.5 lg:grid lg:grid-cols-12 lg:gap-3.5 lg:items-stretch shrink-0">
          {/* Compact Non-Blocking ICSE Physics Readout Strip */}
          <section className="bg-white/92 backdrop-blur-md rounded-2xl border border-black/[0.06] px-3.5 py-2.5 lg:p-4 space-y-1.5 lg:space-y-3 shrink-0 lg:col-span-5 flex flex-col justify-between">
            {lastShot ? (
              <>
                <div className="grid grid-cols-3 gap-2 text-center font-mono tabular-nums">
                  <div className="rounded-xl bg-[#F4ECDC]/75 py-1.5 px-1">
                    <p className="text-[9.5px] font-sans font-semibold text-[#6B655E]">
                      Max Height (H)
                    </p>
                    <p className="text-xs font-extrabold text-[#1C1917]">
                      {lastShot.maxHeightM.toFixed(1)} m
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#F4ECDC]/75 py-1.5 px-1">
                    <p className="text-[9.5px] font-sans font-semibold text-[#6B655E]">
                      Range (R)
                    </p>
                    <p className="text-xs font-extrabold text-[#C85600]">
                      {lastShot.rangeM.toFixed(1)} m
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#F4ECDC]/75 py-1.5 px-1">
                    <p className="text-[9.5px] font-sans font-semibold text-[#6B655E]">
                      Flight Time (T)
                    </p>
                    <p className="text-xs font-extrabold text-[#1C1917]">
                      {lastShot.flightTimeS.toFixed(2)} s
                    </p>
                  </div>
                </div>
                <p className="text-[11px] font-medium text-[#1C1917] leading-snug">
                  <span className="font-extrabold text-[#C85600]">ICSE Insight: </span>
                  {lastShot.takeaway}
                </p>
              </>
            ) : (
              <>
                <div className="grid grid-cols-3 gap-2 text-center font-mono tabular-nums">
                  <div className="rounded-xl bg-[#F4ECDC]/75 py-1.5 px-1">
                    <p className="text-[9.5px] font-sans font-semibold text-[#6B655E]">
                      vx = v₀cosθ
                    </p>
                    <p className="text-xs font-extrabold text-[#1C1917]">
                      {vx0.toFixed(1)} m/s
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#F4ECDC]/75 py-1.5 px-1">
                    <p className="text-[9.5px] font-sans font-semibold text-[#6B655E]">
                      vy = v₀sinθ
                    </p>
                    <p className="text-xs font-extrabold text-[#C85600]">
                      {vy0.toFixed(1)} m/s
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#F4ECDC]/75 py-1.5 px-1">
                    <p className="text-[9.5px] font-sans font-semibold text-[#6B655E]">
                      Gravity (g)
                    </p>
                    <p className="text-xs font-extrabold text-[#1C1917]">
                      {world.gravity} m/s²
                    </p>
                  </div>
                </div>
                <p className="text-[11px] font-medium text-[#6B655E] leading-snug">
                  {world.lessonHint}
                </p>
              </>
            )}
          </section>

          {/* Tactile Launch Controls Deck */}
          <section className="bg-white/95 backdrop-blur-md rounded-3xl border border-black/[0.06] shadow-[0_10px_28px_-12px_rgba(28,25,23,0.12)] p-4 space-y-3.5 shrink-0 lg:col-span-7">
            {/* Launch Angle (θ) Slider + Fine-Tune Buttons */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <label
                  htmlFor="archery-angle-slider"
                  className="font-bold text-[#1C1917] inline-flex items-center gap-1.5"
                >
                  <Compass className="w-3.5 h-3.5 text-[#FF7300]" />
                  <span>Launch Angle (θ)</span>
                </label>
                <span className="font-mono font-extrabold text-[#1C1917] tabular-nums">
                  {angleDeg}°
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={isReleasing || angleDeg <= 15}
                  onClick={() => setAngleDeg((a) => Math.max(15, a - 1))}
                  aria-label="Decrease angle by 1 degree"
                  className="min-h-[38px] min-w-[38px] rounded-xl bg-[#F4ECDC] hover:bg-[#EAE0CC] disabled:opacity-45 text-[#1C1917] font-extrabold text-xs flex items-center justify-center active:scale-[0.94] transition-all shrink-0"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <input
                  id="archery-angle-slider"
                  type="range"
                  min={15}
                  max={85}
                  step={1}
                  disabled={isReleasing}
                  value={angleDeg}
                  onChange={(e) => setAngleDeg(Number(e.target.value))}
                  className="flex-1 h-2 rounded-full accent-[#FF7300] cursor-pointer"
                />
                <button
                  type="button"
                  disabled={isReleasing || angleDeg >= 85}
                  onClick={() => setAngleDeg((a) => Math.min(85, a + 1))}
                  aria-label="Increase angle by 1 degree"
                  className="min-h-[38px] min-w-[38px] rounded-xl bg-[#F4ECDC] hover:bg-[#EAE0CC] disabled:opacity-45 text-[#1C1917] font-extrabold text-xs flex items-center justify-center active:scale-[0.94] transition-all shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Launch Velocity (v0) Slider */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <label
                  htmlFor="archery-velocity-slider"
                  className="font-bold text-[#1C1917]"
                >
                  Launch Velocity (v₀)
                </label>
                <span className="font-mono font-extrabold text-[#C85600] tabular-nums">
                  {velocity} m/s
                </span>
              </div>
              <input
                id="archery-velocity-slider"
                type="range"
                min={15}
                max={45}
                step={1}
                disabled={isReleasing}
                value={velocity}
                onChange={(e) => setVelocity(Number(e.target.value))}
                className="w-full h-2 rounded-full accent-[#FF7300] cursor-pointer"
              />
            </div>

            {/* Primary Release Arrow CTA */}
            <button
              type="button"
              disabled={isReleasing || arrowIndex >= ARROWS_PER_ROUND}
              onClick={handleReleaseArrow}
              className="w-full min-h-[48px] rounded-2xl bg-[#FF7300] hover:bg-[#E66700] disabled:bg-[#1C1917]/70 text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 shadow-[0_10px_26px_-6px_rgba(255,115,0,0.58)] active:scale-[0.97] transition-all"
            >
              <Target className="w-4.5 h-4.5" />
              <span>
                {arrowIndex >= ARROWS_PER_ROUND
                  ? 'Calculating Round Summary...'
                  : isReleasing
                  ? 'Arrow in Flight...'
                  : 'Release Arrow'}
              </span>
            </button>
          </section>
          </div>
        </div>
      )}

      {/* SCREEN 3: SUMMARY & LEARNING CARD */}
      {screen === 'SUMMARY' && (
        <div className="flex-1 overflow-y-auto no-scrollbar px-4 lg:px-6 pt-4 lg:pt-6 pb-6 space-y-4 lg:space-y-0 lg:grid lg:grid-cols-12 lg:gap-5 lg:items-start">
          <div className="space-y-4 lg:col-span-6">
          <section className="relative overflow-hidden bg-[#1C1917] text-white rounded-3xl p-5 shadow-[0_18px_40px_-14px_rgba(28,25,23,0.45)] space-y-4">
            <div
              aria-hidden="true"
              className="absolute -top-12 -right-12 w-40 h-40 rounded-full bg-[#D3D405]/20 blur-2xl pointer-events-none"
            />
            <div className="relative z-10 flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-[#D3D405]">
                  Round Complete · {world.name}
                </p>
                <h2 className="text-2xl font-extrabold tracking-tight mt-0.5 tabular-nums">
                  {score} Points
                </h2>
                <p className="text-xs text-white/70 mt-0.5">
                  {student?.name} · {houseName} House · g = {world.gravity} m/s²
                </p>
              </div>
              <div className="px-3 py-2 rounded-2xl bg-white/10 text-right tabular-nums">
                <p className="text-base font-extrabold text-[#D3D405] leading-none">
                  {accuracyPercent}%
                </p>
                <p className="text-[10px] text-white/65 mt-1">Accuracy</p>
              </div>
            </div>

            <div className="relative z-10 pt-3.5 border-t border-white/10 grid grid-cols-3 gap-2 text-center tabular-nums">
              <div className="rounded-2xl bg-white/[0.06] py-2.5 px-2">
                <p className="text-base font-extrabold text-white">
                  {hitsCount}/{ARROWS_PER_ROUND}
                </p>
                <p className="text-[10.5px] text-white/65">Targets Hit</p>
              </div>
              <div className="rounded-2xl bg-white/[0.06] py-2.5 px-2">
                <p className="text-base font-extrabold text-[#FF7300]">
                  {bestStreak}×
                </p>
                <p className="text-[10.5px] text-white/65">Best Streak</p>
              </div>
              <div className="rounded-2xl bg-white/[0.06] py-2.5 px-2">
                <p className="text-base font-extrabold text-[#D3D405]">
                  +{score}
                </p>
                <p className="text-[10.5px] text-white/65">{houseName} Pts</p>
              </div>
            </div>
          </section>

          {/* Physics Archer Badge Callout */}
          {score >= 250 ? (
            <section className="rounded-3xl bg-[#D3D405] text-[#1C1917] p-4 shadow-[0_12px_28px_-10px_rgba(211,212,5,0.65)] flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-[#1C1917] text-[#D3D405] flex items-center justify-center shrink-0">
                <Award className="w-5.5 h-5.5" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-extrabold uppercase tracking-wide">
                  250+ Milestone Unlocked
                </p>
                <p className="text-sm font-extrabold leading-snug">
                  “Physics Archer” Gurukul Badge Ready!
                </p>
                <p className="text-[11.5px] font-medium text-[#1C1917]/80 mt-0.5">
                  Claim Portfolio XP below to add this badge to your & your Parent’s Portfolio.
                </p>
              </div>
            </section>
          ) : (
            <section className="rounded-2xl bg-white/88 border border-black/[0.06] px-4 py-3 text-xs text-[#6B655E] flex items-center gap-2.5">
              <Sparkles className="w-4 h-4 text-[#FF7300] shrink-0" />
              <span>
                Score <strong className="text-[#1C1917]">250+ points</strong> in any world to unlock the glowing{' '}
                <strong className="text-[#1C1917]">Physics Archer</strong> badge!
              </span>
            </section>
          )}
          </div>

          <div className="space-y-4 lg:col-span-6">
          {/* Shot-by-Shot ICSE Learning Breakdown */}
          <section className="bg-white/92 backdrop-blur-md rounded-3xl border border-black/[0.05] shadow-[0_8px_24px_-10px_rgba(28,25,23,0.08)] p-4.5 space-y-3">
            <h3 className="text-sm font-bold text-[#1C1917]">
              Shot-by-Shot Kinematics Log
            </h3>
            <div className="divide-y divide-black/[0.05]">
              {shots.map((s) => (
                <div
                  key={s.arrowIndex}
                  className="py-2.5 flex items-center justify-between gap-2 text-xs tabular-nums"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-[#1C1917]">
                      Arrow #{s.arrowIndex + 1} · θ={s.angleDeg}° · v₀={s.velocity} m/s
                    </p>
                    <p className="text-[11px] font-mono text-[#6B655E] mt-0.5">
                      H={s.maxHeightM.toFixed(1)}m · R={s.rangeM.toFixed(1)}m · T={s.flightTimeS.toFixed(2)}s
                    </p>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full text-[10.5px] font-extrabold shrink-0 ${
                      s.ring === 'bullseye'
                        ? 'bg-[#D3D405] text-[#1C1917]'
                        : s.ring === 'miss'
                        ? 'bg-[#F4ECDC] text-[#6B655E]'
                        : 'bg-[#FF7300]/15 text-[#C85600]'
                    }`}
                  >
                    {s.ring === 'miss' ? 'Miss' : `+${s.pointsAwarded}`}
                  </span>
                </div>
              ))}
            </div>
          </section>

          {/* Claim Portfolio XP Button */}
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={handleClaimXp}
              disabled={xpClaimed}
              className={`w-full min-h-[52px] rounded-2xl text-sm font-extrabold inline-flex items-center justify-center gap-2 active:scale-[0.97] transition-all ${
                xpClaimed
                  ? 'bg-[#D3D405] text-[#1C1917] shadow-xs cursor-default'
                  : 'bg-[#FF7300] hover:bg-[#E66700] text-white shadow-[0_12px_28px_-8px_rgba(255,115,0,0.55)]'
              }`}
            >
              {xpClaimed ? (
                <>
                  <CheckCircle2 className="w-4.5 h-4.5" />
                  <span>
                    Portfolio XP Claimed
                    {claimFeedback
                      ? ` (+${claimFeedback.mindGain} Mind, +${claimFeedback.bodyGain} Body)`
                      : ''}
                  </span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4.5 h-4.5" />
                  <span>Claim Portfolio XP</span>
                </>
              )}
            </button>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => startRound(selectedWorldId)}
                className="min-h-[44px] rounded-2xl bg-[#1C1917] hover:bg-[#292524] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 active:scale-[0.97] transition-all"
              >
                <RotateCcw className="w-3.5 h-3.5 text-[#D3D405]" />
                <span>Play Again</span>
              </button>
              <button
                type="button"
                onClick={() => setScreen('START')}
                className="min-h-[44px] rounded-2xl bg-white/90 hover:bg-white border border-black/[0.08] text-[#1C1917] text-xs font-bold inline-flex items-center justify-center gap-1.5 active:scale-[0.97] transition-all"
              >
                <Trophy className="w-3.5 h-3.5 text-[#FF7300]" />
                <span>Worlds & Standings</span>
              </button>
            </div>
          </div>
          </div>
        </div>
      )}
      </div>
    </motion.div>
  );
}
