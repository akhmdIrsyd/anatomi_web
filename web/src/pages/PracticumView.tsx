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
  Play,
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

interface PracticumViewProps {
  regions: Region[];
}

export const PracticumView: React.FC<PracticumViewProps> = ({ regions }) => {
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

  // List of available practicums
  if (!activeQuiz) {
    return (
      <div className="mx-auto w-full max-w-5xl flex-1 px-5 py-7 pb-24 sm:px-8">
        <div className="mb-1.5 flex items-center gap-2">
          <span className="h-[1.5px] w-5 bg-gold-500" />
          <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold-600">
            KUIS SERU INTERAKTIF 3D
          </span>
        </div>
        <h1 className="font-serif text-3xl font-semibold text-botanical-900 sm:text-4xl">
          Kuis Rangka Tubuh 3D
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm text-slate-600 sm:text-[15px]">
          Uji pengetahuan Anda tentang tubuh manusia dengan langsung mengetuk tulang di kerangka 3D dan menjawab pertanyaan ringan.
        </p>

        {loadingList ? (
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-52 animate-pulse rounded-2xl border border-ivory-300 bg-white/70"
              />
            ))}
          </div>
        ) : (
          <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {quizzes.map((quiz) => (
              <div
                key={quiz.id}
                className="flex flex-col justify-between rounded-2xl border border-ivory-300 bg-white p-5 shadow-2xs transition hover:border-botanical-700/40 hover:shadow-md"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-botanical-900/5 px-2.5 py-0.5 text-[11px] font-semibold text-botanical-800">
                      {quiz.region?.nameId || 'Lintas Regio'}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                      <Clock className="h-3.5 w-3.5" />
                      {quiz.durationMinutes} mnt
                    </span>
                  </div>

                  <h2 className="mt-3 font-serif text-xl font-semibold leading-snug text-botanical-900">
                    {quiz.title}
                  </h2>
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
    );
  }

  // Active Quiz Session — FULL-SCREEN 3D WITH FLOATING GLASS QUESTION CARD
  const highlightMesh =
    currentQuestion?.questionType === 'IDENTIFY_3D'
      ? selectedAnswer || null
      : currentQuestion?.highlightMeshKey || null;

  return (
    <div className="relative h-[calc(100dvh-3.5rem)] w-full overflow-hidden sm:h-[calc(100vh-4rem)]">
      {/* FULL-SCREEN 3D STAGE */}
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

      {/* FLOATING GLASS QUIZ PANEL */}
      {panelOpen && (
        <aside
          className={`fixed bottom-[62px] left-2 right-2 z-30 flex flex-col overflow-hidden rounded-2xl border border-ivory-300 bg-ivory-100/95 shadow-2xl backdrop-blur-xl transition-all duration-300 lg:absolute lg:bottom-4 lg:left-auto lg:right-4 lg:top-4 lg:w-[410px] ${
            mobileSheetExpanded ? 'max-h-[50dvh]' : 'max-h-[52px] lg:max-h-none'
          }`}
        >
          <button
            type="button"
            onClick={() => setMobileSheetExpanded((v) => !v)}
            className="flex shrink-0 items-center justify-between border-b border-ivory-200 bg-ivory-50/90 px-4 py-3 text-left lg:hidden"
          >
            <span className="text-xs font-semibold text-botanical-900">
              {submission
                ? `Hasil: ${submission.attempt.percentage}%`
                : `Soal ${currentIdx + 1}/${activeQuiz.questions.length}`}
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-botanical-700">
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
          </button>

          <div className="flex flex-1 flex-col overflow-y-auto px-4 py-4 sm:px-5 sm:py-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  setActiveQuiz(null);
                  setSubmission(null);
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
