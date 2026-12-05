import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Activity,
  ChevronDown,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  ShieldAlert,
  Loader2,
} from 'lucide-react';
import { useSchool } from '../context/SchoolContext';
import { VAN_ROUTES } from '../data/initialState';
import {
  RadarTier,
  StudentRadarAssessment,
  evaluateCohortRadar,
} from '../utils/wellBeingRadar';

interface WellBeingRadarCardProps {
  viewerRole: 'teacher' | 'warden';
  checkedInByName: string;
}

interface GeneratedPlan {
  summary: string;
  steps: string[];
}

function getTierBadgeStyle(tier: RadarTier): string {
  if (tier === 'Thriving') {
    return 'bg-[#D3D405] text-[#1C1917]';
  }
  if (tier === 'Watchlist') {
    return 'bg-amber-100 text-amber-900 border border-amber-300/70';
  }
  return 'bg-[#FF7300] text-white';
}

export function WellBeingRadarCard({
  viewerRole,
  checkedInByName,
}: WellBeingRadarCardProps) {
  const { state, markMentorCheckIn } = useSchool();
  const scope = viewerRole === 'warden' ? 'hosteller' : 'all';

  const assessments = useMemo(
    () => evaluateCohortRadar(state, scope),
    [state, scope]
  );

  const flaggedCount = assessments.filter((a) => a.tier !== 'Thriving').length;
  const thrivingCount = assessments.length - flaggedCount;

  const [expanded, setExpanded] = useState(true);
  const [plans, setPlans] = useState<Record<string, GeneratedPlan>>({});
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [planErrors, setPlanErrors] = useState<Record<string, string>>({});

  const handleGeneratePlan = async (item: StudentRadarAssessment) => {
    const adm = item.student.admissionNo;
    setLoadingId(adm);
    setPlanErrors((prev) => ({ ...prev, [adm]: '' }));

    const route = VAN_ROUTES.find((r) => r.id === item.student.vanRouteId);
    const houseOrRoute =
      item.student.residencyType === 'hosteller'
        ? `${item.student.house ?? 'Agni House'}${item.student.dormRoom ? ` (${item.student.dormRoom})` : ''}`
        : `${route?.name ?? 'Karur'} ${route?.vanNumber ?? 'Van'}`;

    try {
      const response = await fetch('/api/mentor-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          viewerRole,
          studentName: item.student.name,
          residencyType: item.student.residencyType,
          houseOrRoute,
          statusLabel: item.tier,
          signals: item.signals.map((s) => s.detail),
          lowestSubject: item.lowestSubjectLabel,
          pendingHomeworkCount: item.pendingHomeworkCount,
          soulScore: item.student.soulScore,
        }),
      });
      const data = (await response.json()) as {
        summary?: string;
        steps?: string[];
        error?: string;
      };
      if (!response.ok || !Array.isArray(data.steps) || data.steps.length === 0) {
        throw new Error(data.error || 'Could not generate a mentor action plan right now.');
      }
      setPlans((prev) => ({
        ...prev,
        [adm]: {
          summary: data.summary || 'Practical 3-step mentor support plan:',
          steps: data.steps ?? [],
        },
      }));
    } catch (err: unknown) {
      setPlanErrors((prev) => ({
        ...prev,
        [adm]:
          err instanceof Error
            ? err.message
            : 'Unable to reach AI advisor right now.',
      }));
    } finally {
      setLoadingId(null);
    }
  };

  return (
    <section className="bg-white/92 backdrop-blur-md rounded-3xl border border-black/[0.06] shadow-[0_10px_30px_-12px_rgba(28,25,23,0.12)] overflow-hidden">
      {/* Collapsible Header */}
      <button
        type="button"
        onClick={() => setExpanded((o) => !o)}
        aria-expanded={expanded}
        className="w-full p-4.5 flex items-center justify-between gap-3 text-left active:scale-[0.99] transition-transform"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-2xl bg-[#1C1917] text-[#D3D405] flex items-center justify-center shrink-0">
            <Activity className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h2 className="text-sm font-extrabold tracking-tight text-[#1C1917] truncate">
                AI Early-Warning Radar
              </h2>
            </div>
            <p className="text-[11.5px] text-[#6B655E] tabular-nums mt-0.5 truncate">
              {flaggedCount > 0
                ? `${flaggedCount} need attention · ${thrivingCount} thriving`
                : `All ${thrivingCount} ${scope === 'hosteller' ? 'boarders' : 'students'} thriving`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span
            className={`px-2.5 py-1 rounded-full text-[10.5px] font-extrabold tabular-nums ${
              flaggedCount > 0
                ? 'bg-[#FF7300]/15 text-[#C85600]'
                : 'bg-[#D3D405] text-[#1C1917]'
            }`}
          >
            {flaggedCount > 0 ? `${flaggedCount} Alert` : 'All Clear'}
          </span>
          <ChevronDown
            className={`w-4.5 h-4.5 text-[#6B655E] transition-transform duration-150 ${
              expanded ? 'rotate-180 text-[#FF7300]' : ''
            }`}
          />
        </div>
      </button>

      {/* Expandable Cohort List */}
      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="border-t border-black/[0.05] divide-y divide-black/[0.05] md:divide-y-0 md:grid md:grid-cols-2 lg:grid-cols-3 md:gap-3.5 md:p-4 md:bg-[#F4ECDC]/35"
          >
            {assessments.map((item) => {
              const adm = item.student.admissionNo;
              const isFlagged = item.tier !== 'Thriving';
              const activePlan = plans[adm];
              const isLoading = loadingId === adm;
              const planError = planErrors[adm];
              const residencyLabel =
                item.student.residencyType === 'hosteller'
                  ? `Hosteller · ${item.student.house ?? 'Agni House'}`
                  : 'Day Scholar';

              return (
                <div
                  key={adm}
                  className="p-4 space-y-3 md:bg-white md:rounded-2xl md:border md:border-black/[0.06] md:shadow-[0_4px_16px_-8px_rgba(28,25,23,0.08)] md:flex md:flex-col md:justify-between"
                >
                  {/* Top Row: Student Name + Pill Classification */}
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#1C1917] truncate">
                        {item.student.name}{' '}
                        <span className="text-[11px] font-normal text-[#6B655E] tabular-nums">
                          · {adm}
                        </span>
                      </p>
                      <p className="text-[11px] text-[#6B655E] mt-0.5 tabular-nums">
                        {residencyLabel} · Avg {item.averagePercent}% · Soul {item.student.soulScore}%
                      </p>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-full text-[10.5px] font-extrabold whitespace-nowrap shrink-0 inline-flex items-center gap-1 ${getTierBadgeStyle(
                        item.tier
                      )}`}
                    >
                      {item.tier === 'Thriving' ? (
                        <CheckCircle2 className="w-3 h-3" />
                      ) : item.tier === 'Watchlist' ? (
                        <AlertTriangle className="w-3 h-3" />
                      ) : (
                        <ShieldAlert className="w-3 h-3" />
                      )}
                      <span>{item.tier}</span>
                    </span>
                  </div>

                  {/* Multi-signal Insight Line */}
                  <p
                    className={`text-xs leading-relaxed ${
                      isFlagged ? 'text-[#1C1917] font-medium' : 'text-[#6B655E]'
                    }`}
                  >
                    {item.insight}
                  </p>

                  {/* Signal Indicators & Mentor Actions for Flagged Students */}
                  {isFlagged && (
                    <>
                      <div className="flex flex-wrap gap-1.5">
                        {item.signals.map((sig) => (
                          <span
                            key={sig.code}
                            className="px-2.5 py-0.5 rounded-full bg-[#F4ECDC] border border-black/[0.06] text-[10.5px] font-bold text-[#1C1917] tabular-nums"
                          >
                            {sig.label}
                          </span>
                        ))}
                      </div>

                      {/* Generated Gemini Mentor Action Plan */}
                      {activePlan && (
                        <div className="rounded-2xl bg-[#1C1917] text-white p-3.5 space-y-2">
                          <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-[#D3D405]">
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>
                              AI Mentor Action Plan ({item.student.residencyType === 'hosteller' ? 'Hosteller' : 'Day Scholar'})
                            </span>
                          </div>
                          <p className="text-xs text-white/85 leading-snug">
                            {activePlan.summary}
                          </p>
                          <ol className="space-y-1.5 pt-1">
                            {activePlan.steps.map((step, idx) => (
                              <li
                                key={idx}
                                className="text-[11.5px] text-white/90 leading-relaxed flex items-start gap-2"
                              >
                                <span className="w-4.5 h-4.5 rounded-full bg-[#FF7300] text-white text-[10px] font-extrabold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                                  {idx + 1}
                                </span>
                                <span>{step}</span>
                              </li>
                            ))}
                          </ol>
                        </div>
                      )}

                      {planError && (
                        <p className="text-[11px] font-semibold text-[#B91C1C]">
                          {planError}
                        </p>
                      )}

                      {/* Action Buttons */}
                      <div className="grid grid-cols-2 gap-2 pt-0.5">
                        <button
                          type="button"
                          disabled={isLoading}
                          onClick={() => handleGeneratePlan(item)}
                          className="min-h-[40px] px-2.5 rounded-xl bg-[#FF7300] hover:bg-[#E66700] disabled:opacity-65 text-white text-[11px] font-extrabold inline-flex items-center justify-center gap-1.5 shadow-[0_6px_16px_-6px_rgba(255,115,0,0.45)] active:scale-[0.97] transition-all"
                        >
                          {isLoading ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                              <span>Drafting...</span>
                            </>
                          ) : (
                            <>
                              <Sparkles className="w-3.5 h-3.5 shrink-0" />
                              <span className="truncate">
                                {activePlan ? 'Refresh Plan' : 'Generate Mentor Action Plan'}
                              </span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            markMentorCheckIn(
                              adm,
                              checkedInByName,
                              item.signalKey,
                              activePlan
                            )
                          }
                          className="min-h-[40px] px-2.5 rounded-xl bg-[#F4ECDC] hover:bg-[#EAE0CC] border border-black/[0.07] text-[#1C1917] text-[11px] font-extrabold inline-flex items-center justify-center gap-1.5 active:scale-[0.97] transition-all"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#1C1917] shrink-0" />
                          <span>Mark Checked-In</span>
                        </button>
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
