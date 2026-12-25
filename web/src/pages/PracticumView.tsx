import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Crosshair,
  HelpCircle,
  Layers,
  Play,
  RotateCw,
  Sparkles,
  XCircle,
  Zap,
} from 'lucide-react';
import {
  PracticumQuizListItem,
  QuizDetailClient,
  QuizSubmissionResponse,
  Region,
} from '../types/anatomy';
import { AnatomyViewport } from '../components/three/AnatomyViewport';
import { apiRequest } from '../lib/api';
import { FLASHCARD_DECK, SHOULDER_MUSCLE_ATTACHMENTS } from '../data/anatomyDeepData';

interface PracticumViewProps {
  regions: Region[];
}

type PracticeHubMode = 'hub' | 'quiz' | 'flashcard' | 'shoulder_drill';

export const PracticumView: React.FC<PracticumViewProps> = ({ regions }) => {
  const [hubMode, setHubMode] = useState<PracticeHubMode>('hub');
  const [quizzes, setQuizzes] = useState<PracticumQuizListItem[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [activeQuiz, setActiveQuiz] = useState<QuizDetailClient | null>(null);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [autoAdvance, setAutoAdvance] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submission, setSubmission] = useState<QuizSubmissionResponse | null>(null);
  const [panelOpen, setPanelOpen] = useState(true);
  const [mobileSheetExpanded, setMobileSheetExpanded] = useState(true);

  // Flashcard 3D state
  const [fcIdx, setFcIdx] = useState(0);
  const [fcRevealed, setFcRevealed] = useState(false);
  const [fcMastered, setFcMastered] = useState<string[]>([]);

  // Shoulder & Muscle 3D Drill state
  const [sdIdx, setSdIdx] = useState(0);
  const [sdPickedBone, setSdPickedBone] = useState<string | null>(null);
  const [sdScore, setSdScore] = useState(0);
  const [sdDone, setSdDone] = useState(false);

  const allStructures = useMemo(() => regions.flatMap((r) => r.structures), [regions]);

  const loadQuizzes = async () => {
    setLoadingList(true);
    try {
      const res = await apiRequest<{ quizzes: PracticumQuizListItem[] }>('/practicum/quizzes');
      setQuizzes(res.quizzes);
    } finally {
      setLoadingList(false);
    }
  };

  useEffect(() => {
    void loadQuizzes();
  }, []);

  const startQuiz = async (quizId: string) => {
    const res = await apiRequest<{ quiz: QuizDetailClient }>(`/practicum/quizzes/${quizId}`);
    setActiveQuiz(res.quiz);
    setHubMode('quiz');
    setCurrentIdx(0);
    setAnswers({});
    setSubmission(null);
    setPanelOpen(true);
    setMobileSheetExpanded(true);
  };

  const currentQuestion = activeQuiz?.questions[currentIdx] || null;
  const selectedAnswer = currentQuestion ? answers[currentQuestion.id] || '' : '';
  const answeredCount = activeQuiz
    ? activeQuiz.questions.filter((q) => Boolean(answers[q.id])).length
    : 0;

  const advanceIfEnabled = () => {
    if (!autoAdvance || !activeQuiz) return;
    if (currentIdx < activeQuiz.questions.length - 1) {
      window.setTimeout(() => {
        setCurrentIdx((idx) => Math.min(activeQuiz.questions.length - 1, idx + 1));
      }, 420);
    }
  };

  const handleSelect3DMesh = (meshKey: string) => {
    if (!currentQuestion || currentQuestion.questionType !== 'IDENTIFY_3D' || submission) return;
    setAnswers((prev) => ({ ...prev, [currentQuestion.id]: meshKey }));
    advanceIfEnabled();
  };

  const handleSelectMcq = (opt: string) => {
    if (!currentQuestion || submission) return;
    setAnswers((prev) => ({ ...prev, [currentQuestion.id]: opt }));
    advanceIfEnabled();
  };

  const handleSubmitQuiz = async () => {
    if (!activeQuiz) return;
    setSubmitting(true);
    try {
      const payload = {
        answers: activeQuiz.questions.map((q) => ({
          questionId: q.id,
          answer: answers[q.id] || '',
        })),
      };
      const res = await apiRequest<QuizSubmissionResponse>(
        `/practicum/quizzes/${activeQuiz.id}/submit`,
        {
          method: 'POST',
          body: JSON.stringify(payload),
        }
      );
      setSubmission(res);
      void loadQuizzes();
    } finally {
      setSubmitting(false);
    }
  };

  const getMeshLabel = (meshKey: string) => {
    const found = allStructures.find((s) => s.meshKey === meshKey);
    return found ? `${found.nameId} (${found.nameLatin})` : meshKey;
  };

  // ================= MODE 1: FLASHCARD 3D INTERAKTIF =================
  if (hubMode === 'flashcard') {
    const card = FLASHCARD_DECK[fcIdx];
    const isMastered = fcMastered.includes(card.id);

    const nextCard = () => {
      setFcRevealed(false);
      setFcIdx((i) => (i + 1) % FLASHCARD_DECK.length);
    };

    return (
      <div className="relative h-[calc(100dvh-3.5rem)] w-full overflow-hidden sm:h-[calc(100vh-4rem)]">
        <div className="absolute inset-0 h-full w-full">
          <AnatomyViewport
            mode="skeleton"
            regions={regions}
            showLabelsDefault={false}
            highlightMeshOverride={card.meshKey}
            panelOpen={panelOpen}
            mobileSheetExpanded={mobileSheetExpanded}
            onTogglePanel={() => setPanelOpen((v) => !v)}
            interactiveHint={`Tebak tulang yang disorot (${fcIdx + 1}/${FLASHCARD_DECK.length})`}
          />
        </div>

        {panelOpen && (
          <aside
            className={`fixed bottom-[62px] left-2 right-2 z-30 flex flex-col overflow-hidden rounded-2xl border border-ivory-300 bg-ivory-100/95 shadow-2xl backdrop-blur-xl transition-all duration-300 lg:absolute lg:bottom-4 lg:left-auto lg:right-4 lg:top-4 lg:w-[400px] ${
              mobileSheetExpanded ? 'max-h-[50dvh]' : 'max-h-[52px] lg:max-h-none'
            }`}
          >
            <button
              type="button"
              onClick={() => setMobileSheetExpanded((v) => !v)}
              className="flex shrink-0 flex-col border-b border-ivory-200 bg-ivory-50/95 px-4 pb-2.5 pt-2 text-left lg:hidden"
            >
              <span className="mx-auto mb-1.5 h-1 w-9 rounded-full bg-slate-300" />
              <div className="flex w-full items-center justify-between">
                <span className="text-xs font-semibold text-botanical-900">
                  Flashcard 3D · {fcIdx + 1}/{FLASHCARD_DECK.length}
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-botanical-700">
                  {mobileSheetExpanded ? (
                    <>
                      Lihat 3D <ChevronDown className="h-4 w-4" />
                    </>
                  ) : (
                    <>
                      Buka Kartu <ChevronUp className="h-4 w-4" />
                    </>
                  )}
                </span>
              </div>
            </button>

            <div className="flex flex-1 flex-col justify-between overflow-y-auto p-5">
              <div>
                <div className="mb-3 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => setHubMode('hub')}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-botanical-800"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>Pilih Latihan</span>
                  </button>
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                    {fcMastered.length}/{FLASHCARD_DECK.length} paham
                  </span>
                </div>

                <div className="rounded-2xl border border-ivory-300 bg-white p-5 shadow-xs">
                  <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gold-600">
                    {card.regionLabel} · KARTU {fcIdx + 1}/{FLASHCARD_DECK.length}
                  </span>
                  <h2 className="mt-2 font-serif text-xl font-semibold leading-snug text-botanical-900">
                    {card.prompt}
                  </h2>

                  {!fcRevealed ? (
                    <button
                      type="button"
                      onClick={() => setFcRevealed(true)}
                      className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-botanical-900 py-3 text-xs font-semibold text-white transition hover:bg-botanical-800"
                    >
                      <RotateCw className="h-4 w-4" />
                      <span>Balik Kartu & Lihat Jawaban</span>
                    </button>
                  ) : (
                    <div className="mt-4 space-y-3 border-t border-ivory-200 pt-4">
                      <div>
                        <p className="font-serif text-lg font-semibold text-botanical-900">
                          {card.titleId}
                        </p>
                        <p className="text-xs italic text-slate-500">{card.titleLatin}</p>
                        <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
                          {card.answer}
                        </p>
                      </div>
                      <div className="rounded-xl bg-botanical-900/5 p-3 text-xs text-botanical-900">
                        <span className="font-semibold">Tips Sehat: </span>
                        {card.healthTip}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-4 flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (!isMastered) setFcMastered((prev) => [...prev, card.id]);
                    nextCard();
                  }}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-700 py-2.5 text-xs font-semibold text-white transition hover:bg-emerald-800"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Sudah Paham →</span>
                </button>
                <button
                  type="button"
                  onClick={nextCard}
                  className="rounded-xl border border-ivory-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-ivory-50"
                >
                  Lewati
                </button>
              </div>
            </div>
          </aside>
        )}
      </div>
    );
  }

  // ================= MODE 2: LATIHAN BAHU KANAN & OTOT 3D =================
  if (hubMode === 'shoulder_drill') {
    const drillItems = SHOULDER_MUSCLE_ATTACHMENTS.slice(0, 8);
    const item = drillItems[sdIdx];

    const handlePickShoulderBone = (meshKey: string) => {
      if (sdPickedBone || sdDone) return;
      if (meshKey !== 'clavicle_r' && meshKey !== 'scapula_r' && meshKey !== 'humerus_r') return;
      setSdPickedBone(meshKey);
      if (meshKey === item.boneMeshKey) {
        setSdScore((s) => s + 1);
      }
    };

    const nextDrill = () => {
      if (sdIdx >= drillItems.length - 1) {
        setSdDone(true);
      } else {
        setSdIdx((i) => i + 1);
        setSdPickedBone(null);
      }
    };

    const isCorrect = sdPickedBone === item.boneMeshKey;

    return (
      <div className="relative h-[calc(100dvh-3.5rem)] w-full overflow-hidden sm:h-[calc(100vh-4rem)]">
        <div className="absolute inset-0 h-full w-full">
          <AnatomyViewport
            mode="shoulder"
            regions={regions}
            showLabelsDefault={false}
            highlightMeshOverride={sdPickedBone || null}
            panelOpen={panelOpen}
            mobileSheetExpanded={mobileSheetExpanded}
            onTogglePanel={() => setPanelOpen((v) => !v)}
            interactiveHint={
              !sdDone && !sdPickedBone
                ? 'Ketuk tulang bahu kanan (Selangka, Belikat, atau Lengan Atas) tempat otot ini menempel'
                : null
            }
            onSelectMesh={(mk) => handlePickShoulderBone(mk)}
          />
        </div>

        {panelOpen && (
          <aside
            className={`fixed bottom-[62px] left-2 right-2 z-30 flex flex-col overflow-hidden rounded-2xl border border-ivory-300 bg-ivory-100/95 shadow-2xl backdrop-blur-xl transition-all duration-300 lg:absolute lg:bottom-4 lg:left-auto lg:right-4 lg:top-4 lg:w-[400px] ${
              mobileSheetExpanded ? 'max-h-[50dvh]' : 'max-h-[52px] lg:max-h-none'
            }`}
          >
            <div className="flex flex-1 flex-col justify-between overflow-y-auto p-5">
              <div>
                <div className="mb-3 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => setHubMode('hub')}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-botanical-800"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>Pilih Latihan</span>
                  </button>
                  <span className="text-xs font-semibold text-botanical-800">
                    Skor: {sdScore}/{drillItems.length}
                  </span>
                </div>

                {sdDone ? (
                  <div className="rounded-2xl bg-gradient-to-br from-botanical-900 to-botanical-700 p-6 text-white">
                    <Award className="h-8 w-8 text-cyanGlow-400" />
                    <h2 className="mt-3 font-serif text-2xl font-semibold">
                      Latihan Bahu Selesai!
                    </h2>
                    <p className="mt-1 text-3xl font-bold">
                      {Math.round((sdScore / drillItems.length) * 100)}%{' '}
                      <span className="text-sm font-normal text-white/75">
                        ({sdScore}/{drillItems.length} tepat)
                      </span>
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setSdIdx(0);
                        setSdPickedBone(null);
                        setSdScore(0);
                        setSdDone(false);
                      }}
                      className="mt-4 w-full rounded-xl bg-cyanGlow-400 py-2.5 text-xs font-bold text-botanical-950"
                    >
                      Latihan Ulang
                    </button>
                  </div>
                ) : (
                  <div className="rounded-2xl border border-ivory-300 bg-white p-4">
                    <span className="inline-flex items-center gap-1 rounded-full bg-cyanGlow-400/15 px-2.5 py-0.5 text-[10px] font-semibold text-botanical-800">
                      <Crosshair className="h-3 w-3" /> Latihan Kompleks Bahu ({sdIdx + 1}/
                      {drillItems.length})
                    </span>
                    <h2 className="mt-2.5 font-serif text-lg font-semibold text-botanical-900">
                      Pada tulang bahu manakah{' '}
                      <span className="text-botanical-700">{item.nameId}</span> ({item.nameLatin})
                      menempel?
                    </h2>
                    <p className="mt-1.5 text-xs text-slate-600">
                      Fungsi: {item.everydayFunction}
                    </p>

                    <div className="mt-3 grid grid-cols-3 gap-1.5">
                      {(
                        [
                          { key: 'clavicle_r', label: 'Selangka' },
                          { key: 'scapula_r', label: 'Belikat' },
                          { key: 'humerus_r', label: 'Lengan Atas' },
                        ] as const
                      ).map((b) => (
                        <button
                          key={b.key}
                          type="button"
                          disabled={Boolean(sdPickedBone)}
                          onClick={() => handlePickShoulderBone(b.key)}
                          className={`rounded-xl border py-2 text-xs font-semibold transition ${
                            sdPickedBone === b.key
                              ? isCorrect
                                ? 'border-emerald-600 bg-emerald-600 text-white'
                                : 'border-rose-500 bg-rose-500 text-white'
                              : 'border-ivory-300 bg-ivory-50 text-botanical-900 hover:bg-white'
                          }`}
                        >
                          {b.label}
                        </button>
                      ))}
                    </div>

                    {sdPickedBone && (
                      <div
                        className={`mt-3 rounded-xl border p-3 text-xs ${
                          isCorrect
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                            : 'border-rose-200 bg-rose-50 text-rose-900'
                        }`}
                      >
                        <p className="font-semibold">
                          {isCorrect ? 'Tepat sekali!' : 'Belum tepat.'}
                        </p>
                        <p className="mt-0.5">
                          Lokasi: <strong>{item.areaLabel}</strong> ({item.attachmentType}).
                        </p>
                        <button
                          type="button"
                          onClick={nextDrill}
                          className="mt-2.5 w-full rounded-lg bg-botanical-900 py-2 text-xs font-semibold text-white"
                        >
                          {sdIdx >= drillItems.length - 1 ? 'Lihat Hasil' : 'Soal Berikutnya →'}
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </aside>
        )}
      </div>
    );
  }

  // ================= HUB: PILIH MODUL & MODE LATIHAN (EPITOME STYLE) =================
  if (hubMode === 'hub' || !activeQuiz) {
    return (
      <div className="mx-auto w-full max-w-5xl flex-1 px-5 py-7 pb-24 sm:px-8">
        <div className="mb-1.5 flex items-center gap-2">
          <span className="h-[1.5px] w-5 bg-gold-500" />
          <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold-600">
            LATIHAN & KUIS INTERAKTIF 3D
          </span>
        </div>
        <h1 className="font-serif text-3xl font-semibold text-botanical-900 sm:text-4xl">
          Pilih Mode Latihan 3D
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm text-slate-600 sm:text-[15px]">
          Belajar lebih cepat dengan kartu ingat cepat (Flashcard 3D), latihan peta otot bahu kanan, atau ujian kuis 3D yang nilainya tercatat otomatis.
        </p>

        {/* Featured Interactive Practice Modes (Epitome Style Cards) */}
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => {
              setFcIdx(0);
              setFcRevealed(false);
              setHubMode('flashcard');
            }}
            className="group flex items-center justify-between rounded-2xl bg-gradient-to-r from-botanical-900 to-botanical-700 p-5 text-left text-white shadow-md transition hover:brightness-110"
          >
            <div className="flex items-center gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/10 text-cyanGlow-400">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-widest text-cyanGlow-400">
                  MODE BELAJAR CEPAT
                </p>
                <p className="font-serif text-xl font-semibold">Flashcard 3D Rangka Tubuh</p>
                <p className="mt-0.5 text-xs text-white/75">
                  12 kartu visual 3D · Tebak nama, fungsi & tips sehat
                </p>
              </div>
            </div>
            <Play className="h-5 w-5 shrink-0 text-cyanGlow-400 transition group-hover:translate-x-1" />
          </button>

          <button
            type="button"
            onClick={() => {
              setSdIdx(0);
              setSdPickedBone(null);
              setSdScore(0);
              setSdDone(false);
              setHubMode('shoulder_drill');
            }}
            className="group flex items-center justify-between rounded-2xl border border-botanical-700/25 bg-white p-5 text-left shadow-xs transition hover:border-botanical-700 hover:shadow-md"
          >
            <div className="flex items-center gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-botanical-900/10 text-botanical-800">
                <Layers className="h-5 w-5" />
              </div>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-widest text-gold-600">
                  MODUL TERPADU BAHU KANAN
                </p>
                <p className="font-serif text-xl font-semibold text-botanical-900">
                  Latihan Bahu & Peta Otot
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  3 tulang CT · Ketuk lokasi perlekatan otot bahu di 3D
                </p>
              </div>
            </div>
            <Play className="h-5 w-5 shrink-0 text-botanical-800 transition group-hover:translate-x-1" />
          </button>
        </div>

        {/* Official Scored 3D Quizzes (Saved to PostgreSQL) */}
        <div className="mt-8">
          <h2 className="font-serif text-2xl font-semibold text-botanical-900">
            Ujian Kuis 3D (Tercatat di Progres & Nilai)
          </h2>
          {loadingList ? (
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-52 animate-pulse rounded-2xl border border-ivory-300 bg-white/70"
                />
              ))}
            </div>
          ) : (
            <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {quizzes.map((quiz) => (
                <div
                  key={quiz.id}
                  className="flex flex-col justify-between rounded-2xl border border-ivory-300 bg-white p-5 shadow-2xs transition hover:border-botanical-700/40 hover:shadow-md"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-botanical-900/5 px-2.5 py-0.5 text-[11px] font-semibold text-botanical-800">
                        {quiz.region?.nameId || 'Semua Bagian'}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                        <Clock className="h-3.5 w-3.5" />
                        {quiz.durationMinutes} mnt
                      </span>
                    </div>

                    <h3 className="mt-3 font-serif text-xl font-semibold leading-snug text-botanical-900">
                      {quiz.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                      {quiz.description}
                    </p>
                  </div>

                  <div className="mt-5 border-t border-ivory-200 pt-4">
                    <div className="mb-3 flex items-center justify-between text-xs text-slate-500">
                      <span>{quiz.questionCount} soal</span>
                      {quiz.bestAttempt ? (
                        <span className="font-semibold text-emerald-700">
                          Skor terbaik: {quiz.bestAttempt.percentage}%
                        </span>
                      ) : (
                        <span>Belum dikerjakan</span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => startQuiz(quiz.id)}
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-botanical-900 py-2.5 text-xs font-semibold text-white transition hover:bg-botanical-800"
                    >
                      <Play className="h-3.5 w-3.5" />
                      <span>{quiz.bestAttempt ? 'Coba Lagi' : 'Mulai Kuis'}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // ================= MODE 3: ACTIVE SCORED 3D QUIZ =================
  const highlightMesh =
    currentQuestion?.questionType === 'IDENTIFY_3D'
      ? selectedAnswer || null
      : currentQuestion?.highlightMeshKey || null;

  return (
    <div className="relative h-[calc(100dvh-3.5rem)] w-full overflow-hidden sm:h-[calc(100vh-4rem)]">
      <div className="absolute inset-0 h-full w-full">
        <AnatomyViewport
          mode="skeleton"
          regions={regions}
          showLabelsDefault={false}
          highlightMeshOverride={highlightMesh}
          panelOpen={panelOpen}
          mobileSheetExpanded={mobileSheetExpanded}
          onTogglePanel={() => setPanelOpen((v) => !v)}
          interactiveHint={
            !submission && currentQuestion?.questionType === 'IDENTIFY_3D'
              ? 'Klik langsung tulang jawaban Anda pada kerangka 3D'
              : null
          }
          onSelectMesh={handleSelect3DMesh}
        />
      </div>

      {panelOpen && (
        <aside
          className={`fixed bottom-[62px] left-2 right-2 z-30 flex flex-col overflow-hidden rounded-2xl border border-ivory-300 bg-ivory-100/95 shadow-2xl backdrop-blur-xl transition-all duration-300 lg:absolute lg:bottom-4 lg:left-auto lg:right-4 lg:top-4 lg:w-[410px] ${
            mobileSheetExpanded ? 'max-h-[50dvh]' : 'max-h-[52px] lg:max-h-none'
          }`}
        >
          <button
            type="button"
            onClick={() => setMobileSheetExpanded((v) => !v)}
            className="flex shrink-0 flex-col border-b border-ivory-200 bg-ivory-50/95 px-4 pb-2.5 pt-2 text-left lg:hidden"
          >
            <span className="mx-auto mb-1.5 h-1 w-9 rounded-full bg-slate-300" />
            <div className="flex w-full items-center justify-between">
              <span className="text-xs font-semibold text-botanical-900">
                {submission
                  ? `Hasil: ${submission.attempt.percentage}%`
                  : `Soal ${currentIdx + 1}/${activeQuiz.questions.length}`}
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-botanical-700">
                {mobileSheetExpanded ? (
                  <>
                    Lihat 3D <ChevronDown className="h-4 w-4" />
                  </>
                ) : (
                  <>
                    Buka Soal <ChevronUp className="h-4 w-4" />
                  </>
                )}
              </span>
            </div>
          </button>

          <div className="flex flex-1 flex-col overflow-y-auto px-4 py-4 sm:px-5 sm:py-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  setActiveQuiz(null);
                  setSubmission(null);
                  setHubMode('hub');
                }}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-botanical-800 hover:text-botanical-600"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Daftar kuis</span>
              </button>

              {!submission && (
                <button
                  type="button"
                  onClick={() => setAutoAdvance((v) => !v)}
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-semibold transition ${
                    autoAdvance
                      ? 'border-botanical-700/30 bg-botanical-900/5 text-botanical-800'
                      : 'border-ivory-300 bg-white text-slate-500'
                  }`}
                >
                  <Zap className="h-3 w-3" />
                  <span>Otomatis: {autoAdvance ? 'ON' : 'OFF'}</span>
                </button>
              )}
            </div>

            {submission ? (
              <div>
                <div className="rounded-2xl bg-gradient-to-br from-botanical-900 to-botanical-700 p-5 text-white shadow-md">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-cyanGlow-400">
                      <Award className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-[10px] uppercase tracking-widest text-cyanGlow-400">
                        HASIL KUIS 3D
                      </p>
                      <h2 className="font-serif text-lg font-semibold">{activeQuiz.title}</h2>
                    </div>
                  </div>
                  <div className="mt-4 flex items-baseline gap-2.5">
                    <span className="font-serif text-4xl font-semibold tabular-nums">
                      {submission.attempt.percentage}%
                    </span>
                    <span className="text-xs text-white/75">
                      ({submission.attempt.score}/{submission.attempt.totalQuestions} benar)
                    </span>
                  </div>
                </div>

                <div className="mt-4 space-y-2.5">
                  {submission.results.map((r, i) => (
                    <div
                      key={r.questionId}
                      className={`rounded-xl border bg-white p-3.5 ${
                        r.isCorrect ? 'border-emerald-200' : 'border-rose-200'
                      }`}
                    >
                      <div className="flex items-start gap-2">
                        {r.isCorrect ? (
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                        ) : (
                          <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
                        )}
                        <div className="text-xs">
                          <p className="font-semibold text-slate-900">
                            {i + 1}. {r.promptText}
                          </p>
                          <p className="mt-1 text-slate-600">
                            Jawaban:{' '}
                            <span className="font-semibold">
                              {r.questionType === 'IDENTIFY_3D'
                                ? r.submittedAnswer
                                  ? getMeshLabel(r.submittedAnswer)
                                  : '(Kosong)'
                                : r.submittedAnswer || '(Kosong)'}
                            </span>
                          </p>
                          {!r.isCorrect && (
                            <p className="mt-0.5 font-semibold text-emerald-700">
                              Kunci:{' '}
                              {r.questionType === 'IDENTIFY_3D'
                                ? r.targetStructureName || getMeshLabel(r.correctAnswer)
                                : r.correctAnswer}
                            </p>
                          )}
                          <p className="mt-1.5 rounded-lg bg-ivory-100 p-2 text-[11px] leading-relaxed text-slate-700">
                            {r.explanation}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : currentQuestion ? (
              <div className="flex flex-1 flex-col justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {activeQuiz.questions.map((q, idx) => {
                      const isCur = idx === currentIdx;
                      const isAns = Boolean(answers[q.id]);
                      return (
                        <button
                          key={q.id}
                          type="button"
                          onClick={() => setCurrentIdx(idx)}
                          className={`flex h-7 w-7 items-center justify-center rounded-lg border text-xs font-semibold transition ${
                            isCur
                              ? 'border-botanical-900 bg-botanical-900 text-white'
                              : isAns
                                ? 'border-emerald-600/30 bg-emerald-50 text-emerald-800'
                                : 'border-ivory-300 bg-white text-slate-600'
                          }`}
                        >
                          {idx + 1}
                        </button>
                      );
                    })}
                    <span className="ml-auto text-[11px] text-slate-500">
                      {answeredCount}/{activeQuiz.questions.length} terjawab
                    </span>
                  </div>

                  <div className="mt-3.5 rounded-xl border border-ivory-300 bg-white p-4">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                        currentQuestion.questionType === 'IDENTIFY_3D'
                          ? 'bg-cyanGlow-400/15 text-botanical-800'
                          : 'bg-amber-100 text-amber-900'
                      }`}
                    >
                      {currentQuestion.questionType === 'IDENTIFY_3D' ? (
                        <>
                          <Crosshair className="h-3 w-3" /> Klik Langsung di 3D
                        </>
                      ) : (
                        <>
                          <HelpCircle className="h-3 w-3" /> Pertanyaan Ringan
                        </>
                      )}
                    </span>

                    <h2 className="mt-2.5 font-serif text-lg font-semibold leading-snug text-botanical-900">
                      {currentQuestion.promptText}
                    </h2>

                    {currentQuestion.questionType === 'IDENTIFY_3D' ? (
                      <div className="mt-3 rounded-xl border border-dashed border-ivory-300 bg-ivory-50 p-3 text-xs text-slate-600">
                        {selectedAnswer ? (
                          <div>
                            <p className="text-[10px] font-semibold uppercase tracking-wider text-botanical-700">
                              Terpilih di 3D
                            </p>
                            <p className="mt-0.5 font-semibold text-botanical-900">
                              {getMeshLabel(selectedAnswer)}
                            </p>
                          </div>
                        ) : (
                          <p>Ketuk langsung tulang pada model kerangka 3D.</p>
                        )}
                      </div>
                    ) : (
                      <div className="mt-3 space-y-2">
                        {(currentQuestion.options || []).map((opt) => {
                          const checked = selectedAnswer === opt;
                          return (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => handleSelectMcq(opt)}
                              className={`flex w-full items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-left text-xs transition ${
                                checked
                                  ? 'border-botanical-800 bg-botanical-900 font-semibold text-white'
                                  : 'border-ivory-300 bg-ivory-50/50 text-slate-800 hover:bg-white'
                              }`}
                            >
                              <span
                                className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border text-[10px] ${
                                  checked
                                    ? 'border-cyanGlow-400 bg-cyanGlow-400 text-botanical-950'
                                    : 'border-slate-300'
                                }`}
                              >
                                {checked ? '✓' : ''}
                              </span>
                              <span>{opt}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    disabled={currentIdx === 0}
                    onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                    className="rounded-xl border border-ivory-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 disabled:opacity-40"
                  >
                    Sebelumnya
                  </button>

                  {answeredCount === activeQuiz.questions.length ||
                  currentIdx === activeQuiz.questions.length - 1 ? (
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={handleSubmitQuiz}
                      className="rounded-xl bg-botanical-900 px-5 py-2 text-xs font-semibold text-white hover:bg-botanical-800 disabled:opacity-60"
                    >
                      {submitting ? 'Menilai...' : 'Kumpulkan Jawaban'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setCurrentIdx((i) => i + 1)}
                      className="rounded-xl bg-botanical-900 px-5 py-2 text-xs font-semibold text-white hover:bg-botanical-800"
                    >
                      Lewati →
                    </button>
                  )}
                </div>
              </div>
            ) : null}
          </div>
        </aside>
      )}
    </div>
  );
};
