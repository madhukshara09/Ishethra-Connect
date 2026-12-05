import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  AcademicProfile,
  AcademicSubject,
  ArcherySessionResult,
  AuthSession,
  BoarderStatus,
  GatePassRequest,
  GravityWorldId,
  HomeworkAssignment,
  HomeworkTarget,
  HouseBoarder,
  HouseName,
  MealSlot,
  NewStudentInput,
  PulseCategory,
  PulsePost,
  RequestStatus,
  RequestType,
  Role,
  SchoolAppState,
  StudentAdmissionNo,
  StudentRecord,
  SubjectMark,
  VanRouteId,
} from '../types';
import { INITIAL_SCHOOL_STATE, STAFF_ACCOUNTS, VAN_ROUTES } from '../data/initialState';
import { getStudentHouseName } from '../utils/archeryPhysics';

const STORAGE_KEY = 'ishethra_connect_state_v2';
const SESSION_KEY = 'ishethra_connect_session_v2';

interface ToastMessage {
  id: number;
  text: string;
}

interface LoginPayload {
  role: Role;
  admissionNo?: string;
  email?: string;
  password?: string;
}

interface LoginResult {
  ok: boolean;
  error?: string;
}

interface SchoolContextValue {
  state: SchoolAppState;
  session: AuthSession | null;
  toast: ToastMessage | null;
  showToast: (text: string) => void;
  login: (payload: LoginPayload) => LoginResult;
  logout: () => void;
  toggleAppreciatePost: (postId: string) => void;
  addPulsePost: (input: {
    title: string;
    caption: string;
    category: PulseCategory;
    house: string;
    imageUrl?: string;
    visualTone: 'forest' | 'terracotta' | 'slate';
  }) => void;
  deletePulsePost: (postId: string) => void;
  createRequest: (
    admissionNo: StudentAdmissionNo,
    input: {
      type: RequestType;
      dateLabel: string;
      timeWindow: string;
      reason: string;
      guardianName: string;
      guardianRelation: string;
    }
  ) => void;
  updateRequestStatus: (requestId: string, status: RequestStatus, wardenNote?: string) => void;
  updateWardenNote: (admissionNo: StudentAdmissionNo, note: string) => void;
  cycleBoarderStatus: (boarderId: string, nextStatus: BoarderStatus) => void;
  updateMealSlot: (mealId: MealSlot['id'], dishes: string, farmNote: string) => void;
  saveExamResults: (
    admissionNo: StudentAdmissionNo,
    examName: string,
    subjects: SubjectMark[]
  ) => void;
  addHomework: (input: {
    target: HomeworkTarget;
    subject: AcademicSubject;
    title: string;
    dueDate: string;
    instructions: string;
  }) => void;
  deleteHomework: (homeworkId: string) => void;
  toggleHomeworkCompleted: (homeworkId: string, admissionNo: StudentAdmissionNo) => void;
  updateAcademicProfile: (
    admissionNo: StudentAdmissionNo,
    profile: AcademicProfile
  ) => void;
  addStudent: (
    input: NewStudentInput
  ) => { ok: boolean; error?: string; student?: StudentRecord };
  bulkImportStudents: (
    inputs: NewStudentInput[]
  ) => { addedCount: number; skippedCount: number; firstAddedId?: string };
  selectVanRoute: (routeId: VanRouteId) => void;
  simulateQrBoardingScan: () => void;
  simulateCampusGateCheckIn: () => void;
  toggleVanDelayAlert: () => void;
  claimArcherySession: (
    admissionNo: StudentAdmissionNo,
    result: ArcherySessionResult
  ) => { bodyGain: number; mindGain: number; badgeUnlocked: boolean; house: HouseName };
  markMentorCheckIn: (
    admissionNo: StudentAdmissionNo,
    checkedInBy: string,
    resolvedSignalKey: string,
    plan?: { summary: string; steps: string[] }
  ) => void;
  resetDemoData: () => void;
}

const SchoolContext = createContext<SchoolContextValue | null>(null);

function formatClockNow(): string {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function loadInitialState(): SchoolAppState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_SCHOOL_STATE;
    const parsed = JSON.parse(raw) as Partial<SchoolAppState>;
    if (
      !parsed.students ||
      !parsed.students.ISH202601 ||
      !parsed.students.ISH202602 ||
      !Array.isArray(parsed.pulsePosts) ||
      !Array.isArray(parsed.requests) ||
      !Array.isArray(parsed.menu)
    ) {
      return INITIAL_SCHOOL_STATE;
    }
    const parsedStudents = { ...parsed.students };
    let parsedBoarders = Array.isArray(parsed.boarders)
      ? parsed.boarders
      : INITIAL_SCHOOL_STATE.boarders;

    // Gracefully add sample Watchlist student ISH202603 to pre-existing 2-student demo caches
    if (
      Object.keys(parsedStudents).length === 2 &&
      !parsedStudents.ISH202603 &&
      INITIAL_SCHOOL_STATE.students.ISH202603
    ) {
      parsedStudents.ISH202603 = INITIAL_SCHOOL_STATE.students.ISH202603;
      if (!parsedBoarders.some((b) => b.admissionNo === 'ISH202603')) {
        const kabirBoarder = INITIAL_SCHOOL_STATE.boarders.find(
          (b) => b.admissionNo === 'ISH202603'
        );
        if (kabirBoarder) {
          parsedBoarders = [parsedBoarders[0], kabirBoarder, ...parsedBoarders.slice(1)].filter(
            Boolean
          );
        }
      }
    }

    return {
      ...INITIAL_SCHOOL_STATE,
      ...parsed,
      students: parsedStudents,
      homework: Array.isArray(parsed.homework)
        ? parsed.homework
        : INITIAL_SCHOOL_STATE.homework,
      vanTracker: parsed.vanTracker
        ? {
            ...INITIAL_SCHOOL_STATE.vanTracker,
            ...parsed.vanTracker,
            alerts: Array.isArray(parsed.vanTracker.alerts)
              ? parsed.vanTracker.alerts
              : INITIAL_SCHOOL_STATE.vanTracker.alerts,
          }
        : INITIAL_SCHOOL_STATE.vanTracker,
      boarders: parsedBoarders,
      houseLeaderboard:
        parsed.houseLeaderboard && typeof parsed.houseLeaderboard.Agni === 'number'
          ? {
              ...INITIAL_SCHOOL_STATE.houseLeaderboard,
              ...parsed.houseLeaderboard,
            }
          : INITIAL_SCHOOL_STATE.houseLeaderboard,
    };
  } catch {
    return INITIAL_SCHOOL_STATE;
  }
}

function loadInitialSession(): AuthSession | null {
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthSession;
    if (!parsed || !parsed.role || !parsed.displayName) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function SchoolProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<SchoolAppState>(loadInitialState);
  const [session, setSession] = useState<AuthSession | null>(loadInitialSession);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  useEffect(() => {
    try {
      if (session) {
        window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
      } else {
        window.localStorage.removeItem(SESSION_KEY);
      }
    } catch {
      // Ignore storage quota errors
    }
  }, [session]);

  const showToast = useCallback((text: string) => {
    const id = Date.now();
    setToast({ id, text });
    window.setTimeout(() => {
      setToast((current) => (current?.id === id ? null : current));
    }, 3000);
  }, []);

  const login = useCallback(
    (payload: LoginPayload): LoginResult => {
      const normalizedAdm = (payload.admissionNo ?? '').trim().toUpperCase();
      const normalizedEmail = (payload.email ?? '').trim().toLowerCase();
      const password = (payload.password ?? '').trim();

      if (payload.role === 'student') {
        if (!normalizedAdm) {
          return { ok: false, error: 'Please enter your Student Admission Number (e.g., ISH202601).' };
        }
        if (!password) {
          return { ok: false, error: 'Please enter your Password / PIN (demo PIN: 1234).' };
        }
        const student = state.students[normalizedAdm];
        if (!student) {
          return {
            ok: false,
            error: `Admission Number "${normalizedAdm}" was not found. Check your ID or use a Quick Demo account.`,
          };
        }
        if (student.studentPin !== password) {
          return {
            ok: false,
            error: `Incorrect PIN/Password for ${student.admissionNo}. Please check and try again.`,
          };
        }
        const route = VAN_ROUTES.find((r) => r.id === student.vanRouteId);
        const subtitle =
          student.residencyType === 'hosteller'
            ? `Student · ${student.admissionNo} · ${student.house ?? 'Agni House'}`
            : `Student · ${student.admissionNo} · ${route?.name ?? 'Karur'} ${route?.vanNumber ?? 'Van #04'}`;

        if (student.residencyType === 'day-scholar' && student.vanRouteId) {
          const assignedVanId = student.vanRouteId;
          setState((prev) => ({
            ...prev,
            vanTracker: {
              ...prev.vanTracker,
              selectedRouteId: assignedVanId,
              arrivedAtCampus: false,
            },
          }));
        }

        setSession({
          role: 'student',
          displayName: student.name,
          subtitle,
          admissionNo: student.admissionNo,
        });
        showToast(`Welcome back, ${student.name}`);
        return { ok: true };
      }

      if (payload.role === 'parent') {
        if (!normalizedAdm) {
          return { ok: false, error: 'Please enter your child’s Admission Number.' };
        }
        if (!normalizedEmail) {
          return { ok: false, error: 'Please enter your registered Parent Email ID.' };
        }
        const student = state.students[normalizedAdm];
        if (!student) {
          return {
            ok: false,
            error: `Admission Number "${normalizedAdm}" was not found. Check your ID or use a Quick Demo account.`,
          };
        }
        if (student.parentEmail.toLowerCase() !== normalizedEmail) {
          return {
            ok: false,
            error: `Email doesn’t match Admission No ${student.admissionNo}. Expected ${student.parentEmail}.`,
          };
        }
        const residencyLabel =
          student.residencyType === 'hosteller' ? 'Hosteller Parent' : 'Day Scholar Parent';
        if (student.residencyType === 'day-scholar' && student.vanRouteId) {
          const assignedVanId = student.vanRouteId;
          setState((prev) => ({
            ...prev,
            vanTracker: {
              ...prev.vanTracker,
              selectedRouteId: assignedVanId,
              arrivedAtCampus: false,
            },
          }));
        }

        setSession({
          role: 'parent',
          displayName: student.parentName,
          subtitle: `${residencyLabel} · ${student.name} (${student.admissionNo})`,
          admissionNo: student.admissionNo,
          email: student.parentEmail,
        });
        showToast(`Signed in for ${student.name}`);
        return { ok: true };
      }

      if (payload.role === 'teacher') {
        if (!normalizedEmail) {
          return { ok: false, error: 'Please enter your Teacher Email ID.' };
        }
        if (!password) {
          return { ok: false, error: 'Please enter your password.' };
        }
        if (normalizedEmail !== STAFF_ACCOUNTS.teacher.email) {
          return {
            ok: false,
            error: `Unrecognized Teacher email. Use ${STAFF_ACCOUNTS.teacher.email}.`,
          };
        }
        setSession({
          role: 'teacher',
          displayName: STAFF_ACCOUNTS.teacher.displayName,
          subtitle: STAFF_ACCOUNTS.teacher.subtitle,
          email: STAFF_ACCOUNTS.teacher.email,
        });
        showToast(`Welcome, ${STAFF_ACCOUNTS.teacher.displayName}`);
        return { ok: true };
      }

      // Warden
      if (!normalizedEmail) {
        return { ok: false, error: 'Please enter your Warden Email ID.' };
      }
      if (!password) {
        return { ok: false, error: 'Please enter your password.' };
      }
      if (normalizedEmail !== STAFF_ACCOUNTS.warden.email) {
        return {
          ok: false,
          error: `Unrecognized Warden email. Use ${STAFF_ACCOUNTS.warden.email}.`,
        };
      }
      setSession({
        role: 'warden',
        displayName: STAFF_ACCOUNTS.warden.displayName,
        subtitle: STAFF_ACCOUNTS.warden.subtitle,
        email: STAFF_ACCOUNTS.warden.email,
      });
      showToast(`Welcome, ${STAFF_ACCOUNTS.warden.displayName}`);
      return { ok: true };
    },
    [showToast, state.students]
  );

  const logout = useCallback(() => {
    setSession(null);
    showToast('Signed out of Ishethra Connect');
  }, [showToast]);

  const toggleAppreciatePost = useCallback((postId: string) => {
    setState((prev) => ({
      ...prev,
      pulsePosts: prev.pulsePosts.map((post) => {
        if (post.id !== postId) return post;
        const nextLiked = !post.appreciatedByParent;
        return {
          ...post,
          appreciatedByParent: nextLiked,
          appreciations: nextLiked ? post.appreciations + 1 : Math.max(0, post.appreciations - 1),
        };
      }),
    }));
  }, []);

  const addPulsePost = useCallback(
    (input: {
      title: string;
      caption: string;
      category: PulseCategory;
      house: string;
      imageUrl?: string;
      visualTone: 'forest' | 'terracotta' | 'slate';
    }) => {
      const formattedTime = formatClockNow();
      const newPost: PulsePost = {
        id: `post-${Date.now()}`,
        title: input.title.trim(),
        caption: input.caption.trim(),
        category: input.category,
        timestamp: `Just now, ${formattedTime}`,
        author: STAFF_ACCOUNTS.warden.displayName,
        house: input.house,
        imageUrl: input.imageUrl,
        visualTone: input.visualTone,
        appreciations: 1,
        appreciatedByParent: false,
      };
      setState((prev) => ({
        ...prev,
        pulsePosts: [newPost, ...prev.pulsePosts],
      }));
      showToast('Published to Weekly Pulse');
    },
    [showToast]
  );

  const deletePulsePost = useCallback(
    (postId: string) => {
      setState((prev) => ({
        ...prev,
        pulsePosts: prev.pulsePosts.filter((p) => p.id !== postId),
      }));
      showToast('Post removed from Weekly Pulse');
    },
    [showToast]
  );

  const createRequest = useCallback(
    (
      admissionNo: StudentAdmissionNo,
      input: {
        type: RequestType;
        dateLabel: string;
        timeWindow: string;
        reason: string;
        guardianName: string;
        guardianRelation: string;
      }
    ) => {
      setState((prev) => {
        const student = prev.students[admissionNo];
        const newReq: GatePassRequest = {
          id: `req-${Date.now()}`,
          admissionNo,
          studentName: student.name,
          house: student.house ?? 'Agni House',
          type: input.type,
          dateLabel: input.dateLabel.trim(),
          timeWindow: input.timeWindow.trim(),
          reason: input.reason.trim(),
          guardianName: input.guardianName.trim(),
          guardianRelation: input.guardianRelation.trim() || 'Parent',
          status: 'Pending',
          createdAt: 'Just now',
        };
        return {
          ...prev,
          requests: [newReq, ...prev.requests],
        };
      });
      showToast(`${input.type} sent to Warden for approval`);
    },
    [showToast]
  );

  const updateRequestStatus = useCallback(
    (requestId: string, status: RequestStatus, wardenNote?: string) => {
      setState((prev) => ({
        ...prev,
        requests: prev.requests.map((req) =>
          req.id === requestId
            ? {
                ...req,
                status,
                wardenNote: wardenNote?.trim()
                  ? wardenNote.trim()
                  : status === 'Approved'
                  ? 'Approved by Agni House Warden.'
                  : 'Declined — please contact Hostel Office for alternate slot.',
              }
            : req
        ),
      }));
      showToast(`Request marked ${status}`);
    },
    [showToast]
  );

  const updateWardenNote = useCallback(
    (admissionNo: StudentAdmissionNo, note: string) => {
      const time = formatClockNow();
      setState((prev) => {
        const student = prev.students[admissionNo];
        return {
          ...prev,
          students: {
            ...prev.students,
            [admissionNo]: {
              ...student,
              dailyWardenNote: note.trim(),
              dailyWardenNoteUpdated: `Today, ${time}`,
            },
          },
        };
      });
      showToast('Updated Hosteller daily note');
    },
    [showToast]
  );

  const cycleBoarderStatus = useCallback(
    (boarderId: string, nextStatus: BoarderStatus) => {
      setState((prev) => ({
        ...prev,
        boarders: prev.boarders.map((b) => (b.id === boarderId ? { ...b, status: nextStatus } : b)),
      }));
      showToast(`Hostel roll updated to ${nextStatus}`);
    },
    [showToast]
  );

  const updateMealSlot = useCallback(
    (mealId: MealSlot['id'], dishes: string, farmNote: string) => {
      setState((prev) => ({
        ...prev,
        menu: prev.menu.map((meal) =>
          meal.id === mealId
            ? { ...meal, dishes: dishes.trim(), farmNote: farmNote.trim() }
            : meal
        ),
      }));
      showToast('Cafeteria menu synced live');
    },
    [showToast]
  );

  const saveExamResults = useCallback(
    (admissionNo: StudentAdmissionNo, examName: string, subjects: SubjectMark[]) => {
      const time = formatClockNow();
      setState((prev) => {
        const student = prev.students[admissionNo];
        return {
          ...prev,
          students: {
            ...prev.students,
            [admissionNo]: {
              ...student,
              examResults: {
                examName: examName.trim() || 'Unit Test 2',
                updatedAt: `Today, ${time}`,
                subjects: subjects.map((s) => ({
                  ...s,
                  score: Math.max(0, Math.min(100, Math.round(Number(s.score) || 0))),
                  remark: s.remark.trim(),
                })),
              },
            },
          },
        };
      });
      showToast(`ICSE marks saved for ${admissionNo}`);
    },
    [showToast]
  );

  const addHomework = useCallback(
    (input: {
      target: HomeworkTarget;
      subject: AcademicSubject;
      title: string;
      dueDate: string;
      instructions: string;
    }) => {
      const time = formatClockNow();
      const item: HomeworkAssignment = {
        id: `hw-${Date.now()}`,
        target: input.target,
        subject: input.subject,
        title: input.title.trim(),
        dueDate: input.dueDate.trim(),
        instructions: input.instructions.trim(),
        assignedAt: `Just now, ${time}`,
        isNew: true,
        completedBy: {},
      };
      setState((prev) => ({
        ...prev,
        homework: [item, ...prev.homework],
      }));
      const targetLabel =
        input.target === 'all' ? 'Whole Class' : input.target;
      showToast(`Homework published to ${targetLabel}`);
    },
    [showToast]
  );

  const deleteHomework = useCallback(
    (homeworkId: string) => {
      setState((prev) => ({
        ...prev,
        homework: prev.homework.filter((h) => h.id !== homeworkId),
      }));
      showToast('Assignment removed');
    },
    [showToast]
  );

  const toggleHomeworkCompleted = useCallback(
    (homeworkId: string, admissionNo: StudentAdmissionNo) => {
      setState((prev) => ({
        ...prev,
        homework: prev.homework.map((h) => {
          if (h.id !== homeworkId) return h;
          const nextDone = !h.completedBy?.[admissionNo];
          return {
            ...h,
            isNew: false,
            completedBy: {
              ...h.completedBy,
              [admissionNo]: nextDone,
            },
          };
        }),
      }));
    },
    []
  );

  const updateAcademicProfile = useCallback(
    (admissionNo: StudentAdmissionNo, profile: AcademicProfile) => {
      const clampedAttendance = Math.max(
        0,
        Math.min(100, Math.round(Number(profile.attendancePercent) || 0))
      );
      setState((prev) => {
        const student = prev.students[admissionNo];
        return {
          ...prev,
          students: {
            ...prev.students,
            [admissionNo]: {
              ...student,
              academicProfile: {
                ...profile,
                attendancePercent: clampedAttendance,
              },
            },
          },
        };
      });
      showToast(`Profile synced for ${admissionNo}`);
    },
    [showToast]
  );

  const buildStudentRecord = useCallback((input: NewStudentInput): StudentRecord => {
    const admissionNo = input.admissionNo.trim().toUpperCase();
    const fullName = input.fullName.trim();
    const gradeSection = input.gradeSection.trim() || 'Grade 7 · Section A (ICSE)';
    const shortGradeMatch = /^(Grade\s*\d+)/i.exec(gradeSection);
    const shortGrade = shortGradeMatch ? shortGradeMatch[1] : 'Grade 7';
    const isHosteller = input.residencyType === 'hosteller';
    const fallbackHouses = ['Agni House', 'Vayu House', 'Prithvi House', 'Akash House'];
    const houseHash = admissionNo
      .split('')
      .reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
    const houseName =
      input.house?.trim() ||
      (isHosteller ? 'Agni House' : fallbackHouses[houseHash % fallbackHouses.length]);
    const dormRoom = isHosteller ? input.dormRoom?.trim() || 'Room 108' : undefined;
    const vanRouteId = !isHosteller ? input.vanRouteId ?? 'karur' : undefined;
    const attendance = Math.max(
      0,
      Math.min(100, Math.round(Number(input.attendancePercent) || 95))
    );
    const timeNow = formatClockNow();

    return {
      admissionNo,
      studentPin: input.studentPin.trim() || '1234',
      name: fullName,
      photoDataUrl: input.photoDataUrl,
      grade: shortGrade,
      board: 'ICSE',
      residencyType: input.residencyType,
      house: houseName,
      dormRoom,
      houseparent: isHosteller ? STAFF_ACCOUNTS.warden.displayName : undefined,
      vanRouteId,
      parentName: input.parentName?.trim() || `Parent of ${fullName}`,
      parentEmail: input.parentEmail.trim().toLowerCase(),
      parentPhone: input.parentPhone?.trim() || undefined,
      academicDocument: input.academicDocument,
      screenFreeDays: isHosteller ? 14 : 10,
      bodyScore: 90,
      soulScore: 92,
      badges: isHosteller
        ? [
            { title: 'New Gurukula Scholar', category: 'Soul' },
            { title: houseName ?? 'Agni House', category: 'Campus' },
            { title: 'Dawn Yoga', category: 'Body' },
          ]
        : [
            { title: 'New ICSE Scholar', category: 'Mind' },
            { title: 'Green Commuter', category: 'Campus' },
            { title: 'Outdoor Athletics', category: 'Body' },
          ],
      dailyWardenNote: isHosteller
        ? `${fullName} settled comfortably into ${houseName} (${dormRoom}) and joined evening courtyard reading with enthusiasm.`
        : undefined,
      dailyWardenNoteUpdated: isHosteller ? `Today, ${timeNow}` : undefined,
      weeklyHighlights: [
        {
          id: `wh-${admissionNo}-1`,
          area: 'ICSE Classroom Onboarding',
          detail:
            input.learningStrengths?.trim() ||
            'Settling warmly into inquiry-led ICSE classes and screen-free study routines.',
          mentor: STAFF_ACCOUNTS.teacher.displayName,
        },
        {
          id: `wh-${admissionNo}-2`,
          area: isHosteller ? 'Gurukula Hostel Orientation' : 'Campus Sports & Clubs',
          detail: isHosteller
            ? `Joined morning Suryanamaskar and ${houseName} evening study circle.`
            : 'Joined afternoon barefoot grass-track athletics and creative workshop.',
          mentor: isHosteller ? STAFF_ACCOUNTS.warden.displayName : 'Coach Murugan',
        },
      ],
      academicProfile: {
        studentName: fullName,
        rollNo: input.rollNo.trim() || admissionNo,
        classSection: gradeSection,
        classTeacher: STAFF_ACCOUNTS.teacher.displayName,
        attendancePercent: attendance,
        learningStrengths:
          input.learningStrengths?.trim() ||
          'Curiosity-driven learner participating well in classroom discussions and practical labs.',
        upcomingExams:
          'Term II Assessments · Mon, 14 Dec – Fri, 18 Dec (Mathematics, Science, English, Tamil, Social Studies)',
      },
      examResults: {
        examName: 'Unit Test 2',
        updatedAt: `Today, ${timeNow}`,
        subjects: [
          { subject: 'Mathematics', score: 85, maxScore: 100, remark: 'Steady conceptual grasp.' },
          { subject: 'Science', score: 88, maxScore: 100, remark: 'Active in lab inquiry.' },
          { subject: 'English', score: 86, maxScore: 100, remark: 'Clear written expression.' },
          { subject: 'Tamil', score: 87, maxScore: 100, remark: 'Good reading fluency.' },
          { subject: 'Social Studies', score: 84, maxScore: 100, remark: 'Thoughtful class notes.' },
        ],
      },
    };
  }, []);

  const addStudent = useCallback(
    (input: NewStudentInput): { ok: boolean; error?: string; student?: StudentRecord } => {
      const normalizedAdm = input.admissionNo.trim().toUpperCase();
      if (!input.fullName.trim()) {
        return { ok: false, error: 'Please enter the student’s full name.' };
      }
      if (!normalizedAdm) {
        return { ok: false, error: 'Please enter a unique Admission Number (e.g., ISH202603).' };
      }
      if (state.students[normalizedAdm]) {
        return {
          ok: false,
          error: `Admission Number "${normalizedAdm}" already exists. Please enter a unique ID.`,
        };
      }
      if (!input.parentEmail.trim() || !input.parentEmail.includes('@')) {
        return { ok: false, error: 'Please enter a valid Parent Email ID for Parent login.' };
      }
      if (!input.studentPin.trim()) {
        return { ok: false, error: 'Please set a default Student PIN / Password.' };
      }

      const record = buildStudentRecord({ ...input, admissionNo: normalizedAdm });
      const newBoarder: HouseBoarder | null =
        record.residencyType === 'hosteller'
          ? {
              id: `b-${record.admissionNo}`,
              admissionNo: record.admissionNo,
              name: record.name,
              grade: record.grade,
              house: record.house ?? 'Agni House',
              room: record.dormRoom ?? 'Room 108',
              status: 'Present',
              isPrimaryDemoStudent: true,
            }
          : null;

      setState((prev) => ({
        ...prev,
        students: {
          ...prev.students,
          [record.admissionNo]: record,
        },
        boarders: newBoarder ? [newBoarder, ...prev.boarders] : prev.boarders,
      }));

      showToast(
        `Added ${record.name} (${record.admissionNo}) · Ready for Login${
          newBoarder ? ' & Warden Roster' : ''
        }`
      );
      return { ok: true, student: record };
    },
    [buildStudentRecord, showToast, state.students]
  );

  const bulkImportStudents = useCallback(
    (inputs: NewStudentInput[]) => {
      const createdRecords: StudentRecord[] = [];
      const createdBoarders: HouseBoarder[] = [];
      const existing = new Set(Object.keys(state.students));
      let skippedCount = 0;

      for (const raw of inputs) {
        const adm = raw.admissionNo.trim().toUpperCase();
        if (
          !raw.fullName.trim() ||
          !adm ||
          existing.has(adm) ||
          !raw.parentEmail.trim().includes('@')
        ) {
          skippedCount++;
          continue;
        }
        existing.add(adm);
        const record = buildStudentRecord({ ...raw, admissionNo: adm });
        createdRecords.push(record);
        if (record.residencyType === 'hosteller') {
          createdBoarders.push({
            id: `b-${record.admissionNo}`,
            admissionNo: record.admissionNo,
            name: record.name,
            grade: record.grade,
            house: record.house ?? 'Agni House',
            room: record.dormRoom ?? 'Room 108',
            status: 'Present',
            isPrimaryDemoStudent: true,
          });
        }
      }

      if (createdRecords.length > 0) {
        setState((prev) => {
          const nextStudents = { ...prev.students };
          for (const rec of createdRecords) {
            nextStudents[rec.admissionNo] = rec;
          }
          return {
            ...prev,
            students: nextStudents,
            boarders:
              createdBoarders.length > 0
                ? [...createdBoarders, ...prev.boarders]
                : prev.boarders,
          };
        });
        showToast(
          `Imported ${createdRecords.length} student${
            createdRecords.length > 1 ? 's' : ''
          } · Synced across app`
        );
      }

      return {
        addedCount: createdRecords.length,
        skippedCount,
        firstAddedId: createdRecords[0]?.admissionNo,
      };
    },
    [buildStudentRecord, showToast, state.students]
  );

  const selectVanRoute = useCallback((routeId: VanRouteId) => {
    setState((prev) => ({
      ...prev,
      vanTracker: {
        ...prev.vanTracker,
        selectedRouteId: routeId,
        arrivedAtCampus: false,
      },
    }));
  }, []);

  const simulateQrBoardingScan = useCallback(() => {
    const time = formatClockNow();
    setState((prev) => {
      const route =
        VAN_ROUTES.find((r) => r.id === prev.vanTracker.selectedRouteId) ?? VAN_ROUTES[0];
      const stopName = route.stops[0]?.name ?? route.name;
      const alert = {
        id: `va-${Date.now()}`,
        time,
        message: `Diya R. boarded ${route.vanNumber} at ${stopName} via QR Scan`,
        kind: 'boarding' as const,
        routeId: route.id,
      };
      return {
        ...prev,
        vanTracker: {
          ...prev.vanTracker,
          arrivedAtCampus: false,
          alerts: [alert, ...prev.vanTracker.alerts],
        },
      };
    });
    showToast(`QR Scan logged (${time}) · Boarded Van safely`);
  }, [showToast]);

  const simulateCampusGateCheckIn = useCallback(() => {
    const time = formatClockNow();
    setState((prev) => {
      const route =
        VAN_ROUTES.find((r) => r.id === prev.vanTracker.selectedRouteId) ?? VAN_ROUTES[0];
      const alert = {
        id: `va-${Date.now()}`,
        time,
        message: `Diya R. checked in at Pungambadi Campus Gate (${route.vanNumber})`,
        kind: 'gate' as const,
        routeId: route.id,
      };
      return {
        ...prev,
        vanTracker: {
          ...prev.vanTracker,
          arrivedAtCampus: true,
          alerts: [alert, ...prev.vanTracker.alerts],
        },
      };
    });
    showToast(`Campus Gate Check-In verified (${time})`);
  }, [showToast]);

  const toggleVanDelayAlert = useCallback(() => {
    setState((prev) => {
      const nextActive = !prev.vanTracker.delayAlertActive;
      const time = formatClockNow();
      const route =
        VAN_ROUTES.find((r) => r.id === prev.vanTracker.selectedRouteId) ?? VAN_ROUTES[0];
      const nextAlerts = nextActive
        ? [
            {
              id: `va-${Date.now()}`,
              time,
              message: `Traffic Delay Alert (+${prev.vanTracker.delayMinutes} mins) on ${route.name} route`,
              kind: 'delay' as const,
              routeId: route.id,
            },
            ...prev.vanTracker.alerts,
          ]
        : prev.vanTracker.alerts;

      return {
        ...prev,
        vanTracker: {
          ...prev.vanTracker,
          delayAlertActive: nextActive,
          alerts: nextAlerts,
        },
      };
    });
    showToast('Traffic delay alert status updated');
  }, [showToast]);

  const claimArcherySession = useCallback(
    (
      admissionNo: StudentAdmissionNo,
      result: ArcherySessionResult
    ): { bodyGain: number; mindGain: number; badgeUnlocked: boolean; house: HouseName } => {
      const currentStudent = state.students[admissionNo];
      const house = getStudentHouseName(currentStudent?.house, admissionNo);
      const bodyGain = result.score >= 250 ? 2 : result.score >= 100 ? 1 : 0;
      const mindGain = result.score >= 250 ? 3 : result.score >= 120 ? 2 : result.score > 0 ? 1 : 0;
      const alreadyHasBadge = Boolean(
        currentStudent?.badges.some((b) => b.title === 'Physics Archer')
      );
      const badgeUnlocked = result.score >= 250 && !alreadyHasBadge;
      const timeLabel = `Today, ${formatClockNow()}`;

      setState((prev) => {
        const student = prev.students[admissionNo];
        if (!student) return prev;
        const prevStats = student.archeryStats ?? {
          highScore: 0,
          totalXpClaimed: 0,
          roundsPlayed: 0,
          bestAccuracy: 0,
          completedWorlds: [] as GravityWorldId[],
        };
        const worldCleared = result.hits >= 2 || result.score >= 120;
        const nextWorlds: GravityWorldId[] =
          worldCleared && !prevStats.completedWorlds.includes(result.worldId)
            ? [...prevStats.completedWorlds, result.worldId]
            : prevStats.completedWorlds;

        const nextBadges =
          result.score >= 250 && !student.badges.some((b) => b.title === 'Physics Archer')
            ? [{ title: 'Physics Archer', category: 'Physics' }, ...student.badges]
            : student.badges;

        const nextLeaderboard: Record<HouseName, number> = {
          ...prev.houseLeaderboard,
          [house]: (prev.houseLeaderboard[house] ?? 0) + result.score,
        };

        return {
          ...prev,
          students: {
            ...prev.students,
            [admissionNo]: {
              ...student,
              bodyScore: Math.min(100, student.bodyScore + bodyGain),
              mindBonus: Math.min(15, (student.mindBonus ?? 0) + mindGain),
              badges: nextBadges,
              archeryStats: {
                highScore: Math.max(prevStats.highScore, result.score),
                totalXpClaimed: prevStats.totalXpClaimed + result.score,
                roundsPlayed: prevStats.roundsPlayed + 1,
                bestAccuracy: Math.max(prevStats.bestAccuracy, result.accuracyPercent),
                completedWorlds: nextWorlds,
                lastPlayedAt: timeLabel,
              },
            },
          },
          houseLeaderboard: nextLeaderboard,
        };
      });

      showToast(
        badgeUnlocked
          ? `Physics Archer badge unlocked · +${result.score} pts for ${house} House!`
          : `Claimed +${result.score} XP for ${house} House & Portfolio`
      );

      return { bodyGain, mindGain, badgeUnlocked, house };
    },
    [showToast, state.students]
  );

  const markMentorCheckIn = useCallback(
    (
      admissionNo: StudentAdmissionNo,
      checkedInBy: string,
      resolvedSignalKey: string,
      plan?: { summary: string; steps: string[] }
    ) => {
      const timeLabel = `Today, ${formatClockNow()}`;
      setState((prev) => {
        const student = prev.students[admissionNo];
        if (!student) return prev;
        return {
          ...prev,
          students: {
            ...prev.students,
            [admissionNo]: {
              ...student,
              mentorCheckIn: {
                checkedInAt: timeLabel,
                checkedInBy,
                resolvedSignalKey,
                actionPlanSummary: plan?.summary,
                actionPlanSteps: plan?.steps,
              },
            },
          },
        };
      });
      const name = state.students[admissionNo]?.name ?? admissionNo;
      showToast(`Check-in logged for ${name} · Moved back to Thriving`);
    },
    [showToast, state.students]
  );

  const resetDemoData = useCallback(() => {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    setState(INITIAL_SCHOOL_STATE);
    setSession((current) => {
      if (
        current?.admissionNo &&
        !INITIAL_SCHOOL_STATE.students[current.admissionNo]
      ) {
        return null;
      }
      return current;
    });
    showToast('All demo data restored to defaults');
  }, [showToast]);

  return (
    <SchoolContext.Provider
      value={{
        state,
        session,
        toast,
        showToast,
        login,
        logout,
        toggleAppreciatePost,
        addPulsePost,
        deletePulsePost,
        createRequest,
        updateRequestStatus,
        updateWardenNote,
        cycleBoarderStatus,
        updateMealSlot,
        saveExamResults,
        addHomework,
        deleteHomework,
        toggleHomeworkCompleted,
        updateAcademicProfile,
        addStudent,
        bulkImportStudents,
        selectVanRoute,
        simulateQrBoardingScan,
        simulateCampusGateCheckIn,
        toggleVanDelayAlert,
        claimArcherySession,
        markMentorCheckIn,
        resetDemoData,
      }}
    >
      {children}
    </SchoolContext.Provider>
  );
}

export function useSchool() {
  const ctx = useContext(SchoolContext);
  if (!ctx) {
    throw new Error('useSchool must be used inside SchoolProvider');
  }
  return ctx;
}
