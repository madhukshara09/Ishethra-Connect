import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Sparkles,
  X,
  Send,
  RotateCcw,
  AlertCircle,
} from 'lucide-react';
import { AuthSession } from '../types';
import { useSchool } from '../context/SchoolContext';
import { BrandLogoBadge } from './BrandMark';
import {
  AssistantLang,
  TAMIL_SCRIPT_REGEX,
  buildSahayakSystemPrompt,
  getSahayakRoleConfig,
} from '../utils/sahayakPrompt';

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  isError?: boolean;
}

interface SahayakDrawerProps {
  session: AuthSession | null;
  fabBottomClass?: string;
}

export function SahayakDrawer({
  session,
  fabBottomClass = 'bottom-[86px]',
}: SahayakDrawerProps) {
  const { state } = useSchool();
  const [open, setOpen] = useState(false);
  const [language, setLanguage] = useState<AssistantLang>('en');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [lastFailedPrompt, setLastFailedPrompt] = useState<string | null>(null);

  const listEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const sessionKey = session
    ? `${session.role}:${session.admissionNo ?? session.email ?? 'staff'}`
    : 'logged-out';

  // Privacy safeguard: clear chat thread whenever logged-in user/role changes
  useEffect(() => {
    setMessages([]);
    setLastFailedPrompt(null);
    setInput('');
  }, [sessionKey]);

  const roleConfig = useMemo(
    () => getSahayakRoleConfig(session, state),
    [session, state]
  );

  useEffect(() => {
    if (open) {
      listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isLoading, open]);

  useEffect(() => {
    if (open) {
      const timer = window.setTimeout(() => {
        inputRef.current?.focus();
      }, 240);
      return () => window.clearTimeout(timer);
    }
  }, [open]);

  const sendQuestion = async (rawText: string, overrideLang?: AssistantLang) => {
    const trimmed = rawText.trim();
    if (!trimmed || isLoading) return;

    const hasTamilScript = TAMIL_SCRIPT_REGEX.test(trimmed);
    const effectiveLang: AssistantLang =
      overrideLang ?? (hasTamilScript ? 'ta' : language);

    if (effectiveLang !== language) {
      setLanguage(effectiveLang);
    }

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };

    const nextHistory = [...messages.filter((m) => !m.isError), userMsg];
    setMessages(nextHistory);
    setInput('');
    setIsLoading(true);
    setLastFailedPrompt(null);

    try {
      const scopedSystemPrompt = buildSahayakSystemPrompt(
        session,
        state,
        effectiveLang
      );

      const response = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          language: effectiveLang,
          systemInstruction: scopedSystemPrompt,
          messages: nextHistory.map((m) => ({ role: m.role, text: m.text })),
        }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        reply?: string;
        error?: string;
      };

      if (!response.ok || !data.reply) {
        throw new Error(
          data.error ||
            'Unable to reach Ishethra Sahayak right now. Please try again.'
        );
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `m-${Date.now()}`,
          role: 'model',
          text: data.reply as string,
        },
      ]);
    } catch (err: unknown) {
      const errorText =
        err instanceof Error
          ? err.message
          : 'Unable to reach Ishethra Sahayak right now. Please try again.';
      setLastFailedPrompt(trimmed);
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'model',
          text: errorText,
          isError: true,
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendQuestion(input);
  };

  const handleResetChat = () => {
    setMessages([]);
    setLastFailedPrompt(null);
  };

  return (
    <>
      {/* Gradient-Ring Floating AI Assistant FAB */}
      <div
        className={`absolute lg:fixed right-4 ${fabBottomClass} lg:bottom-6 lg:right-6 z-30 p-[2px] rounded-full bg-gradient-to-tr from-[#FF7300] to-[#D3D405] shadow-[0_12px_28px_-6px_rgba(255,115,0,0.45)]`}
      >
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open Ishethra Sahayak Assistant"
          className="h-[48px] px-4 rounded-full bg-[#1C1917] hover:bg-[#292524] text-white inline-flex items-center gap-2 active:scale-[0.96] transition-transform duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF7300]"
        >
          <Sparkles className="w-4 h-4 text-[#D3D405] shrink-0" />
          <span className="text-xs font-semibold tracking-tight whitespace-nowrap">
            Sahayak
          </span>
        </button>
      </div>

      {/* Spring Slide-Up Role-Aware Bilingual Chat Drawer */}
      <AnimatePresence>
        {open && (
          <motion.div
            key="sahayak-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            role="dialog"
            aria-modal="true"
            aria-label="Ishethra Connect Sahayak Assistant"
            onClick={(e) => {
              if (e.target === e.currentTarget) setOpen(false);
            }}
            className="absolute lg:fixed inset-0 z-50 bg-[#1C1917]/45 backdrop-blur-[3px] flex items-end justify-center lg:items-stretch lg:justify-end"
          >
            <motion.div
              key="sahayak-sheet"
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 30, stiffness: 330 }}
              className="w-full h-[86%] lg:max-w-md lg:h-full bg-[#F4ECDC] rounded-t-[30px] lg:rounded-none lg:rounded-l-[28px] border-t lg:border-t-0 lg:border-l border-black/10 shadow-[0_-20px_50px_-12px_rgba(28,25,23,0.3)] lg:shadow-[-20px_0_50px_-12px_rgba(28,25,23,0.32)] flex flex-col overflow-hidden"
            >
              {/* Grab handle */}
              <div className="pt-2.5 pb-1 flex justify-center shrink-0 lg:hidden">
                <div className="w-10 h-1 rounded-full bg-[#1C1917]/20" />
              </div>

              {/* Drawer Header with Transparent Logo, Active Mode Context Badge & Bilingual Toggle */}
              <div className="px-4 pt-1 lg:pt-4 pb-3 border-b border-black/[0.06] space-y-2 shrink-0">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <BrandLogoBadge size="xs" />
                    <div className="min-w-0">
                      <h2 className="text-[15.5px] font-bold tracking-tight text-[#1C1917] leading-tight truncate">
                        Ishethra Sahayak
                      </h2>
                      <div className="mt-0.5 flex items-center gap-1.5">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[#D3D405] text-[#1C1917] text-[10px] font-extrabold leading-none truncate max-w-[160px]">
                          {roleConfig.modeBadge}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {/* Compact Language Toggle Pill */}
                    <div
                      role="group"
                      aria-label="Assistant language"
                      className="inline-flex items-center p-0.5 rounded-full bg-white/85 border border-black/[0.07]"
                    >
                      <button
                        type="button"
                        onClick={() => setLanguage('en')}
                        aria-pressed={language === 'en'}
                        className={`min-h-[28px] px-2.5 rounded-full text-[10.5px] font-semibold transition-colors whitespace-nowrap ${
                          language === 'en'
                            ? 'bg-[#1C1917] text-white'
                            : 'text-[#6B655E] hover:text-[#1C1917]'
                        }`}
                      >
                        English
                      </button>
                      <button
                        type="button"
                        onClick={() => setLanguage('ta')}
                        aria-pressed={language === 'ta'}
                        className={`min-h-[28px] px-2.5 rounded-full text-[10.5px] font-semibold transition-colors whitespace-nowrap ${
                          language === 'ta'
                            ? 'bg-[#1C1917] text-white'
                            : 'text-[#6B655E] hover:text-[#1C1917]'
                        }`}
                      >
                        தமிழ்
                      </button>
                    </div>

                    {messages.length > 0 && (
                      <button
                        type="button"
                        onClick={handleResetChat}
                        aria-label="Clear conversation"
                        title="Clear conversation"
                        className="min-h-[34px] min-w-[34px] rounded-full flex items-center justify-center text-[#6B655E] hover:text-[#1C1917] hover:bg-black/5 transition-colors"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setOpen(false)}
                      aria-label="Close Ishethra Sahayak"
                      className="min-h-[36px] min-w-[36px] -mr-1 rounded-full flex items-center justify-center text-[#6B655E] hover:text-[#1C1917] hover:bg-black/5 transition-colors"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Conversation Thread */}
              <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3 no-scrollbar">
                <div className="flex justify-start">
                  <div className="max-w-[88%] bg-white/90 backdrop-blur-md border border-black/[0.05] rounded-2xl rounded-tl-md px-4 py-3 text-[13.5px] leading-relaxed text-[#1C1917] shadow-xs">
                    <p className="text-[11px] font-bold text-[#C85600] mb-1">
                      Ishethra Sahayak · {roleConfig.modeBadge}
                    </p>
                    <p>{roleConfig.welcome[language]}</p>
                  </div>
                </div>

                {messages.map((msg) => {
                  if (msg.role === 'user') {
                    return (
                      <div key={msg.id} className="flex justify-end">
                        <div className="max-w-[84%] bg-[#1C1917] text-white rounded-2xl rounded-tr-md px-4 py-2.5 text-[13.5px] leading-relaxed shadow-xs">
                          {msg.text}
                        </div>
                      </div>
                    );
                  }

                  if (msg.isError) {
                    return (
                      <div key={msg.id} className="flex justify-start">
                        <div className="max-w-[90%] bg-[#FEF2F2] border border-[#FECACA] rounded-2xl rounded-tl-md px-4 py-3 text-xs text-[#991B1B] space-y-2">
                          <div className="flex items-start gap-2">
                            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#DC2626]" />
                            <p className="leading-relaxed">{msg.text}</p>
                          </div>
                          {lastFailedPrompt && (
                            <button
                              type="button"
                              onClick={() => void sendQuestion(lastFailedPrompt)}
                              className="text-xs font-semibold text-[#1C1917] underline underline-offset-2"
                            >
                              {language === 'ta'
                                ? 'மீண்டும் முயற்சிக்கவும்'
                                : 'Try again'}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div key={msg.id} className="flex justify-start">
                      <div className="max-w-[88%] bg-white/90 backdrop-blur-md border border-black/[0.05] rounded-2xl rounded-tl-md px-4 py-3 text-[13.5px] leading-relaxed text-[#1C1917] whitespace-pre-line shadow-xs">
                        {msg.text}
                      </div>
                    </div>
                  );
                })}

                {isLoading && (
                  <div className="flex justify-start">
                    <div className="bg-white/90 border border-black/[0.05] rounded-2xl rounded-tl-md px-4 py-3 flex items-center gap-2 text-xs text-[#6B655E]">
                      <Sparkles className="w-3.5 h-3.5 text-[#FF7300] animate-spin" />
                      <span>
                        {language === 'ta'
                          ? 'பதில் தயாராகிறது...'
                          : 'Preparing answer...'}
                      </span>
                    </div>
                  </div>
                )}

                <div ref={listEndRef} />
              </div>

              {/* Role-Specific Quick-Question Chips + Input Area */}
              <div className="shrink-0 bg-white/95 backdrop-blur-md border-t border-black/[0.06] px-3.5 pt-3 pb-[max(14px,env(safe-area-inset-bottom))] space-y-2.5">
                <div
                  aria-label="Quick questions"
                  className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5"
                >
                  {roleConfig.quickChips.map((chip) => (
                    <button
                      key={chip.label}
                      type="button"
                      disabled={isLoading}
                      onClick={() => void sendQuestion(chip.label, chip.langHint)}
                      className="min-h-[34px] px-3 py-1.5 rounded-full bg-[#F4ECDC] hover:bg-[#D3D405]/30 border border-black/[0.06] text-xs font-medium text-[#1C1917] active:scale-[0.97] transition-all whitespace-nowrap shrink-0 disabled:opacity-50"
                    >
                      {chip.label}
                    </button>
                  ))}
                </div>

                <form onSubmit={handleSubmit} className="flex items-center gap-2">
                  <input
                    ref={inputRef}
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    disabled={isLoading}
                    placeholder={roleConfig.placeholder[language]}
                    className="flex-1 min-h-[44px] px-3.5 rounded-2xl bg-[#F4ECDC]/70 border border-black/[0.08] text-sm text-[#1C1917] placeholder:text-[#6B655E]/70 focus:outline-none focus:border-[#FF7300] disabled:opacity-60"
                  />
                  <button
                    type="submit"
                    disabled={isLoading || !input.trim()}
                    aria-label="Send message"
                    className="min-h-[44px] min-w-[44px] rounded-2xl bg-[#FF7300] hover:bg-[#E66700] disabled:bg-[#1C1917]/20 text-white flex items-center justify-center active:scale-[0.96] transition-all shrink-0"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
