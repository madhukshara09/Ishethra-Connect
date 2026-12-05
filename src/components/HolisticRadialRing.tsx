import { motion } from 'motion/react';

interface HolisticRadialRingProps {
  label: string;
  subtitle: string;
  value: number;
  strokeColor: string;
  glowColor: string;
}

export function HolisticRadialRing({
  label,
  subtitle,
  value,
  strokeColor,
  glowColor,
}: HolisticRadialRingProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  const radius = 32;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (clamped / 100) * circumference;

  return (
    <div className="flex flex-col items-center text-center">
      <div className="relative w-[84px] h-[84px] flex items-center justify-center">
        <svg viewBox="0 0 84 84" className="w-full h-full -rotate-90 overflow-visible">
          <circle
            cx="42"
            cy="42"
            r={radius}
            fill="none"
            stroke="rgba(28,25,23,0.08)"
            strokeWidth="7"
          />
          <motion.circle
            cx="42"
            cy="42"
            r={radius}
            fill="none"
            stroke={strokeColor}
            strokeWidth="7"
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: dashOffset }}
            transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
            style={{ filter: `drop-shadow(0 0 6px ${glowColor})` }}
          />
        </svg>
        <span className="absolute text-sm font-extrabold text-[#1C1917] tabular-nums">
          {clamped}%
        </span>
      </div>
      <p className="text-xs font-bold text-[#1C1917] mt-2">{label}</p>
      <p className="text-[10.5px] text-[#6B655E] mt-0.5 leading-tight">{subtitle}</p>
    </div>
  );
}
