import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  UtensilsCrossed,
  ChevronDown,
  Sprout,
  Sun,
  Coffee,
  Moon,
  Clock,
  CheckCircle2,
  XCircle,
  Phone,
  DoorOpen,
  Bus,
  QrCode,
  X,
  Check,
  Sparkles,
  Award,
  AlertTriangle,
  Target,
  Trophy,
  ArrowUpRight,
  ScanLine,
} from 'lucide-react';
import { StudentAdmissionNo, StudentTab } from '../types';
import { useSchool } from '../context/SchoolContext';
import { CAMPUS_IMAGES, VAN_ROUTES } from '../data/initialState';
import { calculateExamSummary, getIcseGrade } from '../utils/grades';
import { getHouseRank, getStudentHouseName } from '../utils/archeryPhysics';
import { HolisticRadialRing } from '../components/HolisticRadialRing';
import { LiveVanMap } from '../components/LiveVanMap';
import { SafeImage } from '../components/SafeImage';
import { HandwrittenScannerDrawer } from '../components/HandwrittenScannerDrawer';

interface StudentViewProps {
  admissionNo: StudentAdmissionNo;
  activeTab: StudentTab;
  onLaunchArchery: () => void;
}

const MEAL_ICONS = {
  breakfast: Sun,
  lunch: UtensilsCrossed,
  snack: Coffee,
  dinner: Moon,
};

const HOSTELLER_SCHEDULE = [
  { time: '5:45 AM', title: 'Dawn Yoga & Pranayama', detail: 'Neem Pavilion · Suryanamaskar' },
  { time: '8:30 AM', title: 'ICSE Inquiry Classes', detail: 'Mathematics, Science & Languages' },
  { time: '4:30 PM', title: 'Athletics & Silambam', detail: 'South Meadow Grass Track' },
  { time: '7:45 PM', title: 'Lamp-Lit Study Hour', detail: 'Agni Courtyard · Screen-Free Reading' },
];

const DAY_SCHOLAR_SCHEDULE = [
  { time: '8:00 AM', title: 'Morning Assembly', detail: 'Banyan Courtyard Invocation' },
  { time: '8:30 AM', title: 'ICSE Inquiry Studios', detail: 'Math, English & Social Studies' },
  { time: '11:15 AM', title: 'Science & Botany Lab', detail: 'Hands-on Campus Flora Study' },
  { time: '3:30 PM', title: 'Archery & Sports Hour', detail: 'Outdoor Fields & Skating Rink' },
  { time: '4:45 PM', title: 'Van #04 Departure', detail: 'Pungambadi Gate → Karur Route' },
];

// Deterministic scannable-style QR matrix generator for the Student QR Pass modal
function StudentQrSvg({ code }: { code: string }) {
  const cells: { x: number; y: number }[] = [];
  const size = 21;
  const seed = code.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);

  const inFinder = (x: number, y: number) =>
    (x < 7 && y < 7) || (x >= size - 7 && y < 7) || (x < 7 && y >= size - 7);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (inFinder(x, y)) continue;
      const hash = ((x * 37 + y * 17 + seed * (x + 3)) ^ (x * y + seed)) % 11;
      if (hash < 5) {
        cells.push({ x, y });
      }
    }
  }

  return (
    <svg viewBox="0 0 210 210" className="w-44 h-44" role="img" aria-label={`QR Pass ${code}`}>
      <rect width="210" height="210" rx="14" fill="#FFFFFF" />
      {/* 3 Finder Squares */}
      {[
        [10, 10],
        [140, 10],
        [10, 140],
      ].map(([fx, fy], idx) => (
        <g key={idx}>
          <rect x={fx} y={fy} width="60" height="60" rx="8" fill="#1C1917" />
          <rect x={fx + 10} y={fy + 10} width="40" height="40" rx="5" fill="#FFFFFF" />
          <rect x={fx + 20} y={fy + 20} width="20" height="20" rx="3" fill="#FF7300" />
        </g>
      ))}
      {cells.map((c, idx) => (
        <rect
          key={idx}
          x={c.x * 9 + 10}
          y={c.y * 9 + 10}
          width="7.2"
          height="7.2"
          rx="1.5"
          fill="#1C1917"
        />
      ))}
    </svg>
  );
}

export function StudentView({
  admissionNo,
  activeTab,
  onLaunchArchery,
}: StudentViewProps) {
  const { state, toggleHomeworkCompleted, selectVanRoute } = useSchool();
  const [menuOpen, setMenuOpen] = useState(true);
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);

  const student = state.students[admissionNo];
  const isHosteller = student.residencyType === 'hosteller';
  const houseName = getStudentHouseName(student.house, admissionNo);
  const houseRank = getHouseRank(state.houseLeaderboard, houseName);
  const archeryHighScore = student.archeryStats?.highScore ?? 0;
  const completedWorldsCount = student.archeryStats?.completedWorlds.length ?? 0;

  const renderPhysicsArcheryCard = () => (
    <section className="relative overflow-hidden bg-white/94 backdrop-blur-md rounded-3xl border border-black/[0.06] shadow-[0_12px_32px_-12px_rgba(28,25,23,0.14)] p-4.5">
      <div
        aria-hidden="true"
        className="absolute -top-10 -right-10 w-36 h-36 rounded-full bg-[#D3D405]/25 blur-2xl pointer-events-none"
      />
      <div
        aria-hidden="true"
        className="absolute -bottom-12 -left-10 w-32 h-32 rounded-full bg-[#FF7300]/15 blur-2xl pointer-events-none"
      />

      <div className="relative z-10 space-y-3.5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-[#1C1917] text-[#D3D405] flex items-center justify-center shrink-0 shadow-sm">
              <Target className="w-5.5 h-5.5" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-bold text-[#C85600]">
                Play & Learn · ICSE Kinematics
              </p>
              <h2 className="text-base font-extrabold tracking-tight text-[#1C1917] leading-snug">
                Physics Archery Lab
              </h2>
            </div>
          </div>

          <span className="px-2.5 py-1 rounded-full bg-[#D3D405] text-[#1C1917] text-[10.5px] font-extrabold tabular-nums whitespace-nowrap shrink-0 inline-flex items-center gap-1">
            <Trophy className="w-3 h-3" />
            #{houseRank} {houseName}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2 rounded-2xl bg-[#F4ECDC]/70 border border-black/[0.04] px-3 py-2.5 tabular-nums">
          <div>
            <p className="text-[10px] font-semibold text-[#6B655E]">High Score</p>
            <p className="text-sm font-extrabold text-[#1C1917]">{archeryHighScore} pts</p>
          </div>
          <div>
            <p className="text-[10px] font-semibold text-[#6B655E]">Worlds</p>
            <p className="text-sm font-extrabold text-[#1C1917]">
              {completedWorldsCount}/3
            </p>
          </div>
          <div className="text-right">
            <p className="text-[10px] font-semibold text-[#6B655E]">Gravity</p>
            <p className="text-sm font-extrabold text-[#C85600]">3 Arenas</p>
          </div>
        </div>

        <button
          type="button"
          onClick={onLaunchArchery}
          className="w-full min-h-[46px] rounded-2xl bg-[#FF7300] hover:bg-[#E66700] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shadow-[0_10px_24px_-6px_rgba(255,115,0,0.5)] active:scale-[0.97] transition-all"
        >
          <span>Launch Arena</span>
          <ArrowUpRight className="w-4 h-4" />
        </button>
      </div>
    </section>
  );

  const studentHomework = useMemo(
    () =>
      state.homework.filter(
        (hw) => hw.target === 'all' || hw.target === admissionNo
      ),
    [state.homework, admissionNo]
  );

  const studentRequests = useMemo(
    () => state.requests.filter((r) => r.admissionNo === admissionNo),
    [state.requests, admissionNo]
  );

  const examSummary = useMemo(
    () => calculateExamSummary(student.examResults.subjects),
    [student.examResults.subjects]
  );

  const assignedRoute =
    VAN_ROUTES.find((r) => r.id === state.vanTracker.selectedRouteId) ??
    VAN_ROUTES.find((r) => r.id === student.vanRouteId) ??
    VAN_ROUTES[0];
  const liveEtaMins =
    assignedRoute.baseEtaMins +
    (state.vanTracker.delayAlertActive ? state.vanTracker.delayMinutes : 0);

  // TAB 1: HOME
  if (activeTab === 'home') {
    const statusPillLabel = isHosteller
      ? `Hosteller • ${student.house}`
      : `Day Scholar • ${assignedRoute.name} ${assignedRoute.vanNumber}`;

    return (
      <div className="px-4 lg:px-0 pt-5 lg:pt-2 pb-4 space-y-5 lg:space-y-0 lg:grid lg:grid-cols-12 lg:gap-6 lg:items-start">
        <div className="space-y-5 lg:col-span-7">
          {/* Student Greeting Hero Card */}
          <section className="relative overflow-hidden bg-[#1C1917] text-white rounded-3xl p-5 shadow-[0_16px_38px_-12px_rgba(28,25,23,0.4)]">
            <div
              aria-hidden="true"
              className="absolute -top-12 -right-12 w-40 h-40 rounded-full bg-[#FF7300]/25 blur-2xl pointer-events-none"
            />
            <div className="relative z-10 flex items-center justify-between gap-3">
              <div className="space-y-3 min-w-0">
                <span className="inline-flex px-3 py-1 rounded-full bg-[#D3D405] text-[#1C1917] text-[11px] font-extrabold">
                  {statusPillLabel}
                </span>
                <div>
                  <h1 className="text-[25px] lg:text-[28px] font-extrabold tracking-tight leading-tight truncate">
                    Vanakkam, {student.name}
                  </h1>
                  <p className="text-xs text-white/70 mt-1 tabular-nums">
                    {student.admissionNo} · {student.academicProfile.classSection}
                  </p>
                </div>
              </div>
              {student.photoDataUrl && (
                <div className="w-14 h-14 rounded-2xl overflow-hidden border-2 border-[#D3D405]/70 shadow-lg shrink-0">
                  <img
                    src={student.photoDataUrl}
                    alt={student.name}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
            </div>
          </section>

          {/* Mobile Physics Archery Card (shown right under Hero on mobile, moved to right column on lg+) */}
          <div className="lg:hidden">{renderPhysicsArcheryCard()}</div>

          {isHosteller ? (
            /* Hosteller: Today's Vegetarian Cafeteria Menu */
            <section className="bg-white/90 backdrop-blur-md rounded-3xl border border-black/[0.05] shadow-[0_8px_28px_-10px_rgba(28,25,23,0.08)] overflow-hidden">
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                aria-expanded={menuOpen}
                className="w-full p-5 flex items-center justify-between gap-3 text-left active:scale-[0.99] transition-transform"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-2xl bg-[#FF7300]/12 text-[#FF7300] flex items-center justify-center shrink-0">
                    <UtensilsCrossed className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#1C1917]">
                      Today’s Cafeteria Menu
                    </p>
                    <p className="text-xs text-[#6B655E] truncate">{state.menuDayLabel}</p>
                  </div>
                </div>
                <ChevronDown
                  className={`w-5 h-5 text-[#6B655E] transition-transform duration-150 ${
                    menuOpen ? 'rotate-180 text-[#FF7300]' : ''
                  }`}
                />
              </button>

              {menuOpen && (
                <div className="px-5 pb-5 space-y-3 border-t border-black/[0.05]">
                  <div className="aspect-[16/9] w-full rounded-2xl overflow-hidden mt-3">
                    <SafeImage
                      src={CAMPUS_IMAGES.dining}
                      alt="Sattvic South Indian vegetarian meal"
                      fallbackTitle="Annapurna Sattvic Kitchen"
                      tone="terracotta"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="divide-y divide-black/[0.05] md:divide-y-0 md:grid md:grid-cols-2 md:gap-2.5 md:p-2.5 bg-[#F4ECDC]/50 rounded-2xl border border-black/[0.04]">
                    {state.menu.map((meal) => {
                      const Icon = MEAL_ICONS[meal.id];
                      return (
                        <div key={meal.id} className="p-3.5 md:bg-white/90 md:rounded-xl md:border md:border-black/[0.05] space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-bold text-[#1C1917] inline-flex items-center gap-1.5">
                              <Icon className="w-3.5 h-3.5 text-[#FF7300]" />
                              {meal.label}
                            </span>
                            <span className="text-[#6B655E] tabular-nums">{meal.time}</span>
                          </div>
                          <p className="text-[13px] font-medium text-[#1C1917] leading-snug">
                            {meal.dishes}
                          </p>
                          <p className="text-[11px] text-[#6B655E] flex items-start gap-1">
                            <Sprout className="w-3 h-3 text-[#C85600] shrink-0 mt-0.5" />
                            <span>{meal.farmNote}</span>
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </section>
          ) : (
            /* Day Scholar: Live Van #04 GPS Map & ETA Card */
            <section className="bg-white/90 backdrop-blur-md rounded-3xl border border-black/[0.05] shadow-[0_12px_32px_-12px_rgba(28,25,23,0.12)] p-4.5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="relative flex items-center justify-center">
                    {!state.vanTracker.arrivedAtCampus && (
                      <span
                        className="absolute w-11 h-11 rounded-full bg-[#FF7300]/30 animate-ping"
                        aria-hidden="true"
                      />
                    )}
                    <div className="relative w-10 h-10 rounded-2xl bg-[#1C1917] text-[#D3D405] flex items-center justify-center">
                      <Bus className="w-5 h-5" />
                    </div>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-[#6B655E]">
                      {assignedRoute.vanNumber} · {assignedRoute.name} Route
                    </p>
                    <h2 className="text-base font-bold text-[#1C1917]">
                      {state.vanTracker.arrivedAtCampus
                        ? 'Arrived at Pungambadi'
                        : 'Live GPS Van Tracker'}
                    </h2>
                  </div>
                </div>
                <span className="px-3 py-1.5 rounded-full bg-[#D3D405] text-[#1C1917] text-xs font-extrabold tabular-nums shrink-0">
                  {state.vanTracker.arrivedAtCampus ? 'Checked In' : `${liveEtaMins} mins`}
                </span>
              </div>

              {state.vanTracker.delayAlertActive && !state.vanTracker.arrivedAtCampus && (
                <div className="rounded-2xl bg-[#FF7300]/12 border border-[#FF7300]/30 px-3.5 py-2.5 flex items-center gap-2 text-xs font-semibold text-[#1C1917]">
                  <AlertTriangle className="w-4 h-4 text-[#C85600] shrink-0" />
                  <span>Traffic Delay Alert (+{state.vanTracker.delayMinutes} mins)</span>
                </div>
              )}

              <div
                aria-label="Select van corridor"
                className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5"
              >
                {VAN_ROUTES.map((route) => {
                  const isSelected = route.id === assignedRoute.id;
                  return (
                    <button
                      key={route.id}
                      type="button"
                      onClick={() => selectVanRoute(route.id)}
                      className={`min-h-[32px] px-3 py-1 rounded-full text-[11px] font-semibold transition-all whitespace-nowrap shrink-0 active:scale-[0.96] ${
                        isSelected
                          ? 'bg-[#1C1917] text-white'
                          : 'bg-[#F4ECDC] text-[#1C1917] border border-black/[0.05]'
                      }`}
                    >
                      {route.name}
                    </button>
                  );
                })}
              </div>

              <LiveVanMap
                route={assignedRoute}
                arrivedAtCampus={state.vanTracker.arrivedAtCampus}
                delayAlertActive={state.vanTracker.delayAlertActive}
                delayMinutes={state.vanTracker.delayMinutes}
                heightClass="h-[235px] lg:h-[360px]"
              />

              <button
                type="button"
                onClick={() => setQrModalOpen(true)}
                className="w-full min-h-[50px] rounded-2xl bg-[#FF7300] hover:bg-[#E66700] text-white text-sm font-bold inline-flex items-center justify-center gap-2 shadow-[0_10px_24px_-6px_rgba(255,115,0,0.45)] active:scale-[0.97] transition-all"
              >
                <QrCode className="w-4.5 h-4.5" />
                <span>My Van & Gate QR Pass</span>
              </button>
            </section>
          )}
        </div>

        {/* Right Column on Desktop: Physics Archery Lab + Passes/Schedule */}
        <div className="space-y-5 lg:col-span-5">
          <div className="hidden lg:block">{renderPhysicsArcheryCard()}</div>

          {isHosteller ? (
            <>
              {/* Hosteller: Upcoming Parent Call / Gate Pass Status */}
              <section className="space-y-3">
                <h2 className="text-sm font-bold tracking-tight text-[#1C1917] px-1">
                  Parent Call & Gate Pass Status
                </h2>
                {studentRequests.length === 0 ? (
                  <div className="bg-white/88 backdrop-blur-md rounded-3xl border border-black/[0.05] p-5 text-xs text-[#6B655E]">
                    No upcoming calls or gate passes scheduled right now.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {studentRequests.slice(0, 2).map((req) => {
                      const isApproved = req.status === 'Approved';
                      const isPending = req.status === 'Pending';
                      const StatusIcon = isApproved
                        ? CheckCircle2
                        : isPending
                        ? Clock
                        : XCircle;
                      const badgeClass = isApproved
                        ? 'bg-[#D3D405] text-[#1C1917]'
                        : isPending
                        ? 'bg-[#FF7300]/15 text-[#C85600]'
                        : 'bg-[#FEE2E2] text-[#991B1B]';

                      return (
                        <div
                          key={req.id}
                          className="bg-white/90 backdrop-blur-md rounded-3xl border border-black/[0.05] shadow-[0_8px_28px_-10px_rgba(28,25,23,0.08)] p-4.5 space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 text-xs font-bold text-[#1C1917]">
                              {req.type === 'Scheduled Call' ? (
                                <Phone className="w-3.5 h-3.5 text-[#FF7300]" />
                              ) : (
                                <DoorOpen className="w-3.5 h-3.5 text-[#FF7300]" />
                              )}
                              <span>{req.type}</span>
                            </div>
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-extrabold inline-flex items-center gap-1 ${badgeClass}`}
                            >
                              <StatusIcon className="w-3 h-3" />
                              <span>{req.status}</span>
                            </span>
                          </div>
                          <p className="text-sm font-bold text-[#1C1917] tabular-nums">
                            {req.dateLabel} · {req.timeWindow}
                          </p>
                          {req.wardenNote && (
                            <p className="text-xs text-[#6B655E] leading-snug">
                              {req.wardenNote}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* Hosteller: Daily Gurukul Schedule */}
              <section className="space-y-3">
                <h2 className="text-sm font-bold tracking-tight text-[#1C1917] px-1">
                  Daily Gurukul Schedule
                </h2>
                <div className="bg-white/90 backdrop-blur-md rounded-3xl border border-black/[0.05] shadow-[0_8px_28px_-10px_rgba(28,25,23,0.08)] divide-y divide-black/[0.05]">
                  {HOSTELLER_SCHEDULE.map((slot) => (
                    <div key={slot.time} className="p-4 flex items-start gap-3.5">
                      <span className="text-xs font-extrabold text-[#C85600] tabular-nums w-[62px] shrink-0 pt-0.5">
                        {slot.time}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#1C1917]">{slot.title}</p>
                        <p className="text-xs text-[#6B655E] mt-0.5">{slot.detail}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </>
          ) : (
            /* Day Scholar: Today's Class Schedule */
            <section className="space-y-3">
              <h2 className="text-sm font-bold tracking-tight text-[#1C1917] px-1">
                Today’s Class Schedule
              </h2>
              <div className="bg-white/90 backdrop-blur-md rounded-3xl border border-black/[0.05] shadow-[0_8px_28px_-10px_rgba(28,25,23,0.08)] divide-y divide-black/[0.05]">
                {DAY_SCHOLAR_SCHEDULE.map((slot) => (
                  <div key={slot.time} className="p-4 flex items-start gap-3.5">
                    <span className="text-xs font-extrabold text-[#C85600] tabular-nums w-[62px] shrink-0 pt-0.5">
                      {slot.time}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#1C1917]">{slot.title}</p>
                      <p className="text-xs text-[#6B655E] mt-0.5">{slot.detail}</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Scannable Student QR Pass Modal */}
        {!isHosteller && (
          <AnimatePresence>
            {qrModalOpen && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                role="dialog"
                aria-modal="true"
                aria-label="Student Van and Gate QR Pass"
                onClick={(e) => {
                  if (e.target === e.currentTarget) setQrModalOpen(false);
                }}
                className="fixed inset-0 md:absolute lg:fixed z-50 bg-[#1C1917]/55 backdrop-blur-[3px] flex items-center justify-center p-5"
              >
                <motion.div
                  initial={{ opacity: 0, scale: 0.94, y: 12 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.94, y: 12 }}
                  transition={{ type: 'spring', damping: 26, stiffness: 320 }}
                  className="w-full max-w-[340px] bg-[#F4ECDC] rounded-3xl border border-black/10 shadow-2xl overflow-hidden"
                >
                  <div className="bg-[#1C1917] text-white px-5 py-4 flex items-center justify-between">
                    <div>
                      <p className="text-[11px] text-[#D3D405] font-bold">
                        Ishethra Connect · Digital Gate ID
                      </p>
                      <h3 className="text-base font-extrabold tracking-tight mt-0.5">
                        {student.name}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setQrModalOpen(false)}
                      aria-label="Close QR Pass"
                      className="min-h-[38px] min-w-[38px] -mr-2 rounded-full flex items-center justify-center text-white/75 hover:bg-white/10"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <div className="p-6 flex flex-col items-center text-center space-y-4">
                    <div className="p-3 bg-white rounded-3xl shadow-md border border-black/[0.06]">
                      <StudentQrSvg code={student.admissionNo} />
                    </div>
                    <div>
                      <span className="px-3.5 py-1 rounded-full bg-[#D3D405] text-[#1C1917] text-xs font-extrabold tabular-nums">
                        {student.admissionNo}
                      </span>
                      <p className="text-sm font-bold text-[#1C1917] mt-2.5">
                        {student.academicProfile.classSection}
                      </p>
                      <p className="text-xs text-[#6B655E] mt-0.5">
                        {assignedRoute.name} Route · {assignedRoute.vanNumber}
                      </p>
                    </div>
                    <p className="text-[11px] text-[#6B655E] leading-relaxed">
                      Show this QR code when boarding {assignedRoute.vanNumber} and at the Pungambadi Campus Gate.
                    </p>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        )}
      </div>
    );
  }

  // TAB 2: HOMEWORK
  if (activeTab === 'homework') {
    const remaining = studentHomework.filter((h) => !h.completedBy?.[admissionNo]).length;
    return (
      <div className="px-4 lg:px-0 pt-5 lg:pt-2 pb-4 space-y-5">
        <section className="space-y-4 lg:space-y-0 lg:flex lg:items-end lg:justify-between lg:gap-4">
          <div className="flex items-end justify-between gap-3 lg:block">
            <div>
              <p className="text-xs font-medium text-[#6B655E]">
                {student.academicProfile.classSection}
              </p>
              <h1 className="text-[26px] lg:text-[28px] font-extrabold tracking-tight text-[#1C1917] leading-tight mt-0.5">
                My Homework
              </h1>
            </div>
            <span className="lg:hidden px-3 py-1 rounded-full bg-[#D3D405] text-[#1C1917] text-xs font-extrabold tabular-nums">
              {remaining} to do
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden lg:inline-flex px-3.5 py-1.5 rounded-full bg-[#D3D405] text-[#1C1917] text-xs font-extrabold tabular-nums">
              {remaining} to do
            </span>
            {/* Sleek #FF7300 Scan Handwritten Work (AI Tutor) Entry Button */}
            <button
              type="button"
              onClick={() => setScannerOpen(true)}
              className="w-full lg:w-auto min-h-[50px] lg:min-h-[44px] px-4 lg:px-5 rounded-2xl bg-[#FF7300] hover:bg-[#E66700] text-white text-xs font-extrabold inline-flex items-center justify-center gap-2 shadow-[0_10px_26px_-6px_rgba(255,115,0,0.52)] active:scale-[0.97] transition-all whitespace-nowrap"
            >
              <ScanLine className="w-4.5 h-4.5 shrink-0" />
              <span>Scan Handwritten Work (AI Tutor)</span>
            </button>
          </div>
        </section>

        {studentHomework.length === 0 ? (
          <section className="bg-white/90 backdrop-blur-md rounded-3xl border border-black/[0.05] shadow-[0_8px_28px_-10px_rgba(28,25,23,0.08)] p-8 text-center text-xs text-[#6B655E]">
            All caught up! No pending assignments.
          </section>
        ) : (
          <section className="bg-white/90 lg:bg-transparent backdrop-blur-md lg:backdrop-blur-none rounded-3xl lg:rounded-none border border-black/[0.05] lg:border-0 shadow-[0_8px_28px_-10px_rgba(28,25,23,0.08)] lg:shadow-none divide-y divide-black/[0.05] lg:divide-y-0 lg:grid lg:grid-cols-2 lg:gap-4">
            {studentHomework.map((hw) => {
              const isDone = Boolean(hw.completedBy?.[admissionNo]);
              return (
                <button
                  key={hw.id}
                  type="button"
                  onClick={() => toggleHomeworkCompleted(hw.id, admissionNo)}
                  className="w-full p-5 text-left flex items-start gap-3.5 active:scale-[0.99] transition-transform lg:bg-white/92 lg:rounded-3xl lg:border lg:border-black/[0.05] lg:shadow-[0_8px_24px_-12px_rgba(28,25,23,0.1)]"
                >
                  <div
                    className={`w-5 h-5 mt-0.5 rounded-lg border flex items-center justify-center shrink-0 transition-colors ${
                      isDone
                        ? 'bg-[#FF7300] border-[#FF7300] text-white'
                        : 'border-black/20 bg-white'
                    }`}
                  >
                    {isDone && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center flex-wrap gap-2 text-xs">
                      <span className="font-bold text-[#C85600]">{hw.subject}</span>
                      <span className="text-[#6B655E] tabular-nums">Due {hw.dueDate}</span>
                      {hw.isNew && !isDone && (
                        <span className="px-2 py-0.5 rounded-full bg-[#D3D405] text-[#1C1917] text-[10px] font-extrabold">
                          New
                        </span>
                      )}
                    </div>
                    <p
                      className={`text-sm font-bold leading-snug ${
                        isDone ? 'line-through text-[#6B655E]/60' : 'text-[#1C1917]'
                      }`}
                    >
                      {hw.title}
                    </p>
                    <p className="text-xs text-[#6B655E] leading-relaxed">
                      {hw.instructions}
                    </p>
                  </div>
                </button>
              );
            })}
          </section>
        )}

        <HandwrittenScannerDrawer
          open={scannerOpen}
          mode="student"
          studentName={student.name}
          defaultSubject="Mathematics"
          onClose={() => setScannerOpen(false)}
        />
      </div>
    );
  }

  // TAB 3: MARKS
  if (activeTab === 'marks') {
    return (
      <div className="px-4 lg:px-0 pt-5 lg:pt-2 pb-4 space-y-5">
        <section>
          <p className="text-xs font-medium text-[#6B655E]">
            {student.examResults.examName} · Updated {student.examResults.updatedAt}
          </p>
          <h1 className="text-[26px] lg:text-[28px] font-extrabold tracking-tight text-[#1C1917] leading-tight mt-0.5">
            ICSE Test Marks
          </h1>
        </section>

        <div className="space-y-5 lg:space-y-0 lg:grid lg:grid-cols-12 lg:gap-6 lg:items-start">
          <section className="lg:col-span-4 lg:sticky lg:top-4 bg-[#1C1917] text-white rounded-3xl p-5 lg:p-6 flex items-center justify-between lg:flex-col lg:items-start gap-3 lg:gap-5 shadow-[0_14px_34px_-12px_rgba(28,25,23,0.4)]">
            <div>
              <p className="text-xs text-white/65">Overall Percentage</p>
              <p className="text-3xl lg:text-4xl font-extrabold tabular-nums mt-1">
                {examSummary.percentage}%
              </p>
              <p className="text-xs text-white/65 mt-1 tabular-nums">
                {examSummary.total} / {examSummary.maxTotal} Marks
              </p>
            </div>
            <span className="px-4 py-2 rounded-2xl bg-[#D3D405] text-[#1C1917] text-base font-extrabold">
              Grade {examSummary.grade}
            </span>
          </section>

          <section className="lg:col-span-8 bg-white/90 lg:bg-transparent backdrop-blur-md lg:backdrop-blur-none rounded-3xl lg:rounded-none border border-black/[0.05] lg:border-0 shadow-[0_8px_28px_-10px_rgba(28,25,23,0.08)] lg:shadow-none divide-y divide-black/[0.05] lg:divide-y-0 lg:grid lg:grid-cols-2 lg:gap-3.5">
            {student.examResults.subjects.map((row) => (
              <div
                key={row.subject}
                className="p-4.5 flex items-start justify-between gap-3 lg:bg-white/92 lg:rounded-3xl lg:border lg:border-black/[0.05] lg:shadow-[0_8px_24px_-12px_rgba(28,25,23,0.1)]"
              >
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#1C1917]">{row.subject}</p>
                  {row.remark && (
                    <p className="text-xs text-[#6B655E] leading-snug mt-0.5">
                      {row.remark}
                    </p>
                  )}
                </div>
                <div className="text-right shrink-0 tabular-nums">
                  <p className="text-sm font-extrabold text-[#1C1917]">
                    {row.score}
                    <span className="text-xs font-normal text-[#6B655E]">/100</span>
                  </p>
                  <p className="text-[11px] font-bold text-[#C85600]">
                    {getIcseGrade(row.score)}
                  </p>
                </div>
              </div>
            ))}
          </section>
        </div>
      </div>
    );
  }

  // TAB 4: PORTFOLIO
  const mindScore = Math.min(
    100,
    Math.round(examSummary.percentage) + (student.mindBonus ?? 0)
  );

  return (
    <div className="px-4 lg:px-0 pt-5 lg:pt-2 pb-4 space-y-5">
      <section>
        <p className="text-xs font-medium text-[#6B655E]">
          {student.admissionNo} · Holistic Milestones
        </p>
        <h1 className="text-[26px] lg:text-[28px] font-extrabold tracking-tight text-[#1C1917] leading-tight mt-0.5">
          My Portfolio
        </h1>
      </section>

      <div className="space-y-5 lg:space-y-0 lg:grid lg:grid-cols-12 lg:gap-6 lg:items-start">
        {/* Play & Learn: Physics Archery Lab Hero Card */}
        <div className="lg:col-span-5">{renderPhysicsArcheryCard()}</div>

        <div className="space-y-5 lg:col-span-7">
          {/* Animated SVG Radial Progress Rings */}
          <section className="bg-white/90 backdrop-blur-md rounded-3xl border border-black/[0.05] shadow-[0_8px_28px_-10px_rgba(28,25,23,0.08)] p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold tracking-tight text-[#1C1917]">
                  Body, Mind & Soul
                </h2>
                <p className="text-xs text-[#6B655E]">Gurukula growth index</p>
              </div>
              <Sparkles className="w-4.5 h-4.5 text-[#FF7300]" />
            </div>

            <div className="grid grid-cols-3 gap-2 pt-1">
              <HolisticRadialRing
                label="Body"
                subtitle="Yoga & Archery"
                value={student.bodyScore}
                strokeColor="#FF7300"
                glowColor="rgba(255, 115, 0, 0.35)"
              />
              <HolisticRadialRing
                label="Mind"
                subtitle="ICSE & Physics"
                value={mindScore}
                strokeColor="#D3D405"
                glowColor="rgba(211, 212, 5, 0.45)"
              />
              <HolisticRadialRing
                label="Soul"
                subtitle="Seva & Calm"
                value={student.soulScore}
                strokeColor="#FF7300"
                glowColor="rgba(255, 115, 0, 0.35)"
              />
            </div>
          </section>

          {/* Earned Gurukul Badges */}
          <section className="space-y-3">
            <div className="flex items-center gap-2 px-1">
              <Award className="w-4 h-4 text-[#FF7300]" />
              <h2 className="text-sm font-bold tracking-tight text-[#1C1917]">
                Earned Gurukul Badges
              </h2>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
              {student.badges.map((badge) => {
                const isPhysicsArcher = badge.title === 'Physics Archer';
                return (
                  <div
                    key={badge.title}
                    className={`rounded-2xl p-4 flex flex-col justify-between gap-2 transition-all ${
                      isPhysicsArcher
                        ? 'bg-[#D3D405] text-[#1C1917] border border-[#1C1917]/10 shadow-[0_10px_28px_-8px_rgba(211,212,5,0.75)]'
                        : 'bg-white/90 backdrop-blur-md border border-black/[0.05] shadow-[0_6px_20px_-10px_rgba(28,25,23,0.08)]'
                    }`}
                  >
                    <span
                      className={`self-start px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                        isPhysicsArcher
                          ? 'bg-[#1C1917] text-[#D3D405]'
                          : 'bg-[#D3D405] text-[#1C1917]'
                      }`}
                    >
                      {badge.category}
                    </span>
                    <p className="text-sm font-extrabold text-[#1C1917] leading-snug">
                      {badge.title}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
