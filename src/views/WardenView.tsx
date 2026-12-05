import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  Clock,
  Phone,
  DoorOpen,
  Send,
  Trash2,
  Save,
  Image as ImageIcon,
} from 'lucide-react';
import { BoarderStatus, MealSlot, PulseCategory, WardenTab } from '../types';
import { useSchool } from '../context/SchoolContext';
import { CAMPUS_IMAGES, STAFF_ACCOUNTS } from '../data/initialState';
import { SafeImage } from '../components/SafeImage';
import { getInitialsFromName } from '../utils/studentCsv';
import { WellBeingRadarCard } from '../components/WellBeingRadarCard';

interface WardenViewProps {
  activeTab: WardenTab;
}

const CATEGORIES: PulseCategory[] = ['Yoga', 'Sports', 'Hostel', 'Academics', 'Farm'];

const PHOTO_PRESETS: {
  id: string;
  label: string;
  imageUrl?: string;
  tone: 'forest' | 'terracotta' | 'slate';
}[] = [
  { id: 'yoga', label: 'Yoga Pavilion', imageUrl: CAMPUS_IMAGES.yoga, tone: 'forest' },
  { id: 'sports', label: 'Sports Field', imageUrl: CAMPUS_IMAGES.sports, tone: 'terracotta' },
  { id: 'hostel', label: 'Agni Courtyard', imageUrl: CAMPUS_IMAGES.hostel, tone: 'slate' },
  { id: 'campus', label: '56-Acre Grounds', imageUrl: CAMPUS_IMAGES.hero, tone: 'forest' },
  { id: 'card', label: 'Text Card', imageUrl: undefined, tone: 'terracotta' },
];

const BOARDER_STATUSES: BoarderStatus[] = ['Present', 'Infirmary', 'Home Leave'];

export function WardenView({ activeTab }: WardenViewProps) {
  const {
    state,
    updateRequestStatus,
    addPulsePost,
    deletePulsePost,
    updateWardenNote,
    cycleBoarderStatus,
    updateMealSlot,
  } = useSchool();

  const [approvalFilter, setApprovalFilter] = useState<'Pending' | 'Decided'>('Pending');
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});

  const [postTitle, setPostTitle] = useState('');
  const [postCategory, setPostCategory] = useState<PulseCategory>('Hostel');
  const [postHouse, setPostHouse] = useState('Agni House');
  const [postCaption, setPostCaption] = useState('');
  const [selectedPresetId, setSelectedPresetId] = useState<string>('campus');
  const [publishError, setPublishError] = useState('');

  const hostellerStudents = Object.values(state.students).filter(
    (s) => s.residencyType === 'hosteller'
  );
  const [selectedNoteStudentId, setSelectedNoteStudentId] = useState<string>(
    hostellerStudents[0]?.admissionNo ?? 'ISH202601'
  );
  const activeNoteStudent =
    state.students[selectedNoteStudentId] ??
    hostellerStudents[0] ??
    state.students.ISH202601;

  const [wardenNoteDraft, setWardenNoteDraft] = useState(
    activeNoteStudent?.dailyWardenNote ?? ''
  );

  useEffect(() => {
    setWardenNoteDraft(activeNoteStudent?.dailyWardenNote ?? '');
  }, [activeNoteStudent?.admissionNo, activeNoteStudent?.dailyWardenNote]);

  const [editingMealId, setEditingMealId] = useState<MealSlot['id'] | null>(null);
  const [mealDishesDraft, setMealDishesDraft] = useState('');
  const [mealFarmDraft, setMealFarmDraft] = useState('');

  const pendingRequests = state.requests.filter((r) => r.status === 'Pending');
  const decidedRequests = state.requests.filter((r) => r.status !== 'Pending');
  const visibleRequests = approvalFilter === 'Pending' ? pendingRequests : decidedRequests;

  const handlePublishPost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!postTitle.trim() || !postCaption.trim()) {
      setPublishError('Please enter both a headline and campus update note.');
      return;
    }
    const preset = PHOTO_PRESETS.find((p) => p.id === selectedPresetId) ?? PHOTO_PRESETS[0];
    addPulsePost({
      title: postTitle,
      caption: postCaption,
      category: postCategory,
      house: postHouse,
      imageUrl: preset.imageUrl,
      visualTone: preset.tone,
    });
    setPostTitle('');
    setPostCaption('');
    setPublishError('');
  };

  const handleStartEditMeal = (meal: MealSlot) => {
    setEditingMealId(meal.id);
    setMealDishesDraft(meal.dishes);
    setMealFarmDraft(meal.farmNote);
  };

  const handleSaveMeal = (mealId: MealSlot['id']) => {
    if (!mealDishesDraft.trim()) return;
    updateMealSlot(mealId, mealDishesDraft, mealFarmDraft);
    setEditingMealId(null);
  };

  if (activeTab === 'approvals') {
    return (
      <div className="px-4 lg:px-0 pt-5 lg:pt-2 pb-4 space-y-5">
        <section className="lg:flex lg:items-end lg:justify-between lg:gap-4">
          <div>
            <p className="text-xs font-medium text-[#6B655E]">
              {STAFF_ACCOUNTS.warden.displayName} · Agni House (Hostellers Only)
            </p>
            <h1 className="text-[26px] lg:text-[28px] font-extrabold tracking-tight text-[#1C1917] leading-tight mt-0.5">
              Hosteller Approvals
            </h1>
          </div>

          <div className="mt-4 lg:mt-0 lg:w-72 grid grid-cols-2 gap-1.5 p-1 bg-white/80 rounded-2xl border border-black/[0.06]">
            <button
              type="button"
              onClick={() => setApprovalFilter('Pending')}
              className={`min-h-[40px] rounded-xl text-xs font-bold transition-all tabular-nums ${
                approvalFilter === 'Pending'
                  ? 'bg-[#1C1917] text-white shadow-xs'
                  : 'text-[#6B655E] hover:text-[#1C1917]'
              }`}
            >
              Pending ({pendingRequests.length})
            </button>
            <button
              type="button"
              onClick={() => setApprovalFilter('Decided')}
              className={`min-h-[40px] rounded-xl text-xs font-bold transition-all tabular-nums ${
                approvalFilter === 'Decided'
                  ? 'bg-[#1C1917] text-white shadow-xs'
                  : 'text-[#6B655E] hover:text-[#1C1917]'
              }`}
            >
              Decided ({decidedRequests.length})
            </button>
          </div>
        </section>

        <section>
          {visibleRequests.length === 0 ? (
            <div className="bg-white/88 backdrop-blur-md rounded-3xl border border-black/[0.05] p-8 text-center">
              <p className="text-sm font-bold text-[#1C1917]">
                {approvalFilter === 'Pending'
                  ? 'All parent requests reviewed'
                  : 'No decided requests yet'}
              </p>
              <p className="text-xs text-[#6B655E] mt-1">
                Sign in as Aarav’s Parent (ISH202601) to submit a new Gate Pass or Call request.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {visibleRequests.map((req) => {
                const isApproved = req.status === 'Approved';
                const isPending = req.status === 'Pending';
                const StatusIcon = isApproved ? CheckCircle2 : isPending ? Clock : XCircle;
                const statusClass = isApproved
                  ? 'bg-[#D3D405] text-[#1C1917]'
                  : isPending
                  ? 'bg-[#FF7300]/15 text-[#C85600]'
                  : 'bg-[#FEE2E2] text-[#991B1B]';

                return (
                  <div
                    key={req.id}
                    className="bg-white/90 backdrop-blur-md rounded-3xl border border-black/[0.05] shadow-[0_8px_28px_-10px_rgba(28,25,23,0.08)] p-5 flex flex-col justify-between gap-3.5"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 text-xs min-w-0">
                          {req.type === 'Scheduled Call' ? (
                            <Phone className="w-3.5 h-3.5 text-[#FF7300] shrink-0" />
                          ) : (
                            <DoorOpen className="w-3.5 h-3.5 text-[#FF7300] shrink-0" />
                          )}
                          <span className="font-bold text-[#1C1917] truncate">{req.type}</span>
                          <span aria-hidden="true" className="text-[#6B655E]">·</span>
                          <span className="text-[#6B655E] truncate">{req.studentName}</span>
                        </div>
                        <span
                          className={`px-2.5 py-1 rounded-full inline-flex items-center gap-1 text-[11px] font-bold shrink-0 ${statusClass}`}
                        >
                          <StatusIcon className="w-3 h-3" />
                          {req.status}
                        </span>
                      </div>

                      <div>
                        <p className="text-sm font-bold text-[#1C1917] tabular-nums">
                          {req.dateLabel}
                        </p>
                        <p className="text-xs text-[#6B655E] mt-0.5 tabular-nums">
                          {req.timeWindow} · {req.guardianName}
                        </p>
                      </div>

                      <p className="text-[13px] text-[#6B655E] leading-relaxed">{req.reason}</p>
                    </div>

                    {isPending ? (
                      <div className="pt-3 border-t border-black/[0.05] space-y-3">
                        <input
                          type="text"
                          value={noteDrafts[req.id] ?? ''}
                          onChange={(e) =>
                            setNoteDrafts((prev) => ({ ...prev, [req.id]: e.target.value }))
                          }
                          placeholder="Optional warden remark for parent..."
                          className="w-full min-h-[42px] px-3.5 rounded-2xl bg-[#F4ECDC]/65 border border-black/[0.07] text-xs text-[#1C1917] focus:outline-none focus:border-[#FF7300]"
                        />
                        <div className="grid grid-cols-2 gap-2.5">
                          <button
                            type="button"
                            onClick={() =>
                              updateRequestStatus(req.id, 'Declined', noteDrafts[req.id])
                            }
                            className="min-h-[44px] rounded-2xl border border-black/10 bg-white hover:bg-[#FEF2F2] text-[#991B1B] text-xs font-bold active:scale-[0.97] transition-all"
                          >
                            Decline
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateRequestStatus(req.id, 'Approved', noteDrafts[req.id])
                            }
                            className="min-h-[44px] rounded-2xl bg-[#FF7300] hover:bg-[#E66700] text-white text-xs font-bold shadow-[0_6px_16px_-4px_rgba(255,115,0,0.45)] active:scale-[0.97] transition-all"
                          >
                            Approve
                          </button>
                        </div>
                      </div>
                    ) : (
                      req.wardenNote && (
                        <p className="text-xs text-[#6B655E] pt-2.5 border-t border-black/[0.05]">
                          <span className="font-bold text-[#1C1917]">Remark: </span>
                          {req.wardenNote}
                        </p>
                      )
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    );
  }

  if (activeTab === 'publish') {
    return (
      <div className="px-4 lg:px-0 pt-5 lg:pt-2 pb-4 space-y-5">
        <section>
          <p className="text-xs font-medium text-[#6B655E]">
            Broadcast live to Parent Pulse
          </p>
          <h1 className="text-[26px] lg:text-[28px] font-extrabold tracking-tight text-[#1C1917] leading-tight mt-0.5">
            Publish Moment
          </h1>
        </section>

        <div className="space-y-5 lg:space-y-0 lg:grid lg:grid-cols-12 lg:gap-6 lg:items-start">
          <form
            onSubmit={handlePublishPost}
            className="lg:col-span-7 bg-white/90 backdrop-blur-md rounded-3xl border border-black/[0.05] shadow-[0_8px_28px_-10px_rgba(28,25,23,0.08)] p-5 lg:p-6 space-y-4"
          >
            <div>
              <label className="block text-xs font-semibold text-[#1C1917] mb-1.5">
                Category
              </label>
              <div className="flex flex-wrap gap-1.5">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setPostCategory(cat)}
                    className={`min-h-[36px] px-3.5 py-1 rounded-full text-xs font-semibold active:scale-[0.96] transition-all ${
                      postCategory === cat
                        ? 'bg-[#1C1917] text-white'
                        : 'bg-[#F4ECDC]/70 border border-black/[0.06] text-[#6B655E]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                  Headline
                </label>
                <input
                  type="text"
                  value={postTitle}
                  onChange={(e) => setPostTitle(e.target.value)}
                  placeholder="e.g., Sunset Pottery & Organic Harvest Hour"
                  className="w-full min-h-[44px] px-3.5 rounded-2xl bg-[#F4ECDC]/65 border border-black/[0.07] text-sm text-[#1C1917] focus:outline-none focus:border-[#FF7300]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                  House / Group
                </label>
                <select
                  value={postHouse}
                  onChange={(e) => setPostHouse(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-2xl bg-[#F4ECDC]/65 border border-black/[0.07] text-sm text-[#1C1917] focus:outline-none focus:border-[#FF7300]"
                >
                  <option value="Agni House">Agni House</option>
                  <option value="All Houses">All Houses</option>
                  <option value="Middle School (ICSE)">Middle School (ICSE)</option>
                  <option value="Campus Farm">Campus Farm</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                Story for Parents
              </label>
              <textarea
                rows={3}
                value={postCaption}
                onChange={(e) => setPostCaption(e.target.value)}
                placeholder="Share a calm, authentic snapshot of student life today..."
                className="w-full p-3.5 rounded-2xl bg-[#F4ECDC]/65 border border-black/[0.07] text-sm text-[#1C1917] focus:outline-none focus:border-[#FF7300] resize-none"
              />
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold text-[#1C1917] mb-2">
                <ImageIcon className="w-3.5 h-3.5 text-[#FF7300]" />
                <span>Attach Campus Visual</span>
              </label>
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                {PHOTO_PRESETS.map((preset) => {
                  const isSelected = selectedPresetId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setSelectedPresetId(preset.id)}
                      className={`rounded-2xl overflow-hidden border text-left active:scale-[0.96] transition-all ${
                        isSelected
                          ? 'border-[#FF7300] ring-2 ring-[#FF7300]/30'
                          : 'border-black/[0.06]'
                      }`}
                    >
                      <div className="h-14 w-full overflow-hidden">
                        <SafeImage
                          src={preset.imageUrl}
                          alt={preset.label}
                          fallbackTitle={preset.label}
                          tone={preset.tone}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <p className="px-2 py-1.5 text-[11px] font-semibold text-[#1C1917] truncate bg-white">
                        {preset.label}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {publishError && (
              <p className="text-xs font-semibold text-[#B91C1C]">{publishError}</p>
            )}

            <button
              type="submit"
              className="w-full lg:w-auto lg:px-8 min-h-[48px] rounded-2xl bg-[#FF7300] hover:bg-[#E66700] text-white text-sm font-bold inline-flex items-center justify-center gap-2 shadow-[0_8px_20px_-6px_rgba(255,115,0,0.45)] active:scale-[0.97] transition-all"
            >
              <Send className="w-4 h-4" />
              <span>Publish to Pulse</span>
            </button>
          </form>

          <section className="space-y-3 lg:col-span-5">
            <h2 className="text-sm font-bold tracking-tight text-[#1C1917] px-1">
              Live Feed Posts ({state.pulsePosts.length})
            </h2>
            <div className="bg-white/88 backdrop-blur-md rounded-3xl border border-black/[0.05] divide-y divide-black/[0.05]">
              {state.pulsePosts.map((post) => (
                <div key={post.id} className="p-4 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs text-[#6B655E]">
                      <span className="font-bold text-[#C85600]">{post.category}</span> ·{' '}
                      {post.timestamp}
                    </p>
                    <p className="text-sm font-semibold text-[#1C1917] truncate mt-0.5">
                      {post.title}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => deletePulsePost(post.id)}
                    aria-label={`Delete ${post.title}`}
                    className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-[#6B655E] hover:text-[#B91C1C] hover:bg-[#FEF2F2] shrink-0 active:scale-[0.95] transition-all"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    );
  }

  if (activeTab === 'hostel') {
    const presentCount = state.boarders.filter((b) => b.status === 'Present').length;
    return (
      <div className="px-4 lg:px-0 pt-5 lg:pt-2 pb-4 space-y-5">
        <section className="flex items-end justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-[#6B655E]">
              Boarding Roster · Hostellers Only
            </p>
            <h1 className="text-[26px] lg:text-[28px] font-extrabold tracking-tight text-[#1C1917] leading-tight mt-0.5">
              Hostel Wellness
            </h1>
          </div>
          <span className="px-3 py-1 rounded-full bg-[#D3D405] text-[#1C1917] text-xs font-extrabold tabular-nums">
            {presentCount}/{state.boarders.length} Present
          </span>
        </section>

        {/* Collapsible AI Early-Warning Radar (Warden View — Hostellers Only) */}
        <WellBeingRadarCard
          viewerRole="warden"
          checkedInByName={STAFF_ACCOUNTS.warden.displayName}
        />

        <div className="space-y-5 lg:space-y-0 lg:grid lg:grid-cols-12 lg:gap-6 lg:items-start">
          <section className="lg:col-span-8 bg-white/90 lg:bg-transparent backdrop-blur-md lg:backdrop-blur-none rounded-3xl lg:rounded-none border border-black/[0.05] lg:border-0 shadow-[0_8px_28px_-10px_rgba(28,25,23,0.08)] lg:shadow-none divide-y divide-black/[0.05] lg:divide-y-0 lg:grid lg:grid-cols-2 lg:gap-3.5">
            {state.boarders.map((boarder) => {
              const linkedStudent = boarder.admissionNo
                ? state.students[boarder.admissionNo]
                : undefined;
              const houseLabel =
                boarder.house ?? linkedStudent?.house ?? 'Agni House';

              return (
                <div
                  key={boarder.id}
                  className="p-4 space-y-2.5 lg:bg-white/92 lg:rounded-3xl lg:border lg:border-black/[0.05] lg:shadow-[0_8px_24px_-12px_rgba(28,25,23,0.1)]"
                >
                  <div className="flex items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-[#1C1917] text-[#D3D405] flex items-center justify-center overflow-hidden text-[11px] font-extrabold shrink-0">
                        {linkedStudent?.photoDataUrl ? (
                          <img
                            src={linkedStudent.photoDataUrl}
                            alt={boarder.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span>{getInitialsFromName(boarder.name)}</span>
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#1C1917] truncate">
                          {boarder.name}
                          {boarder.isPrimaryDemoStudent && (
                            <span className="ml-1.5 text-[11px] font-semibold text-[#C85600]">
                              · Live Sync
                            </span>
                          )}
                        </p>
                        <p className="text-xs text-[#6B655E] truncate">
                          {houseLabel} · {boarder.grade} · {boarder.room}
                          {boarder.admissionNo ? ` · ${boarder.admissionNo}` : ''}
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {BOARDER_STATUSES.map((st) => {
                      const active = boarder.status === st;
                      return (
                        <button
                          key={st}
                          type="button"
                          onClick={() => cycleBoarderStatus(boarder.id, st)}
                          className={`min-h-[36px] rounded-xl text-xs font-bold active:scale-[0.96] transition-all ${
                            active
                              ? st === 'Present'
                                ? 'bg-[#D3D405] text-[#1C1917]'
                                : st === 'Infirmary'
                                ? 'bg-[#FF7300] text-white'
                                : 'bg-[#1C1917] text-white'
                              : 'bg-[#F4ECDC]/65 text-[#6B655E] border border-black/[0.05]'
                          }`}
                        >
                          {st}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </section>

          {activeNoteStudent && (
            <section className="lg:col-span-4 lg:sticky lg:top-4 bg-white/90 backdrop-blur-md rounded-3xl border border-black/[0.05] shadow-[0_8px_28px_-10px_rgba(28,25,23,0.08)] p-5 space-y-3">
              <div className="space-y-2">
                <div>
                  <h2 className="text-sm font-bold text-[#1C1917]">
                    Hosteller Daily Note
                  </h2>
                  <p className="text-xs text-[#6B655E] mt-0.5">
                    Updates immediately in Hosteller Parent & Student views.
                  </p>
                </div>
                {hostellerStudents.length > 1 && (
                  <select
                    value={activeNoteStudent.admissionNo}
                    onChange={(e) => setSelectedNoteStudentId(e.target.value)}
                    className="w-full min-h-[40px] px-3 rounded-xl bg-[#F4ECDC]/75 border border-black/[0.07] text-xs font-bold text-[#1C1917] focus:outline-none focus:border-[#FF7300]"
                  >
                    {hostellerStudents.map((hs) => (
                      <option key={hs.admissionNo} value={hs.admissionNo}>
                        {hs.name} ({hs.admissionNo}) · {hs.house ?? 'Agni House'}
                      </option>
                    ))}
                  </select>
                )}
              </div>
              <textarea
                rows={4}
                value={wardenNoteDraft}
                onChange={(e) => setWardenNoteDraft(e.target.value)}
                className="w-full p-3.5 rounded-2xl bg-[#F4ECDC]/65 border border-black/[0.07] text-sm text-[#1C1917] focus:outline-none focus:border-[#FF7300] resize-none"
              />
              <button
                type="button"
                onClick={() => {
                  if (wardenNoteDraft.trim()) {
                    updateWardenNote(activeNoteStudent.admissionNo, wardenNoteDraft);
                  }
                }}
                className="w-full min-h-[46px] rounded-2xl bg-[#FF7300] hover:bg-[#E66700] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shadow-[0_8px_20px_-6px_rgba(255,115,0,0.45)] active:scale-[0.97] transition-all"
              >
                <Save className="w-4 h-4" />
                <span>Save & Sync Note for {activeNoteStudent.name}</span>
              </button>
            </section>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="px-4 lg:px-0 pt-5 lg:pt-2 pb-4 space-y-5">
      <section>
        <p className="text-xs font-medium text-[#6B655E]">{state.menuDayLabel}</p>
        <h1 className="text-[26px] lg:text-[28px] font-extrabold tracking-tight text-[#1C1917] leading-tight mt-0.5">
          Kitchen Menu
        </h1>
        <p className="text-xs text-[#6B655E] mt-1">
          Edits sync live to Hosteller Parent Pulse & Student Home menus.
        </p>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {state.menu.map((meal) => {
          const isEditing = editingMealId === meal.id;
          return (
            <div
              key={meal.id}
              className="bg-white/90 backdrop-blur-md rounded-3xl border border-black/[0.05] shadow-[0_8px_28px_-10px_rgba(28,25,23,0.08)] p-5 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-[#1C1917]">{meal.label}</h2>
                  <p className="text-xs text-[#6B655E] tabular-nums">{meal.time}</p>
                </div>
                {!isEditing && (
                  <button
                    type="button"
                    onClick={() => handleStartEditMeal(meal)}
                    className="min-h-[36px] px-3.5 rounded-full bg-[#F4ECDC] border border-black/[0.06] text-xs font-bold text-[#1C1917] active:scale-[0.96] transition-all"
                  >
                    Edit
                  </button>
                )}
              </div>

              {isEditing ? (
                <div className="space-y-3 pt-1">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#1C1917] mb-1">
                      Dishes
                    </label>
                    <textarea
                      rows={2}
                      value={mealDishesDraft}
                      onChange={(e) => setMealDishesDraft(e.target.value)}
                      className="w-full p-3 rounded-2xl bg-[#F4ECDC]/65 border border-black/[0.08] text-sm text-[#1C1917] focus:outline-none focus:border-[#FF7300] resize-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#1C1917] mb-1">
                      Kitchen / Farm Note
                    </label>
                    <input
                      type="text"
                      value={mealFarmDraft}
                      onChange={(e) => setMealFarmDraft(e.target.value)}
                      className="w-full min-h-[40px] px-3 rounded-2xl bg-[#F4ECDC]/65 border border-black/[0.08] text-xs text-[#1C1917] focus:outline-none focus:border-[#FF7300]"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setEditingMealId(null)}
                      className="min-h-[42px] rounded-2xl border border-black/10 text-xs font-bold text-[#6B655E] active:scale-[0.97] transition-all"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSaveMeal(meal.id)}
                      className="min-h-[42px] rounded-2xl bg-[#FF7300] text-white text-xs font-bold active:scale-[0.97] transition-all"
                    >
                      Save Menu
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <p className="text-sm font-medium text-[#1C1917] leading-snug">
                    {meal.dishes}
                  </p>
                  <p className="text-xs text-[#6B655E]">{meal.farmNote}</p>
                </>
              )}
            </div>
          );
        })}
      </section>
    </div>
  );
}
