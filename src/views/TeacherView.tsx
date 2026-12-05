import React, { useEffect, useMemo, useState } from 'react';
import {
  Save,
  Plus,
  Trash2,
  BookOpen,
  Calendar,
  Award,
  Users,
  UserPlus,
  FileSpreadsheet,
  FileText,
  KeyRound,
  Target,
  CheckCircle2,
  ScanLine,
} from 'lucide-react';
import {
  AcademicProfile,
  AcademicSubject,
  HomeworkTarget,
  StudentAdmissionNo,
  SubjectMark,
  TeacherTab,
} from '../types';
import { useSchool } from '../context/SchoolContext';
import { STAFF_ACCOUNTS, VAN_ROUTES } from '../data/initialState';
import { calculateExamSummary, getIcseGrade } from '../utils/grades';
import { GRAVITY_WORLDS, getStudentHouseName } from '../utils/archeryPhysics';
import { getInitialsFromName } from '../utils/studentCsv';
import {
  AddNewStudentSheet,
  CsvBulkImportSheet,
} from '../components/StudentOnboardingSheets';
import { HandwrittenScannerDrawer } from '../components/HandwrittenScannerDrawer';
import { WellBeingRadarCard } from '../components/WellBeingRadarCard';

interface TeacherViewProps {
  activeTab: TeacherTab;
}

const SUBJECT_OPTIONS: AcademicSubject[] = [
  'Mathematics',
  'Science',
  'English',
  'Tamil',
  'Social Studies',
];

export function TeacherView({ activeTab }: TeacherViewProps) {
  const {
    state,
    showToast,
    saveExamResults,
    addHomework,
    deleteHomework,
    updateAcademicProfile,
  } = useSchool();

  const studentList = useMemo(
    () => Object.values(state.students),
    [state.students]
  );

  const [selectedStudentId, setSelectedStudentId] =
    useState<StudentAdmissionNo>('ISH202601');

  const safeStudentId = state.students[selectedStudentId]
    ? selectedStudentId
    : studentList[0]?.admissionNo ?? 'ISH202601';

  const selectedStudent = state.students[safeStudentId] ?? studentList[0];

  const [addStudentOpen, setAddStudentOpen] = useState(false);
  const [csvImportOpen, setCsvImportOpen] = useState(false);
  const [graderOpen, setGraderOpen] = useState(false);

  const [examName, setExamName] = useState(selectedStudent.examResults.examName);
  const [marksDraft, setMarksDraft] = useState<SubjectMark[]>(
    selectedStudent.examResults.subjects
  );

  const [hwTarget, setHwTarget] = useState<HomeworkTarget>('all');
  const [hwSubject, setHwSubject] = useState<AcademicSubject>('Mathematics');
  const [hwTitle, setHwTitle] = useState('');
  const [hwDueDate, setHwDueDate] = useState('Wed, 09 Dec');
  const [hwInstructions, setHwInstructions] = useState('');
  const [hwError, setHwError] = useState('');

  const [profileDraft, setProfileDraft] = useState<AcademicProfile>(
    selectedStudent.academicProfile
  );

  useEffect(() => {
    const record = state.students[safeStudentId];
    if (!record) return;
    setExamName(record.examResults.examName);
    setMarksDraft(record.examResults.subjects);
    setProfileDraft(record.academicProfile);
  }, [safeStudentId, state.students]);

  const summary = calculateExamSummary(marksDraft);

  const getStudentResidencySubtitle = (admNo: string) => {
    const st = state.students[admNo];
    if (!st) return '';
    if (st.residencyType === 'hosteller') {
      return `${st.house ?? 'Agni House'}${st.dormRoom ? ` · ${st.dormRoom}` : ''}`;
    }
    const route = VAN_ROUTES.find((r) => r.id === st.vanRouteId);
    return route ? `${route.name} ${route.vanNumber}` : 'Day Scholar';
  };

  const handleScoreChange = (subject: AcademicSubject, rawVal: string) => {
    const parsed =
      rawVal === '' ? 0 : Math.max(0, Math.min(100, Number(rawVal) || 0));
    setMarksDraft((prev) =>
      prev.map((item) =>
        item.subject === subject ? { ...item, score: parsed } : item
      )
    );
  };

  const handleRemarkChange = (subject: AcademicSubject, remark: string) => {
    setMarksDraft((prev) =>
      prev.map((item) =>
        item.subject === subject ? { ...item, remark } : item
      )
    );
  };

  const handleSaveMarks = (e: React.FormEvent) => {
    e.preventDefault();
    saveExamResults(safeStudentId, examName, marksDraft);
  };

  const handlePublishHomework = (e: React.FormEvent) => {
    e.preventDefault();
    if (!hwTitle.trim() || !hwDueDate.trim() || !hwInstructions.trim()) {
      setHwError(
        'Please enter the assignment title, due date, and brief instructions.'
      );
      return;
    }
    addHomework({
      target: hwTarget,
      subject: hwSubject,
      title: hwTitle,
      dueDate: hwDueDate,
      instructions: hwInstructions,
    });
    setHwTitle('');
    setHwInstructions('');
    setHwError('');
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateAcademicProfile(safeStudentId, profileDraft);
  };

  const renderStudentSelector = (verticalOnDesktop = false) => (
    <div
      className={
        verticalOnDesktop
          ? 'flex items-stretch gap-2 overflow-x-auto no-scrollbar pb-1 lg:flex-col lg:overflow-visible lg:pb-0 lg:gap-2.5'
          : 'flex items-stretch gap-2 overflow-x-auto no-scrollbar pb-1'
      }
    >
      {studentList.map((student) => {
        const active = safeStudentId === student.admissionNo;
        const residencyTag =
          student.residencyType === 'hosteller' ? 'Hosteller' : 'Day Scholar';
        return (
          <button
            key={student.admissionNo}
            type="button"
            onClick={() => setSelectedStudentId(student.admissionNo)}
            className={`${
              verticalOnDesktop
                ? 'min-w-[168px] max-w-[190px] lg:min-w-0 lg:max-w-none lg:w-full'
                : 'min-w-[168px] max-w-[190px]'
            } p-3 rounded-2xl border text-left transition-all active:scale-[0.98] shrink-0 ${
              active
                ? 'bg-[#1C1917] text-white border-[#1C1917] shadow-[0_8px_20px_-8px_rgba(28,25,23,0.45)]'
                : 'bg-white/88 text-[#1C1917] border-black/[0.06] hover:bg-white'
            }`}
          >
            <div className="flex items-center gap-2">
              <div
                className={`w-7 h-7 rounded-xl overflow-hidden flex items-center justify-center text-[10px] font-extrabold shrink-0 ${
                  active
                    ? 'bg-white/15 text-[#D3D405]'
                    : 'bg-[#1C1917] text-[#D3D405]'
                }`}
              >
                {student.photoDataUrl ? (
                  <img
                    src={student.photoDataUrl}
                    alt={student.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span>{getInitialsFromName(student.name)}</span>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-extrabold truncate">{student.name}</p>
                <p
                  className={`text-[10px] tabular-nums truncate ${
                    active ? 'text-white/70' : 'text-[#6B655E]'
                  }`}
                >
                  {student.admissionNo}
                </p>
              </div>
            </div>
            <div className="mt-2 flex items-center justify-between gap-1.5">
              <span
                className={`px-2 py-0.5 rounded-full text-[9.5px] font-extrabold ${
                  active
                    ? 'bg-[#D3D405] text-[#1C1917]'
                    : student.residencyType === 'hosteller'
                    ? 'bg-[#D3D405]/50 text-[#1C1917]'
                    : 'bg-[#FF7300]/15 text-[#C85600]'
                }`}
              >
                {residencyTag}
              </span>
              <span
                className={`text-[10px] truncate ${
                  active ? 'text-white/65' : 'text-[#6B655E]'
                }`}
              >
                {student.grade}
              </span>
            </div>
          </button>
        );
      })}
    </div>
  );

  if (activeTab === 'marks') {
    return (
      <div className="px-4 lg:px-0 pt-5 lg:pt-2 pb-4 space-y-5">
        <section className="flex items-end justify-between gap-2.5">
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#6B655E] truncate">
              {STAFF_ACCOUNTS.teacher.displayName} · Grade 7 ICSE
            </p>
            <h1 className="text-[26px] lg:text-[28px] font-extrabold tracking-tight text-[#1C1917] leading-tight mt-0.5">
              ICSE Test Marks
            </h1>
          </div>
          <button
            type="button"
            onClick={() => setGraderOpen(true)}
            className="min-h-[40px] px-3.5 rounded-2xl bg-[#1C1917] hover:bg-[#292524] text-white text-[11px] lg:text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm active:scale-[0.96] transition-all whitespace-nowrap shrink-0"
          >
            <ScanLine className="w-3.5 h-3.5 text-[#D3D405] shrink-0" />
            <span>AI Notebook Grader</span>
          </button>
        </section>

        <div className="space-y-5 lg:space-y-0 lg:grid lg:grid-cols-12 lg:gap-6 lg:items-start">
          {/* Left Column on Desktop: Student Roster */}
          <section className="space-y-2.5 lg:col-span-4 lg:sticky lg:top-4">
            <div className="flex items-center justify-between px-1">
              <p className="text-xs font-semibold text-[#6B655E]">
                Select Student ({studentList.length} enrolled)
              </p>
            </div>
            {renderStudentSelector(true)}
          </section>

          {/* Right Column on Desktop: Exam Summary + 2-Column Subject Marks */}
          <form onSubmit={handleSaveMarks} className="space-y-5 lg:col-span-8">
            {/* Exam & Calculated Grade Card */}
            <div className="bg-white/90 backdrop-blur-md rounded-3xl border border-black/[0.05] shadow-[0_8px_28px_-10px_rgba(28,25,23,0.08)] p-5 space-y-4">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-black/[0.05]">
                <div className="min-w-0">
                  <p className="text-xs text-[#6B655E]">Editing Marks For</p>
                  <p className="text-sm font-extrabold text-[#1C1917] truncate">
                    {selectedStudent.name} · {selectedStudent.admissionNo}
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-[#F4ECDC] text-[#1C1917] text-[11px] font-bold shrink-0">
                  {getStudentResidencySubtitle(selectedStudent.admissionNo)}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
                <div>
                  <label className="block text-xs font-semibold text-[#1C1917] mb-1.5">
                    Exam Name
                  </label>
                  <input
                    type="text"
                    value={examName}
                    onChange={(e) => setExamName(e.target.value)}
                    placeholder="e.g., Unit Test 2"
                    className="w-full min-h-[44px] px-3.5 rounded-2xl bg-[#F4ECDC]/65 border border-black/[0.07] text-sm text-[#1C1917] focus:outline-none focus:border-[#FF7300]"
                  />
                </div>

                <div className="pt-3.5 md:pt-0 md:px-4 md:py-2.5 md:rounded-2xl md:bg-[#F4ECDC]/55 border-t md:border border-black/[0.05] flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#6B655E]">
                    <Award className="w-4 h-4 text-[#FF7300]" />
                    <span>Overall Score</span>
                  </div>
                  <div className="inline-flex items-center gap-2 tabular-nums">
                    <span className="text-sm font-extrabold text-[#1C1917]">
                      {summary.percentage}%
                    </span>
                    <span className="px-2.5 py-1 rounded-full bg-[#D3D405] text-[#1C1917] text-xs font-extrabold">
                      Grade {summary.grade}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Subject-Wise Inputs */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {marksDraft.map((item) => (
                <div
                  key={item.subject}
                  className="bg-white/88 backdrop-blur-md rounded-2xl border border-black/[0.05] shadow-[0_6px_20px_-10px_rgba(28,25,23,0.08)] p-4 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <h2 className="text-sm font-bold text-[#1C1917]">
                        {item.subject}
                      </h2>
                      <p className="text-xs font-semibold text-[#C85600]">
                        Grade {getIcseGrade(item.score)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={item.score}
                        onChange={(e) =>
                          handleScoreChange(item.subject, e.target.value)
                        }
                        aria-label={`${item.subject} score out of 100`}
                        className="w-[72px] min-h-[42px] px-3 rounded-xl bg-[#F4ECDC]/65 border border-black/[0.08] text-sm font-extrabold text-right text-[#1C1917] tabular-nums focus:outline-none focus:border-[#FF7300]"
                      />
                      <span className="text-xs text-[#6B655E] tabular-nums">
                        / 100
                      </span>
                    </div>
                  </div>
                  <input
                    type="text"
                    value={item.remark}
                    onChange={(e) =>
                      handleRemarkChange(item.subject, e.target.value)
                    }
                    placeholder="Short teacher remark..."
                    className="w-full min-h-[40px] px-3.5 rounded-xl bg-[#F4ECDC]/50 border border-black/[0.06] text-xs text-[#1C1917] focus:outline-none focus:border-[#FF7300]"
                  />
                </div>
              ))}
            </div>

            <button
              type="submit"
              className="w-full lg:w-auto lg:px-8 min-h-[50px] rounded-2xl bg-[#FF7300] hover:bg-[#E66700] text-white text-sm font-bold inline-flex items-center justify-center gap-2 shadow-[0_10px_24px_-6px_rgba(255,115,0,0.45)] active:scale-[0.97] transition-all"
            >
              <Save className="w-4 h-4" />
              <span>Save Marks for {selectedStudent.name}</span>
            </button>
          </form>
        </div>

        <HandwrittenScannerDrawer
          open={graderOpen}
          mode="teacher"
          studentName={selectedStudent.name}
          defaultSubject="Mathematics"
          onClose={() => setGraderOpen(false)}
          onCopyRemark={(targetSubject, remarkText) => {
            handleRemarkChange(targetSubject, remarkText);
            showToast(
              `AI remark copied to ${targetSubject} — tap Save Marks to publish`
            );
          }}
        />
      </div>
    );
  }

  if (activeTab === 'homework') {
    const getTargetLabel = (target: HomeworkTarget) => {
      if (target === 'all') return 'Whole Class';
      const st = state.students[target];
      return st ? `${st.name} (${target})` : target;
    };

    const resolvedHwTarget =
      hwTarget === 'all' || state.students[hwTarget] ? hwTarget : 'all';

    return (
      <div className="px-4 lg:px-0 pt-5 lg:pt-2 pb-4 space-y-5">
        <section>
          <p className="text-xs font-medium text-[#6B655E]">
            {STAFF_ACCOUNTS.teacher.displayName} · Grade 7 ICSE
          </p>
          <h1 className="text-[26px] lg:text-[28px] font-extrabold tracking-tight text-[#1C1917] leading-tight mt-0.5">
            Daily Homework
          </h1>
        </section>

        <div className="space-y-5 lg:space-y-0 lg:grid lg:grid-cols-12 lg:gap-6 lg:items-start">
          <form
            onSubmit={handlePublishHomework}
            className="lg:col-span-5 lg:sticky lg:top-4 bg-white/90 backdrop-blur-md rounded-3xl border border-black/[0.05] shadow-[0_8px_28px_-10px_rgba(28,25,23,0.08)] p-5 space-y-4"
          >
            {/* Dynamic Target Audience Selector */}
            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold text-[#1C1917] mb-1.5">
                <Users className="w-3.5 h-3.5 text-[#FF7300]" />
                <span>Assign To</span>
              </label>
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar lg:flex-wrap lg:overflow-visible pb-0.5">
                <button
                  type="button"
                  onClick={() => setHwTarget('all')}
                  className={`min-h-[36px] px-3 rounded-xl text-[11px] font-bold transition-all active:scale-[0.97] whitespace-nowrap shrink-0 ${
                    resolvedHwTarget === 'all'
                      ? 'bg-[#1C1917] text-white'
                      : 'bg-[#F4ECDC]/75 text-[#6B655E] border border-black/[0.06]'
                  }`}
                >
                  Whole Class ({studentList.length})
                </button>
                {studentList.map((st) => (
                  <button
                    key={st.admissionNo}
                    type="button"
                    onClick={() => setHwTarget(st.admissionNo)}
                    className={`min-h-[36px] px-3 rounded-xl text-[11px] font-bold transition-all active:scale-[0.97] whitespace-nowrap shrink-0 ${
                      resolvedHwTarget === st.admissionNo
                        ? 'bg-[#1C1917] text-white'
                        : 'bg-[#F4ECDC]/75 text-[#6B655E] border border-black/[0.06]'
                    }`}
                  >
                    {st.name}
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-[#6B655E] mt-1.5">
                {resolvedHwTarget === 'all'
                  ? `Publishes to all ${studentList.length} enrolled Hosteller & Day Scholar feeds.`
                  : `Publishes directly to ${state.students[resolvedHwTarget]?.name} (${resolvedHwTarget}) & their Parent.`}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                  Subject
                </label>
                <select
                  value={hwSubject}
                  onChange={(e) => setHwSubject(e.target.value as AcademicSubject)}
                  className="w-full min-h-[44px] px-3 rounded-2xl bg-[#F4ECDC]/65 border border-black/[0.07] text-sm text-[#1C1917] focus:outline-none focus:border-[#FF7300]"
                >
                  {SUBJECT_OPTIONS.map((sub) => (
                    <option key={sub} value={sub}>
                      {sub}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                  Due Date
                </label>
                <input
                  type="text"
                  value={hwDueDate}
                  onChange={(e) => setHwDueDate(e.target.value)}
                  placeholder="Wed, 09 Dec"
                  className="w-full min-h-[44px] px-3 rounded-2xl bg-[#F4ECDC]/65 border border-black/[0.07] text-sm text-[#1C1917] focus:outline-none focus:border-[#FF7300]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                Assignment Title
              </label>
              <input
                type="text"
                value={hwTitle}
                onChange={(e) => setHwTitle(e.target.value)}
                placeholder="e.g., Thirukkural Couplet Study & Reflection"
                className="w-full min-h-[44px] px-3.5 rounded-2xl bg-[#F4ECDC]/65 border border-black/[0.07] text-sm text-[#1C1917] focus:outline-none focus:border-[#FF7300]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                Instructions
              </label>
              <textarea
                rows={3}
                value={hwInstructions}
                onChange={(e) => setHwInstructions(e.target.value)}
                placeholder="Write clear steps or notebook exercises..."
                className="w-full p-3.5 rounded-2xl bg-[#F4ECDC]/65 border border-black/[0.07] text-sm text-[#1C1917] focus:outline-none focus:border-[#FF7300] resize-none"
              />
            </div>

            {hwError && (
              <p className="text-xs font-semibold text-[#B91C1C]">{hwError}</p>
            )}

            <button
              type="submit"
              className="w-full min-h-[48px] rounded-2xl bg-[#FF7300] hover:bg-[#E66700] text-white text-sm font-bold inline-flex items-center justify-center gap-2 shadow-[0_8px_20px_-6px_rgba(255,115,0,0.45)] active:scale-[0.97] transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>
                {resolvedHwTarget === 'all'
                  ? 'Assign to Whole Class'
                  : `Assign to ${state.students[resolvedHwTarget]?.name}`}
              </span>
            </button>
          </form>

          <section className="space-y-3 lg:col-span-7">
            <h2 className="text-sm font-bold tracking-tight text-[#1C1917] px-1">
              Active Assignments ({state.homework.length})
            </h2>
            {state.homework.length === 0 ? (
              <div className="bg-white/88 backdrop-blur-md rounded-3xl border border-black/[0.05] shadow-[0_8px_28px_-10px_rgba(28,25,23,0.08)] p-6 text-center text-xs text-[#6B655E]">
                No homework published yet.
              </div>
            ) : (
              <div className="bg-white/88 lg:bg-transparent backdrop-blur-md lg:backdrop-blur-none rounded-3xl lg:rounded-none border border-black/[0.05] lg:border-0 shadow-[0_8px_28px_-10px_rgba(28,25,23,0.08)] lg:shadow-none divide-y divide-black/[0.05] lg:divide-y-0 lg:grid lg:grid-cols-2 lg:gap-3.5">
                {state.homework.map((hw) => (
                  <div
                    key={hw.id}
                    className="p-5 flex items-start justify-between gap-3 lg:bg-white/92 lg:rounded-3xl lg:border lg:border-black/[0.05] lg:shadow-[0_8px_24px_-12px_rgba(28,25,23,0.1)]"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center flex-wrap gap-1.5 text-xs">
                        <span className="font-bold text-[#C85600]">
                          {hw.subject}
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-[#F4ECDC] text-[#1C1917] text-[10px] font-bold">
                          {getTargetLabel(hw.target)}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[#6B655E] tabular-nums">
                          <Calendar className="w-3 h-3" />
                          Due {hw.dueDate}
                        </span>
                        {hw.isNew && (
                          <span className="px-2 py-0.5 rounded-full bg-[#D3D405] text-[#1C1917] text-[10px] font-extrabold">
                            New
                          </span>
                        )}
                      </div>
                      <p className="text-sm font-bold text-[#1C1917] leading-snug">
                        {hw.title}
                      </p>
                      <p className="text-xs text-[#6B655E] leading-relaxed">
                        {hw.instructions}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteHomework(hw.id)}
                      aria-label={`Delete ${hw.title}`}
                      className="min-h-[40px] min-w-[40px] -mr-1 rounded-xl flex items-center justify-center text-[#6B655E] hover:text-[#B91C1C] hover:bg-[#FEF2F2] shrink-0 active:scale-[0.95] transition-all"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    );
  }

  // PROFILE / STUDENTS TAB
  return (
    <div className="px-4 lg:px-0 pt-5 lg:pt-2 pb-4 space-y-5">
      <section className="space-y-3 lg:space-y-0 lg:flex lg:items-end lg:justify-between lg:gap-4">
        <div>
          <p className="text-xs font-medium text-[#6B655E]">
            {studentList.length} Students · Synced Live Across App
          </p>
          <h1 className="text-[26px] lg:text-[28px] font-extrabold tracking-tight text-[#1C1917] leading-tight mt-0.5">
            Students & Profiles
          </h1>
        </div>

        {/* Prominent + Add New Student & Compact Upload CSV Actions */}
        <div className="flex items-center gap-2 lg:shrink-0">
          <button
            type="button"
            onClick={() => setAddStudentOpen(true)}
            className="flex-1 lg:flex-initial min-h-[46px] px-4 lg:px-5 rounded-2xl bg-[#FF7300] hover:bg-[#E66700] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shadow-[0_8px_20px_-6px_rgba(255,115,0,0.48)] active:scale-[0.97] transition-all whitespace-nowrap"
          >
            <UserPlus className="w-4 h-4 shrink-0" />
            <span>+ Add New Student</span>
          </button>
          <button
            type="button"
            onClick={() => setCsvImportOpen(true)}
            className="min-h-[46px] px-3.5 lg:px-4 rounded-2xl bg-white/90 hover:bg-white border border-black/[0.08] text-[#1C1917] text-xs font-bold inline-flex items-center justify-center gap-1.5 shadow-xs active:scale-[0.97] transition-all whitespace-nowrap shrink-0"
          >
            <FileSpreadsheet className="w-4 h-4 text-[#FF7300] shrink-0" />
            <span>Upload CSV</span>
          </button>
        </div>
      </section>

      {/* Collapsible AI Early-Warning Radar (Teacher View — All Students) */}
      <WellBeingRadarCard
        viewerRole="teacher"
        checkedInByName={STAFF_ACCOUNTS.teacher.displayName}
      />

      <div className="space-y-5 lg:space-y-0 lg:grid lg:grid-cols-12 lg:gap-6 lg:items-start">
        <section className="space-y-2.5 lg:col-span-4 lg:sticky lg:top-4">
          <p className="text-xs font-semibold text-[#6B655E] px-1">
            Select Student Record
          </p>
          {renderStudentSelector(true)}
        </section>

        <form
          onSubmit={handleSaveProfile}
          className="lg:col-span-8 bg-white/90 backdrop-blur-md rounded-3xl border border-black/[0.05] shadow-[0_8px_28px_-10px_rgba(28,25,23,0.08)] p-5 lg:p-6 space-y-4"
        >
          <div className="flex items-center gap-3 pb-3.5 border-b border-black/[0.05]">
            <div className="w-11 h-11 rounded-2xl bg-[#1C1917] text-[#D3D405] flex items-center justify-center shrink-0 overflow-hidden text-xs font-extrabold">
              {selectedStudent.photoDataUrl ? (
                <img
                  src={selectedStudent.photoDataUrl}
                  alt={selectedStudent.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span>{getInitialsFromName(selectedStudent.name)}</span>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-[#1C1917] truncate">
                {profileDraft.studentName} · {selectedStudent.admissionNo}
              </p>
              <p className="text-xs text-[#6B655E] truncate">
                {selectedStudent.residencyType === 'hosteller'
                  ? `Hosteller · ${getStudentResidencySubtitle(selectedStudent.admissionNo)}`
                  : `Day Scholar · ${getStudentResidencySubtitle(selectedStudent.admissionNo)}`}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {/* Login Credentials & Document Quick Reference */}
            <div className="rounded-2xl bg-[#F4ECDC]/65 border border-black/[0.05] p-3.5 space-y-1.5 text-[11px]">
              <div className="flex items-center gap-1.5 font-bold text-[#1C1917]">
                <KeyRound className="w-3.5 h-3.5 text-[#FF7300]" />
                <span>Active Portal Credentials</span>
              </div>
              <p className="text-[#6B655E] tabular-nums">
                Student Login: <span className="font-semibold text-[#1C1917]">{selectedStudent.admissionNo}</span> · PIN{' '}
                <span className="font-semibold text-[#1C1917]">{selectedStudent.studentPin}</span>
              </p>
              <p className="text-[#6B655E] truncate">
                Parent Email: <span className="font-semibold text-[#1C1917]">{selectedStudent.parentEmail}</span>
                {selectedStudent.parentPhone ? ` · ${selectedStudent.parentPhone}` : ''}
              </p>
              {selectedStudent.academicDocument && (
                <div className="pt-1.5 mt-1.5 border-t border-black/[0.06] flex items-center gap-1.5 text-[#1C1917]">
                  <FileText className="w-3.5 h-3.5 text-[#C85600] shrink-0" />
                  <span className="font-semibold truncate">
                    {selectedStudent.academicDocument.fileName}
                  </span>
                  <span className="text-[10px] text-[#6B655E] shrink-0 tabular-nums">
                    ({selectedStudent.academicDocument.uploadedAt})
                  </span>
                </div>
              )}
            </div>

            {/* Physics Archery Lab Telemetry (Synced live from Student gameplay) */}
            <div className="rounded-2xl bg-[#1C1917] text-white p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-bold">
                  <Target className="w-3.5 h-3.5 text-[#D3D405]" />
                  <span>Physics Archery Lab</span>
                </div>
                <span className="text-[11px] font-extrabold text-[#D3D405] tabular-nums">
                  High Score: {selectedStudent.archeryStats?.highScore ?? 0} pts
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 text-[11px] text-white/75 tabular-nums">
                <span>
                  {getStudentHouseName(selectedStudent.house, selectedStudent.admissionNo)} House ·{' '}
                  {selectedStudent.archeryStats?.roundsPlayed ?? 0} rounds ·{' '}
                  {selectedStudent.archeryStats?.bestAccuracy ?? 0}% best acc
                </span>
                {selectedStudent.badges.some((b) => b.title === 'Physics Archer') && (
                  <span className="px-2 py-0.5 rounded-full bg-[#D3D405] text-[#1C1917] text-[9.5px] font-extrabold shrink-0">
                    Physics Archer
                  </span>
                )}
              </div>

              <div className="grid grid-cols-3 gap-1.5 pt-0.5">
                {GRAVITY_WORLDS.map((w) => {
                  const cleared = Boolean(
                    selectedStudent.archeryStats?.completedWorlds.includes(w.id)
                  );
                  return (
                    <div
                      key={w.id}
                      className={`px-2 py-1.5 rounded-xl text-[10.5px] font-bold flex items-center justify-center gap-1 ${
                        cleared
                          ? 'bg-[#D3D405] text-[#1C1917]'
                          : 'bg-white/10 text-white/55'
                      }`}
                    >
                      {cleared && <CheckCircle2 className="w-3 h-3 shrink-0" />}
                      <span className="truncate">{w.shortName}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                Roll No
              </label>
              <input
                type="text"
                value={profileDraft.rollNo}
                onChange={(e) =>
                  setProfileDraft((p) => ({ ...p, rollNo: e.target.value }))
                }
                className="w-full min-h-[44px] px-3.5 rounded-2xl bg-[#F4ECDC]/65 border border-black/[0.07] text-sm text-[#1C1917] tabular-nums focus:outline-none focus:border-[#FF7300]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                Attendance (%)
              </label>
              <input
                type="number"
                min={0}
                max={100}
                value={profileDraft.attendancePercent}
                onChange={(e) =>
                  setProfileDraft((p) => ({
                    ...p,
                    attendancePercent: Number(e.target.value) || 0,
                  }))
                }
                className="w-full min-h-[44px] px-3.5 rounded-2xl bg-[#F4ECDC]/65 border border-black/[0.07] text-sm text-[#1C1917] tabular-nums focus:outline-none focus:border-[#FF7300]"
              />
            </div>
            <div className="col-span-2 md:col-span-1">
              <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                ICSE Class & Section
              </label>
              <input
                type="text"
                value={profileDraft.classSection}
                onChange={(e) =>
                  setProfileDraft((p) => ({ ...p, classSection: e.target.value }))
                }
                className="w-full min-h-[44px] px-3.5 rounded-2xl bg-[#F4ECDC]/65 border border-black/[0.07] text-sm text-[#1C1917] focus:outline-none focus:border-[#FF7300]"
              />
            </div>
            <div className="col-span-2 md:col-span-1">
              <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                Class Teacher
              </label>
              <input
                type="text"
                value={profileDraft.classTeacher}
                onChange={(e) =>
                  setProfileDraft((p) => ({ ...p, classTeacher: e.target.value }))
                }
                className="w-full min-h-[44px] px-3.5 rounded-2xl bg-[#F4ECDC]/65 border border-black/[0.07] text-sm text-[#1C1917] focus:outline-none focus:border-[#FF7300]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                Learning Strengths
              </label>
              <textarea
                rows={3}
                value={profileDraft.learningStrengths}
                onChange={(e) =>
                  setProfileDraft((p) => ({
                    ...p,
                    learningStrengths: e.target.value,
                  }))
                }
                className="w-full p-3.5 rounded-2xl bg-[#F4ECDC]/65 border border-black/[0.07] text-sm text-[#1C1917] focus:outline-none focus:border-[#FF7300] resize-none"
              />
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold text-[#1C1917] mb-1">
                <BookOpen className="w-3.5 h-3.5 text-[#FF7300]" />
                <span>Upcoming Exam Schedule</span>
              </label>
              <textarea
                rows={3}
                value={profileDraft.upcomingExams}
                onChange={(e) =>
                  setProfileDraft((p) => ({ ...p, upcomingExams: e.target.value }))
                }
                className="w-full p-3.5 rounded-2xl bg-[#F4ECDC]/65 border border-black/[0.07] text-sm text-[#1C1917] focus:outline-none focus:border-[#FF7300] resize-none"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full lg:w-auto lg:px-8 min-h-[50px] rounded-2xl bg-[#FF7300] hover:bg-[#E66700] text-white text-sm font-bold inline-flex items-center justify-center gap-2 shadow-[0_10px_24px_-6px_rgba(255,115,0,0.45)] active:scale-[0.97] transition-all"
          >
            <Save className="w-4 h-4" />
            <span>Save Profile for {selectedStudent.name}</span>
          </button>
        </form>
      </div>

      {/* Slide-Up / Centered Modals */}
      <AddNewStudentSheet
        open={addStudentOpen}
        onClose={() => setAddStudentOpen(false)}
        onCreated={(newAdmNo) => setSelectedStudentId(newAdmNo)}
      />

      <CsvBulkImportSheet
        open={csvImportOpen}
        onClose={() => setCsvImportOpen(false)}
        onImported={(firstAdmNo) => {
          if (firstAdmNo) setSelectedStudentId(firstAdmNo);
        }}
      />
    </div>
  );
}
