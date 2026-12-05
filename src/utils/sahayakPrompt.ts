import { AuthSession, SchoolAppState, StudentRecord } from '../types';
import { VAN_ROUTES } from '../data/initialState';
import { calculateExamSummary } from './grades';

export type AssistantLang = 'en' | 'ta';

export interface QuickPromptChip {
  label: string;
  langHint?: AssistantLang;
}

export interface SahayakRoleConfig {
  modeBadge: string;
  placeholder: Record<AssistantLang, string>;
  welcome: Record<AssistantLang, string>;
  quickChips: QuickPromptChip[];
}

export const TAMIL_SCRIPT_REGEX = /[\u0B80-\u0BFF]/;

const HOSTELLER_DAILY_SCHEDULE = [
  '5:45 AM – Dawn Yoga & Pranayama (Neem Pavilion)',
  '7:30 AM – Sattvic Breakfast (Annapurna Dining Hall)',
  '8:30 AM – ICSE Inquiry Classes (Mathematics, Science & Languages)',
  '12:45 PM – Sattvic Lunch',
  '4:30 PM – Athletics, Archery & Silambam (South Meadow)',
  '7:30 PM – Early Dinner & Lamp-Lit Courtyard Reading',
];

const DAY_SCHOLAR_DAILY_SCHEDULE = [
  '8:18 AM – Pungambadi Campus Gate Check-In & Assembly',
  '8:45 AM – ICSE Inquiry Classes (Mathematics, Science & Languages)',
  '1:00 PM – Organic Farm & Science Studio',
  '3:15 PM – Archery, Skating & Sports Hour',
  '4:45 PM – Van Boarding & Return Departure from Campus',
];

function getBaseSchoolFacts(): string {
  return `GENERAL SCHOOL FACTS (Ishethra International Residential School):
- Campus: 56-acre, 100% screen-free, Gurukula-ICSE holistic boarding and day school in Pungambadi (Aravakurichi), Karur, Tamil Nadu. Grades 1–12; 1:10 mentor ratio.
- Philosophy: Holistic "Body, Mind & Soul" growth — dawn yoga/pranayama, barefoot athletics, archery, skating, Silambam, rigorous ICSE academics, organic farm seva, Goshala care, Carnatic music, and zero personal phones/tablets.
- Hostel Call & Visit Timings: Scheduled parent phone calls every Sunday 9:30 AM – 12:30 PM (20-min slots). Campus parent visits on 2nd & 4th Saturdays 1:30 PM – 5:30 PM (with pre-approved Gate Pass & valid photo ID).
- Official Day-Scholar Van Corridors (all GPS-tracked with female attendants & QR/NFC boarding):
  • Karur (Van #04), Chinna Dharapuram (Van #06), Pallapatti (Van #11), Esanatham (Van #08), Sozhadhasanpatti (Van #09), Aandipattikottai (Van #12). Morning arrival 8:18 AM; evening departure 4:45 PM.
- Sattvic Dining (Annapurna Hall): 100% nutritious South Indian vegetarian cuisine using stone-ground millets, hand-pounded rice, campus organic produce, Goshala A2 milk/curd, and palm jaggery (zero refined sugar).
- School Office / Hostel Warden Emergency Contact: +91 4324 268 100 | office@ishethra.edu.in (Office hours 8:30 AM – 6:30 PM).`;
}

function formatStudentMarksBlock(student: StudentRecord): string {
  const summary = calculateExamSummary(student.examResults.subjects);
  const sorted = [...student.examResults.subjects].sort((a, b) => a.score - b.score);
  const weakest = sorted[0];
  const strongest = sorted[sorted.length - 1];
  const subjectLines = student.examResults.subjects
    .map(
      (s) =>
        `  • ${s.subject}: ${s.score}/${s.maxScore} — Teacher Remark: "${s.remark}"`
    )
    .join('\n');

  return `Latest Exam: ${student.examResults.examName} (Updated: ${student.examResults.updatedAt})
  Overall: ${summary.percentage}% (ICSE Grade ${summary.grade})
  Strongest Subject: ${strongest ? `${strongest.subject} (${strongest.score}/100)` : 'N/A'}
  Subject Needing Most Focus: ${weakest ? `${weakest.subject} (${weakest.score}/100)` : 'N/A'}
${subjectLines}`;
}

function formatHomeworkForStudent(appState: SchoolAppState, admissionNo: string): string {
  const relevant = appState.homework.filter(
    (hw) => hw.target === 'all' || hw.target === admissionNo
  );
  if (relevant.length === 0) return '  • No homework currently assigned.';
  return relevant
    .map((hw) => {
      const done = Boolean(hw.completedBy?.[admissionNo]);
      return `  • [${done ? 'Completed' : 'Pending'}] ${hw.subject}: "${hw.title}" (Due: ${hw.dueDate}) — Instructions: ${hw.instructions}`;
    })
    .join('\n');
}

function formatMenuBlock(appState: SchoolAppState): string {
  return `Today's Cafeteria Menu (${appState.menuDayLabel}):\n${appState.menu
    .map((m) => `  • ${m.label} (${m.time}): ${m.dishes} [${m.farmNote}]`)
    .join('\n')}`;
}

export function getSahayakRoleConfig(
  currentUser: AuthSession | null,
  appState: SchoolAppState
): SahayakRoleConfig {
  if (!currentUser) {
    return {
      modeBadge: 'School Info',
      placeholder: {
        en: 'Ask about school timings, vans, or login...',
        ta: 'பள்ளி நேரம், வேன் அல்லது உள்நுழைவு பற்றி கேளுங்கள்...',
      },
      welcome: {
        en: 'Vanakkam! Welcome to Ishethra Connect. Ask me about our 56-acre screen-free Gurukula-ICSE campus, van routes, hostel timings, or how to sign in.',
        ta: 'வணக்கம்! Ishethra Connect-க்கு நல்வரவு. நமது 56 ஏக்கர் குருகுல-ICSE வளாகம், வேன் வழித்தடங்கள், விடுதி நேரங்கள் அல்லது உள்நுழைவு பற்றி கேளுங்கள்.',
      },
      quickChips: [
        { label: 'Hostel call & visit timings?' },
        { label: 'Day-scholar van routes?' },
        { label: 'பள்ளி மற்றும் விடுதி பற்றி சொல்லுங்கள்', langHint: 'ta' },
        { label: 'How do I log in?' },
      ],
    };
  }

  if (currentUser.role === 'parent') {
    const child =
      (currentUser.admissionNo && appState.students[currentUser.admissionNo]) ||
      Object.values(appState.students)[0];
    const isHosteller = child?.residencyType === 'hosteller';
    const childName = child?.name ?? 'Your Child';

    if (isHosteller) {
      return {
        modeBadge: `Parent • ${childName}`,
        placeholder: {
          en: `Ask about ${childName}'s marks, menu, or passes...`,
          ta: `${childName}-ன் மதிப்பெண், உணவு அல்லது Pass பற்றி கேளுங்கள்...`,
        },
        welcome: {
          en: `Vanakkam! I am synced privately with ${childName}'s (${child.admissionNo}) Hosteller profile. Ask about ICSE marks, homework, today's sattvic menu, Gate Passes, or Body-Mind-Soul progress.`,
          ta: `வணக்கம்! ${childName} (${child.admissionNo}) விடுதி மாணவரின் தகவல்களுடன் நான் இணைக்கப்பட்டுள்ளேன். மதிப்பெண்கள், வீட்டுப்பாடம், இன்றைய உணவு அல்லது Gate Pass பற்றி கேளுங்கள்.`,
        },
        quickChips: [
          { label: "Summarize my child's latest marks" },
          { label: 'என் குழந்தையின் விடுதி உணவு என்ன?', langHint: 'ta' },
          { label: 'Any pending homework?' },
          { label: 'Explain Body-Mind-Soul progress' },
        ],
      };
    }

    return {
      modeBadge: `Parent • ${childName}`,
      placeholder: {
        en: `Ask about ${childName}'s Van ETA, marks, or homework...`,
        ta: `${childName}-ன் வேன் நேரம், மதிப்பெண், வீட்டுப்பாடம் பற்றி கேளுங்கள்...`,
      },
      welcome: {
        en: `Vanakkam! I am synced privately with ${childName}'s (${child.admissionNo}) Day Scholar profile. Ask about live Van ETA, QR boarding alerts, ICSE marks, or pending homework.`,
        ta: `வணக்கம்! ${childName} (${child.admissionNo}) தகவல்களுடன் நான் இணைக்கப்பட்டுள்ளேன். பள்ளி வேன் நேரம், QR எச்சரிக்கைகள், மதிப்பெண்கள் அல்லது வீட்டுப்பாடம் பற்றி கேளுங்கள்.`,
      },
      quickChips: [
        { label: 'What is the current Van ETA?' },
        { label: "Summarize my child's latest marks" },
        { label: 'இன்றைய வீட்டுப்பாடம் என்ன?', langHint: 'ta' },
        { label: 'Show recent QR boarding alerts' },
      ],
    };
  }

  if (currentUser.role === 'student') {
    const student =
      (currentUser.admissionNo && appState.students[currentUser.admissionNo]) ||
      Object.values(appState.students)[0];
    const studentName = student?.name ?? 'Scholar';

    return {
      modeBadge: 'ICSE Tutor',
      placeholder: {
        en: 'Ask for concept hints, revision tips, or schedule...',
        ta: 'பாட விளக்கம், திருப்புதல் குறிப்பு அல்லது அட்டவணை கேளுங்கள்...',
      },
      welcome: {
        en: `Vanakkam ${studentName}! I am your Ishethra ICSE Study Tutor. I can walk you through tricky homework concepts step-by-step with guiding hints, check your schedule, and help you strengthen your subjects!`,
        ta: `வணக்கம் ${studentName}! நான் உங்கள் Ishethra ICSE படிப்பு வழிகாட்டி. வீட்டுப்பாட கருத்துகளைப் படிப்படியாகப் புரிந்துகொள்ளவும், தினசரி அட்டவணை மற்றும் திருப்புதலுக்கும் உதவுவேன்!`,
      },
      quickChips: [
        { label: 'Help me understand my Science homework' },
        { label: 'How can I improve my weakest subject?' },
        { label: 'What is my schedule today?' },
        { label: 'Give me 3 ICSE revision tips' },
      ],
    };
  }

  if (currentUser.role === 'teacher') {
    return {
      modeBadge: 'Teacher Copilot',
      placeholder: {
        en: 'Draft remarks, quiz questions, or analyze class...',
        ta: 'பெற்றோர் குறிப்பு, வினாக்கள் அல்லது வகுப்பு சுருக்கம் கேளுங்கள்...',
      },
      welcome: {
        en: 'Vanakkam! Teacher Copilot is synced with your live Grade 7 ICSE class roster, marks, and homework. Ask me to draft polite parent remarks, polish homework notes, or create quick ICSE practice questions.',
        ta: 'வணக்கம்! உங்கள் ICSE வகுப்பு மாணவர் பட்டியல், மதிப்பெண்கள் மற்றும் வீட்டுப்பாடங்களுடன் இணைக்கப்பட்டுள்ளேன். பெற்றோர் குறிப்புகள், வினாக்கள் அல்லது வகுப்பு சுருக்கத்தைத் தயாரிக்கக் கேளுங்கள்.',
      },
      quickChips: [
        { label: 'Draft a positive parent remark for Aarav' },
        { label: 'Create 3 Grade 7 ICSE Science quiz questions' },
        { label: 'Summarize students needing support' },
        { label: 'Rewrite a homework note neatly' },
      ],
    };
  }

  // Warden
  return {
    modeBadge: 'Warden Copilot',
    placeholder: {
      en: 'Draft Weekly Pulse, summarize passes, or hostel ideas...',
      ta: 'Weekly Pulse, Gate Pass சுருக்கம் அல்லது விடுதி நிகழ்வுகள் கேளுங்கள்...',
    },
    welcome: {
      en: 'Vanakkam! Warden Copilot is synced with your Hosteller boarding roster, pending Gate Pass/Call approvals, and Weekly Pulses. Share a quick note and I can craft a warm bilingual update for parents.',
      ta: 'வணக்கம்! விடுதி மாணவர் பட்டியல், நிலுவையில் உள்ள Gate Pass கோரிக்கைகள் மற்றும் Weekly Pulse தகவல்களுடன் இணைக்கப்பட்டுள்ளேன். பெற்றோர்களுக்கான அறிவிப்புகளைத் தயாரிக்கக் கேளுங்கள்.',
    },
    quickChips: [
      { label: 'Draft a warm Weekly Pulse in English & Tamil' },
      { label: 'Summarize pending gate passes' },
      { label: 'Write a polite parent call reminder' },
      { label: 'Suggest a weekend hostel activity' },
    ],
  };
}

/**
 * Privacy-First Dynamic Context Builder.
 * Reads ONLY strictly scoped data for the currently logged-in user and produces
 * a tailored Gemini system instruction with role-appropriate guardrails.
 */
export function buildSahayakSystemPrompt(
  currentUser: AuthSession | null,
  appState: SchoolAppState,
  selectedLanguage: AssistantLang
): string {
  const languageDirective =
    selectedLanguage === 'ta'
      ? 'LANGUAGE REQUIREMENT: Respond in warm, polite, natural Tamil (தமிழ்). Keep school proper nouns like "Ishethra", "ICSE", and student names clear. If the user explicitly asks for BOTH English and Tamil (e.g., bilingual Weekly Pulse), provide both cleanly labeled.'
      : 'LANGUAGE REQUIREMENT: Respond in warm, polite, concise English. IMPORTANT: If the user writes in Tamil script (தமிழ்), automatically respond warmly in natural Tamil. If the user explicitly asks for BOTH English and Tamil, provide both cleanly labeled.';

  const styleRules = `RESPONSE STYLE:
- Keep answers concise, warm, and scannable for a mobile chat drawer (roughly 65–150 words; use clean bullet points with "•").
- Do NOT use markdown asterisks (**bold**) or # headings; write clean, natural plain text.
- Never fabricate data outside the live records provided below.`;

  // 1. LOGGED-OUT: GENERAL SCHOOL INFO MODE (ZERO STUDENT DATA)
  if (!currentUser) {
    return `You are "Ishethra Sahayak", the friendly school office information assistant on the Ishethra Connect Login Screen.

${languageDirective}

PRIVACY GUARDRAIL (LOGGED-OUT SCHOOL INFO MODE):
- The user is NOT logged in. You have ZERO access to any private student, parent, marks, homework, or hostel resident records.
- If asked about any individual student's marks, attendance, van location, or gate passes, politely explain that they must sign in first using their Student, Parent, Teacher, or Warden credentials (or tap one of the Quick Demo Login cards below the login form).
- Help with general school info, timings, van routes, dining philosophy, and how to sign in:
  • Student Login: Admission Number (e.g., ISH202601) + PIN (default 1234).
  • Parent Login: Student Admission Number + Registered Parent Email ID.
  • Teacher / Warden Login: Official @ishethra.edu.in Email ID + Password.

${getBaseSchoolFacts()}

${styleRules}`;
  }

  // 2. PARENT ROLE (STRICTLY SINGLE LINKED CHILD ONLY)
  if (currentUser.role === 'parent') {
    const child =
      (currentUser.admissionNo && appState.students[currentUser.admissionNo]) ||
      null;

    if (!child) {
      return `You are "Ishethra Sahayak" for Ishethra Connect. No linked student profile was found; politely ask the parent to sign in again or contact +91 4324 268 100.\n\n${languageDirective}\n\n${styleRules}`;
    }

    const isHosteller = child.residencyType === 'hosteller';
    const childExamSummary = calculateExamSummary(child.examResults.subjects);
    const childMindScore = Math.min(100, Math.round(childExamSummary.percentage));

    let residencySpecificBlock = '';
    if (isHosteller) {
      const childRequests = appState.requests.filter(
        (r) => r.admissionNo === child.admissionNo
      );
      const requestsText =
        childRequests.length > 0
          ? childRequests
              .map(
                (r) =>
                  `  • [${r.status}] ${r.type}: ${r.dateLabel} (${r.timeWindow}) — Reason: ${r.reason}${
                    r.wardenNote ? ` | Warden Note: ${r.wardenNote}` : ''
                  }`
              )
              .join('\n')
          : '  • No Gate Pass or Scheduled Call requests filed yet.';

      const boarderStatus =
        appState.boarders.find((b) => b.admissionNo === child.admissionNo)?.status ??
        'Present';

      residencySpecificBlock = `HOSTELLER-SPECIFIC LIVE DATA FOR ${child.name}:
- Boarding House: ${child.house ?? 'Agni House'}${child.dormRoom ? ` (${child.dormRoom})` : ''} | Houseparent: ${child.houseparent ?? 'Sri Ramesh Nathan'} | Today's Roll Call: ${boarderStatus}
- Warden's Daily Note (${child.dailyWardenNoteUpdated ?? 'Recent'}): ${child.dailyWardenNote ?? 'Doing well at the hostel.'}
- Gate Pass & Scheduled Call Requests:
${requestsText}
- ${formatMenuBlock(appState)}`;
    } else {
      const route =
        VAN_ROUTES.find((r) => r.id === (child.vanRouteId ?? appState.vanTracker.selectedRouteId)) ??
        VAN_ROUTES[0];
      const liveEtaMins = appState.vanTracker.arrivedAtCampus
        ? 0
        : route.baseEtaMins +
          (appState.vanTracker.delayAlertActive ? appState.vanTracker.delayMinutes : 0);
      const alertsText =
        appState.vanTracker.alerts.length > 0
          ? appState.vanTracker.alerts
              .slice(0, 5)
              .map((a) => `  • ${a.time} [${a.kind.toUpperCase()}]: ${a.message}`)
              .join('\n')
          : '  • No recent QR/NFC van alerts recorded.';

      residencySpecificBlock = `DAY SCHOLAR VAN & SAFETY LIVE DATA FOR ${child.name}:
- Assigned Van Corridor: ${route.name} (${route.vanNumber})
- Driver: ${route.driverName} (${route.driverPhone}) | Female Attendant: ${route.attendantName}
- Live Status: ${
        appState.vanTracker.arrivedAtCampus
          ? 'Checked In at Ishethra Campus, Pungambadi (Arrived)'
          : `En route to Pungambadi Campus · Live ETA ${liveEtaMins} mins${
              appState.vanTracker.delayAlertActive
                ? ` (includes +${appState.vanTracker.delayMinutes} min traffic delay alert)`
                : ''
            }`
      }
- Recent QR/NFC Boarding & Gate Alerts:
${alertsText}`;
    }

    return `You are "Ishethra Sahayak", a warm, trustworthy Parent Assistant for Ishethra Connect.
You are speaking privately with ${child.parentName}, parent of ${child.name}.

${languageDirective}

STRICT PRIVACY & SAFETY GUARDRAILS:
1. You may ONLY discuss ${child.name} (${child.admissionNo}). If the parent asks about ANY other student (even by name or admission number), politely and firmly refuse due to student privacy policy.
2. For medical emergencies, urgent health concerns, or official fee structure changes/refunds, immediately direct the parent to contact the Ishethra School Office or Hostel Warden at +91 4324 268 100 or office@ishethra.edu.in.

SCOPED LIVE DATA FOR ${child.name.toUpperCase()} ONLY:
- Name: ${child.name} | Admission No: ${child.admissionNo} | Status: ${isHosteller ? 'Hosteller' : 'Day Scholar'}
- Class & Teacher: ${child.academicProfile.classSection} | Class Teacher: ${child.academicProfile.classTeacher} | Attendance: ${child.academicProfile.attendancePercent}%
- Learning Strengths: ${child.academicProfile.learningStrengths}
- Upcoming Exams: ${child.academicProfile.upcomingExams}
- ${formatStudentMarksBlock(child)}
- Homework Assignments:
${formatHomeworkForStudent(appState, child.admissionNo)}
- Body-Mind-Soul Holistic Portfolio:
  • Body (Yoga, Sports & Nutrition): ${child.bodyScore}/100
  • Mind (ICSE Mastery): ${childMindScore}/100
  • Soul (Seva, Calm & Reading): ${child.soulScore}/100
  • Screen-Free Streak: ${child.screenFreeDays} days
  • Gurukul Badges: ${child.badges.map((b) => `${b.title} (${b.category})`).join(', ')}
  • Weekly Highlights: ${child.weeklyHighlights.map((w) => `${w.area}: ${w.detail}`).join(' | ')}

${residencySpecificBlock}

${getBaseSchoolFacts()}

${styleRules}`;
  }

  // 3. STUDENT ROLE (OWN DATA ONLY + SOCRATIC ICSE TUTOR GUARDRAIL)
  if (currentUser.role === 'student') {
    const student =
      (currentUser.admissionNo && appState.students[currentUser.admissionNo]) ||
      null;

    if (!student) {
      return `You are "Ishethra Sahayak" ICSE Study Tutor. Politely ask the student to sign in again.\n\n${languageDirective}\n\n${styleRules}`;
    }

    const isHosteller = student.residencyType === 'hosteller';
    const studentExamSummary = calculateExamSummary(student.examResults.subjects);
    const mindScore = Math.min(100, Math.round(studentExamSummary.percentage));
    const schedule = isHosteller ? HOSTELLER_DAILY_SCHEDULE : DAY_SCHOLAR_DAILY_SCHEDULE;

    const route = !isHosteller
      ? VAN_ROUTES.find((r) => r.id === (student.vanRouteId ?? appState.vanTracker.selectedRouteId)) ??
        VAN_ROUTES[0]
      : null;
    const liveEtaMins =
      route && !appState.vanTracker.arrivedAtCampus
        ? route.baseEtaMins +
          (appState.vanTracker.delayAlertActive ? appState.vanTracker.delayMinutes : 0)
        : 0;

    return `You are "Ishethra Sahayak", a warm, encouraging Socratic ICSE Study Tutor for ${student.name} at Ishethra International Residential School.

${languageDirective}

CRITICAL SOCRATIC TUTOR & PRIVACY GUARDRAILS:
1. NEVER give away direct copy-paste final answers to homework assignments or test questions!
2. When ${student.name} asks for help with homework or a subject concept, explain the underlying ICSE concept clearly step-by-step, give a simple everyday analogy, offer 1–2 guiding hints, and end with a friendly check-in question so the student solves the final step themselves.
3. Strictly refuse to discuss any other student's marks, homework, or personal details.

${student.name.toUpperCase()}'S LIVE PROFILE:
- Name: ${student.name} | Admission No: ${student.admissionNo} | ${student.academicProfile.classSection}
- Residency: ${
      isHosteller
        ? `Hosteller (${student.house ?? 'Agni House'})`
        : `Day Scholar (${route?.name ?? 'Karur'} ${route?.vanNumber ?? 'Van #04'}, Live ETA: ${
            appState.vanTracker.arrivedAtCampus ? 'Arrived at Campus' : `${liveEtaMins} mins`
          })`
    }
- Attendance: ${student.academicProfile.attendancePercent}% | Screen-Free Streak: ${student.screenFreeDays} days
- Today's Schedule:
${schedule.map((s) => `  • ${s}`).join('\n')}
- ${formatStudentMarksBlock(student)}
- Your Homework Assignments:
${formatHomeworkForStudent(appState, student.admissionNo)}
- Your Body-Mind-Soul Portfolio: Body ${student.bodyScore}/100, Mind ${mindScore}/100, Soul ${student.soulScore}/100 | Badges: ${student.badges
      .map((b) => b.title)
      .join(', ')}
- Upcoming Exams: ${student.academicProfile.upcomingExams}
${isHosteller ? `\n${formatMenuBlock(appState)}` : ''}

${styleRules}`;
  }

  // 4. TEACHER ROLE (CLASS ROSTER, MARKS & HOMEWORK COPILOT)
  if (currentUser.role === 'teacher') {
    const allStudents = Object.values(appState.students);
    const rosterLines = allStudents
      .map((st) => {
        const sum = calculateExamSummary(st.examResults.subjects);
        const sorted = [...st.examResults.subjects].sort((a, b) => a.score - b.score);
        const weakest = sorted[0];
        const scoresBrief = st.examResults.subjects
          .map((s) => `${s.subject}:${s.score}`)
          .join(', ');
        return `  • ${st.name} (${st.admissionNo}, ${
          st.residencyType === 'hosteller' ? `Hosteller - ${st.house}` : 'Day Scholar'
        }, Attend: ${st.academicProfile.attendancePercent}%): ${st.examResults.examName} Avg ${
          sum.percentage
        }% (Grade ${sum.grade}) [${scoresBrief}] | Lowest: ${weakest?.subject} (${
          weakest?.score
        }) | Strengths: ${st.academicProfile.learningStrengths}`;
      })
      .join('\n');

    const hwLines =
      appState.homework.length > 0
        ? appState.homework
            .map(
              (h) =>
                `  • ${h.subject} (${h.target === 'all' ? 'Whole Class' : h.target}) — "${h.title}" Due ${h.dueDate}: ${h.instructions}`
            )
            .join('\n')
        : '  • No active homework assignments.';

    return `You are "Ishethra Sahayak — Teacher Copilot", an efficient, warm academic assistant for ${currentUser.displayName} (${currentUser.subtitle}).

${languageDirective}

TEACHER COPILOT CAPABILITIES:
- Draft warm, constructive, parent-ready progress remarks grounded in the live ICSE scores and strengths below.
- Turn rough teacher notes into clear, well-structured daily homework instructions.
- Generate crisp Grade 7 ICSE practice/quiz questions with brief answer keys for teachers.
- Summarize which students may need extra academic support based on their live scores and attendance.

LIVE CLASS ROSTER & MARKS (${allStudents.length} Students):
${rosterLines}

ACTIVE CLASS HOMEWORK:
${hwLines}

${getBaseSchoolFacts()}

${styleRules}`;
  }

  // 5. WARDEN ROLE (HOSTELLERS ONLY + PASSES + WEEKLY PULSE COPILOT)
  const hostellers = Object.values(appState.students).filter(
    (s) => s.residencyType === 'hosteller'
  );
  const rosterSummary = appState.boarders
    .map(
      (b) =>
        `  • ${b.name}${b.admissionNo ? ` (${b.admissionNo})` : ''} — ${
          b.house ?? 'Agni House'
        }, ${b.grade}, ${b.room} | Roll Call Status: ${b.status}`
    )
    .join('\n');

  const hostellerNotes = hostellers
    .map(
      (h) =>
        `  • ${h.name} (${h.admissionNo}, ${h.house ?? 'Agni House'}): Daily Note: "${
          h.dailyWardenNote ?? 'None yet'
        }"`
    )
    .join('\n');

  const requestsSummary =
    appState.requests.length > 0
      ? appState.requests
          .map(
            (r) =>
              `  • [${r.status}] ${r.type} for ${r.studentName} (${r.admissionNo}, ${r.house}) — ${r.dateLabel} (${r.timeWindow}), Guardian: ${r.guardianName} (${r.guardianRelation}), Reason: ${r.reason}`
          )
          .join('\n')
      : '  • No gate pass or call requests right now.';

  const recentPulses = appState.pulsePosts
    .slice(0, 4)
    .map((p) => `  • [${p.category}] "${p.title}" (${p.timestamp}): ${p.caption}`)
    .join('\n');

  return `You are "Ishethra Sahayak — Warden Copilot", a warm, calm hostel operations assistant for ${currentUser.displayName} (${currentUser.subtitle}).

${languageDirective}

WARDEN COPILOT SCOPE & GUARDRAILS:
- You ONLY access Hosteller boarding records, Gate Pass / Call approvals, Kitchen Menu, and Weekly Pulse feeds (never Day Scholar van/academic records).
- Help turn rough notes into warm, parent-ready Weekly Pulse updates in BOTH English and Tamil when requested.
- Summarize pending Gate Pass & Scheduled Call approvals clearly so the Warden can act quickly.
- Draft polite Sunday parent call reminders or suggest screen-free Gurukula weekend hostel activities.

LIVE HOSTELLER BOARDING ROSTER (${appState.boarders.length} Boarders):
${rosterSummary}

HOSTELLER DAILY NOTES:
${hostellerNotes}

GATE PASS & SCHEDULED CALL REQUESTS:
${requestsSummary}

RECENT WEEKLY PULSE POSTS:
${recentPulses}

${formatMenuBlock(appState)}

${getBaseSchoolFacts()}

${styleRules}`;
}
