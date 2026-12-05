import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Camera,
  Upload,
  Sparkles,
  X,
  CheckCircle2,
  AlertCircle,
  Lightbulb,
  FileText,
  CopyCheck,
  ScanLine,
  RotateCcw,
} from 'lucide-react';
import { AcademicSubject } from '../types';
import {
  PreparedScanImage,
  compressImageFileToScan,
  generateSampleHandwrittenMathNote,
} from '../utils/sampleNotebook';

interface StudentScanResult {
  transcription: string;
  praise: string;
  error_found: string;
  socratic_hint: string;
}

interface TeacherScanResult {
  transcription: string;
  error_found: string;
  suggested_score: string;
  parent_remark: string;
}

interface HandwrittenScannerDrawerProps {
  open: boolean;
  mode: 'student' | 'teacher';
  studentName: string;
  defaultSubject?: AcademicSubject;
  onClose: () => void;
  onCopyRemark?: (subject: AcademicSubject, remark: string) => void;
}

const SUBJECT_CHOICES: AcademicSubject[] = [
  'Mathematics',
  'Science',
  'English',
  'Tamil',
  'Social Studies',
];

export function HandwrittenScannerDrawer({
  open,
  mode,
  studentName,
  defaultSubject = 'Mathematics',
  onClose,
  onCopyRemark,
}: HandwrittenScannerDrawerProps) {
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const uploadInputRef = useRef<HTMLInputElement | null>(null);
  const activeControllerRef = useRef<AbortController | null>(null);

  const [subject, setSubject] = useState<AcademicSubject>(defaultSubject);
  const [image, setImage] = useState<PreparedScanImage | null>(null);
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState('');
  const [studentResult, setStudentResult] = useState<StudentScanResult | null>(null);
  const [teacherResult, setTeacherResult] = useState<TeacherScanResult | null>(null);
  const [copiedRemark, setCopiedRemark] = useState(false);

  // Abort any in-flight scan when drawer closes or component unmounts
  useEffect(() => {
    if (!open && activeControllerRef.current) {
      activeControllerRef.current.abort();
      activeControllerRef.current = null;
      setScanning(false);
    }
    return () => {
      if (activeControllerRef.current) {
        activeControllerRef.current.abort();
        activeControllerRef.current = null;
      }
    };
  }, [open]);

  const runGeminiVisionScan = async (
    prepared: PreparedScanImage,
    activeSubject: AcademicSubject
  ) => {
    if (activeControllerRef.current) {
      activeControllerRef.current.abort();
    }
    const controller = new AbortController();
    activeControllerRef.current = controller;
    let timedOut = false;
    const timeoutId = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, 15000);

    setImage(prepared);
    setError('');
    setStudentResult(null);
    setTeacherResult(null);
    setCopiedRemark(false);
    setScanning(true);

    try {
      const response = await fetch('/api/scan-homework', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          role: mode,
          imageBase64: prepared.base64,
          mimeType: prepared.mimeType,
          subject: activeSubject,
          studentName,
        }),
      });
      const data = (await response.json()) as {
        mode?: 'student' | 'teacher';
        result?: StudentScanResult | TeacherScanResult;
        error?: string;
      };

      if (!response.ok || !data.result) {
        throw new Error(data.error || 'Could not analyze the handwritten note right now.');
      }

      if (mode === 'student') {
        setStudentResult(data.result as StudentScanResult);
      } else {
        setTeacherResult(data.result as TeacherScanResult);
      }
    } catch (err: unknown) {
      if (timedOut) {
        setError('Scan timed out after 15 seconds. Tap Retry to try again.');
      } else if (err instanceof Error && err.name === 'AbortError') {
        // User intentionally closed or cleared the scanner
        setError('');
      } else {
        setError(
          err instanceof Error
            ? err.message
            : 'Unable to scan handwritten work right now. Please tap Retry.'
        );
      }
    } finally {
      window.clearTimeout(timeoutId);
      if (activeControllerRef.current === controller) {
        activeControllerRef.current = null;
      }
      setScanning(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const prepared = await compressImageFileToScan(file);
      await runGeminiVisionScan(prepared, subject);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to process image.');
    }
  };

  const handleLoadSampleNote = async () => {
    try {
      setSubject('Mathematics');
      const sample = generateSampleHandwrittenMathNote(studentName);
      await runGeminiVisionScan(sample, 'Mathematics');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to generate sample note.');
    }
  };

  const handleReset = () => {
    if (activeControllerRef.current) {
      activeControllerRef.current.abort();
      activeControllerRef.current = null;
    }
    setScanning(false);
    setImage(null);
    setError('');
    setStudentResult(null);
    setTeacherResult(null);
    setCopiedRemark(false);
  };

  const handleRetry = () => {
    if (image) {
      void runGeminiVisionScan(image, subject);
    } else {
      void handleLoadSampleNote();
    }
  };

  const handleApplyRemark = () => {
    if (!teacherResult?.parent_remark || !onCopyRemark) return;
    onCopyRemark(subject, teacherResult.parent_remark);
    setCopiedRemark(true);
    window.setTimeout(() => {
      onClose();
    }, 450);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          role="dialog"
          aria-modal="true"
          aria-label={
            mode === 'student'
              ? 'Scan Handwritten Work AI Tutor'
              : 'AI Notebook Grader'
          }
          onClick={(e) => {
            if (e.target === e.currentTarget && !scanning) onClose();
          }}
          className="fixed inset-0 md:absolute lg:fixed z-50 bg-[#1C1917]/55 backdrop-blur-[3px] flex items-end lg:items-center justify-center lg:p-6"
        >
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 330 }}
            className="w-full max-w-[430px] lg:max-w-2xl bg-[#F4ECDC] rounded-t-[30px] lg:rounded-3xl border-t lg:border border-black/10 max-h-[90%] lg:max-h-[88vh] flex flex-col overflow-hidden shadow-2xl"
          >
            {/* Header */}
            <div className="px-5 pt-4 pb-3.5 bg-[#1C1917] text-white flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-2xl bg-[#FF7300] text-white flex items-center justify-center shrink-0">
                  <ScanLine className="w-4.5 h-4.5" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h2 className="text-sm font-extrabold tracking-tight truncate">
                      {mode === 'student'
                        ? 'AI Handwritten Tutor'
                        : 'AI Notebook Grader'}
                    </h2>
                    <span className="px-2 py-0.5 rounded-full bg-[#D3D405] text-[#1C1917] text-[9.5px] font-extrabold shrink-0">
                      Gemini Vision
                    </span>
                  </div>
                  <p className="text-[11px] text-white/70 truncate mt-0.5">
                    {mode === 'student'
                      ? 'Socratic hints · Never gives away final answers'
                      : `Grading for ${studentName} · Auto-fills remarks`}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close scanner"
                className="min-h-[38px] min-w-[38px] -mr-1.5 rounded-full flex items-center justify-center text-white/75 hover:bg-white/10 shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="p-5 space-y-4 overflow-y-auto no-scrollbar">
              {/* Subject selector */}
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#1C1917] shrink-0">
                  Subject
                </span>
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                  {SUBJECT_CHOICES.map((sub) => {
                    const active = subject === sub;
                    return (
                      <button
                        key={sub}
                        type="button"
                        disabled={scanning}
                        onClick={() => setSubject(sub)}
                        className={`min-h-[32px] px-2.5 rounded-full text-[11px] font-bold whitespace-nowrap shrink-0 transition-all ${
                          active
                            ? 'bg-[#1C1917] text-white'
                            : 'bg-white/85 text-[#6B655E] border border-black/[0.06]'
                        }`}
                      >
                        {sub === 'Social Studies' ? 'Social' : sub}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Hidden file inputs */}
              <input
                ref={cameraInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleFileChange}
                className="hidden"
              />
              <input
                ref={uploadInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />

              {/* Capture / Upload / Sample Controls */}
              <div className="space-y-2.5">
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    disabled={scanning}
                    onClick={() => cameraInputRef.current?.click()}
                    className="min-h-[46px] px-3 rounded-2xl bg-[#1C1917] hover:bg-[#292524] disabled:opacity-60 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 active:scale-[0.97] transition-all"
                  >
                    <Camera className="w-4 h-4 text-[#D3D405] shrink-0" />
                    <span>Capture Photo</span>
                  </button>
                  <button
                    type="button"
                    disabled={scanning}
                    onClick={() => uploadInputRef.current?.click()}
                    className="min-h-[46px] px-3 rounded-2xl bg-white hover:bg-white/90 disabled:opacity-60 border border-black/[0.08] text-[#1C1917] text-xs font-bold inline-flex items-center justify-center gap-1.5 active:scale-[0.97] transition-all"
                  >
                    <Upload className="w-4 h-4 text-[#FF7300] shrink-0" />
                    <span>Upload Image</span>
                  </button>
                </div>

                <button
                  type="button"
                  disabled={scanning}
                  onClick={handleLoadSampleNote}
                  className="w-full min-h-[46px] px-4 rounded-2xl bg-[#FF7300] hover:bg-[#E66700] disabled:opacity-60 text-white text-xs font-extrabold inline-flex items-center justify-center gap-2 shadow-[0_10px_24px_-6px_rgba(255,115,0,0.48)] active:scale-[0.97] transition-all"
                >
                  <Sparkles className="w-4 h-4 shrink-0" />
                  <span>Load Sample Handwritten Math Note</span>
                </button>
              </div>

              {/* Notebook Image Preview + Animated Shimmer Scanner Overlay */}
              {image && (
                <div className="relative rounded-3xl overflow-hidden border border-black/[0.08] bg-white shadow-sm">
                  <img
                    src={image.dataUrl}
                    alt={image.label}
                    className="w-full max-h-[210px] lg:max-h-[280px] object-contain bg-[#FAF6EC]"
                  />

                  {scanning && (
                    <div
                      aria-live="polite"
                      className="absolute inset-0 bg-[#1C1917]/38 backdrop-blur-[1.5px] flex flex-col items-center justify-center p-4"
                    >
                      {/* Animated orange scanning laser line */}
                      <motion.div
                        aria-hidden="true"
                        initial={{ y: -90 }}
                        animate={{ y: 90 }}
                        transition={{
                          duration: 1.35,
                          repeat: Infinity,
                          repeatType: 'reverse',
                          ease: 'easeInOut',
                        }}
                        className="absolute left-3 right-3 h-1 rounded-full bg-[#FF7300] shadow-[0_0_18px_4px_rgba(255,115,0,0.85)]"
                      />
                      <div className="relative z-10 px-4 py-2 rounded-full bg-[#1C1917]/90 text-white text-xs font-bold inline-flex items-center gap-2 shadow-lg">
                        <Sparkles className="w-3.5 h-3.5 text-[#D3D405] animate-pulse" />
                        <span>Reading handwriting with Gemini Vision...</span>
                      </div>
                    </div>
                  )}

                  {!scanning && (
                    <div className="px-3.5 py-2 bg-[#1C1917]/90 text-white flex items-center justify-between gap-2 text-[11px]">
                      <span className="truncate font-medium">{image.label}</span>
                      <button
                        type="button"
                        onClick={handleReset}
                        className="inline-flex items-center gap-1 text-[#D3D405] font-bold shrink-0"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Clear</span>
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Shimmer Skeleton Cards while analyzing */}
              {scanning && (
                <div className="space-y-2.5 animate-pulse">
                  <div className="h-16 rounded-2xl bg-white/80 border border-black/[0.05]" />
                  <div className="h-20 rounded-2xl bg-white/80 border border-black/[0.05]" />
                </div>
              )}

              {/* Error State with Inline Retry Button */}
              {error && !scanning && (
                <div className="rounded-2xl bg-[#FEE2E2] border border-[#DC2626]/20 p-3.5 space-y-2.5 text-xs text-[#991B1B]">
                  <div className="flex items-start gap-2.5">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <p className="font-semibold leading-snug">{error}</p>
                  </div>
                  <button
                    type="button"
                    onClick={handleRetry}
                    className="w-full min-h-[38px] rounded-xl bg-[#1C1917] hover:bg-[#292524] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 active:scale-[0.97] transition-all"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-[#D3D405]" />
                    <span>Retry Scan</span>
                  </button>
                </div>
              )}

              {/* STUDENT RESULTS (Socratic Tutor) */}
              {mode === 'student' && studentResult && !scanning && (
                <div className="space-y-3">
                  {/* Transcription */}
                  <div className="bg-white/92 rounded-2xl border border-black/[0.06] p-4 space-y-1.5">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[#1C1917]">
                      <FileText className="w-3.5 h-3.5 text-[#FF7300]" />
                      <span>What You Wrote</span>
                    </div>
                    <p className="text-xs font-mono text-[#1C1917] whitespace-pre-line leading-relaxed bg-[#F4ECDC]/65 rounded-xl p-3">
                      {studentResult.transcription}
                    </p>
                  </div>

                  {/* Praise */}
                  <div className="rounded-2xl bg-[#D3D405]/35 border border-[#1C1917]/10 p-4 space-y-1">
                    <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#1C1917]">
                      <CheckCircle2 className="w-4 h-4 text-[#1C1917]" />
                      <span>Great Job On</span>
                    </div>
                    <p className="text-xs text-[#1C1917] leading-relaxed">
                      {studentResult.praise}
                    </p>
                  </div>

                  {/* Exact Step Slip */}
                  <div className="rounded-2xl bg-[#FF7300]/12 border border-[#FF7300]/30 p-4 space-y-1">
                    <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#C85600]">
                      <AlertCircle className="w-4 h-4 text-[#FF7300]" />
                      <span>Check This Step</span>
                    </div>
                    <p className="text-xs text-[#1C1917] leading-relaxed">
                      {studentResult.error_found}
                    </p>
                  </div>

                  {/* Socratic Hint */}
                  <div className="rounded-2xl bg-[#1C1917] text-white p-4 space-y-1.5 shadow-md">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#D3D405]">
                        <Lightbulb className="w-4 h-4" />
                        <span>Socratic Tutor Hint</span>
                      </div>
                      <span className="text-[10px] font-semibold text-white/60">
                        You solve the final step!
                      </span>
                    </div>
                    <p className="text-xs text-white/90 leading-relaxed">
                      {studentResult.socratic_hint}
                    </p>
                  </div>
                </div>
              )}

              {/* TEACHER RESULTS (AI Notebook Grader) */}
              {mode === 'teacher' && teacherResult && !scanning && (
                <div className="space-y-3">
                  {/* Rubric Score + Transcription */}
                  <div className="bg-white/94 rounded-2xl border border-black/[0.06] p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-[#1C1917]">
                        <FileText className="w-3.5 h-3.5 text-[#FF7300]" />
                        <span>Transcribed Notebook Work</span>
                      </div>
                      <span className="px-3 py-1 rounded-full bg-[#D3D405] text-[#1C1917] text-xs font-extrabold tabular-nums shrink-0">
                        Rubric: {teacherResult.suggested_score}
                      </span>
                    </div>
                    <p className="text-xs font-mono text-[#1C1917] whitespace-pre-line leading-relaxed bg-[#F4ECDC]/65 rounded-xl p-3">
                      {teacherResult.transcription}
                    </p>
                  </div>

                  {/* Conceptual Gaps / Error Found */}
                  <div className="rounded-2xl bg-[#FF7300]/12 border border-[#FF7300]/25 p-4 space-y-1">
                    <p className="text-xs font-extrabold text-[#C85600]">
                      Error & Conceptual Gap Found
                    </p>
                    <p className="text-xs text-[#1C1917] leading-relaxed">
                      {teacherResult.error_found}
                    </p>
                  </div>

                  {/* Suggested Polite Parent Remark + Copy to Remarks */}
                  <div className="rounded-2xl bg-[#1C1917] text-white p-4 space-y-3">
                    <div>
                      <p className="text-[11px] font-bold text-[#D3D405]">
                        Suggested 1-Line Parent Remark ({subject})
                      </p>
                      <p className="text-xs text-white/92 leading-relaxed mt-1">
                        “{teacherResult.parent_remark}”
                      </p>
                    </div>
                    {onCopyRemark && (
                      <button
                        type="button"
                        onClick={handleApplyRemark}
                        className="w-full min-h-[44px] rounded-xl bg-[#FF7300] hover:bg-[#E66700] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 active:scale-[0.97] transition-all"
                      >
                        <CopyCheck className="w-4 h-4" />
                        <span>
                          {copiedRemark
                            ? `Copied to ${subject} Remark ✓`
                            : `Copy to ${subject} Remarks`}
                        </span>
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
