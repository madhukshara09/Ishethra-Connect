import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  X,
  Camera,
  FileText,
  Upload,
  AlertCircle,
  CheckCircle2,
  UserPlus,
  FileSpreadsheet,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  AcademicDocumentMeta,
  NewStudentInput,
  ResidencyType,
  VanRouteId,
} from '../types';
import { useSchool } from '../context/SchoolContext';
import { VAN_ROUTES } from '../data/initialState';
import {
  HOUSE_OPTIONS,
  SAMPLE_STUDENTS_CSV,
  compressPhotoToDataUrl,
  getInitialsFromName,
  parseStudentsCsv,
  suggestNextAdmissionNo,
} from '../utils/studentCsv';

interface AddNewStudentSheetProps {
  open: boolean;
  onClose: () => void;
  onCreated: (admissionNo: string) => void;
}

export function AddNewStudentSheet({
  open,
  onClose,
  onCreated,
}: AddNewStudentSheetProps) {
  const { state, addStudent } = useSchool();
  const existingIds = useMemo(() => Object.keys(state.students), [state.students]);

  const [fullName, setFullName] = useState('');
  const [admissionNo, setAdmissionNo] = useState('');
  const [rollNo, setRollNo] = useState('');
  const [gradeSection, setGradeSection] = useState('Grade 7 · Section A (ICSE)');
  const [attendancePercent, setAttendancePercent] = useState('95');
  const [residencyType, setResidencyType] = useState<ResidencyType>('hosteller');
  const [house, setHouse] = useState<string>('Agni House');
  const [dormRoom, setDormRoom] = useState('Room 108');
  const [vanRouteId, setVanRouteId] = useState<VanRouteId>('karur');
  const [parentName, setParentName] = useState('');
  const [parentEmail, setParentEmail] = useState('');
  const [parentPhone, setParentPhone] = useState('');
  const [studentPin, setStudentPin] = useState('1234');
  const [learningStrengths, setLearningStrengths] = useState('');
  const [photoDataUrl, setPhotoDataUrl] = useState<string | undefined>(undefined);
  const [academicDocument, setAcademicDocument] = useState<
    AcademicDocumentMeta | undefined
  >(undefined);
  const [error, setError] = useState('');
  const [photoBusy, setPhotoBusy] = useState(false);

  const photoInputRef = useRef<HTMLInputElement>(null);
  const docInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      const suggested = suggestNextAdmissionNo(existingIds);
      setFullName('');
      setAdmissionNo(suggested);
      setRollNo(suggested);
      setGradeSection('Grade 7 · Section A (ICSE)');
      setAttendancePercent('95');
      setResidencyType('hosteller');
      setHouse('Agni House');
      setDormRoom('Room 108');
      setVanRouteId('karur');
      setParentName('');
      setParentEmail('');
      setParentPhone('');
      setStudentPin('1234');
      setLearningStrengths('');
      setPhotoDataUrl(undefined);
      setAcademicDocument(undefined);
      setError('');
    }
  }, [open, existingIds]);

  const normalizedAdm = admissionNo.trim().toUpperCase();
  const isDuplicateAdm = Boolean(normalizedAdm && state.students[normalizedAdm]);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoBusy(true);
    setError('');
    try {
      const compressed = await compressPhotoToDataUrl(file, 160);
      setPhotoDataUrl(compressed);
    } catch {
      setError('Could not load that image. Please choose a valid photo file.');
    } finally {
      setPhotoBusy(false);
      if (photoInputRef.current) photoInputRef.current.value = '';
    }
  };

  const handleDocUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const nowLabel = new Date().toLocaleString([], {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
    setAcademicDocument({
      fileName: file.name,
      uploadedAt: nowLabel,
    });
    if (docInputRef.current) docInputRef.current.value = '';
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isDuplicateAdm) {
      setError(`Admission Number "${normalizedAdm}" is already assigned.`);
      return;
    }

    const input: NewStudentInput = {
      fullName,
      admissionNo: normalizedAdm,
      rollNo: rollNo.trim() || normalizedAdm,
      gradeSection,
      attendancePercent: Number(attendancePercent) || 95,
      residencyType,
      house: residencyType === 'hosteller' ? house : undefined,
      dormRoom: residencyType === 'hosteller' ? dormRoom : undefined,
      vanRouteId: residencyType === 'day-scholar' ? vanRouteId : undefined,
      parentName: parentName.trim() || undefined,
      parentEmail,
      parentPhone: parentPhone.trim() || undefined,
      studentPin,
      learningStrengths,
      photoDataUrl,
      academicDocument,
    };

    const result = addStudent(input);
    if (!result.ok || !result.student) {
      setError(result.error ?? 'Unable to add student. Please check required fields.');
      return;
    }
    onCreated(result.student.admissionNo);
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="add-student-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          role="dialog"
          aria-modal="true"
          aria-label="Add New Student"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
          className="fixed inset-0 md:absolute lg:fixed z-50 bg-[#1C1917]/50 backdrop-blur-[3px] flex items-end lg:items-center justify-center lg:p-6"
        >
          <motion.div
            key="add-student-sheet"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 330 }}
            className="w-full lg:max-w-2xl h-[90%] lg:h-auto lg:max-h-[88vh] bg-[#F4ECDC] rounded-t-[30px] lg:rounded-3xl border-t lg:border border-black/10 shadow-[0_-20px_50px_-12px_rgba(28,25,23,0.35)] lg:shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Grab Handle */}
            <div className="pt-2.5 pb-1 flex justify-center shrink-0 lg:hidden">
              <div className="w-10 h-1 rounded-full bg-[#1C1917]/20" />
            </div>

            {/* Header */}
            <div className="px-5 pt-1 lg:pt-4 pb-3 border-b border-black/[0.06] flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-2xl bg-[#FF7300] text-white flex items-center justify-center shrink-0 shadow-sm">
                  <UserPlus className="w-4.5 h-4.5" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-base font-extrabold tracking-tight text-[#1C1917] truncate">
                    Add New Student
                  </h2>
                  <p className="text-[11px] text-[#6B655E] truncate">
                    Syncs live to Marks, Warden Roster & Login
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close Add New Student form"
                className="min-h-[38px] min-w-[38px] -mr-1 rounded-full flex items-center justify-center text-[#6B655E] hover:text-[#1C1917] hover:bg-black/5"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Form Body */}
            <form
              onSubmit={handleSubmit}
              className="flex-1 overflow-y-auto no-scrollbar px-5 py-4 space-y-4"
            >
              {/* Student Photo Upload */}
              <div className="bg-white/90 rounded-2xl border border-black/[0.05] p-3.5 flex items-center gap-3.5">
                <div className="w-14 h-14 rounded-2xl bg-[#1C1917] text-[#D3D405] flex items-center justify-center overflow-hidden shrink-0 text-sm font-extrabold border border-black/10">
                  {photoDataUrl ? (
                    <img
                      src={photoDataUrl}
                      alt="Student preview"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span>{getInitialsFromName(fullName || 'New Student')}</span>
                  )}
                </div>
                <div className="flex-1 min-w-0 space-y-1.5">
                  <p className="text-xs font-bold text-[#1C1917]">Student Photo</p>
                  <p className="text-[11px] text-[#6B655E] leading-snug">
                    Optional · Auto-compressed for offline sync (defaults to initials).
                  </p>
                  <div className="flex items-center gap-2">
                    <input
                      ref={photoInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoUpload}
                      className="hidden"
                      id="new-student-photo-input"
                    />
                    <label
                      htmlFor="new-student-photo-input"
                      className="min-h-[32px] px-3 rounded-xl bg-[#F4ECDC] hover:bg-[#D3D405]/35 border border-black/[0.06] text-[11px] font-bold text-[#1C1917] inline-flex items-center gap-1.5 cursor-pointer active:scale-[0.97] transition-all"
                    >
                      <Camera className="w-3.5 h-3.5 text-[#FF7300]" />
                      <span>{photoBusy ? 'Processing...' : photoDataUrl ? 'Change' : 'Upload Photo'}</span>
                    </label>
                    {photoDataUrl && (
                      <button
                        type="button"
                        onClick={() => setPhotoDataUrl(undefined)}
                        className="min-h-[32px] px-2.5 rounded-xl text-[11px] font-semibold text-[#6B655E] hover:text-[#B91C1C]"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Core Details */}
              <div className="bg-white/90 rounded-2xl border border-black/[0.05] p-4 space-y-3">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#6B655E]">
                  Core Details
                </p>

                <div>
                  <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g., Meenakshi S."
                    className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#F4ECDC]/65 border border-black/[0.08] text-sm text-[#1C1917] focus:outline-none focus:border-[#FF7300]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                      Admission No *
                    </label>
                    <input
                      type="text"
                      required
                      value={admissionNo}
                      onChange={(e) => {
                        const val = e.target.value.toUpperCase();
                        setAdmissionNo(val);
                        if (!rollNo || rollNo === admissionNo) setRollNo(val);
                      }}
                      placeholder="ISH202603"
                      className={`w-full min-h-[42px] px-3 rounded-xl bg-[#F4ECDC]/65 border text-sm font-semibold uppercase tabular-nums focus:outline-none ${
                        isDuplicateAdm
                          ? 'border-[#DC2626] text-[#B91C1C]'
                          : 'border-black/[0.08] text-[#1C1917] focus:border-[#FF7300]'
                      }`}
                    />
                    {isDuplicateAdm && (
                      <p className="text-[10.5px] font-semibold text-[#B91C1C] mt-1">
                        Already exists
                      </p>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                      Roll No
                    </label>
                    <input
                      type="text"
                      value={rollNo}
                      onChange={(e) => setRollNo(e.target.value)}
                      placeholder="ISH202603"
                      className="w-full min-h-[42px] px-3 rounded-xl bg-[#F4ECDC]/65 border border-black/[0.08] text-sm text-[#1C1917] tabular-nums focus:outline-none focus:border-[#FF7300]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  <div className="col-span-2">
                    <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                      Grade & Section
                    </label>
                    <input
                      type="text"
                      value={gradeSection}
                      onChange={(e) => setGradeSection(e.target.value)}
                      placeholder="Grade 7 - ICSE"
                      className="w-full min-h-[42px] px-3 rounded-xl bg-[#F4ECDC]/65 border border-black/[0.08] text-sm text-[#1C1917] focus:outline-none focus:border-[#FF7300]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                      Attend. %
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={attendancePercent}
                      onChange={(e) => setAttendancePercent(e.target.value)}
                      className="w-full min-h-[42px] px-3 rounded-xl bg-[#F4ECDC]/65 border border-black/[0.08] text-sm font-bold text-[#1C1917] tabular-nums focus:outline-none focus:border-[#FF7300]"
                    />
                  </div>
                </div>
              </div>

              {/* Student Type Toggle (Hosteller | Day Scholar) */}
              <div className="bg-white/90 rounded-2xl border border-black/[0.05] p-4 space-y-3">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#6B655E]">
                  Student Residency Type
                </p>

                <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#F4ECDC] rounded-2xl border border-black/[0.05]">
                  <button
                    type="button"
                    onClick={() => setResidencyType('hosteller')}
                    className={`min-h-[38px] rounded-xl text-xs font-bold transition-all ${
                      residencyType === 'hosteller'
                        ? 'bg-[#1C1917] text-white shadow-xs'
                        : 'text-[#6B655E] hover:text-[#1C1917]'
                    }`}
                  >
                    Hosteller
                  </button>
                  <button
                    type="button"
                    onClick={() => setResidencyType('day-scholar')}
                    className={`min-h-[38px] rounded-xl text-xs font-bold transition-all ${
                      residencyType === 'day-scholar'
                        ? 'bg-[#1C1917] text-white shadow-xs'
                        : 'text-[#6B655E] hover:text-[#1C1917]'
                    }`}
                  >
                    Day Scholar
                  </button>
                </div>

                {residencyType === 'hosteller' ? (
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                        Boarding House
                      </label>
                      <select
                        value={house}
                        onChange={(e) => setHouse(e.target.value)}
                        className="w-full min-h-[42px] px-3 rounded-xl bg-[#F4ECDC]/65 border border-black/[0.08] text-sm text-[#1C1917] focus:outline-none focus:border-[#FF7300]"
                      >
                        {HOUSE_OPTIONS.map((h) => (
                          <option key={h} value={h}>
                            {h}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                        Dorm / Room No
                      </label>
                      <input
                        type="text"
                        value={dormRoom}
                        onChange={(e) => setDormRoom(e.target.value)}
                        placeholder="Room 108"
                        className="w-full min-h-[42px] px-3 rounded-xl bg-[#F4ECDC]/65 border border-black/[0.08] text-sm text-[#1C1917] focus:outline-none focus:border-[#FF7300]"
                      />
                    </div>
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                      Day-Scholar Van Route
                    </label>
                    <select
                      value={vanRouteId}
                      onChange={(e) => setVanRouteId(e.target.value as VanRouteId)}
                      className="w-full min-h-[42px] px-3 rounded-xl bg-[#F4ECDC]/65 border border-black/[0.08] text-sm text-[#1C1917] focus:outline-none focus:border-[#FF7300]"
                    >
                      {VAN_ROUTES.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name} ({r.vanNumber})
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {/* Parent & Login Credentials */}
              <div className="bg-white/90 rounded-2xl border border-black/[0.05] p-4 space-y-3">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#6B655E]">
                  Parent & Login Credentials
                </p>

                <div>
                  <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                    Parent Email ID * (Used for Parent Login)
                  </label>
                  <input
                    type="email"
                    required
                    value={parentEmail}
                    onChange={(e) => setParentEmail(e.target.value)}
                    placeholder="parent.name@gmail.com"
                    className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#F4ECDC]/65 border border-black/[0.08] text-sm text-[#1C1917] focus:outline-none focus:border-[#FF7300]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                      Parent Phone
                    </label>
                    <input
                      type="tel"
                      value={parentPhone}
                      onChange={(e) => setParentPhone(e.target.value)}
                      placeholder="+91 98422 00000"
                      className="w-full min-h-[42px] px-3 rounded-xl bg-[#F4ECDC]/65 border border-black/[0.08] text-sm text-[#1C1917] tabular-nums focus:outline-none focus:border-[#FF7300]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                      Student PIN / Pass *
                    </label>
                    <input
                      type="text"
                      required
                      value={studentPin}
                      onChange={(e) => setStudentPin(e.target.value)}
                      placeholder="1234"
                      className="w-full min-h-[42px] px-3 rounded-xl bg-[#F4ECDC]/65 border border-black/[0.08] text-sm font-bold text-[#1C1917] tabular-nums focus:outline-none focus:border-[#FF7300]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                    Parent / Guardian Name (Optional)
                  </label>
                  <input
                    type="text"
                    value={parentName}
                    onChange={(e) => setParentName(e.target.value)}
                    placeholder="e.g., Priya & Sundar S."
                    className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#F4ECDC]/65 border border-black/[0.08] text-sm text-[#1C1917] focus:outline-none focus:border-[#FF7300]"
                  />
                </div>
              </div>

              {/* Academic Notes & Document Attachment */}
              <div className="bg-white/90 rounded-2xl border border-black/[0.05] p-4 space-y-3">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#6B655E]">
                  Academic Notes & Documents
                </p>

                <div>
                  <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                    Learning Strengths / Remarks
                  </label>
                  <textarea
                    rows={2}
                    value={learningStrengths}
                    onChange={(e) => setLearningStrengths(e.target.value)}
                    placeholder="e.g., Curious in Mathematics inquiry and Carnatic vocal..."
                    className="w-full p-3 rounded-xl bg-[#F4ECDC]/65 border border-black/[0.08] text-sm text-[#1C1917] focus:outline-none focus:border-[#FF7300] resize-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#1C1917] mb-1.5">
                    Academic Document / Transfer Cert (Optional)
                  </label>
                  <input
                    ref={docInputRef}
                    type="file"
                    accept=".pdf,.png,.jpg,.jpeg,.doc,.docx"
                    onChange={handleDocUpload}
                    className="hidden"
                    id="new-student-doc-input"
                  />
                  {academicDocument ? (
                    <div className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-[#D3D405]/25 border border-[#D3D405]/60">
                      <div className="flex items-center gap-2 min-w-0">
                        <FileText className="w-4 h-4 text-[#1C1917] shrink-0" />
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#1C1917] truncate">
                            {academicDocument.fileName}
                          </p>
                          <p className="text-[10.5px] text-[#6B655E] tabular-nums">
                            Uploaded {academicDocument.uploadedAt}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setAcademicDocument(undefined)}
                        aria-label="Remove document"
                        className="p-1.5 rounded-lg text-[#6B655E] hover:text-[#B91C1C]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <label
                      htmlFor="new-student-doc-input"
                      className="w-full min-h-[42px] px-3.5 rounded-xl border border-dashed border-black/20 bg-[#F4ECDC]/50 hover:bg-[#F4ECDC] text-xs font-semibold text-[#1C1917] flex items-center justify-center gap-2 cursor-pointer transition-colors"
                    >
                      <Upload className="w-4 h-4 text-[#FF7300]" />
                      <span>Attach Transfer Certificate or Report Card</span>
                    </label>
                  )}
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-2xl bg-[#FEF2F2] border border-[#FECACA] px-3.5 py-2.5 flex items-start gap-2 text-xs text-[#991B1B]"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#DC2626]" />
                  <p className="leading-snug">{error}</p>
                </div>
              )}

              <button
                type="submit"
                disabled={isDuplicateAdm}
                className="w-full min-h-[50px] rounded-2xl bg-[#FF7300] hover:bg-[#E66700] disabled:opacity-50 text-white text-sm font-bold inline-flex items-center justify-center gap-2 shadow-[0_10px_24px_-6px_rgba(255,115,0,0.48)] active:scale-[0.97] transition-all"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Save & Sync Student Record</span>
              </button>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

interface CsvBulkImportSheetProps {
  open: boolean;
  onClose: () => void;
  onImported: (firstAdmissionNo?: string) => void;
}

export function CsvBulkImportSheet({
  open,
  onClose,
  onImported,
}: CsvBulkImportSheetProps) {
  const { state, bulkImportStudents } = useSchool();
  const [csvText, setCsvText] = useState('');
  const [sourceFileName, setSourceFileName] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setCsvText('');
      setSourceFileName(null);
    }
  }, [open]);

  const existingSet = useMemo(
    () => new Set(Object.keys(state.students)),
    [state.students]
  );

  const parsedRows = useMemo(
    () => (csvText.trim() ? parseStudentsCsv(csvText, existingSet) : []),
    [csvText, existingSet]
  );

  const validRows = useMemo(
    () => parsedRows.filter((r) => !r.isDuplicate && !r.validationError),
    [parsedRows]
  );

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSourceFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      setCsvText(String(reader.result ?? ''));
    };
    reader.readAsText(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleLoadSample = () => {
    setSourceFileName('ishethra_grade7_sample.csv');
    setCsvText(SAMPLE_STUDENTS_CSV);
  };

  const handleConfirmImport = () => {
    if (validRows.length === 0) return;
    const res = bulkImportStudents(validRows.map((r) => r.input));
    onImported(res.firstAddedId);
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="csv-import-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          role="dialog"
          aria-modal="true"
          aria-label="Bulk Import Students CSV"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
          className="fixed inset-0 md:absolute lg:fixed z-50 bg-[#1C1917]/50 backdrop-blur-[3px] flex items-end lg:items-center justify-center lg:p-6"
        >
          <motion.div
            key="csv-import-sheet"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 330 }}
            className="w-full lg:max-w-2xl max-h-[85%] lg:max-h-[86vh] bg-[#F4ECDC] rounded-t-[30px] lg:rounded-3xl border-t lg:border border-black/10 shadow-[0_-20px_50px_-12px_rgba(28,25,23,0.35)] lg:shadow-2xl flex flex-col overflow-hidden"
          >
            <div className="pt-2.5 pb-1 flex justify-center shrink-0 lg:hidden">
              <div className="w-10 h-1 rounded-full bg-[#1C1917]/20" />
            </div>

            <div className="px-5 pt-1 lg:pt-4 pb-3 border-b border-black/[0.06] flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-2xl bg-[#1C1917] text-[#D3D405] flex items-center justify-center shrink-0">
                  <FileSpreadsheet className="w-4.5 h-4.5" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-base font-extrabold tracking-tight text-[#1C1917] truncate">
                    Upload CSV (Bulk Import)
                  </h2>
                  <p className="text-[11px] text-[#6B655E] truncate">
                    Import multiple Hostellers & Day Scholars at once
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close CSV Import"
                className="min-h-[38px] min-w-[38px] -mr-1 rounded-full flex items-center justify-center text-[#6B655E] hover:text-[#1C1917] hover:bg-black/5"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto no-scrollbar px-5 py-4 space-y-4">
              <div className="bg-white/90 rounded-2xl border border-black/[0.05] p-4 space-y-3">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,text/csv"
                  onChange={handleFileChange}
                  className="hidden"
                  id="csv-student-upload-input"
                />
                <div className="grid grid-cols-2 gap-2">
                  <label
                    htmlFor="csv-student-upload-input"
                    className="min-h-[44px] px-3 rounded-2xl bg-[#F4ECDC] hover:bg-[#D3D405]/30 border border-black/[0.07] text-xs font-bold text-[#1C1917] flex items-center justify-center gap-1.5 cursor-pointer active:scale-[0.97] transition-all"
                  >
                    <Upload className="w-4 h-4 text-[#FF7300]" />
                    <span>Choose .CSV File</span>
                  </label>
                  <button
                    type="button"
                    onClick={handleLoadSample}
                    className="min-h-[44px] px-3 rounded-2xl bg-[#1C1917] hover:bg-[#292524] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 active:scale-[0.97] transition-all"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#D3D405]" />
                    <span>Load Sample CSV</span>
                  </button>
                </div>

                <p className="text-[11px] text-[#6B655E] leading-relaxed">
                  Columns: <span className="font-semibold text-[#1C1917]">FullName, AdmissionNo, GradeSection, StudentType, HouseOrRoute, RoomNo, Attendance, ParentEmail, Pin</span>
                </p>
              </div>

              {parsedRows.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between px-1">
                    <p className="text-xs font-bold text-[#1C1917]">
                      Preview ({sourceFileName ?? 'CSV'})
                    </p>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#D3D405] text-[#1C1917] text-[10.5px] font-extrabold tabular-nums">
                      {validRows.length} Ready
                    </span>
                  </div>

                  <div className="bg-white/90 rounded-2xl border border-black/[0.05] divide-y divide-black/[0.05]">
                    {parsedRows.map((row, idx) => {
                      const blocked = row.isDuplicate || Boolean(row.validationError);
                      return (
                        <div
                          key={`${row.input.admissionNo}-${idx}`}
                          className="p-3.5 flex items-start justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-[#1C1917] truncate">
                              {row.input.fullName || 'Unnamed'} ·{' '}
                              <span className="tabular-nums">{row.input.admissionNo || '—'}</span>
                            </p>
                            <p className="text-[11px] text-[#6B655E] truncate mt-0.5">
                              {row.input.residencyType === 'hosteller'
                                ? `Hosteller · ${row.input.house} (${row.input.dormRoom})`
                                : `Day Scholar · ${
                                    VAN_ROUTES.find((r) => r.id === row.input.vanRouteId)?.name ??
                                    'Karur'
                                  }`}
                            </p>
                            <p className="text-[10.5px] text-[#6B655E] truncate mt-0.5">
                              {row.input.parentEmail} · PIN {row.input.studentPin}
                            </p>
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold shrink-0 ${
                              blocked
                                ? 'bg-[#FEE2E2] text-[#991B1B]'
                                : 'bg-[#D3D405] text-[#1C1917]'
                            }`}
                          >
                            {row.isDuplicate
                              ? 'Duplicate'
                              : row.validationError
                              ? 'Invalid'
                              : 'Ready'}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <button
                type="button"
                disabled={validRows.length === 0}
                onClick={handleConfirmImport}
                className="w-full min-h-[48px] rounded-2xl bg-[#FF7300] hover:bg-[#E66700] disabled:opacity-45 text-white text-sm font-bold inline-flex items-center justify-center gap-2 shadow-[0_10px_24px_-6px_rgba(255,115,0,0.45)] active:scale-[0.97] transition-all"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  {validRows.length > 0
                    ? `Import ${validRows.length} Student${validRows.length > 1 ? 's' : ''}`
                    : 'Upload or Load Sample CSV to Import'}
                </span>
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
