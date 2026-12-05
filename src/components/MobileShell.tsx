import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronDown, RotateCcw, LogOut } from 'lucide-react';
import { AuthSession } from '../types';
import { useSchool } from '../context/SchoolContext';
import { SahayakDrawer } from './SahayakDrawer';
import { BrandLogoBadge, BrandWordmark } from './BrandMark';

export interface NavTabItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badgeCount?: number;
}

interface MobileShellProps {
  session: AuthSession;
  tabs: NavTabItem[];
  activeTab: string;
  onTabChange: (tabId: string) => void;
  fullScreenOverlay?: React.ReactNode;
  children: React.ReactNode;
}

function getInitials(name: string): string {
  const cleaned = name.replace(/^(Sri|Smt\.)\s+/i, '').trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'IC';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function getShortDisplayName(session: AuthSession): string {
  if (session.role === 'parent') return 'Parent';
  if (session.role === 'teacher') return 'Teacher';
  if (session.role === 'warden') return 'Warden';
  return session.displayName.split(' ')[0] || 'Student';
}

export function MobileShell({
  session,
  tabs,
  activeTab,
  onTabChange,
  fullScreenOverlay,
  children,
}: MobileShellProps) {
  const { resetDemoData, logout, toast } = useSchool();
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [session.role, session.admissionNo, activeTab]);

  return (
    <div className="min-h-dvh w-full bg-[#E6DDD0] md:py-5 md:px-4 flex items-center justify-center">
      <div className="w-full h-dvh md:w-[430px] md:max-w-[430px] md:h-[min(868px,calc(100dvh-40px))] ishethra-canvas md:rounded-[38px] md:shadow-[0_28px_72px_-16px_rgba(28,25,23,0.28)] md:border md:border-black/10 flex flex-col relative overflow-hidden">
        {/* Minimal Frosted Top Header with Logged-In User Avatar Pill */}
        <header
          ref={headerRef}
          className="h-[58px] shrink-0 bg-[#F4ECDC]/75 backdrop-blur-xl border-b border-black/[0.05] px-4 flex items-center justify-between gap-3 z-30 relative"
        >
          {/* Brand Logo Mark + Wordmark */}
          <div className="flex items-center gap-2.5 min-w-0">
            <BrandLogoBadge size="sm" />
            <BrandWordmark size="sm" />
          </div>

          {/* Logged-In User Avatar Pill */}
          <button
            type="button"
            onClick={() => setProfileMenuOpen((open) => !open)}
            aria-expanded={profileMenuOpen}
            aria-haspopup="menu"
            className="min-h-[38px] pl-1.5 pr-3 py-1 rounded-full bg-white/90 hover:bg-white border border-black/[0.06] shadow-[0_2px_10px_-2px_rgba(28,25,23,0.08)] text-xs font-semibold text-[#1C1917] active:scale-[0.97] transition-all duration-150 flex items-center gap-2 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#FF7300]"
          >
            <span className="w-6.5 h-6.5 rounded-full bg-[#1C1917] text-[#D3D405] text-[10px] font-extrabold flex items-center justify-center shrink-0">
              {getInitials(session.displayName)}
            </span>
            <span>{getShortDisplayName(session)}</span>
            <ChevronDown
              className={`w-3.5 h-3.5 text-[#6B655E] transition-transform duration-150 ${
                profileMenuOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {/* Profile Popover (Name, Role/Admission No, Reset Demo Data, Logout) */}
          <AnimatePresence>
            {profileMenuOpen && (
              <motion.div
                key="profile-popover"
                initial={{ opacity: 0, y: -6, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.97 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                role="menu"
                className="absolute right-4 top-[56px] w-[268px] bg-white/95 backdrop-blur-xl rounded-3xl border border-black/[0.07] shadow-[0_20px_48px_-12px_rgba(28,25,23,0.22)] p-3 z-50 space-y-2.5"
              >
                <div className="flex items-center gap-3 px-2 py-1.5">
                  <div className="w-10 h-10 rounded-full bg-[#1C1917] text-[#D3D405] text-xs font-extrabold flex items-center justify-center shrink-0">
                    {getInitials(session.displayName)}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#1C1917] truncate">
                      {session.displayName}
                    </p>
                    <p className="text-[11px] text-[#6B655E] leading-snug mt-0.5">
                      {session.subtitle}
                    </p>
                  </div>
                </div>

                <div className="pt-2 border-t border-black/[0.06] space-y-1">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      resetDemoData();
                      setProfileMenuOpen(false);
                    }}
                    className="w-full min-h-[42px] px-3 rounded-2xl text-left text-xs font-semibold text-[#C85600] hover:bg-[#FF7300]/10 active:scale-[0.98] transition-all flex items-center gap-2.5"
                  >
                    <RotateCcw className="w-4 h-4 shrink-0" />
                    <span>Reset Demo Data</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      logout();
                    }}
                    className="w-full min-h-[42px] px-3 rounded-2xl text-left text-xs font-bold text-[#1C1917] bg-[#F4ECDC]/75 hover:bg-[#1C1917] hover:text-white active:scale-[0.98] transition-all flex items-center gap-2.5"
                  >
                    <LogOut className="w-4 h-4 shrink-0" />
                    <span>Logout</span>
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </header>

        {/* Scrollable Content Viewport */}
        <main ref={scrollRef} className="flex-1 overflow-y-auto no-scrollbar pb-32">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={`${session.role}-${session.admissionNo ?? 'staff'}-${activeTab}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </main>

        {/* Bilingual Gemini AI Assistant FAB & Drawer */}
        <SahayakDrawer session={session} />

        {/* Smooth Slide-In Toast */}
        <AnimatePresence>
          {toast && (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 14, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.96 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              role="status"
              aria-live="polite"
              className="absolute bottom-[92px] left-4 right-4 z-40 pointer-events-none flex justify-center"
            >
              <div className="bg-[#1C1917] text-white text-xs font-medium px-4 py-2.5 rounded-full shadow-[0_14px_30px_-8px_rgba(28,25,23,0.45)] border border-white/10 max-w-full flex items-center gap-2">
                <span
                  className="w-2 h-2 rounded-full bg-[#D3D405] shrink-0"
                  aria-hidden="true"
                />
                <span className="truncate">{toast.text}</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Floating Glassmorphic Dark Charcoal Bottom Navigation Pill */}
        <nav
          aria-label="Primary navigation"
          className="absolute bottom-3.5 left-3.5 right-3.5 z-30 bg-[#1C1917]/92 backdrop-blur-xl rounded-full shadow-[0_18px_40px_-10px_rgba(28,25,23,0.5)] border border-white/10 px-2 py-1.5"
        >
          <div
            className={`grid items-center ${
              tabs.length === 3
                ? 'grid-cols-3'
                : tabs.length === 5
                ? 'grid-cols-5'
                : 'grid-cols-4'
            }`}
          >
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = tab.id === activeTab;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onTabChange(tab.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`min-h-[48px] flex flex-col items-center justify-center gap-1 rounded-full transition-all duration-150 relative active:scale-[0.94] focus-visible:outline-2 focus-visible:outline-[#FF7300] ${
                    isActive
                      ? 'text-white'
                      : 'text-white/55 hover:text-white/85'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId={`nav-pill-${session.role}`}
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0.5 rounded-full bg-white/10"
                      aria-hidden="true"
                    />
                  )}
                  <div className="relative z-10 flex items-center justify-center">
                    <Icon
                      className={`w-[19px] h-[19px] transition-colors ${
                        isActive ? 'text-[#FF7300] stroke-[2.25]' : 'stroke-[1.75]'
                      }`}
                    />
                    {typeof tab.badgeCount === 'number' && tab.badgeCount > 0 && (
                      <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[#D3D405] text-[#1C1917] text-[10px] font-bold tabular-nums flex items-center justify-center shadow-xs">
                        {tab.badgeCount}
                      </span>
                    )}
                  </div>
                  <div className="relative z-10 flex items-center gap-1">
                    <span
                      className={`text-[10px] leading-none whitespace-nowrap ${
                        isActive ? 'font-semibold text-white' : 'font-medium'
                      }`}
                    >
                      {tab.label}
                    </span>
                    {isActive && (
                      <span
                        className="w-1.5 h-1.5 rounded-full bg-[#D3D405] shadow-[0_0_8px_#D3D405]"
                        aria-hidden="true"
                      />
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </nav>

        {/* Full-Screen Overlay Slot (e.g., Physics Archery Arena) */}
        <AnimatePresence>{fullScreenOverlay}</AnimatePresence>
      </div>
    </div>
  );
}
