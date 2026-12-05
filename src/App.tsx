import { useEffect, useMemo, useState } from 'react';
import {
  Newspaper,
  GraduationCap,
  Bus,
  TicketCheck,
  UserRound,
  Award,
  BookOpen,
  IdCard,
  ClipboardCheck,
  PenSquare,
  Home,
  ChefHat,
} from 'lucide-react';
import { ParentTab, StudentTab, TeacherTab, WardenTab } from './types';
import { SchoolProvider, useSchool } from './context/SchoolContext';
import { MobileShell, NavTabItem } from './components/MobileShell';
import { LoginView } from './views/LoginView';
import { StudentView } from './views/StudentView';
import { ParentView } from './views/ParentView';
import { TeacherView } from './views/TeacherView';
import { WardenView } from './views/WardenView';
import { ProjectileArcheryGame } from './components/ProjectileArcheryGame';

function IshethraAppContent() {
  const { state, session } = useSchool();
  const [studentTab, setStudentTab] = useState<StudentTab>('home');
  const [parentTab, setParentTab] = useState<ParentTab>('pulse');
  const [teacherTab, setTeacherTab] = useState<TeacherTab>('marks');
  const [wardenTab, setWardenTab] = useState<WardenTab>('approvals');
  const [archeryArenaOpen, setArcheryArenaOpen] = useState(false);

  const sessionKey = session
    ? `${session.role}:${session.admissionNo ?? session.email ?? ''}`
    : 'logged-out';

  useEffect(() => {
    setStudentTab('home');
    setParentTab('pulse');
    setTeacherTab('marks');
    setWardenTab('approvals');
    setArcheryArenaOpen(false);
  }, [sessionKey]);

  const activeAdmissionNo = session?.admissionNo;
  const activeStudentRecord = activeAdmissionNo
    ? state.students[activeAdmissionNo]
    : undefined;

  const isHosteller = activeStudentRecord?.residencyType === 'hosteller';

  const pendingRequestCountAll = useMemo(
    () => state.requests.filter((r) => r.status === 'Pending').length,
    [state.requests]
  );

  const pendingRequestCountForStudent = useMemo(() => {
    if (!activeAdmissionNo) return 0;
    return state.requests.filter(
      (r) => r.admissionNo === activeAdmissionNo && r.status === 'Pending'
    ).length;
  }, [state.requests, activeAdmissionNo]);

  const newHomeworkCountForStudent = useMemo(() => {
    if (!activeAdmissionNo) return 0;
    return state.homework.filter(
      (h) =>
        (h.target === 'all' || h.target === activeAdmissionNo) &&
        h.isNew &&
        !h.completedBy[activeAdmissionNo]
    ).length;
  }, [state.homework, activeAdmissionNo]);

  const tabs: NavTabItem[] = useMemo(() => {
    if (!session) return [];

    if (session.role === 'student') {
      return [
        { id: 'home', label: 'Home', icon: Home },
        {
          id: 'homework',
          label: 'Homework',
          icon: BookOpen,
          badgeCount: newHomeworkCountForStudent,
        },
        { id: 'marks', label: 'Marks', icon: Award },
        { id: 'portfolio', label: 'Portfolio', icon: UserRound },
      ];
    }

    if (session.role === 'parent') {
      if (isHosteller) {
        return [
          { id: 'pulse', label: 'Pulse', icon: Newspaper },
          {
            id: 'academics',
            label: 'Academics',
            icon: GraduationCap,
            badgeCount: newHomeworkCountForStudent,
          },
          {
            id: 'passes',
            label: 'Passes',
            icon: TicketCheck,
            badgeCount: pendingRequestCountForStudent,
          },
          { id: 'portfolio', label: 'Portfolio', icon: UserRound },
        ];
      }
      return [
        { id: 'pulse', label: 'Pulse', icon: Newspaper },
        {
          id: 'academics',
          label: 'Academics',
          icon: GraduationCap,
          badgeCount: newHomeworkCountForStudent,
        },
        { id: 'van', label: 'Van', icon: Bus },
        { id: 'portfolio', label: 'Portfolio', icon: UserRound },
      ];
    }

    if (session.role === 'teacher') {
      return [
        { id: 'marks', label: 'Marks', icon: Award },
        { id: 'homework', label: 'Homework', icon: BookOpen },
        { id: 'profile', label: 'Students', icon: IdCard },
      ];
    }

    return [
      {
        id: 'approvals',
        label: 'Approvals',
        icon: ClipboardCheck,
        badgeCount: pendingRequestCountAll,
      },
      { id: 'publish', label: 'Publish', icon: PenSquare },
      { id: 'hostel', label: 'Hostel', icon: Home },
      { id: 'kitchen', label: 'Kitchen', icon: ChefHat },
    ];
  }, [
    session,
    isHosteller,
    newHomeworkCountForStudent,
    pendingRequestCountForStudent,
    pendingRequestCountAll,
  ]);

  if (!session) {
    return <LoginView />;
  }

  const safeParentTab: ParentTab =
    isHosteller && parentTab === 'van'
      ? 'pulse'
      : !isHosteller && parentTab === 'passes'
      ? 'pulse'
      : parentTab;

  const activeTab =
    session.role === 'student'
      ? studentTab
      : session.role === 'parent'
      ? safeParentTab
      : session.role === 'teacher'
      ? teacherTab
      : wardenTab;

  const handleTabChange = (tabId: string) => {
    if (session.role === 'student') setStudentTab(tabId as StudentTab);
    else if (session.role === 'parent') setParentTab(tabId as ParentTab);
    else if (session.role === 'teacher') setTeacherTab(tabId as TeacherTab);
    else setWardenTab(tabId as WardenTab);
  };

  return (
    <MobileShell
      session={session}
      tabs={tabs}
      activeTab={activeTab}
      onTabChange={handleTabChange}
      fullScreenOverlay={
        archeryArenaOpen && session.role === 'student' && session.admissionNo ? (
          <ProjectileArcheryGame
            key="projectile-archery-arena"
            admissionNo={session.admissionNo}
            onClose={() => setArcheryArenaOpen(false)}
          />
        ) : null
      }
    >
      {session.role === 'student' && session.admissionNo && (
        <StudentView
          admissionNo={session.admissionNo}
          activeTab={studentTab}
          onLaunchArchery={() => setArcheryArenaOpen(true)}
        />
      )}
      {session.role === 'parent' && session.admissionNo && (
        <ParentView
          admissionNo={session.admissionNo}
          activeTab={safeParentTab}
          onNavigateTab={setParentTab}
        />
      )}
      {session.role === 'teacher' && <TeacherView activeTab={teacherTab} />}
      {session.role === 'warden' && <WardenView activeTab={wardenTab} />}
    </MobileShell>
  );
}

export default function App() {
  return (
    <SchoolProvider>
      <IshethraAppContent />
    </SchoolProvider>
  );
}
