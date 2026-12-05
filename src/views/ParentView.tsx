import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Heart,
  CheckCircle2,
  Clock,
  XCircle,
  Plus,
  X,
  Phone,
  DoorOpen,
  Sprout,
  Sun,
  UtensilsCrossed,
  Coffee,
  Moon,
  Shield,
  ChevronDown,
  AlertTriangle,
  Bus,
  QrCode,
  MapPin,
  SlidersHorizontal,
  Check,
  Sparkles,
  Award,
  Target,
} from 'lucide-react';
import { ParentTab, PulseCategory, RequestType, StudentAdmissionNo } from '../types';
import { useSchool } from '../context/SchoolContext';
import { SafeImage } from '../components/SafeImage';
import { HolisticRadialRing } from '../components/HolisticRadialRing';
import { LiveVanMap } from '../components/LiveVanMap';
import { CAMPUS_IMAGES, VAN_ROUTES } from '../data/initialState';
import { calculateExamSummary, getIcseGrade } from '../utils/grades';
import { GRAVITY_WORLDS, getHouseRank, getStudentHouseName } from '../utils/archeryPhysics';

interface ParentViewProps {
  admissionNo: StudentAdmissionNo;
  activeTab: ParentTab;
  onNavigateTab: (tab: ParentTab) => void;
}

const HOSTELLER_PULSE_FILTERS: ('All' | PulseCategory)[] = [
  'All',
  'Yoga',
  'Sports',
  'Hostel',
  'Academics',
  'Farm',
];

const DAY_SCHOLAR_PULSE_FILTERS: ('All' | PulseCategory)[] = [
  'All',
  'Sports',
  'Yoga',
  'Academics',
  'Farm',
];

const MEAL_ICONS = {
  breakfast: Sun,
  lunch: UtensilsCrossed,
  snack: Coffee,
  dinner: Moon,
};

export function ParentView({ admissionNo, activeTab, onNavigateTab }: ParentViewProps) {
  const {
    state,
    showToast,
    toggleAppreciatePost,
    createRequest,
    toggleHomeworkCompleted,
    selectVanRoute,
    simulateQrBoardingScan,
    simulateCampusGateCheckIn,
    toggleVanDelayAlert,
  } = useSchool();

  const student = state.students[admissionNo];
  const isHosteller = student.residencyType === 'hosteller';

  const [selectedCategory, setSelectedCategory] = useState<'All' | PulseCategory>('All');
  const [menuExpanded, setMenuExpanded] = useState(false);
  const [profileDetailsOpen, setProfileDetailsOpen] = useState(false);
  const [mentorsExpanded, setMentorsExpanded] = useState(false);
  const [vanDemoOpen, setVanDemoOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);

  // New Gate Pass / Call Request Form State (Hostellers only)
  const [reqType, setReqType] = useState<RequestType>('Gate Pass');
  const [dateLabel, setDateLabel] = useState('Sat, 19 Dec');
  const [timeWindow, setTimeWindow] = useState('Out 2:00 PM · Return 6:00 PM');
  const [guardianName, setGuardianName] = useState(student.parentName.split('&')[0]?.trim() || 'Parent');
  const [guardianRelation, setGuardianRelation] = useState('Mother');
  const [reason, setReason] = useState('');
  const [formError, setFormError] = useState('');

  const visiblePulsePosts = useMemo(() => {
    const base = isHosteller
      ? state.pulsePosts
      : state.pulsePosts.filter((p) => p.category !== 'Hostel');
    if (selectedCategory === 'All') return base;
    return base.filter((p) => p.category === selectedCategory);
  }, [isHosteller, selectedCategory, state.pulsePosts]);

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

  const studentRollStatus =
    state.boarders.find((b) => b.admissionNo === admissionNo)?.status ?? 'Present';

  const nextApproved = studentRequests.find((r) => r.status === 'Approved');
  const examSummary = useMemo(
    () => calculateExamSummary(student.examResults.subjects),
    [student.examResults.subjects]
  );

  const activeRoute = useMemo(
    () =>
      VAN_ROUTES.find((r) => r.id === state.vanTracker.selectedRouteId) ?? VAN_ROUTES[0],
    [state.vanTracker.selectedRouteId]
  );

  const handleOpenNewRequest = () => {
    setFormError('');
    setReason('');
    setSheetOpen(true);
  };

  const handleTypeSwitch = (nextType: RequestType) => {
    setReqType(nextType);
    if (nextType === 'Scheduled Call') {
      setDateLabel('Sun, 13 Dec');
      setTimeWindow('10:30 AM – 10:50 AM');
    } else {
      setDateLabel('Sat, 19 Dec');
      setTimeWindow('Out 2:00 PM · Return 6:00 PM');
    }
  };

  const handleSubmitRequest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dateLabel.trim() || !timeWindow.trim() || !guardianName.trim() || !reason.trim()) {
      setFormError('Please fill in the date, time window, guardian name, and purpose.');
      return;
    }
    createRequest(admissionNo, {
      type: reqType,
      dateLabel,
      timeWindow,
      reason,
      guardianName,
      guardianRelation,
    });
    setSheetOpen(false);
    setReason('');
    setFormError('');
  };

  // TAB 1: PULSE
  if (activeTab === 'pulse') {
    const breakfastPreview = state.menu[0]?.dishes ?? 'Ragi Dosai & Drumstick Sambar';
    const filters = isHosteller ? HOSTELLER_PULSE_FILTERS : DAY_SCHOLAR_PULSE_FILTERS;

    return (
      <div className="px-4 lg:px-0 pt-5 lg:pt-2 pb-4 space-y-5">
        <section className="space-y-3.5 lg:flex lg:items-end lg:justify-between lg:gap-4 lg:space-y-0">
          <div>
            <p className="text-xs font-medium text-[#6B655E]">
              Vanakkam, {student.parentName}
            </p>
            <h1 className="text-[26px] lg:text-[28px] font-extrabold tracking-tight text-[#1C1917] leading-tight mt-0.5 text-balance">
              {isHosteller ? 'Hostel & Campus Pulse' : 'School & Class Pulse'}
            </h1>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
            {isHosteller ? (
              <button
                type="button"
                onClick={() => onNavigateTab('portfolio')}
                className="min-h-[34px] px-3.5 rounded-full bg-[#D3D405] text-[#1C1917] text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 active:scale-[0.97] transition-transform"
              >
                <span>
                  {student.house} · {studentRollStatus}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onNavigateTab('van')}
                className="min-h-[34px] px-3.5 rounded-full bg-[#D3D405] text-[#1C1917] text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 active:scale-[0.97] transition-transform"
              >
                <span>
                  {activeRoute.vanNumber} · {activeRoute.name}
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigateTab('portfolio')}
              className="min-h-[34px] px-3.5 rounded-full bg-white/85 backdrop-blur-md border border-black/[0.06] text-xs font-semibold text-[#1C1917] tabular-nums whitespace-nowrap shrink-0 active:scale-[0.97] transition-transform"
            >
              {student.name} · {student.admissionNo}
            </button>
            {isHosteller && nextApproved && (
              <button
                type="button"
                onClick={() => onNavigateTab('passes')}
                className="min-h-[34px] px-3.5 rounded-full bg-white/85 backdrop-blur-md border border-black/[0.06] text-xs font-semibold text-[#C85600] whitespace-nowrap shrink-0 active:scale-[0.97] transition-transform"
              >
                {nextApproved.type} · {nextApproved.dateLabel}
              </button>
            )}
          </div>
        </section>

        {/* Expandable Cafeteria Menu Card (Hosteller Parent Pulse) */}
        {isHosteller && (
          <section className="bg-white/85 backdrop-blur-md rounded-3xl border border-black/[0.05] shadow-[0_8px_28px_-10px_rgba(28,25,23,0.08)] overflow-hidden">
            <button
              type="button"
              onClick={() => setMenuExpanded((prev) => !prev)}
              aria-expanded={menuExpanded}
              className="w-full p-5 text-left flex items-center justify-between gap-3 active:scale-[0.99] transition-transform"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-10 h-10 rounded-2xl bg-[#FF7300]/12 text-[#FF7300] flex items-center justify-center shrink-0">
                  <UtensilsCrossed className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold tracking-tight text-[#1C1917]">
                    Today’s Sattvic Menu
                  </p>
                  <p className="text-xs text-[#6B655E] truncate mt-0.5">
                    {breakfastPreview}
                  </p>
                </div>
              </div>
              <ChevronDown
                className={`w-5 h-5 text-[#6B655E] shrink-0 transition-transform duration-200 ${
                  menuExpanded ? 'rotate-180 text-[#FF7300]' : ''
                }`}
              />
            </button>

            <AnimatePresence initial={false}>
              {menuExpanded && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.16 }}
                  className="px-5 pb-5 pt-1 space-y-3.5 border-t border-black/[0.05]"
                >
                  <div className="aspect-[16/9] w-full rounded-2xl overflow-hidden relative mt-3">
                    <SafeImage
                      src={CAMPUS_IMAGES.dining}
                      alt="Nutritious South Indian vegetarian meal served on banana leaf"
                      fallbackTitle="Sattvic Farm-to-Plate Dining"
                      tone="terracotta"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#1C1917]/80 via-[#1C1917]/20 to-transparent flex items-end p-3.5">
                      <p className="text-xs font-semibold text-white">
                        {state.menuDayLabel} · Millets & Goshala A2 Dairy
                      </p>
                    </div>
                  </div>

                  <div className="divide-y divide-black/[0.05] md:divide-y-0 md:grid md:grid-cols-2 md:gap-2.5 md:p-2.5 bg-[#F4ECDC]/45 rounded-2xl border border-black/[0.04]">
                    {state.menu.map((meal) => {
                      const Icon = MEAL_ICONS[meal.id];
                      return (
                        <div key={meal.id} className="p-3.5 md:bg-white/90 md:rounded-xl md:border md:border-black/[0.05] space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5">
                              <Icon className="w-3.5 h-3.5 text-[#FF7300]" />
                              <span className="text-xs font-bold text-[#1C1917]">
                                {meal.label}
                              </span>
                            </div>
                            <span className="text-[11px] font-medium text-[#6B655E] tabular-nums">
                              {meal.time}
                            </span>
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
                </motion.div>
              )}
            </AnimatePresence>
          </section>
        )}

        {/* Category Filter Strip */}
        <section aria-label="Filter campus updates">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {filters.map((cat) => {
              const isSelected = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`min-h-[36px] px-4 py-1.5 rounded-full text-xs font-semibold active:scale-[0.96] transition-all whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#FF7300] ${
                    isSelected
                      ? 'bg-[#1C1917] text-white shadow-xs'
                      : 'bg-white/80 border border-black/[0.06] text-[#6B655E] hover:text-[#1C1917]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </section>

        {/* Weekly Pulse Feed */}
        <section>
          {visiblePulsePosts.length === 0 ? (
            <div className="bg-white/85 backdrop-blur-md rounded-3xl border border-black/[0.05] p-8 text-center">
              <p className="text-sm font-bold text-[#1C1917]">
                No updates in {selectedCategory} yet
              </p>
              <p className="text-xs text-[#6B655E] mt-1">
                Check back soon for fresh campus moments.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {visiblePulsePosts.map((post) => (
                <article
                  key={post.id}
                  className="bg-white/88 backdrop-blur-md rounded-3xl border border-black/[0.05] shadow-[0_10px_30px_-12px_rgba(28,25,23,0.1)] overflow-hidden flex flex-col"
                >
                  <div className="aspect-[4/3] lg:aspect-[16/10] w-full bg-[#E9E0CE] overflow-hidden">
                    <SafeImage
                      src={post.imageUrl}
                      alt={post.title}
                      fallbackTitle={post.title}
                      tone={post.visualTone}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-5 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center flex-wrap gap-x-1.5 gap-y-0.5 text-xs text-[#6B655E]">
                        <span className="font-bold text-[#C85600]">{post.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{post.timestamp}</span>
                        {post.house && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{post.house}</span>
                          </>
                        )}
                      </div>

                      <h2 className="text-[17px] font-bold tracking-tight text-[#1C1917] leading-snug mt-1.5">
                        {post.title}
                      </h2>
                      <p className="text-[13.5px] text-[#6B655E] leading-relaxed mt-2">
                        {post.caption}
                      </p>
                    </div>

                    <div className="mt-4 pt-3.5 border-t border-black/[0.05] flex items-center justify-between gap-2">
                      <span className="text-xs text-[#6B655E]">{post.author}</span>
                      <button
                        type="button"
                        onClick={() => toggleAppreciatePost(post.id)}
                        aria-pressed={post.appreciatedByParent}
                        className={`min-h-[36px] px-3 rounded-full inline-flex items-center gap-1.5 text-xs font-semibold active:scale-[0.95] transition-all ${
                          post.appreciatedByParent
                            ? 'bg-[#FF7300]/12 text-[#C85600]'
                            : 'bg-[#F4ECDC]/70 text-[#6B655E] hover:text-[#1C1917]'
                        }`}
                      >
                        <Heart
                          className={`w-4 h-4 ${
                            post.appreciatedByParent ? 'fill-[#FF7300] text-[#FF7300]' : ''
                          }`}
                        />
                        <span className="tabular-nums">{post.appreciations}</span>
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    );
  }

  // TAB 2: ACADEMICS (Synced live with Teacher View for this student)
  if (activeTab === 'academics') {
    const pendingHwCount = studentHomework.filter(
      (h) => !h.completedBy?.[admissionNo]
    ).length;

    return (
      <div className="px-4 lg:px-0 pt-5 lg:pt-2 pb-4 space-y-5">
        <section>
          <p className="text-xs font-medium text-[#6B655E]">
            {student.academicProfile.classSection} · {student.academicProfile.rollNo}
          </p>
          <h1 className="text-[26px] lg:text-[28px] font-extrabold tracking-tight text-[#1C1917] leading-tight mt-0.5">
            Academics
          </h1>
        </section>

        <div className="space-y-5 lg:space-y-0 lg:grid lg:grid-cols-12 lg:gap-6 lg:items-start">
          <div className="space-y-5 lg:col-span-7">
            <section className="bg-white/88 backdrop-blur-md rounded-3xl border border-black/[0.05] shadow-[0_8px_28px_-10px_rgba(28,25,23,0.08)] overflow-hidden">
              <div className="p-5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs text-[#6B655E]">
                    Class Teacher · {student.academicProfile.classTeacher}
                  </p>
                  <h2 className="text-lg font-bold tracking-tight text-[#1C1917] mt-0.5">
                    {student.academicProfile.studentName}
                  </h2>
                </div>
                <div className="px-3.5 py-2 rounded-2xl bg-[#D3D405] text-[#1C1917] text-right shrink-0">
                  <p className="text-base font-extrabold leading-none tabular-nums">
                    {student.academicProfile.attendancePercent}%
                  </p>
                  <p className="text-[10px] font-bold mt-0.5">Attendance</p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setProfileDetailsOpen((o) => !o)}
                aria-expanded={profileDetailsOpen}
                className="w-full px-5 py-3 border-t border-black/[0.05] bg-[#F4ECDC]/45 flex items-center justify-between text-xs font-semibold text-[#1C1917] hover:bg-[#F4ECDC]/75 transition-colors"
              >
                <span>Learning Strengths & Exam Schedule</span>
                <ChevronDown
                  className={`w-4 h-4 text-[#6B655E] transition-transform duration-150 ${
                    profileDetailsOpen ? 'rotate-180 text-[#FF7300]' : ''
                  }`}
                />
              </button>

              {profileDetailsOpen && (
                <div className="px-5 py-4 space-y-3 border-t border-black/[0.05] text-xs bg-white/60">
                  <div>
                    <p className="font-bold text-[#1C1917]">Learning Strengths</p>
                    <p className="text-[#6B655E] leading-relaxed mt-1">
                      {student.academicProfile.learningStrengths}
                    </p>
                  </div>
                  <div>
                    <p className="font-bold text-[#C85600]">Upcoming Exams</p>
                    <p className="text-[#6B655E] leading-relaxed mt-1">
                      {student.academicProfile.upcomingExams}
                    </p>
                  </div>
                </div>
              )}
            </section>

            <section className="bg-white/88 backdrop-blur-md rounded-3xl border border-black/[0.05] shadow-[0_8px_28px_-10px_rgba(28,25,23,0.08)] overflow-hidden">
              <div className="p-5 flex items-center justify-between gap-3 border-b border-black/[0.05]">
                <div>
                  <h2 className="text-base font-bold tracking-tight text-[#1C1917]">
                    {student.examResults.examName}
                  </h2>
                  <p className="text-xs text-[#6B655E] mt-0.5">
                    Updated {student.examResults.updatedAt}
                  </p>
                </div>
                <div className="inline-flex items-center gap-2">
                  <span className="text-base font-extrabold text-[#1C1917] tabular-nums">
                    {examSummary.percentage}%
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-[#D3D405] text-[#1C1917] text-xs font-extrabold">
                    {examSummary.grade}
                  </span>
                </div>
              </div>

              <div className="divide-y divide-black/[0.05]">
                {student.examResults.subjects.map((row) => (
                  <div
                    key={row.subject}
                    className="px-5 py-3.5 flex items-start justify-between gap-3"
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
              </div>
            </section>
          </div>

          <section className="space-y-3 lg:col-span-5">
            <div className="flex items-baseline justify-between px-1">
              <h2 className="text-sm font-bold tracking-tight text-[#1C1917]">
                Pending Homework
              </h2>
              <span className="text-xs font-medium text-[#6B655E] tabular-nums">
                {pendingHwCount} remaining
              </span>
            </div>

            <div className="bg-white/88 backdrop-blur-md rounded-3xl border border-black/[0.05] shadow-[0_8px_28px_-10px_rgba(28,25,23,0.08)] divide-y divide-black/[0.05]">
              {studentHomework.length === 0 ? (
                <div className="p-6 text-center text-xs text-[#6B655E]">
                  No homework assigned right now.
                </div>
              ) : (
                studentHomework.map((hw) => {
                  const isDone = Boolean(hw.completedBy?.[admissionNo]);
                  return (
                    <button
                      key={hw.id}
                      type="button"
                      onClick={() => toggleHomeworkCompleted(hw.id, admissionNo)}
                      className="w-full p-5 text-left flex items-start gap-3.5 active:scale-[0.99] transition-transform"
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
                })
              )}
            </div>
          </section>
        </div>
      </div>
    );
  }

  // TAB 3 (DAY SCHOLAR ONLY): VAN ROUTE & SAFETY TRACKER
  if (activeTab === 'van' && !isHosteller) {
    const arrived = state.vanTracker.arrivedAtCampus;
    const totalStops = activeRoute.stops.length;
    const activeStopIndex = arrived ? totalStops - 1 : activeRoute.currentStopIndex;
    const liveEtaMins =
      activeRoute.baseEtaMins +
      (state.vanTracker.delayAlertActive ? state.vanTracker.delayMinutes : 0);

    return (
      <div className="px-4 lg:px-0 pt-5 lg:pt-2 pb-4 space-y-5">
        <section className="space-y-3 lg:flex lg:items-end lg:justify-between lg:gap-4 lg:space-y-0">
          <div>
            <p className="text-xs font-medium text-[#6B655E]">
              {student.name} · Pungambadi Campus Routes
            </p>
            <h1 className="text-[26px] lg:text-[28px] font-extrabold tracking-tight text-[#1C1917] leading-tight mt-0.5">
              Van Safety Tracker
            </h1>
          </div>

          <div
            aria-label="Select school van route"
            className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 lg:pb-0"
          >
            {VAN_ROUTES.map((route) => {
              const isSelected = route.id === activeRoute.id;
              return (
                <button
                  key={route.id}
                  type="button"
                  onClick={() => selectVanRoute(route.id)}
                  className={`min-h-[38px] px-4 py-1.5 rounded-full text-xs font-semibold active:scale-[0.96] transition-all whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#FF7300] ${
                    isSelected
                      ? 'bg-[#1C1917] text-white shadow-sm'
                      : 'bg-white/85 border border-black/[0.06] text-[#1C1917] hover:bg-white'
                  }`}
                >
                  {route.name}
                </button>
              );
            })}
          </div>
        </section>

        <AnimatePresence>
          {state.vanTracker.delayAlertActive && !arrived && (
            <motion.section
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
              role="alert"
              className="bg-[#FF7300]/12 border border-[#FF7300]/30 rounded-2xl p-4 flex items-start gap-3"
            >
              <AlertTriangle className="w-5 h-5 text-[#C85600] shrink-0 mt-0.5" />
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#1C1917] tabular-nums">
                  Traffic Delay Alert (+{state.vanTracker.delayMinutes} mins)
                </p>
                <p className="text-xs text-[#6B655E] leading-relaxed mt-0.5">
                  Slow traffic on {activeRoute.name} corridor · Revised ETA {liveEtaMins} mins.
                </p>
              </div>
            </motion.section>
          )}
        </AnimatePresence>

        {/* Responsive 12-Col Split: Leaflet Map on Left (lg:col-span-7), ETA HUD + Stop Timeline + QR Alerts on Right (lg:col-span-5) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:items-start">
          <section className="lg:col-span-7 lg:sticky lg:top-4 bg-white/90 backdrop-blur-md rounded-3xl border border-black/[0.05] shadow-[0_12px_32px_-12px_rgba(28,25,23,0.12)] p-4.5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-2xl bg-[#1C1917] text-[#D3D405] flex items-center justify-center shrink-0">
                  <Bus className="w-4.5 h-4.5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#6B655E] truncate">
                    {activeRoute.vanNumber} · {activeRoute.name}
                  </p>
                  <h2 className="text-base font-bold tracking-tight text-[#1C1917] leading-tight">
                    {arrived ? 'Checked In at Campus' : 'Moving Toward Pungambadi'}
                  </h2>
                </div>
              </div>
              <span className="px-3 py-1.5 rounded-full bg-[#D3D405] text-[#1C1917] text-xs font-extrabold tabular-nums whitespace-nowrap shrink-0">
                {arrived ? 'Arrived' : `${liveEtaMins} mins away`}
              </span>
            </div>

            <LiveVanMap
              route={activeRoute}
              arrivedAtCampus={arrived}
              delayAlertActive={state.vanTracker.delayAlertActive}
              delayMinutes={state.vanTracker.delayMinutes}
              heightClass="h-[290px] lg:h-[460px]"
            />

            <div className="pt-2 border-t border-black/[0.05] flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#1C1917] truncate">
                  {activeRoute.driverName}
                </p>
                <p className="text-[11px] text-[#6B655E] truncate mt-0.5">
                  Attendant · {activeRoute.attendantName}
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  showToast(`Calling ${activeRoute.driverName} (${activeRoute.driverPhone})`)
                }
                className="min-h-[40px] px-4 rounded-full bg-[#1C1917] hover:bg-[#292524] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 active:scale-[0.96] transition-all"
              >
                <Phone className="w-3.5 h-3.5 text-[#D3D405]" />
                <span>Call</span>
              </button>
            </div>
          </section>

          <div className="lg:col-span-5 space-y-5">
            {/* Live ETA HUD & Stop Timeline */}
            <section className="bg-white/90 backdrop-blur-md rounded-3xl border border-black/[0.05] shadow-[0_8px_28px_-10px_rgba(28,25,23,0.08)] p-4.5 space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] font-bold text-[#C85600] uppercase tracking-wider">
                    Live Corridor HUD
                  </p>
                  <h2 className="text-sm font-bold text-[#1C1917]">
                    Route Stops & ETA
                  </h2>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-[#1C1917] text-[#D3D405] text-[11px] font-extrabold tabular-nums">
                  {arrived ? 'Campus Gate' : `ETA ${liveEtaMins}m`}
                </span>
              </div>

              <div className="bg-[#F4ECDC]/65 rounded-2xl p-3.5 border border-black/[0.04]">
                <div className="space-y-2.5">
                  {activeRoute.stops.map((stop, idx) => {
                    const isCompleted =
                      idx < activeStopIndex || (arrived && idx === totalStops - 1);
                    const isCurrent = idx === activeStopIndex && !arrived;
                    return (
                      <div
                        key={stop.name}
                        className="flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <MapPin
                            className={`w-3.5 h-3.5 shrink-0 ${
                              isCurrent
                                ? 'text-[#FF7300]'
                                : isCompleted
                                ? 'text-[#1C1917]'
                                : 'text-[#6B655E]/50'
                            }`}
                          />
                          <span
                            className={`truncate ${
                              isCurrent
                                ? 'font-bold text-[#1C1917]'
                                : isCompleted
                                ? 'font-medium text-[#1C1917]/80'
                                : 'text-[#6B655E]'
                            }`}
                          >
                            {stop.name}
                          </span>
                        </div>
                        <span className="text-[11px] font-medium text-[#6B655E] tabular-nums shrink-0">
                          {stop.etaTime}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* QR / NFC Boarding Log */}
            <section className="space-y-3">
              <div className="flex items-baseline justify-between px-1">
                <h2 className="text-sm font-bold tracking-tight text-[#1C1917]">
                  QR / NFC Boarding Log
                </h2>
                <span className="text-xs text-[#6B655E] tabular-nums">
                  {state.vanTracker.alerts.length} events
                </span>
              </div>

              <div className="bg-white/88 backdrop-blur-md rounded-3xl border border-black/[0.05] shadow-[0_8px_28px_-10px_rgba(28,25,23,0.08)] divide-y divide-black/[0.05]">
                {state.vanTracker.alerts.map((ev) => {
                  const Icon =
                    ev.kind === 'gate'
                      ? CheckCircle2
                      : ev.kind === 'delay'
                      ? AlertTriangle
                      : QrCode;
                  const iconTone =
                    ev.kind === 'delay'
                      ? 'bg-[#FF7300]/15 text-[#C85600]'
                      : ev.kind === 'gate'
                      ? 'bg-[#D3D405]/50 text-[#1C1917]'
                      : 'bg-[#1C1917]/8 text-[#1C1917]';

                  return (
                    <div key={ev.id} className="p-4 flex items-start gap-3">
                      <div
                        className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${iconTone}`}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#1C1917] tabular-nums">
                          {ev.time}
                        </p>
                        <p className="text-[13px] text-[#6B655E] leading-snug mt-0.5">
                          {ev.message}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Demo Simulator */}
            <section className="bg-white/80 backdrop-blur-md rounded-3xl border border-black/[0.05] overflow-hidden">
              <button
                type="button"
                onClick={() => setVanDemoOpen((open) => !open)}
                aria-expanded={vanDemoOpen}
                className="w-full min-h-[52px] px-5 py-3.5 flex items-center justify-between gap-2 text-left active:scale-[0.99] transition-transform"
              >
                <div className="flex items-center gap-2 text-xs font-bold text-[#1C1917]">
                  <SlidersHorizontal className="w-4 h-4 text-[#FF7300]" />
                  <span>Simulate Live Van Events (For Demo)</span>
                </div>
                <ChevronDown
                  className={`w-4 h-4 text-[#6B655E] transition-transform duration-150 ${
                    vanDemoOpen ? 'rotate-180 text-[#FF7300]' : ''
                  }`}
                />
              </button>

              {vanDemoOpen && (
                <div className="px-5 pb-5 pt-2 border-t border-black/[0.05] space-y-2.5">
                  <button
                    type="button"
                    onClick={simulateQrBoardingScan}
                    className="w-full min-h-[44px] px-4 rounded-2xl bg-[#FF7300] hover:bg-[#E66700] text-white text-xs font-bold flex items-center justify-center gap-2 active:scale-[0.97] transition-all"
                  >
                    <QrCode className="w-4 h-4" />
                    <span>Simulate QR Boarding Scan</span>
                  </button>
                  <button
                    type="button"
                    onClick={simulateCampusGateCheckIn}
                    className="w-full min-h-[44px] px-4 rounded-2xl bg-[#1C1917] hover:bg-[#292524] text-white text-xs font-bold flex items-center justify-center gap-2 active:scale-[0.97] transition-all"
                  >
                    <CheckCircle2 className="w-4 h-4 text-[#D3D405]" />
                    <span>Simulate Campus Gate Check-In</span>
                  </button>
                  <button
                    type="button"
                    onClick={toggleVanDelayAlert}
                    className="w-full min-h-[44px] px-4 rounded-2xl bg-[#D3D405] hover:bg-[#C6C704] text-[#1C1917] text-xs font-extrabold flex items-center justify-center gap-2 active:scale-[0.97] transition-all"
                  >
                    <AlertTriangle className="w-4 h-4" />
                    <span>
                      {state.vanTracker.delayAlertActive
                        ? 'Dismiss Delay Alert'
                        : 'Trigger Delay Alert (+8 mins)'}
                    </span>
                  </button>
                </div>
              )}
            </section>
          </div>
        </div>
      </div>
    );
  }

  // TAB 3 (HOSTELLER ONLY): PASSES (Gate Pass & Call Scheduler)
  if (activeTab === 'passes' && isHosteller) {
    return (
      <div className="px-4 lg:px-0 pt-5 lg:pt-2 pb-4 space-y-5">
        <section className="flex items-end justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-[#6B655E]">
              {student.name} · {student.house}
            </p>
            <h1 className="text-[26px] lg:text-[28px] font-extrabold tracking-tight text-[#1C1917] leading-tight mt-0.5">
              Gate & Calls
            </h1>
          </div>
          <button
            type="button"
            onClick={handleOpenNewRequest}
            className="min-h-[44px] px-4 py-2 rounded-full bg-[#FF7300] hover:bg-[#E66700] text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 shadow-[0_8px_20px_-6px_rgba(255,115,0,0.45)] active:scale-[0.96] transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>New Pass</span>
          </button>
        </section>

        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {studentRequests.map((req) => {
            const isApproved = req.status === 'Approved';
            const isPending = req.status === 'Pending';
            const StatusIcon = isApproved ? CheckCircle2 : isPending ? Clock : XCircle;
            const statusClass = isApproved
              ? 'bg-[#D3D405] text-[#1C1917]'
              : isPending
              ? 'bg-[#FF7300]/15 text-[#C85600]'
              : 'bg-[#FEE2E2] text-[#991B1B]';

            return (
              <div
                key={req.id}
                className="bg-white/88 backdrop-blur-md rounded-3xl border border-black/[0.05] shadow-[0_8px_28px_-10px_rgba(28,25,23,0.08)] p-5 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs">
                    {req.type === 'Scheduled Call' ? (
                      <Phone className="w-3.5 h-3.5 text-[#FF7300]" />
                    ) : (
                      <DoorOpen className="w-3.5 h-3.5 text-[#FF7300]" />
                    )}
                    <span className="font-bold text-[#1C1917]">{req.type}</span>
                    <span aria-hidden="true" className="text-[#6B655E]">·</span>
                    <span className="text-[#6B655E]">{req.createdAt}</span>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full inline-flex items-center gap-1 text-[11px] font-bold ${statusClass}`}
                  >
                    <StatusIcon className="w-3 h-3" />
                    <span>{req.status}</span>
                  </span>
                </div>

                <div>
                  <p className="text-sm font-bold text-[#1C1917] tabular-nums">
                    {req.dateLabel}
                  </p>
                  <p className="text-xs text-[#6B655E] mt-0.5 tabular-nums">
                    {req.timeWindow} · {req.guardianName}
                  </p>
                </div>

                <p className="text-[13px] text-[#6B655E] leading-relaxed">{req.reason}</p>

                {req.wardenNote && (
                  <div className="pt-3 border-t border-black/[0.05] flex items-start gap-2 text-xs text-[#1C1917]">
                    <Shield className="w-3.5 h-3.5 text-[#FF7300] shrink-0 mt-0.5" />
                    <p className="leading-relaxed">
                      <span className="font-bold">Warden: </span>
                      <span className="text-[#6B655E]">{req.wardenNote}</span>
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </section>

        <AnimatePresence>
          {sheetOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              role="dialog"
              aria-modal="true"
              aria-label="New gate pass or call request"
              onClick={(e) => {
                if (e.target === e.currentTarget) setSheetOpen(false);
              }}
              className="fixed inset-0 md:absolute lg:fixed z-50 bg-[#1C1917]/45 backdrop-blur-[3px] flex items-end lg:items-center justify-center lg:p-6"
            >
              <motion.div
                initial={{ y: '100%' }}
                animate={{ y: 0 }}
                exit={{ y: '100%' }}
                transition={{ type: 'spring', damping: 30, stiffness: 330 }}
                className="w-full max-w-[430px] lg:max-w-lg bg-[#F4ECDC] rounded-t-[30px] lg:rounded-3xl border-t lg:border border-black/10 max-h-[88%] flex flex-col overflow-hidden shadow-2xl"
              >
                <div className="pt-3 pb-3 px-5 flex items-center justify-between border-b border-black/[0.06]">
                  <div>
                    <h2 className="text-base font-bold tracking-tight text-[#1C1917]">
                      New Gate Pass or Call
                    </h2>
                    <p className="text-xs text-[#6B655E]">
                      Syncs immediately to {student.house} Warden
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSheetOpen(false)}
                    aria-label="Close request form"
                    className="min-h-[40px] min-w-[40px] -mr-2 rounded-full flex items-center justify-center text-[#6B655E] hover:bg-black/5"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <form onSubmit={handleSubmitRequest} className="p-5 space-y-4 overflow-y-auto">
                  <div className="grid grid-cols-2 gap-1.5 p-1 bg-white/75 rounded-2xl border border-black/[0.06]">
                    {(['Gate Pass', 'Scheduled Call'] as RequestType[]).map((type) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => handleTypeSwitch(type)}
                        className={`min-h-[40px] rounded-xl text-xs font-bold transition-all ${
                          reqType === type
                            ? 'bg-[#1C1917] text-white shadow-xs'
                            : 'text-[#6B655E] hover:text-[#1C1917]'
                        }`}
                      >
                        {type}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                        Date
                      </label>
                      <input
                        type="text"
                        value={dateLabel}
                        onChange={(e) => setDateLabel(e.target.value)}
                        className="w-full min-h-[44px] px-3.5 rounded-2xl bg-white border border-black/[0.08] text-sm text-[#1C1917] focus:outline-none focus:border-[#FF7300]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                        Time Window
                      </label>
                      <input
                        type="text"
                        value={timeWindow}
                        onChange={(e) => setTimeWindow(e.target.value)}
                        className="w-full min-h-[44px] px-3.5 rounded-2xl bg-white border border-black/[0.08] text-sm text-[#1C1917] focus:outline-none focus:border-[#FF7300]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                        Guardian Name
                      </label>
                      <input
                        type="text"
                        value={guardianName}
                        onChange={(e) => setGuardianName(e.target.value)}
                        className="w-full min-h-[44px] px-3.5 rounded-2xl bg-white border border-black/[0.08] text-sm text-[#1C1917] focus:outline-none focus:border-[#FF7300]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                        Relationship
                      </label>
                      <input
                        type="text"
                        value={guardianRelation}
                        onChange={(e) => setGuardianRelation(e.target.value)}
                        className="w-full min-h-[44px] px-3.5 rounded-2xl bg-white border border-black/[0.08] text-sm text-[#1C1917] focus:outline-none focus:border-[#FF7300]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                      Purpose / Notes
                    </label>
                    <textarea
                      rows={3}
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      placeholder={
                        reqType === 'Gate Pass'
                          ? 'Family visit in Karur; will carry valid photo ID at gate.'
                          : 'Weekly Sunday check-in call with family.'
                      }
                      className="w-full p-3.5 rounded-2xl bg-white border border-black/[0.08] text-sm text-[#1C1917] focus:outline-none focus:border-[#FF7300] resize-none"
                    />
                  </div>

                  {formError && (
                    <p className="text-xs font-semibold text-[#B91C1C]">{formError}</p>
                  )}

                  <button
                    type="submit"
                    className="w-full min-h-[48px] rounded-2xl bg-[#FF7300] hover:bg-[#E66700] text-white text-sm font-bold shadow-[0_8px_20px_-6px_rgba(255,115,0,0.45)] active:scale-[0.97] transition-all"
                  >
                    Submit {reqType}
                  </button>
                </form>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  // TAB 4: PORTFOLIO (Adaptive Hosteller / Day Scholar Holistic Portfolio)
  const mindScore = Math.min(
    100,
    Math.round(examSummary.percentage) + (student.mindBonus ?? 0)
  );
  const houseName = getStudentHouseName(student.house, admissionNo);
  const houseRank = getHouseRank(state.houseLeaderboard, houseName);
  const archeryStats = student.archeryStats;

  return (
    <div className="px-4 lg:px-0 pt-5 lg:pt-2 pb-4 space-y-5 lg:space-y-0 lg:grid lg:grid-cols-12 lg:gap-6 lg:items-start">
      <div className="space-y-5 lg:col-span-5">
        <section className="relative overflow-hidden bg-[#1C1917] text-white rounded-3xl p-5 shadow-[0_16px_38px_-12px_rgba(28,25,23,0.4)]">
          <div
            aria-hidden="true"
            className="absolute -top-12 -right-12 w-40 h-40 rounded-full bg-[#FF7300]/20 blur-2xl pointer-events-none"
          />
          <div className="relative z-10 flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              {student.photoDataUrl && (
                <div className="w-12 h-12 rounded-2xl overflow-hidden border-2 border-[#D3D405]/70 shrink-0">
                  <img
                    src={student.photoDataUrl}
                    alt={student.name}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
              <div className="min-w-0">
                <p className="text-xs text-white/65 truncate">
                  {isHosteller ? `${student.house}` : `Day Scholar · ${activeRoute.vanNumber}`} ·{' '}
                  {student.admissionNo}
                </p>
                <h1 className="text-[24px] font-extrabold tracking-tight leading-tight mt-0.5 truncate">
                  {student.name}
                </h1>
                <p className="text-xs text-white/75 mt-0.5 truncate">
                  {student.academicProfile.classSection}
                </p>
              </div>
            </div>
            <span className="px-3 py-1 rounded-full bg-[#D3D405] text-[#1C1917] text-[11px] font-extrabold shrink-0">
              {isHosteller ? studentRollStatus : activeRoute.name}
            </span>
          </div>

          <div className="relative z-10 mt-5 pt-4 border-t border-white/10 grid grid-cols-3 gap-3">
            <div>
              <p className="text-lg font-extrabold text-[#D3D405] tabular-nums leading-none">
                {student.screenFreeDays}d
              </p>
              <p className="text-[11px] text-white/65 mt-1">Screen-free</p>
            </div>
            <div>
              <p className="text-lg font-extrabold text-white tabular-nums leading-none">
                {student.academicProfile.attendancePercent}%
              </p>
              <p className="text-[11px] text-white/65 mt-1">Attendance</p>
            </div>
            <div>
              <p className="text-lg font-extrabold text-[#FF7300] tabular-nums leading-none">
                {examSummary.grade}
              </p>
              <p className="text-[11px] text-white/65 mt-1">ICSE Grade</p>
            </div>
          </div>
        </section>

        {isHosteller && student.dailyWardenNote && (
          <section className="bg-white/88 backdrop-blur-md rounded-3xl border border-black/[0.05] shadow-[0_8px_28px_-10px_rgba(28,25,23,0.08)] p-5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-[#1C1917]">Houseparent Note</h2>
              <span className="text-xs text-[#6B655E] tabular-nums">
                {student.dailyWardenNoteUpdated}
              </span>
            </div>
            <p className="text-[13.5px] text-[#6B655E] leading-relaxed">
              {student.dailyWardenNote}
            </p>
            <p className="text-xs font-semibold text-[#1C1917] pt-1">
              {student.houseparent} · {student.house}
            </p>
          </section>
        )}
      </div>

      <div className="space-y-5 lg:col-span-7">
        <section className="bg-white/90 backdrop-blur-md rounded-3xl border border-black/[0.05] shadow-[0_8px_28px_-10px_rgba(28,25,23,0.08)] p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold tracking-tight text-[#1C1917]">
                Body, Mind & Soul
              </h2>
              <p className="text-xs text-[#6B655E]">Holistic Gurukula growth index</p>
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

          {/* Live Physics Archery Lab Progress Strip */}
          <div className="pt-3.5 border-t border-black/[0.05] flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-[#1C1917] text-[#D3D405] flex items-center justify-center shrink-0">
                <Target className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="font-bold text-[#1C1917] truncate">
                  Physics Archery Lab · #{houseRank} {houseName}
                </p>
                <p className="text-[11px] text-[#6B655E] tabular-nums">
                  High Score {archeryStats?.highScore ?? 0} pts ·{' '}
                  {(archeryStats?.completedWorlds.length ?? 0)}/{GRAVITY_WORLDS.length} worlds
                </p>
              </div>
            </div>
            {archeryStats?.bestAccuracy ? (
              <span className="px-2.5 py-1 rounded-full bg-[#F4ECDC] text-[#1C1917] text-[10.5px] font-extrabold tabular-nums shrink-0">
                {archeryStats.bestAccuracy}% acc
              </span>
            ) : null}
          </div>
        </section>

        {/* Earned Badges */}
        <section className="space-y-3">
          <div className="flex items-center gap-2 px-1">
            <Award className="w-4 h-4 text-[#FF7300]" />
            <h2 className="text-sm font-bold tracking-tight text-[#1C1917]">
              Gurukul Badges
            </h2>
          </div>
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar lg:flex-wrap lg:overflow-visible pb-0.5">
            {student.badges.map((b) => {
              const isPhysicsArcher = b.title === 'Physics Archer';
              return (
                <div
                  key={b.title}
                  className={`px-3.5 py-2 rounded-2xl shrink-0 flex items-center gap-2 ${
                    isPhysicsArcher
                      ? 'bg-[#D3D405] border border-[#1C1917]/10 shadow-[0_6px_20px_-6px_rgba(211,212,5,0.75)]'
                      : 'bg-white/90 border border-black/[0.05]'
                  }`}
                >
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                      isPhysicsArcher
                        ? 'bg-[#1C1917] text-[#D3D405]'
                        : 'bg-[#D3D405] text-[#1C1917]'
                    }`}
                  >
                    {b.category}
                  </span>
                  <span className="text-xs font-extrabold text-[#1C1917]">
                    {b.title}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        <section className="bg-white/88 backdrop-blur-md rounded-3xl border border-black/[0.05] overflow-hidden">
          <button
            type="button"
            onClick={() => setMentorsExpanded((prev) => !prev)}
            aria-expanded={mentorsExpanded}
            className="w-full p-5 flex items-center justify-between gap-3 text-left active:scale-[0.99] transition-transform"
          >
            <div>
              <h2 className="text-sm font-bold text-[#1C1917]">Weekly Mentor Notes</h2>
              <p className="text-xs text-[#6B655E] mt-0.5">
                {student.weeklyHighlights.length} recent observations
              </p>
            </div>
            <ChevronDown
              className={`w-5 h-5 text-[#6B655E] transition-transform duration-150 ${
                mentorsExpanded ? 'rotate-180 text-[#FF7300]' : ''
              }`}
            />
          </button>

          {mentorsExpanded && (
            <div className="border-t border-black/[0.05] divide-y divide-black/[0.05]">
              {student.weeklyHighlights.map((item) => (
                <div key={item.id} className="px-5 py-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xs font-bold text-[#C85600]">{item.area}</h3>
                    <span className="text-[11px] text-[#6B655E]">{item.mentor}</span>
                  </div>
                  <p className="text-xs text-[#6B655E] leading-relaxed mt-1">
                    {item.detail}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
