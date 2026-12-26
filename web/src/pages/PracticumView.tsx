import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  ChevronDown,
  Clock,
  ExternalLink,
  Flame,
  Loader2,
  RotateCcw,
  Target,
  Timer,
  XCircle,
} from 'lucide-react';
import {
  PracticumQuizListItem,
  QuizDetailClient,
  QuizSubmissionResponse,
  Region,
} from '../types/anatomy';
import { AnatomyViewport } from '../components/three/AnatomyViewport';
import { apiRequest } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import {
  EPITOME_BONES,
  EPITOME_CLAVICLE_15,
  EPITOME_CLINICAL_CASES,
  EPITOME_HUMERUS_27,
  EPITOME_PRACTICE_MODES,
  EPITOME_REFERENCES,
  EPITOME_SCAPULA_27,
  EPITOME_SHOULDER_69,
  EPITOME_SHOULDER_COPY,
  ShoulderLandmark,
} from '../data/epitomeCatalog';

interface PracticumViewProps {
  regions: Region[];
}

type ModuleKey = 'B' | 'S' | 'C' | 'H' | 'A';
type PracticeModeId = 'explore' | 'identify' | 'find' | 'challenge' | 'ospe';
type HubTab = 'practice' | 'clinical' | 'exam';

type ActiveActivity =
  | { type: 'hub' }
  | { type: 'epitome'; moduleKey: ModuleKey; mode: PracticeModeId }
  | { type: 'clinical' }
  | { type: 'db_quiz'; quiz: QuizDetailClient };

interface PracticeItem {
  id: string;
  name: string;
  alias: string;
  note: string;
  boneLabel: string;
  groupName: string;
  ta: string;
  nodeNames: string[];
  synonyms: string[];
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function normalizeLatin(input: string): string {
  return input
    .toLowerCase()
    .replace(/\b(m\.|musculus|os|ossa)\b/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function landmarkToPracticeItem(lm: ShoulderLandmark): PracticeItem {
  const boneMeta = EPITOME_SHOULDER_COPY.bones[lm.bone];
  return {
    id: lm.uid,
    name: lm.name,
    alias: lm.alias,
    note: lm.note,
    boneLabel: boneMeta.title,
    groupName: lm.groupName,
    ta: lm.ta,
    nodeNames: [boneMeta.nodeName],
    synonyms: lm.synonyms,
  };
}

function getPoolForModule(moduleKey: ModuleKey): PracticeItem[] {
  if (moduleKey === 'S') return EPITOME_SCAPULA_27.map(landmarkToPracticeItem);
  if (moduleKey === 'C') return EPITOME_CLAVICLE_15.map(landmarkToPracticeItem);
  if (moduleKey === 'H') return EPITOME_HUMERUS_27.map(landmarkToPracticeItem);
  if (moduleKey === 'B') return EPITOME_SHOULDER_69.map(landmarkToPracticeItem);
  return EPITOME_BONES.map((b) => ({
    id: b.id,
    name: b.name,
    alias: `${b.label}${b.side ? ` (${b.side})` : ''}`,
    note: `Kelompok ${b.g} · ${b.en}${b.hint ? ` · ${b.hint}` : ''}.`,
    boneLabel: b.g,
    groupName: b.g,
    ta: b.id,
    nodeNames: b.nodes,
    synonyms: [b.label, b.en],
  }));
}

interface GeneratedTask {
  item: PracticeItem;
  taskType: 'choice' | 'find' | 'write';
  station: number;
  options: PracticeItem[];
  findOptions: string[];
}

export const PracticumView: React.FC<PracticumViewProps> = ({ regions }) => {
  const { isOfflineGuest } = useAuth();
  const [quizzes, setQuizzes] = useState<PracticumQuizListItem[]>([]);
  const [loadingQuizzes, setLoadingQuizzes] = useState(true);

  const [panelOpen, setPanelOpen] = useState(true);
  const [mobileSheetExpanded, setMobileSheetExpanded] = useState(true);

  const [hubTab, setHubTab] = useState<HubTab>('practice');
  const [selectedModule, setSelectedModule] = useState<ModuleKey>('B');
  const [activity, setActivity] = useState<ActiveActivity>({ type: 'hub' });

  // Epitome session state
  const [tasks, setTasks] = useState<GeneratedTask[]>([]);
  const [taskIdx, setTaskIdx] = useState(0);
  const [pickedOptionId, setPickedOptionId] = useState<string | null>(null);
  const [pickedFindLoc, setPickedFindLoc] = useState<string | null>(null);
  const [writtenAnswer, setWrittenAnswer] = useState('');
  const [answeredMap, setAnsweredMap] = useState<
    Record<number, { correct: boolean; given: string; expected: string }>
  >({});
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const [sessionDone, setSessionDone] = useState(false);
  const [exploreIndex, setExploreIndex] = useState(0);

  // Clinical cases
  const [caseIdx, setCaseIdx] = useState(0);
  const [casePickedGlobalIdx, setCasePickedGlobalIdx] = useState<number | null>(null);
  const [caseScore, setCaseScore] = useState(0);
  const [caseAnsweredCount, setCaseAnsweredCount] = useState(0);

  // Official DB Quiz
  const [dbQIdx, setDbQIdx] = useState(0);
  const [dbAnswers, setDbAnswers] = useState<Record<string, string>>({});
  const [dbElapsed, setDbElapsed] = useState(0);
  const [dbSubmitting, setDbSubmitting] = useState(false);
  const [dbResult, setDbResult] = useState<QuizSubmissionResponse | null>(null);

  const loadQuizzes = () => {
    apiRequest<{ quizzes: PracticumQuizListItem[] }>('/practicum/quizzes')
      .then((res) => setQuizzes(res.quizzes || []))
      .finally(() => setLoadingQuizzes(false));
  };

  useEffect(() => {
    loadQuizzes();
  }, []);

  useEffect(() => {
    if (activity.type !== 'epitome' || sessionDone) return;
    if (activity.mode !== 'challenge' && activity.mode !== 'ospe') return;
    if (answeredMap[taskIdx] !== undefined || timeLeft === null) return;

    if (timeLeft <= 0) {
      const cur = tasks[taskIdx];
      if (cur) {
        setAnsweredMap((prev) => ({
          ...prev,
          [taskIdx]: { correct: false, given: '(Waktu habis)', expected: cur.item.name },
        }));
        setStreak(0);
      }
      return;
    }

    const timer = window.setTimeout(() => setTimeLeft((t) => (t !== null ? t - 1 : null)), 1000);
    return () => window.clearTimeout(timer);
  }, [activity, sessionDone, taskIdx, timeLeft, answeredMap, tasks]);

  useEffect(() => {
    if (activity.type !== 'db_quiz' || dbResult) return;
    const t = window.setInterval(() => setDbElapsed((p) => p + 1), 1000);
    return () => window.clearInterval(t);
  }, [activity, dbResult]);

  const startEpitomeMode = (moduleKey: ModuleKey, mode: PracticeModeId) => {
    const pool = getPoolForModule(moduleKey);
    setActivity({ type: 'epitome', moduleKey, mode });
    setSessionDone(false);
    setTaskIdx(0);
    setPickedOptionId(null);
    setPickedFindLoc(null);
    setWrittenAnswer('');
    setAnsweredMap({});
    setStreak(0);
    setBestStreak(0);
    setExploreIndex(0);
    setMobileSheetExpanded(true);

    const uniqueLocations = Array.from(new Set(pool.map((p) => `${p.boneLabel} · ${p.groupName}`)));
    const sampleSize =
      mode === 'explore'
        ? Math.min(3, pool.length)
        : mode === 'ospe'
          ? Math.min(9, pool.length)
          : Math.min(10, pool.length);

    const chosen = shuffle(pool).slice(0, sampleSize);

    const built: GeneratedTask[] = chosen.map((item, idx) => {
      const distractors = shuffle(
        pool.filter((p) => p.id !== item.id && p.name !== item.name)
      ).slice(0, 3);
      const options = shuffle([item, ...distractors]);
      const correctLoc = `${item.boneLabel} · ${item.groupName}`;
      const wrongLocs = shuffle(uniqueLocations.filter((l) => l !== correctLoc)).slice(0, 3);
      const findOptions = shuffle([correctLoc, ...wrongLocs]);

      let taskType: 'choice' | 'find' | 'write' = 'choice';
      if (mode === 'find') taskType = 'find';
      else if (mode === 'ospe') taskType = (['choice', 'find', 'write'] as const)[idx % 3];

      return { item, taskType, station: Math.floor(idx / 3) + 1, options, findOptions };
    });

    setTasks(built);
    setTimeLeft(mode === 'challenge' ? 15 : mode === 'ospe' ? 30 : null);
  };

  const submitCurrentTask = (overrideOption?: string) => {
    if (activity.type !== 'epitome') return;
    const cur = tasks[taskIdx];
    if (!cur || answeredMap[taskIdx]) return;

    let isCorrect = false;
    let given = '';
    const expected =
      cur.taskType === 'find' ? `${cur.item.boneLabel} · ${cur.item.groupName}` : cur.item.name;

    if (cur.taskType === 'choice') {
      const chosenId = overrideOption ?? pickedOptionId;
      const picked = cur.options.find((o) => o.id === chosenId);
      given = picked?.name || '';
      isCorrect = picked?.id === cur.item.id;
    } else if (cur.taskType === 'find') {
      const chosenLoc = overrideOption ?? pickedFindLoc ?? '';
      given = chosenLoc;
      isCorrect = chosenLoc === expected;
    } else {
      given = writtenAnswer.trim();
      const normGiven = normalizeLatin(given);
      const acceptable = [cur.item.name, cur.item.alias, ...cur.item.synonyms].map(normalizeLatin);
      isCorrect =
        normGiven.length >= 3 &&
        acceptable.some(
          (a) => a === normGiven || (a.includes(normGiven) && normGiven.length >= a.length * 0.72)
        );
    }

    setAnsweredMap((prev) => ({
      ...prev,
      [taskIdx]: { correct: isCorrect, given, expected },
    }));

    if (isCorrect) {
      setStreak((s) => {
        const next = s + 1;
        setBestStreak((b) => Math.max(b, next));
        return next;
      });
    } else {
      setStreak(0);
    }
  };

  const goNextTask = () => {
    if (taskIdx + 1 >= tasks.length) {
      setSessionDone(true);
      setTimeLeft(null);
      return;
    }
    setTaskIdx((i) => i + 1);
    setPickedOptionId(null);
    setPickedFindLoc(null);
    setWrittenAnswer('');
    if (activity.type === 'epitome') {
      setTimeLeft(activity.mode === 'challenge' ? 15 : activity.mode === 'ospe' ? 30 : null);
    }
  };

  const startDbQuiz = async (quizId: string) => {
    const res = await apiRequest<{ quiz: QuizDetailClient }>(`/practicum/quizzes/${quizId}`);
    setActivity({ type: 'db_quiz', quiz: res.quiz });
    setDbQIdx(0);
    setDbAnswers({});
    setDbElapsed(0);
    setDbResult(null);
    setMobileSheetExpanded(true);
  };

  const submitDbQuiz = async () => {
    if (activity.type !== 'db_quiz') return;
    setDbSubmitting(true);
    try {
      const res = await apiRequest<QuizSubmissionResponse>(
        `/practicum/quizzes/${activity.quiz.id}/submit`,
        {
          method: 'POST',
          body: JSON.stringify({
            answers: activity.quiz.questions.map((q) => ({
              questionId: q.id,
              answer: dbAnswers[q.id] || '',
            })),
          }),
        }
      );
      setDbResult(res);
      loadQuizzes();
    } finally {
      setDbSubmitting(false);
    }
  };

  const currentCase = EPITOME_CLINICAL_CASES[caseIdx];
  const currentCaseOptions = useMemo(() => {
    if (!currentCase) return [];
    const ids = [currentCase.i, ...Object.keys(currentCase.other).map(Number)];
    return ids
      .sort((a, b) => ((a * 17 + caseIdx * 7) % 97) - ((b * 17 + caseIdx * 7) % 97))
      .map((globalIdx) => EPITOME_SHOULDER_69[globalIdx])
      .filter(Boolean);
  }, [currentCase, caseIdx]);

  const viewportProps = useMemo(() => {
    if (activity.type === 'epitome') {
      const pool = getPoolForModule(activity.moduleKey);
      const isShoulder = activity.moduleKey !== 'A';
      const onlyMeshKey =
        activity.moduleKey === 'S'
          ? 'scapula_r'
          : activity.moduleKey === 'C'
            ? 'clavicle_r'
            : activity.moduleKey === 'H'
              ? 'humerus_r'
              : null;
      if (activity.mode === 'explore' && exploreIndex < pool.length) {
        const cur = pool[exploreIndex];
        return {
          mode: (isShoulder ? 'shoulder' : 'skeleton') as 'shoulder' | 'skeleton',
          onlyMeshKey,
          activeBoneNodes: cur.nodeNames,
          hint: `${cur.name} · ${cur.alias}`,
        };
      }
      const curTask = tasks[taskIdx];
      return {
        mode: (isShoulder ? 'shoulder' : 'skeleton') as 'shoulder' | 'skeleton',
        onlyMeshKey,
        activeBoneNodes: curTask ? curTask.item.nodeNames : [],
        hint: curTask ? `Soal ${taskIdx + 1}/${tasks.length}` : 'Praktikum 3D',
      };
    }

    if (activity.type === 'clinical' && currentCase) {
      const targetLm = EPITOME_SHOULDER_69[currentCase.i];
      const node = targetLm ? [EPITOME_SHOULDER_COPY.bones[targetLm.bone].nodeName] : [];
      return {
        mode: 'shoulder' as const,
        onlyMeshKey: null,
        activeBoneNodes: casePickedGlobalIdx !== null ? node : [],
        hint: `Kasus ${caseIdx + 1}/${EPITOME_CLINICAL_CASES.length}`,
      };
    }

    if (activity.type === 'db_quiz') {
      const q = activity.quiz.questions[dbQIdx];
      return {
        mode: 'skeleton' as const,
        onlyMeshKey: null,
        activeBoneNodes: [] as string[],
        highlightMeshOverride: q?.highlightMeshKey || null,
        hint: `Soal ${dbQIdx + 1}/${activity.quiz.questions.length}`,
      };
    }

    return {
      mode: (hubTab === 'exam' || selectedModule === 'A' ? 'skeleton' : 'shoulder') as
        | 'shoulder'
        | 'skeleton',
      onlyMeshKey:
        hubTab === 'practice'
          ? selectedModule === 'S'
            ? 'scapula_r'
            : selectedModule === 'C'
              ? 'clavicle_r'
              : selectedModule === 'H'
                ? 'humerus_r'
                : null
          : null,
      activeBoneNodes: [] as string[],
      hint: 'Pilih mode praktikum di panel',
    };
  }, [
    activity,
    tasks,
    taskIdx,
    exploreIndex,
    currentCase,
    casePickedGlobalIdx,
    caseIdx,
    dbQIdx,
    selectedModule,
    hubTab,
  ]);

  const correctCount = Object.values(answeredMap).filter((a) => a.correct).length;
  const currentTask = tasks[taskIdx];
  const currentAnswer = answeredMap[taskIdx];

  return (
    <div className="relative h-[calc(100dvh-3.5rem)] w-full overflow-hidden bg-botanical-950 sm:h-[calc(100vh-4rem)]">
      <AnatomyViewport
        mode={viewportProps.mode}
        onlyMeshKey={viewportProps.onlyMeshKey}
        regions={regions}
        activeBoneNodes={viewportProps.activeBoneNodes}
        highlightMeshOverride={
          'highlightMeshOverride' in viewportProps ? viewportProps.highlightMeshOverride : null
        }
        renderMode={activity.type === 'db_quiz' ? 'isolate' : 'normal'}
        showLabelsDefault={false}
        panelOpen={panelOpen}
        mobileSheetExpanded={mobileSheetExpanded}
        onTogglePanel={() => setPanelOpen((prev) => !prev)}
        onSelectMesh={(meshKey) => {
          if (activity.type === 'db_quiz' && !dbResult) {
            const q = activity.quiz.questions[dbQIdx];
            if (q && q.questionType === 'IDENTIFY_3D') {
              setDbAnswers((prev) => ({ ...prev, [q.id]: meshKey }));
            }
          }
        }}
        interactiveHint={viewportProps.hint}
      />

      {/* ARCHIVAL MINIMALIST PRACTICUM DRAWER */}
      <aside
        className={`fixed inset-x-2.5 bottom-16 z-30 flex flex-col overflow-hidden rounded-2xl border border-black/[0.08] bg-ivory-100/[0.97] shadow-[0_24px_60px_rgba(3,18,22,0.42)] backdrop-blur-xl transition-all duration-300 lg:absolute lg:inset-x-auto lg:bottom-5 lg:right-5 lg:top-5 lg:w-[408px] lg:rounded-[26px] ${
          panelOpen
            ? mobileSheetExpanded
              ? 'h-[64dvh] lg:h-auto lg:translate-x-0 lg:opacity-100'
              : 'h-[86px] lg:h-auto lg:translate-x-0 lg:opacity-100'
            : 'pointer-events-none translate-y-6 opacity-0 lg:translate-x-[450px] lg:translate-y-0'
        }`}
      >
        <button
          type="button"
          onClick={() => setMobileSheetExpanded((prev) => !prev)}
          className="flex shrink-0 items-center justify-between border-b border-ivory-200 bg-white/85 px-4 py-2.5 lg:hidden"
        >
          <span className="truncate text-xs font-semibold text-botanical-950">
            {activity.type === 'hub'
              ? 'Praktikum 3D'
              : activity.type === 'clinical'
                ? `Kasus Klinis ${caseIdx + 1}/${EPITOME_CLINICAL_CASES.length}`
                : activity.type === 'db_quiz'
                  ? activity.quiz.title
                  : `Mode ${activity.mode.toUpperCase()}`}
          </span>
          <span className="flex items-center gap-1 text-[11px] font-medium text-teal-700">
            {mobileSheetExpanded ? 'Tutup' : 'Buka'}
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform ${mobileSheetExpanded ? '' : 'rotate-180'}`}
            />
          </span>
        </button>

        <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-5">
          {/* ================= CLEAN 3-TAB HUB ================= */}
          {activity.type === 'hub' && (
            <div className="space-y-4">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-gold-600">
                  PRAKTIKUM
                </p>
                <h1 className="font-serif text-2xl font-bold text-botanical-950">
                  Pilih latihan
                </h1>
              </div>

              {/* 3-Tab Segmented Navigation */}
              <div className="grid grid-cols-3 gap-1 rounded-xl bg-ivory-200/70 p-1">
                {(
                  [
                    { id: 'practice', label: 'Latihan 3D' },
                    { id: 'clinical', label: 'Kasus (8)' },
                    { id: 'exam', label: 'Ujian Kelas' },
                  ] as { id: HubTab; label: string }[]
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setHubTab(t.id)}
                    className={`rounded-lg py-1.5 text-xs font-semibold transition ${
                      hubTab === t.id
                        ? 'bg-white text-botanical-950 shadow-sm'
                        : 'text-slate-600 hover:text-botanical-950'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {/* TAB 1: LATIHAN 3D (5 EPITOME MODES) */}
              {hubTab === 'practice' && (
                <div className="space-y-3.5">
                  <div>
                    <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Cakupan materi
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {(
                        [
                          { k: 'B', label: 'Bahu (69)' },
                          { k: 'S', label: 'Scapula (27)' },
                          { k: 'C', label: 'Clavicula (15)' },
                          { k: 'H', label: 'Humerus (27)' },
                          { k: 'A', label: 'Rangka (199)' },
                        ] as { k: ModuleKey; label: string }[]
                      ).map((m) => (
                        <button
                          key={m.k}
                          type="button"
                          onClick={() => setSelectedModule(m.k)}
                          className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                            selectedModule === m.k
                              ? 'bg-botanical-950 text-white'
                              : 'border border-ivory-200 bg-white text-botanical-900 hover:border-teal-500'
                          }`}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="divide-y divide-ivory-200/70 overflow-hidden rounded-2xl border border-ivory-200 bg-white">
                    {EPITOME_PRACTICE_MODES.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => startEpitomeMode(selectedModule, m.id)}
                        className="flex w-full items-center justify-between px-4 py-3 text-left transition hover:bg-teal-50/50"
                      >
                        <div className="min-w-0 pr-3">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-bold text-botanical-950">{m.title}</span>
                            {m.id === 'challenge' && (
                              <span className="rounded bg-ivory-200 px-1.5 py-0.5 text-[10px] font-bold text-gold-600">
                                15d
                              </span>
                            )}
                            {m.id === 'ospe' && (
                              <span className="rounded bg-[#EBF5F3] px-1.5 py-0.5 text-[10px] font-bold text-[#0F635D]">
                                3 Stasiun
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 text-xs text-slate-500">{m.summary}</p>
                        </div>
                        <ArrowRight className="h-4 w-4 shrink-0 text-teal-700" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 2: 8 KASUS KLINIS */}
              {hubTab === 'clinical' && (
                <div className="space-y-3">
                  <button
                    type="button"
                    onClick={() => {
                      setCaseIdx(0);
                      setCasePickedGlobalIdx(null);
                      setCaseScore(0);
                      setCaseAnsweredCount(0);
                      setActivity({ type: 'clinical' });
                    }}
                    className="flex w-full items-center justify-between rounded-2xl bg-botanical-950 px-4 py-3 text-left text-white transition hover:bg-botanical-900"
                  >
                    <div>
                      <div className="text-sm font-bold">Mulai dari Kasus 1</div>
                      <div className="text-[11px] text-white/70">
                        8 skenario klinis + pembahasan pengecoh & rujukan
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 text-cyanGlow-400" />
                  </button>

                  <div className="divide-y divide-ivory-200/70 overflow-hidden rounded-2xl border border-ivory-200 bg-white">
                    {EPITOME_CLINICAL_CASES.map((c, idx) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => {
                          setCaseIdx(idx);
                          setCasePickedGlobalIdx(null);
                          setCaseScore(0);
                          setCaseAnsweredCount(0);
                          setActivity({ type: 'clinical' });
                        }}
                        className="flex w-full items-center justify-between px-3.5 py-2.5 text-left transition hover:bg-teal-50/50"
                      >
                        <div className="min-w-0 pr-2">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-botanical-950">
                              Kasus {idx + 1} · {c.id}
                            </span>
                            <span className="rounded bg-ivory-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                              {c.level}
                            </span>
                          </div>
                          <p className="mt-0.5 truncate text-[11px] text-slate-500">{c.lead}</p>
                        </div>
                        <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 3: UJIAN RESMI KELAS (POSTGRESQL) */}
              {hubTab === 'exam' && (
                <div className="space-y-2.5">
                  {isOfflineGuest ? (
                    <div className="rounded-2xl border border-ivory-300 border-l-[3px] border-l-gold-500 bg-white p-3.5 text-xs text-botanical-950">
                      <p className="font-bold">Mode Guest (Latihan Lokal)</p>
                      <p className="mt-1 leading-relaxed text-[#4E6268]">
                        Anda dapat mencoba seluruh <strong>Latihan 3D (5 Mode + OSPE)</strong> dan{' '}
                        <strong>8 Kasus Klinis</strong> secara penuh walau offline atau server
                        bermasalah. Hasil latihan Mode Guest disimpan lokal dan{' '}
                        <strong>tidak dikirim ke dokter/dosen</strong>. Untuk mengirim nilai ujian
                        resmi ke kelas, silakan masuk dengan akun Mahasiswa.
                      </p>
                      <button
                        type="button"
                        onClick={() => setHubTab('practice')}
                        className="mt-2.5 rounded-xl bg-botanical-950 px-3.5 py-2 text-[11px] font-semibold text-white"
                      >
                        Buka Latihan 3D & OSPE →
                      </button>
                    </div>
                  ) : (
                    <>
                      <p className="text-xs text-slate-600">
                        Nilai ujian kelas otomatis tersimpan ke halaman Progres dan rekap Dokter/Dosen.
                      </p>
                      {loadingQuizzes ? (
                        <div className="flex items-center gap-2 py-6 text-xs text-slate-500">
                          <Loader2 className="h-4 w-4 animate-spin" /> Memuat daftar ujian...
                        </div>
                      ) : (
                        <div className="divide-y divide-ivory-200/70 overflow-hidden rounded-2xl border border-ivory-200 bg-white">
                          {quizzes.map((q) => (
                            <button
                              key={q.id}
                              type="button"
                              onClick={() => startDbQuiz(q.id)}
                              className="flex w-full items-center justify-between px-4 py-3 text-left transition hover:bg-teal-50/50"
                            >
                              <div className="min-w-0 pr-2">
                                <div className="truncate text-xs font-bold text-botanical-950">
                                  {q.title}
                                </div>
                                <div className="mt-0.5 text-[11px] text-slate-500">
                                  {q.questionCount} soal · {q.durationMinutes} mnt
                                  {q.bestAttempt
                                    ? ` · Terbaik ${Math.round(q.bestAttempt.percentage)}%`
                                    : ''}
                                </div>
                              </div>
                              <ArrowRight className="h-4 w-4 shrink-0 text-teal-700" />
                            </button>
                          ))}
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ================= ACTIVE EPITOME 5-MODE SESSION ================= */}
          {activity.type === 'epitome' && (
            <div className="space-y-3.5">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setActivity({ type: 'hub' })}
                  className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-botanical-950"
                >
                  <ArrowLeft className="h-3.5 w-3.5" /> Praktikum
                </button>
                <div className="flex items-center gap-2">
                  {activity.mode === 'challenge' && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-ivory-200 px-2 py-0.5 text-[11px] font-bold text-gold-600">
                      <Flame className="h-3 w-3" /> {streak}
                    </span>
                  )}
                  {timeLeft !== null && !sessionDone && (
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        timeLeft <= 5
                          ? 'bg-red-100 text-red-700'
                          : 'bg-botanical-950 text-cyanGlow-400'
                      }`}
                    >
                      <Timer className="h-3 w-3" /> {timeLeft}s
                    </span>
                  )}
                </div>
              </div>

              {activity.mode === 'explore' &&
              exploreIndex < getPoolForModule(activity.moduleKey).length &&
              !sessionDone ? (
                (() => {
                  const pool = getPoolForModule(activity.moduleKey);
                  const cur = pool[exploreIndex];
                  return (
                    <div className="space-y-3">
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-ivory-200">
                        <div
                          className="h-full rounded-full bg-teal-600 transition-all"
                          style={{ width: `${((exploreIndex + 1) / pool.length) * 100}%` }}
                        />
                      </div>

                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-semibold text-slate-500">
                          Struktur {exploreIndex + 1} / {pool.length}
                        </span>
                        <button
                          type="button"
                          onClick={() => setExploreIndex(pool.length)}
                          className="font-semibold text-teal-700 hover:underline"
                        >
                          Ke 3 Soal Penutup →
                        </button>
                      </div>

                      <div className="rounded-2xl border border-ivory-200 bg-white p-4">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-gold-600">
                          {cur.boneLabel} · {cur.groupName} · TA2 {cur.ta}
                        </p>
                        <h2 className="mt-0.5 font-serif text-xl font-bold text-botanical-950">
                          {cur.name}
                        </h2>
                        <p className="text-xs font-medium text-teal-700">{cur.alias}</p>
                        <p className="mt-2.5 text-xs leading-relaxed text-slate-700">{cur.note}</p>
                      </div>

                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setExploreIndex((i) => (i > 0 ? i - 1 : pool.length - 1))
                          }
                          className="rounded-xl border border-ivory-200 bg-white px-4 py-2.5 text-xs font-semibold text-botanical-900"
                        >
                          ←
                        </button>
                        <button
                          type="button"
                          onClick={() => setExploreIndex((i) => i + 1)}
                          className="flex-1 rounded-xl bg-botanical-950 py-2.5 text-xs font-semibold text-white"
                        >
                          {exploreIndex + 1 >= pool.length ? 'Mulai 3 Soal Penutup' : 'Berikutnya →'}
                        </button>
                      </div>
                    </div>
                  );
                })()
              ) : sessionDone ? (
                <div className="space-y-3.5">
                  <div className="rounded-2xl border border-ivory-200 bg-white p-5 text-center">
                    <Award className="mx-auto h-9 w-9 text-teal-700" />
                    <div className="mt-2 text-3xl font-bold text-botanical-950">
                      {Math.round((correctCount / Math.max(1, tasks.length)) * 100)}%
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      Benar {correctCount} dari {tasks.length} soal
                      {activity.mode === 'challenge' ? ` · Rentetan terbaik ${bestStreak}` : ''}
                    </p>
                  </div>

                  <div className="divide-y divide-ivory-200/70 overflow-hidden rounded-2xl border border-ivory-200 bg-white">
                    {tasks.map((t, idx) => {
                      const ans = answeredMap[idx];
                      return (
                        <div key={t.item.id + idx} className="p-3 text-xs">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-botanical-950">
                              {idx + 1}. {t.item.name}
                            </span>
                            {ans?.correct ? (
                              <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-700" />
                            ) : (
                              <XCircle className="h-4 w-4 shrink-0 text-red-500" />
                            )}
                          </div>
                          {!ans?.correct && (
                            <p className="mt-0.5 text-[11px] text-red-600">
                              Jawaban: {ans?.given || '(Kosong)'} · Kunci: {ans?.expected}
                            </p>
                          )}
                          <p className="mt-1 text-[11px] text-slate-600">{t.item.note}</p>
                        </div>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => startEpitomeMode(activity.moduleKey, activity.mode)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-botanical-950 py-2.5 text-xs font-semibold text-white"
                    >
                      <RotateCcw className="h-3.5 w-3.5" /> Ulangi
                    </button>
                    <button
                      type="button"
                      onClick={() => setActivity({ type: 'hub' })}
                      className="rounded-xl border border-ivory-200 bg-white py-2.5 text-xs font-semibold text-botanical-900"
                    >
                      Selesai
                    </button>
                  </div>
                </div>
              ) : currentTask ? (
                <div className="space-y-3">
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-ivory-200">
                    <div
                      className="h-full rounded-full bg-teal-600 transition-all"
                      style={{ width: `${((taskIdx + 1) / tasks.length) * 100}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span className="font-semibold">
                      {activity.mode === 'ospe'
                        ? `Stasiun ${currentTask.station}/3 · Tugas ${taskIdx + 1}/${tasks.length}`
                        : `Soal ${taskIdx + 1} / ${tasks.length}`}
                    </span>
                    <span>
                      {currentTask.taskType === 'choice'
                        ? 'Pilihan Ganda'
                        : currentTask.taskType === 'find'
                          ? 'Lokasi'
                          : 'Isian Latin'}
                    </span>
                  </div>

                  <div className="rounded-2xl border border-ivory-200 bg-white p-4">
                    {currentTask.taskType === 'find' ? (
                      <>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-teal-700">
                          Di tulang & bagian mana struktur ini?
                        </p>
                        <h3 className="mt-1 font-serif text-lg font-bold text-botanical-950">
                          {currentTask.item.name}
                        </h3>
                        <p className="text-xs text-slate-500">{currentTask.item.alias}</p>
                      </>
                    ) : (
                      <>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-teal-700">
                          {currentTask.item.boneLabel} · {currentTask.item.groupName}
                        </p>
                        <p className="mt-1.5 text-xs leading-relaxed text-botanical-950">
                          {currentTask.item.note}
                        </p>
                        <p className="mt-2 text-[11px] text-slate-500">
                          Alias: <span className="font-medium text-teal-800">{currentTask.item.alias}</span>
                        </p>
                      </>
                    )}
                  </div>

                  {currentTask.taskType === 'choice' && (
                    <div className="space-y-1.5">
                      {currentTask.options.map((opt) => {
                        const locked = Boolean(currentAnswer);
                        const isPicked = pickedOptionId === opt.id;
                        const isRight = opt.id === currentTask.item.id;
                        const showFeedback = locked && activity.mode !== 'ospe';
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            disabled={locked}
                            onClick={() => {
                              setPickedOptionId(opt.id);
                              submitCurrentTask(opt.id);
                            }}
                            className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs font-semibold transition ${
                              showFeedback && isRight
                                ? 'border-teal-600 bg-teal-50 text-teal-950'
                                : showFeedback && isPicked && !isRight
                                  ? 'border-red-400 bg-red-50 text-red-900'
                                  : isPicked
                                    ? 'border-botanical-950 bg-botanical-950 text-white'
                                    : 'border-ivory-200 bg-white text-botanical-900 hover:border-teal-500'
                            }`}
                          >
                            <span>{opt.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {currentTask.taskType === 'find' && (
                    <div className="space-y-1.5">
                      {currentTask.findOptions.map((loc) => {
                        const locked = Boolean(currentAnswer);
                        const expectedLoc = `${currentTask.item.boneLabel} · ${currentTask.item.groupName}`;
                        const isRight = loc === expectedLoc;
                        const isPicked = pickedFindLoc === loc;
                        const showFeedback = locked && activity.mode !== 'ospe';
                        return (
                          <button
                            key={loc}
                            type="button"
                            disabled={locked}
                            onClick={() => {
                              setPickedFindLoc(loc);
                              submitCurrentTask(loc);
                            }}
                            className={`flex w-full items-center gap-2 rounded-xl border px-3.5 py-2.5 text-left text-xs font-semibold transition ${
                              showFeedback && isRight
                                ? 'border-teal-600 bg-teal-50 text-teal-950'
                                : showFeedback && isPicked && !isRight
                                  ? 'border-red-400 bg-red-50 text-red-900'
                                  : isPicked
                                    ? 'border-botanical-950 bg-botanical-950 text-white'
                                    : 'border-ivory-200 bg-white text-botanical-900 hover:border-teal-500'
                            }`}
                          >
                            <Target className="h-3.5 w-3.5 shrink-0 text-teal-600" />
                            <span>{loc}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {currentTask.taskType === 'write' && (
                    <div className="space-y-2">
                      <input
                        type="text"
                        disabled={Boolean(currentAnswer)}
                        value={writtenAnswer}
                        onChange={(e) => setWrittenAnswer(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && writtenAnswer.trim()) submitCurrentTask();
                        }}
                        placeholder="Ketik nama Latin lengkap..."
                        className="w-full rounded-xl border border-ivory-200 bg-white px-3.5 py-2.5 text-xs text-botanical-950 outline-none focus:border-teal-600"
                      />
                      {!currentAnswer && (
                        <button
                          type="button"
                          disabled={!writtenAnswer.trim()}
                          onClick={() => submitCurrentTask()}
                          className="w-full rounded-xl bg-botanical-950 py-2.5 text-xs font-semibold text-white disabled:opacity-40"
                        >
                          Kunci Jawaban
                        </button>
                      )}
                    </div>
                  )}

                  {currentAnswer && (
                    <div className="space-y-2.5">
                      {activity.mode !== 'ospe' ? (
                        <div
                          className={`rounded-xl border p-3 text-xs ${
                            currentAnswer.correct
                              ? 'border-teal-300 bg-teal-50 text-teal-950'
                              : 'border-red-200 bg-red-50 text-red-900'
                          }`}
                        >
                          <div className="font-bold">
                            {currentAnswer.correct
                              ? 'Tepat!'
                              : `Kunci: ${currentAnswer.expected}`}
                          </div>
                          <p className="mt-1 text-[11px] text-slate-700">{currentTask.item.note}</p>
                        </div>
                      ) : (
                        <p className="text-center text-[11px] text-slate-500">
                          Jawaban dikunci · Pembahasan tampil di akhir stasiun ke-3.
                        </p>
                      )}

                      <button
                        type="button"
                        onClick={goNextTask}
                        className="w-full rounded-xl bg-botanical-950 py-2.5 text-xs font-semibold text-white"
                      >
                        {taskIdx + 1 >= tasks.length ? 'Lihat Hasil' : 'Lanjut →'}
                      </button>
                    </div>
                  )}
                </div>
              ) : null}
            </div>
          )}

          {/* ================= ACTIVE CLINICAL CASE ================= */}
          {activity.type === 'clinical' && currentCase && (
            <div className="space-y-3.5">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setActivity({ type: 'hub' })}
                  className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-botanical-950"
                >
                  <ArrowLeft className="h-3.5 w-3.5" /> Kasus Klinis
                </button>
                <span className="text-[11px] font-semibold text-teal-800">
                  {caseIdx + 1}/{EPITOME_CLINICAL_CASES.length} · Skor {caseScore}/{caseAnsweredCount}
                </span>
              </div>

              <div className="rounded-2xl border border-ivory-200 bg-white p-4">
                <div className="mb-1 flex items-center justify-between text-[10px]">
                  <span className="font-bold uppercase tracking-wider text-gold-600">
                    {currentCase.id}
                  </span>
                  <span className="font-medium text-slate-500">{currentCase.level}</span>
                </div>
                <p className="text-xs leading-relaxed text-slate-700">{currentCase.stem}</p>
                <p className="mt-2.5 text-xs font-bold text-botanical-950">{currentCase.lead}</p>
              </div>

              <div className="space-y-1.5">
                {currentCaseOptions.map((lm) => {
                  const locked = casePickedGlobalIdx !== null;
                  const isRight = lm.globalIndex === currentCase.i;
                  const isPicked = casePickedGlobalIdx === lm.globalIndex;
                  return (
                    <button
                      key={lm.uid}
                      type="button"
                      disabled={locked}
                      onClick={() => {
                        setCasePickedGlobalIdx(lm.globalIndex);
                        setCaseAnsweredCount((c) => c + 1);
                        if (isRight) setCaseScore((s) => s + 1);
                      }}
                      className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left transition ${
                        locked && isRight
                          ? 'border-teal-600 bg-teal-50 text-teal-950'
                          : locked && isPicked && !isRight
                            ? 'border-red-400 bg-red-50 text-red-900'
                            : 'border-ivory-200 bg-white text-botanical-900 hover:border-teal-500'
                      }`}
                    >
                      <div>
                        <div className="text-xs font-bold">{lm.name}</div>
                        <div className="text-[10px] text-slate-500">{lm.alias}</div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {casePickedGlobalIdx !== null && (
                <div className="space-y-2.5">
                  <div className="rounded-2xl border border-teal-200 bg-teal-50/70 p-3.5 text-xs">
                    <div className="font-bold text-botanical-950">
                      Kunci: {EPITOME_SHOULDER_69[currentCase.i]?.name}
                    </div>
                    <p className="mt-1 leading-relaxed text-slate-700">{currentCase.reason}</p>
                  </div>

                  <details className="rounded-2xl border border-ivory-200 bg-white p-3 text-xs">
                    <summary className="cursor-pointer font-semibold text-botanical-900">
                      Pembahasan pengecoh & rujukan ({currentCase.refs.length})
                    </summary>
                    <div className="mt-2 space-y-1.5">
                      {Object.entries(currentCase.other).map(([gIdx, reason]) => (
                        <p key={gIdx} className="text-[11px] leading-relaxed text-slate-600">
                          <span className="font-semibold italic text-botanical-900">
                            {EPITOME_SHOULDER_69[Number(gIdx)]?.name}
                          </span>{' '}
                          · {reason}
                        </p>
                      ))}
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {currentCase.refs.map((rk) => {
                          const ref = EPITOME_REFERENCES[rk];
                          if (!ref) return null;
                          return (
                            <a
                              key={rk}
                              href={ref.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded-lg border border-teal-200 px-2 py-1 text-[10px] font-semibold text-teal-800 hover:bg-teal-50"
                            >
                              {ref.title} <ExternalLink className="h-2.5 w-2.5" />
                            </a>
                          );
                        })}
                      </div>
                    </div>
                  </details>

                  <button
                    type="button"
                    onClick={() => {
                      setCaseIdx((i) => (i + 1) % EPITOME_CLINICAL_CASES.length);
                      setCasePickedGlobalIdx(null);
                    }}
                    className="w-full rounded-xl bg-botanical-950 py-2.5 text-xs font-semibold text-white"
                  >
                    {caseIdx + 1 >= EPITOME_CLINICAL_CASES.length
                      ? 'Ulangi dari Kasus 1'
                      : 'Kasus Berikutnya →'}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* ================= ACTIVE OFFICIAL CLASS EXAM (POSTGRESQL) ================= */}
          {activity.type === 'db_quiz' && (
            <div className="space-y-3.5">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setActivity({ type: 'hub' })}
                  className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-botanical-950"
                >
                  <ArrowLeft className="h-3.5 w-3.5" /> Keluar
                </button>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-botanical-900">
                  <Clock className="h-3.5 w-3.5" /> {Math.floor(dbElapsed / 60)}:
                  {String(dbElapsed % 60).padStart(2, '0')}
                </span>
              </div>

              {dbResult ? (
                <div className="space-y-3">
                  <div className="rounded-2xl border border-ivory-200 bg-white p-5 text-center">
                    <Award className="mx-auto h-9 w-9 text-teal-700" />
                    <div className="mt-2 text-3xl font-bold text-botanical-950">
                      {Math.round(dbResult.attempt.percentage)}%
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      Benar {dbResult.attempt.score}/{dbResult.attempt.totalQuestions} · Tersimpan
                      ke Progres & Dosen.
                    </p>
                  </div>
                  <div className="divide-y divide-ivory-200/70 overflow-hidden rounded-2xl border border-ivory-200 bg-white">
                    {dbResult.results.map((rev, idx) => (
                      <div key={rev.questionId} className="p-3 text-xs">
                        <div className="font-bold text-botanical-950">
                          {idx + 1}. {rev.promptText}
                        </div>
                        <p className="mt-1 text-[11px] text-slate-600">
                          Kunci: <b>{rev.targetStructureName || rev.correctAnswer}</b> ·{' '}
                          {rev.explanation}
                        </p>
                      </div>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => setActivity({ type: 'hub' })}
                    className="w-full rounded-xl bg-botanical-950 py-2.5 text-xs font-semibold text-white"
                  >
                    Selesai
                  </button>
                </div>
              ) : (
                (() => {
                  const q = activity.quiz.questions[dbQIdx];
                  const answeredTotal = Object.keys(dbAnswers).length;
                  return (
                    <div className="space-y-3">
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-ivory-200">
                        <div
                          className="h-full rounded-full bg-teal-600 transition-all"
                          style={{
                            width: `${((dbQIdx + 1) / activity.quiz.questions.length) * 100}%`,
                          }}
                        />
                      </div>

                      <div className="text-[11px] font-semibold text-slate-500">
                        Soal {dbQIdx + 1} / {activity.quiz.questions.length}
                      </div>

                      <div className="rounded-2xl border border-ivory-200 bg-white p-4">
                        <p className="text-xs font-semibold leading-relaxed text-botanical-950">
                          {q.promptText}
                        </p>
                      </div>

                      {q.questionType === 'IDENTIFY_3D' ? (
                        <div className="rounded-xl border border-teal-200 bg-teal-50/70 p-3.5 text-xs">
                          <p className="font-medium text-botanical-950">
                            Ketuk langsung tulang pada model 3D.
                          </p>
                          {dbAnswers[q.id] && (
                            <p className="mt-1 font-bold text-teal-800">
                              ✓ Terpilih: {dbAnswers[q.id]}
                            </p>
                          )}
                        </div>
                      ) : (
                        <div className="space-y-1.5">
                          {(q.options || []).map((opt) => (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => setDbAnswers((prev) => ({ ...prev, [q.id]: opt }))}
                              className={`w-full rounded-xl border px-3.5 py-2.5 text-left text-xs font-semibold transition ${
                                dbAnswers[q.id] === opt
                                  ? 'border-botanical-950 bg-botanical-950 text-white'
                                  : 'border-ivory-200 bg-white text-botanical-900 hover:border-teal-500'
                              }`}
                            >
                              {opt}
                            </button>
                          ))}
                        </div>
                      )}

                      <div className="flex gap-2 pt-1">
                        <button
                          type="button"
                          disabled={dbQIdx === 0}
                          onClick={() => setDbQIdx((i) => Math.max(0, i - 1))}
                          className="rounded-xl border border-ivory-200 bg-white px-4 py-2.5 text-xs font-semibold disabled:opacity-40"
                        >
                          ←
                        </button>
                        {dbQIdx + 1 < activity.quiz.questions.length ? (
                          <button
                            type="button"
                            onClick={() => setDbQIdx((i) => i + 1)}
                            className="flex-1 rounded-xl bg-botanical-950 py-2.5 text-xs font-semibold text-white"
                          >
                            Berikutnya →
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={dbSubmitting || answeredTotal < activity.quiz.questions.length}
                            onClick={submitDbQuiz}
                            className="flex-1 rounded-xl bg-teal-700 py-2.5 text-xs font-semibold text-white disabled:opacity-40"
                          >
                            {dbSubmitting ? 'Menilai...' : 'Kumpulkan'}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })()
              )}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
};
