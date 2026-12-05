export type Role = 'student' | 'parent' | 'teacher' | 'warden';

export type StudentTab = 'home' | 'homework' | 'marks' | 'portfolio';
export type ParentTab = 'pulse' | 'academics' | 'van' | 'passes' | 'portfolio';
export type TeacherTab = 'marks' | 'homework' | 'profile';
export type WardenTab = 'approvals' | 'publish' | 'hostel' | 'kitchen';

export type ResidencyType = 'hosteller' | 'day-scholar';
export type StudentAdmissionNo = string;

export interface AuthSession {
  role: Role;
  displayName: string;
  subtitle: string;
  admissionNo?: StudentAdmissionNo;
  email?: string;
}

export type PulseCategory = 'Yoga' | 'Sports' | 'Hostel' | 'Academics' | 'Farm';

export interface PulsePost {
  id: string;
  title: string;
  caption: string;
  category: PulseCategory;
  timestamp: string;
  author: string;
  house?: string;
  imageUrl?: string;
  visualTone?: 'forest' | 'terracotta' | 'slate';
  appreciations: number;
  appreciatedByParent: boolean;
}

export type RequestType = 'Gate Pass' | 'Scheduled Call';
export type RequestStatus = 'Pending' | 'Approved' | 'Declined';

export interface GatePassRequest {
  id: string;
  admissionNo: StudentAdmissionNo;
  studentName: string;
  house: string;
  type: RequestType;
  dateLabel: string;
  timeWindow: string;
  reason: string;
  guardianName: string;
  guardianRelation: string;
  status: RequestStatus;
  createdAt: string;
  wardenNote?: string;
}

export interface MealSlot {
  id: 'breakfast' | 'lunch' | 'snack' | 'dinner';
  label: string;
  time: string;
  dishes: string;
  farmNote: string;
}

export type BoarderStatus = 'Present' | 'Infirmary' | 'Home Leave';

export interface HouseBoarder {
  id: string;
  admissionNo?: StudentAdmissionNo;
  name: string;
  grade: string;
  house?: string;
  room: string;
  status: BoarderStatus;
  isPrimaryDemoStudent?: boolean;
}

export type AcademicSubject =
  | 'Mathematics'
  | 'Science'
  | 'English'
  | 'Tamil'
  | 'Social Studies';

export interface SubjectMark {
  subject: AcademicSubject;
  score: number;
  maxScore: number;
  remark: string;
}

export interface ExamResultRecord {
  examName: string;
  updatedAt: string;
  subjects: SubjectMark[];
}

export type HomeworkTarget = 'all' | StudentAdmissionNo;

export interface HomeworkAssignment {
  id: string;
  target: HomeworkTarget;
  subject: AcademicSubject;
  title: string;
  dueDate: string;
  instructions: string;
  assignedAt: string;
  isNew?: boolean;
  completedBy: Record<string, boolean>;
}

export interface AcademicProfile {
  studentName: string;
  rollNo: string;
  classSection: string;
  classTeacher: string;
  attendancePercent: number;
  learningStrengths: string;
  upcomingExams: string;
}

export type VanRouteId =
  | 'karur'
  | 'chinna-dharapuram'
  | 'esanatham'
  | 'sozhadhasanpatti'
  | 'pallapatti'
  | 'aandipattikottai';

export interface VanRoute {
  id: VanRouteId;
  name: string;
  vanNumber: string;
  driverName: string;
  driverPhone: string;
  attendantName: string;
  baseEtaMins: number;
  currentStopIndex: number;
  stops: {
    name: string;
    etaTime: string;
    lat: number;
    lng: number;
  }[];
}

export interface VanSafetyAlert {
  id: string;
  time: string;
  message: string;
  kind: 'boarding' | 'gate' | 'delay';
  routeId?: VanRouteId;
}

export interface VanTrackerState {
  selectedRouteId: VanRouteId;
  delayAlertActive: boolean;
  delayMinutes: number;
  arrivedAtCampus: boolean;
  alerts: VanSafetyAlert[];
}

export interface AcademicDocumentMeta {
  fileName: string;
  uploadedAt: string;
}

export type GravityWorldId = 'earth' | 'mars' | 'lunar';
export type HouseName = 'Agni' | 'Vayu' | 'Prithvi' | 'Akash';

export interface PhysicsArcheryStats {
  highScore: number;
  totalXpClaimed: number;
  roundsPlayed: number;
  bestAccuracy: number;
  completedWorlds: GravityWorldId[];
  lastPlayedAt?: string;
}

export interface ArcherySessionResult {
  worldId: GravityWorldId;
  score: number;
  accuracyPercent: number;
  hits: number;
  totalArrows: number;
  bestStreak: number;
}

export interface MentorCheckInRecord {
  checkedInAt: string;
  checkedInBy: string;
  resolvedSignalKey: string;
  actionPlanSummary?: string;
  actionPlanSteps?: string[];
}

export interface StudentRecord {
  admissionNo: StudentAdmissionNo;
  studentPin: string;
  name: string;
  photoDataUrl?: string;
  grade: string;
  board: string;
  residencyType: ResidencyType;
  house?: string;
  dormRoom?: string;
  houseparent?: string;
  vanRouteId?: VanRouteId;
  parentName: string;
  parentEmail: string;
  parentPhone?: string;
  academicDocument?: AcademicDocumentMeta;
  screenFreeDays: number;
  bodyScore: number;
  mindBonus?: number;
  soulScore: number;
  archeryStats?: PhysicsArcheryStats;
  mentorCheckIn?: MentorCheckInRecord;
  badges: { title: string; category: string }[];
  dailyWardenNote?: string;
  dailyWardenNoteUpdated?: string;
  weeklyHighlights: {
    id: string;
    area: string;
    detail: string;
    mentor: string;
  }[];
  academicProfile: AcademicProfile;
  examResults: ExamResultRecord;
}

export interface NewStudentInput {
  fullName: string;
  admissionNo: string;
  rollNo: string;
  gradeSection: string;
  attendancePercent: number;
  residencyType: ResidencyType;
  house?: string;
  dormRoom?: string;
  vanRouteId?: VanRouteId;
  parentName?: string;
  parentEmail: string;
  parentPhone?: string;
  studentPin: string;
  learningStrengths?: string;
  photoDataUrl?: string;
  academicDocument?: AcademicDocumentMeta;
}

export interface SchoolAppState {
  students: Record<StudentAdmissionNo, StudentRecord>;
  homework: HomeworkAssignment[];
  vanTracker: VanTrackerState;
  pulsePosts: PulsePost[];
  requests: GatePassRequest[];
  menuDayLabel: string;
  menu: MealSlot[];
  boarders: HouseBoarder[];
  houseLeaderboard: Record<HouseName, number>;
}
