import { SchoolAppState, StudentRecord } from '../types';
import { calculateExamSummary } from './grades';

export type RadarTier = 'Thriving' | 'Watchlist' | 'Needs Check-In';

export interface RadarSignalItem {
  code: 'academic' | 'homework' | 'holistic' | 'homesickness';
  label: string;
  detail: string;
}

export interface StudentRadarAssessment {
  student: StudentRecord;
  tier: RadarTier;
  rawTier: RadarTier;
  signals: RadarSignalItem[];
  signalKey: string;
  insight: string;
  averagePercent: number;
  lowestSubjectLabel: string;
  pendingHomeworkCount: number;
  hostelRequestCount: number;
  isCheckedIn: boolean;
  checkedInAt?: string;
  checkedInBy?: string;
}

/**
 * Evaluates a student across 4 live localStorage signals:
 * 1. Academic score trend (latest average < 70% OR any subject < 70%)
 * 2. Pending/overdue homework count (2+ assignments incomplete)
 * 3. Holistic Soul/Mind engagement (Yoga & Meditation streak / soulScore < 75%)
 * 4. Hostel homesickness signal (Hostellers: 2+ Scheduled Calls or 3+ total recent gate-pass/call requests)
 */
export function evaluateStudentRadar(
  student: StudentRecord,
  state: SchoolAppState
): StudentRadarAssessment {
  const signals: RadarSignalItem[] = [];
  const examSummary = calculateExamSummary(student.examResults.subjects);
  const subjects = student.examResults.subjects;

  const lowestSub = subjects.reduce(
    (min, cur) => (cur.score < min.score ? cur : min),
    subjects[0] ?? { subject: 'Science', score: 100, maxScore: 100, remark: '' }
  );
  const lowestSubjectLabel = `${lowestSub.subject} (${lowestSub.score}%)`;

  // Signal 1: Academic dip
  const dippedSubjects = subjects.filter((s) => s.score < 70);
  if (examSummary.percentage < 70 || dippedSubjects.length > 0) {
    const label =
      examSummary.percentage < 70
        ? `Avg ${examSummary.percentage}%`
        : `${lowestSub.subject} ${lowestSub.score}%`;
    const detail =
      dippedSubjects.length > 1
        ? `${dippedSubjects.map((s) => `${s.subject} (${s.score}%)`).join(', ')} dipped below 70%`
        : `${lowestSub.subject} score dipped to ${lowestSub.score}%`;
    signals.push({ code: 'academic', label, detail });
  }

  // Signal 2: Pending/overdue homework (2+ incomplete)
  const relevantHomework = state.homework.filter(
    (h) => h.target === 'all' || h.target === student.admissionNo
  );
  const pendingHomeworkCount = relevantHomework.filter(
    (h) => !h.completedBy?.[student.admissionNo]
  ).length;

  if (pendingHomeworkCount >= 2) {
    signals.push({
      code: 'homework',
      label: `${pendingHomeworkCount} Pending HW`,
      detail: `${pendingHomeworkCount} incomplete assignments`,
    });
  }

  // Signal 3: Holistic Soul/Mind engagement (Yoga/Meditation streak < 75%)
  if (student.soulScore < 75) {
    signals.push({
      code: 'holistic',
      label: `Yoga/Soul ${student.soulScore}%`,
      detail: `Yoga & mindfulness engagement dipped to ${student.soulScore}%`,
    });
  }

  // Signal 4: Hostel homesickness signal (Hostellers only)
  const studentRequests = state.requests.filter(
    (r) => r.admissionNo === student.admissionNo
  );
  const callRequestCount = studentRequests.filter(
    (r) => r.type === 'Scheduled Call'
  ).length;
  const hostelRequestCount = studentRequests.length;

  if (
    student.residencyType === 'hosteller' &&
    (callRequestCount >= 2 || hostelRequestCount >= 3)
  ) {
    signals.push({
      code: 'homesickness',
      label: `${hostelRequestCount} Home Requests`,
      detail: `${hostelRequestCount} recent parent call / gate-pass requests`,
    });
  }

  const signalKey = signals
    .map((s) => `${s.code}:${s.label}`)
    .sort()
    .join('|');

  let rawTier: RadarTier = 'Thriving';
  if (signals.length >= 3 || examSummary.percentage < 60) {
    rawTier = 'Needs Check-In';
  } else if (signals.length >= 1) {
    rawTier = 'Watchlist';
  }

  const isCheckedIn =
    rawTier !== 'Thriving' &&
    Boolean(
      student.mentorCheckIn &&
        student.mentorCheckIn.resolvedSignalKey === signalKey
    );

  const tier: RadarTier = isCheckedIn ? 'Thriving' : rawTier;

  let insight = 'Steady academics, homework completion, and balanced Gurukula engagement.';
  if (isCheckedIn && student.mentorCheckIn) {
    insight = `Mentor check-in logged (${student.mentorCheckIn.checkedInAt}) by ${student.mentorCheckIn.checkedInBy}.`;
  } else if (signals.length > 0) {
    const academicSig = signals.find((s) => s.code === 'academic');
    const hwSig = signals.find((s) => s.code === 'homework');
    const holisticSig = signals.find((s) => s.code === 'holistic');
    const homeSig = signals.find((s) => s.code === 'homesickness');

    if (academicSig && hwSig) {
      insight = `Attention Needed: ${lowestSub.subject} score dipped (${lowestSub.score}%) alongside ${pendingHomeworkCount} pending assignments — suggest a 10-min mentor check-in.`;
    } else if (homeSig && (academicSig || holisticSig)) {
      insight = `Hostel Support: Frequent home call/pass requests paired with ${academicSig ? `${lowestSub.subject} dip` : 'lower yoga participation'} — warm houseparent chat advised.`;
    } else if (academicSig) {
      insight = `Academic Watch: ${academicSig.detail} — schedule a calm concept recap before Term II.`;
    } else if (hwSig) {
      insight = `Study Pace: ${pendingHomeworkCount} pending assignments — check in during evening study hour.`;
    } else if (holisticSig) {
      insight = `Well-Being Dip: ${holisticSig.detail} — encourage gentle dawn pranayama and peer activity.`;
    } else if (homeSig) {
      insight = `Homesickness Cue: ${homeSig.detail} — coordinate a reassuring mentor & parent touchpoint.`;
    }
  }

  return {
    student,
    tier,
    rawTier,
    signals,
    signalKey,
    insight,
    averagePercent: examSummary.percentage,
    lowestSubjectLabel,
    pendingHomeworkCount,
    hostelRequestCount,
    isCheckedIn,
    checkedInAt: student.mentorCheckIn?.checkedInAt,
    checkedInBy: student.mentorCheckIn?.checkedInBy,
  };
}

export function evaluateCohortRadar(
  state: SchoolAppState,
  scope: 'all' | 'hosteller'
): StudentRadarAssessment[] {
  const list = Object.values(state.students).filter((s) =>
    scope === 'hosteller' ? s.residencyType === 'hosteller' : true
  );
  const assessments = list.map((s) => evaluateStudentRadar(s, state));

  const priority: Record<RadarTier, number> = {
    'Needs Check-In': 0,
    Watchlist: 1,
    Thriving: 2,
  };

  return assessments.sort((a, b) => {
    const diff = priority[a.tier] - priority[b.tier];
    if (diff !== 0) return diff;
    return b.signals.length - a.signals.length;
  });
}
