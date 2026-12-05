import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  AlertCircle,
  Zap,
  Sparkles,
  GraduationCap,
  Users,
  BookOpenCheck,
  ShieldCheck,
} from 'lucide-react';
import { Role } from '../types';
import { useSchool } from '../context/SchoolContext';
import { BrandLogoBadge, BrandWordmark } from '../components/BrandMark';
import { SahayakDrawer } from '../components/SahayakDrawer';

const LOGIN_ROLES: { id: Role; label: string }[] = [
  { id: 'student', label: 'Student' },
  { id: 'parent', label: 'Parent' },
  { id: 'teacher', label: 'Teacher' },
  { id: 'warden', label: 'Warden' },
];

interface DemoAccountItem {
  id: string;
  roleLabel: string;
  badge: string;
  badgeTone: 'lime' | 'orange' | 'charcoal';
  title: string;
  meta: string;
  role: Role;
  admissionNo?: string;
  email?: string;
  password?: string;
  icon: React.ComponentType<{ className?: string }>;
}

const DEMO_ACCOUNTS: DemoAccountItem[] = [
  {
    id: 'demo-student-hostel',
    roleLabel: 'Student (Hosteller)',
    badge: 'Hosteller',
    badgeTone: 'lime',
    title: 'Aarav K.',
    meta: 'ISH202601',
    role: 'student',
    admissionNo: 'ISH202601',
    password: '1234',
    icon: GraduationCap,
  },
  {
    id: 'demo-student-day',
    roleLabel: 'Student (Day Scholar)',
    badge: 'Day Scholar',
    badgeTone: 'orange',
    title: 'Diya R.',
    meta: 'ISH202602',
    role: 'student',
    admissionNo: 'ISH202602',
    password: '1234',
    icon: GraduationCap,
  },
  {
    id: 'demo-parent-hostel',
    roleLabel: 'Parent (Hosteller)',
    badge: 'Hosteller',
    badgeTone: 'lime',
    title: 'ISH202601',
    meta: 'aarav.parent@gmail.com',
    role: 'parent',
    admissionNo: 'ISH202601',
    email: 'aarav.parent@gmail.com',
    icon: Users,
  },
  {
    id: 'demo-parent-day',
    roleLabel: 'Parent (Day Scholar)',
    badge: 'Day Scholar',
    badgeTone: 'orange',
    title: 'ISH202602',
    meta: 'diya.parent@gmail.com',
    role: 'parent',
    admissionNo: 'ISH202602',
    email: 'diya.parent@gmail.com',
    icon: Users,
  },
  {
    id: 'demo-teacher',
    roleLabel: 'Teacher',
    badge: 'Faculty',
    badgeTone: 'charcoal',
    title: 'Ms. Priya',
    meta: 'priya.teacher@ishethra.edu.in',
    role: 'teacher',
    email: 'priya.teacher@ishethra.edu.in',
    password: 'teacher123',
    icon: BookOpenCheck,
  },
  {
    id: 'demo-warden',
    roleLabel: 'Warden',
    badge: 'Hostel',
    badgeTone: 'charcoal',
    title: 'Mr. Ramesh',
    meta: 'ramesh.warden@ishethra.edu.in',
    role: 'warden',
    email: 'ramesh.warden@ishethra.edu.in',
    password: 'warden123',
    icon: ShieldCheck,
  },
];

export function LoginView() {
  const { login, toast } = useSchool();
  const [role, setRole] = useState<Role>('parent');
  const [admissionNo, setAdmissionNo] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [signingInDemoId, setSigningInDemoId] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleRoleSwitch = (nextRole: Role) => {
    if (signingInDemoId) return;
    setRole(nextRole);
    setError('');
  };

  const handleOneTapDemoLogin = (account: DemoAccountItem) => {
    if (signingInDemoId) return;
    setSigningInDemoId(account.id);
    setRole(account.role);
    setAdmissionNo(account.admissionNo ?? '');
    setEmail(account.email ?? '');
    setPassword(account.password ?? '');
    setError('');

    timerRef.current = window.setTimeout(() => {
      const res = login({
        role: account.role,
        admissionNo: account.admissionNo ?? '',
        email: account.email ?? '',
        password: account.password ?? '',
      });
      if (!res.ok) {
        setError(res.error ?? 'Unable to sign in with demo account.');
        setSigningInDemoId(null);
      }
    }, 180);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = login({
      role,
      admissionNo,
      email,
      password,
    });
    if (!res.ok) {
      setError(res.error ?? 'Please check your credentials and try again.');
    } else {
      setError('');
    }
  };

  return (
    <div className="min-h-dvh w-full bg-[#E6DDD0] md:py-5 md:px-4 flex items-center justify-center">
      <div className="w-full h-dvh md:w-[430px] md:max-w-[430px] md:h-[min(868px,calc(100dvh-40px))] ishethra-canvas md:rounded-[38px] md:shadow-[0_28px_72px_-16px_rgba(28,25,23,0.28)] md:border md:border-black/10 flex flex-col relative overflow-hidden">
        <div className="flex-1 overflow-y-auto no-scrollbar px-5 pt-7 pb-24 space-y-5">
          {/* Brand Hero Header */}
          <div className="flex flex-col items-center text-center">
            <BrandLogoBadge size="lg" />
            <h1 className="mt-3.5">
              <BrandWordmark size="lg" />
            </h1>
            <p className="text-xs font-medium text-[#6B655E] mt-1.5">
              Pungambadi, Karur · Gurukula-ICSE Campus Portal
            </p>
          </div>

          {/* Frosted Glass Login Card */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="bg-white/88 backdrop-blur-xl rounded-3xl border border-black/[0.06] shadow-[0_16px_40px_-14px_rgba(28,25,23,0.14)] p-4.5 space-y-4"
          >
            {/* 4-Tab Role Selector */}
            <div
              role="tablist"
              aria-label="Select login role"
              className="grid grid-cols-4 gap-1 p-1 bg-[#F4ECDC]/85 rounded-2xl border border-black/[0.05]"
            >
              {LOGIN_ROLES.map((tab) => {
                const active = tab.id === role;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => handleRoleSwitch(tab.id)}
                    className={`min-h-[38px] rounded-xl text-xs font-bold transition-all active:scale-[0.96] whitespace-nowrap ${
                      active
                        ? 'bg-[#1C1917] text-white shadow-xs'
                        : 'text-[#6B655E] hover:text-[#1C1917]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Dynamic Role-Specific Inputs */}
            <form onSubmit={handleSubmit} className="space-y-3.5">
              {role === 'student' && (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                      Admission Number
                    </label>
                    <input
                      type="text"
                      value={admissionNo}
                      onChange={(e) => setAdmissionNo(e.target.value)}
                      placeholder="e.g., ISH202601"
                      autoComplete="username"
                      className="w-full min-h-[44px] px-3.5 rounded-2xl bg-[#F4ECDC]/60 border border-black/[0.08] text-sm font-medium text-[#1C1917] placeholder:text-[#6B655E]/65 uppercase focus:outline-none focus:border-[#FF7300]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                      Password / PIN
                    </label>
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter 4-digit PIN (e.g., 1234)"
                      autoComplete="current-password"
                      className="w-full min-h-[44px] px-3.5 rounded-2xl bg-[#F4ECDC]/60 border border-black/[0.08] text-sm text-[#1C1917] placeholder:text-[#6B655E]/65 focus:outline-none focus:border-[#FF7300]"
                    />
                  </div>
                </>
              )}

              {role === 'parent' && (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                      Student Admission Number
                    </label>
                    <input
                      type="text"
                      value={admissionNo}
                      onChange={(e) => setAdmissionNo(e.target.value)}
                      placeholder="e.g., ISH202601 or ISH202602"
                      className="w-full min-h-[44px] px-3.5 rounded-2xl bg-[#F4ECDC]/60 border border-black/[0.08] text-sm font-medium text-[#1C1917] placeholder:text-[#6B655E]/65 uppercase focus:outline-none focus:border-[#FF7300]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                      Parent Email ID
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="aarav.parent@gmail.com"
                      autoComplete="email"
                      className="w-full min-h-[44px] px-3.5 rounded-2xl bg-[#F4ECDC]/60 border border-black/[0.08] text-sm text-[#1C1917] placeholder:text-[#6B655E]/65 focus:outline-none focus:border-[#FF7300]"
                    />
                  </div>
                </>
              )}

              {role === 'teacher' && (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                      Teacher Email ID
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="priya.teacher@ishethra.edu.in"
                      autoComplete="email"
                      className="w-full min-h-[44px] px-3.5 rounded-2xl bg-[#F4ECDC]/60 border border-black/[0.08] text-sm text-[#1C1917] placeholder:text-[#6B655E]/65 focus:outline-none focus:border-[#FF7300]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                      Password
                    </label>
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter password"
                      autoComplete="current-password"
                      className="w-full min-h-[44px] px-3.5 rounded-2xl bg-[#F4ECDC]/60 border border-black/[0.08] text-sm text-[#1C1917] placeholder:text-[#6B655E]/65 focus:outline-none focus:border-[#FF7300]"
                    />
                  </div>
                </>
              )}

              {role === 'warden' && (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                      Warden Email ID
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="ramesh.warden@ishethra.edu.in"
                      autoComplete="email"
                      className="w-full min-h-[44px] px-3.5 rounded-2xl bg-[#F4ECDC]/60 border border-black/[0.08] text-sm text-[#1C1917] placeholder:text-[#6B655E]/65 focus:outline-none focus:border-[#FF7300]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                      Password
                    </label>
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter password"
                      autoComplete="current-password"
                      className="w-full min-h-[44px] px-3.5 rounded-2xl bg-[#F4ECDC]/60 border border-black/[0.08] text-sm text-[#1C1917] placeholder:text-[#6B655E]/65 focus:outline-none focus:border-[#FF7300]"
                    />
                  </div>
                </>
              )}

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
                className="w-full min-h-[48px] rounded-2xl bg-[#FF7300] hover:bg-[#E66700] text-white text-sm font-bold inline-flex items-center justify-center gap-2 shadow-[0_10px_24px_-6px_rgba(255,115,0,0.48)] active:scale-[0.97] transition-all"
              >
                <span>
                  Sign In as {LOGIN_ROLES.find((r) => r.id === role)?.label}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </motion.div>

          {/* Always-Visible Quick Demo Login (1-Tap) for ALL 4 Roles */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 text-[#FF7300]" />
                <h2 className="text-xs font-extrabold tracking-tight text-[#1C1917]">
                  Quick Demo Login (1-Tap)
                </h2>
              </div>
              <span className="text-[10.5px] font-semibold text-[#6B655E]">
                All 4 Roles · Instant Sign-In
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {DEMO_ACCOUNTS.map((acct) => {
                const Icon = acct.icon;
                const isBusy = signingInDemoId === acct.id;
                const badgeClass =
                  acct.badgeTone === 'lime'
                    ? 'bg-[#D3D405] text-[#1C1917]'
                    : acct.badgeTone === 'orange'
                    ? 'bg-[#FF7300]/15 text-[#C85600]'
                    : 'bg-[#1C1917] text-white';

                return (
                  <button
                    key={acct.id}
                    type="button"
                    disabled={signingInDemoId !== null}
                    onClick={() => handleOneTapDemoLogin(acct)}
                    className={`p-3 rounded-2xl border text-left transition-all active:scale-[0.97] flex flex-col justify-between gap-2 min-h-[86px] ${
                      isBusy
                        ? 'bg-[#1C1917] text-white border-[#1C1917] shadow-md'
                        : 'bg-white/88 hover:bg-white border-black/[0.06] shadow-[0_6px_18px_-10px_rgba(28,25,23,0.12)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span
                        className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${
                          isBusy
                            ? 'bg-white/15 text-[#D3D405]'
                            : 'bg-[#F4ECDC] text-[#1C1917]'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[9.5px] font-extrabold shrink-0 ${badgeClass}`}
                      >
                        {acct.badge}
                      </span>
                    </div>

                    <div className="min-w-0">
                      <p
                        className={`text-[10px] font-semibold truncate ${
                          isBusy ? 'text-[#D3D405]' : 'text-[#6B655E]'
                        }`}
                      >
                        {acct.roleLabel}
                      </p>
                      <p
                        className={`text-xs font-extrabold truncate mt-0.5 ${
                          isBusy ? 'text-white' : 'text-[#1C1917]'
                        }`}
                      >
                        {acct.title}
                      </p>
                      <p
                        className={`text-[10.5px] truncate mt-0.5 tabular-nums ${
                          isBusy ? 'text-white/75' : 'text-[#6B655E]'
                        }`}
                      >
                        {acct.meta}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        {/* School Info Mode Bilingual Sahayak FAB & Drawer */}
        <SahayakDrawer session={null} fabBottomClass="bottom-5" />

        {/* Inline Toast on Login Screen */}
        <AnimatePresence>
          {toast && (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              className="absolute bottom-20 left-4 right-4 z-40 pointer-events-none flex justify-center"
            >
              <div className="bg-[#1C1917] text-white text-xs font-medium px-4 py-2.5 rounded-full shadow-xl border border-white/10 max-w-full flex items-center gap-2">
                <Sparkles className="w-3.5 h-3.5 text-[#D3D405] shrink-0" />
                <span className="truncate">{toast.text}</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
