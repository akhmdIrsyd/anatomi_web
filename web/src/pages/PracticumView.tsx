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
  GraduationCap,
  Loader2,
  RotateCcw,
  Stethoscope,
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
type ActiveActivity =
  | { type: 'hub' }
  | { type: 'epitome'; moduleKey: ModuleKey; mode: PracticeModeId }
  | { type: 'clinical' }
  | { type: 'db_quiz'; quiz: QuizDetailClient };

interface PracticeItem {
  id: string;
  name: string; // Latin target name
  alias: string; // Indonesian alias
  note: string; // Anatomical hint/explanation
  boneLabel: string;
  groupName: string;
  ta: string;
  meshKey: string;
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
    meshKey: lm.bone === 'S' ? 'scapula_r' : lm.bone === 'C' ? 'clavicle_r' : 'humerus_r',
    nodeNames: [boneMeta.nodeName],
    synonyms: lm.synonyms,
  };
}

function getPoolForModule(moduleKey: ModuleKey): PracticeItem[] {
  if (moduleKey === 'S') return EPITOME_SCAPULA_27.map(landmarkToPracticeItem);
  if (moduleKey === 'C') return EPITOME_CLAVICLE_15.map(landmarkToPracticeItem);
  if (moduleKey === 'H') return EPITOME_HUMERUS_27.map(landmarkToPracticeItem);
  if (moduleKey === 'B') return EPITOME_SHOULDER_69.map(landmarkToPracticeItem);
  // Atlas Rangka (199 tulang)
  return EPITOME_BONES.map((b) => ({
    id: b.id,
    name: b.name,
    alias: `${b.label}${b.side ? ` (${b.side})` : ''}`,
    note: `Kelompok ${b.g} · Nama Inggris: ${b.en}${b.hint ? ` · Kata kunci: ${b.hint}` : ''}.`,
    boneLabel: b.g,
    groupName: b.g,
    ta: b.id,
    meshKey: 'skull_cranium',
    nodeNames: b.nodes,
    synonyms: [b.label, b.en],
  }));
}

interface GeneratedTask {
  item: PracticeItem;
  taskType: 'choice' | 'find' | 'write';
  station: number;
  options: PracticeItem[];
  findOptions: string[]; // "Bone · Group" choices for Find It
}

export const PracticumView: React.FC<PracticumViewProps> = ({ regions }) => {
  const [quizzes, setQuizzes] = useState<PracticumQuizListItem[]>([]);
  const [loadingQuizzes, setLoadingQuizzes] = useState(true);

  const [panelOpen, setPanelOpen] = useState(true);
  const [mobileSheetExpanded, setMobileSheetExpanded] = useState(true);

  const [selectedModule, setSelectedModule] = useState<ModuleKey>('B');
  const [activity, setActivity] = useState<ActiveActivity>({ type: 'hub' });

  // Epitome 5-Mode session state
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

  // Clinical cases state (8 Epitome cases)
  const [caseIdx, setCaseIdx] = useState(0);
  const [casePickedGlobalIdx, setCasePickedGlobalIdx] = useState<number | null>(null);
  const [caseScore, setCaseScore] = useState(0);
  const [caseAnsweredCount, setCaseAnsweredCount] = useState(0);

  // Official DB Quiz state (saves to PostgreSQL & Lecturer CSV)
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

  // Countdown timer for Challenge (15s/soal) & OSPE (30s/tugas)
  useEffect(() => {
    if (activity.type !== 'epitome' || sessionDone) return;
    if (activity.mode !== 'challenge' && activity.mode !== 'ospe') return;
    if (answeredMap[taskIdx] !== undefined) return;
    if (timeLeft === null) return;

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

  // DB Quiz timer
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

    const uniqueLocations = Array.from(
      new Set(pool.map((p) => `${p.boneLabel} · ${p.groupName}`))
    );

    const sampleSize =
      mode === 'explore'
        ? Math.min(3, pool.length)
        : mode === 'ospe'
          ? Math.min(9, pool.length)
          : Math.min(12, pool.length);

    const chosen = shuffle(pool).slice(0, sampleSize);

    const built: GeneratedTask[] = chosen.map((item, idx) => {
      const distractors = shuffle(pool.filter((p) => p.id !== item.id && p.name !== item.name)).slice(
        0,
        3
      );
      const options = shuffle([item, ...distractors]);
      const correctLoc = `${item.boneLabel} · ${item.groupName}`;
      const wrongLocs = shuffle(uniqueLocations.filter((l) => l !== correctLoc)).slice(0, 3);
      const findOptions = shuffle([correctLoc, ...wrongLocs]);

      let taskType: 'choice' | 'find' | 'write' = 'choice';
      if (mode === 'find') taskType = 'find';
      else if (mode === 'ospe') taskType = (['choice', 'find', 'write'] as const)[idx % 3];

      return {
        item,
        taskType,
        station: Math.floor(idx / 3) + 1,
        options,
        findOptions,
      };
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
      cur.taskType === 'find'
        ? `${cur.item.boneLabel} · ${cur.item.groupName}`
        : cur.item.name;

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
        acceptable.some((a) => a === normGiven || (a.includes(normGiven) && normGiven.length >= a.length * 0.72));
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

  // Clinical case choices built from keys in `case.other` + `case.i`
  const currentCase = EPITOME_CLINICAL_CASES[caseIdx];
  const currentCaseOptions = useMemo(() => {
    if (!currentCase) return [];
    const ids = [currentCase.i, ...Object.keys(currentCase.other).map(Number)];
    // Deterministic sort per case so choices don't reshuffle on click
    return ids
      .sort((a, b) => ((a * 17 + caseIdx * 7) % 97) - ((b * 17 + caseIdx * 7) % 97))
      .map((globalIdx) => EPITOME_SHOULDER_69[globalIdx])
      .filter(Boolean);
  }, [currentCase, caseIdx]);

  // Determine 3D Viewport mode & highlights based on current activity
  const viewportProps = useMemo(() => {
    if (activity.type === 'epitome') {
      const pool = getPoolForModule(activity.moduleKey);
      const isShoulder = activity.moduleKey !== 'A';
      if (activity.mode === 'explore' && exploreIndex < pool.length) {
        const cur = pool[exploreIndex];
        return {
          mode: (isShoulder ? 'shoulder' : 'skeleton') as 'shoulder' | 'skeleton',
          onlyMeshKey:
            activity.moduleKey === 'S'
              ? 'scapula_r'
              : activity.moduleKey === 'C'
                ? 'clavicle_r'
                : activity.moduleKey === 'H'
                  ? 'humerus_r'
                  : null,
          activeBoneNodes: cur.nodeNames,
          hint: `Explore · ${cur.name} (${cur.alias})`,
        };
      }
      const curTask = tasks[taskIdx];
      return {
        mode: (isShoulder ? 'shoulder' : 'skeleton') as 'shoulder' | 'skeleton',
        onlyMeshKey:
          activity.moduleKey === 'S'
            ? 'scapula_r'
            : activity.moduleKey === 'C'
              ? 'clavicle_r'
              : activity.moduleKey === 'H'
                ? 'humerus_r'
                : null,
        activeBoneNodes: curTask ? curTask.item.nodeNames : [],
        hint: curTask
          ? `${activity.mode.toUpperCase()} · Soal ${taskIdx + 1}/${tasks.length}`
          : 'Praktikum 3D',
      };
    }

    if (activity.type === 'clinical' && currentCase) {
      const targetLm = EPITOME_SHOULDER_69[currentCase.i];
      const node = targetLm
        ? [EPITOME_SHOULDER_COPY.bones[targetLm.bone].nodeName]
        : [];
      return {
        mode: 'shoulder' as const,
        onlyMeshKey: null,
        activeBoneNodes: casePickedGlobalIdx !== null ? node : [],
        hint: `Kasus Klinis ${caseIdx + 1}/${EPITOME_CLINICAL_CASES.length} · ${currentCase.id}`,
      };
    }

    if (activity.type === 'db_quiz') {
      const q = activity.quiz.questions[dbQIdx];
      return {
        mode: 'skeleton' as const,
        onlyMeshKey: null,
        activeBoneNodes: [] as string[],
        highlightMeshOverride: q?.highlightMeshKey || null,
        hint: `Ujian Kelas · Soal ${dbQIdx + 1}/${activity.quiz.questions.length}`,
      };
    }

    return {
      mode: (selectedModule === 'A' ? 'skeleton' : 'shoulder') as 'shoulder' | 'skeleton',
      onlyMeshKey:
        selectedModule === 'S'
          ? 'scapula_r'
          : selectedModule === 'C'
            ? 'clavicle_r'
            : selectedModule === 'H'
              ? 'humerus_r'
              : null,
      activeBoneNodes: [] as string[],
      hint: 'Pilih modul & mode praktikum di panel',
    };
  }, [activity, tasks, taskIdx, exploreIndex, currentCase, casePickedGlobalIdx, caseIdx, dbQIdx, selectedModule]);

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
        highlightMeshOverride={'highlightMeshOverride' in viewportProps ? viewportProps.highlightMeshOverride : null}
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

      {/* FLOATING PRACTICUM DRAWER */}
      <aside
        className={`fixed inset-x-2.5 bottom-16 z-30 flex flex-col overflow-hidden rounded-2xl border border-ivory-200/90 bg-ivory-100/95 shadow-2xl backdrop-blur-xl transition-all duration-300 lg:absolute lg:inset-x-auto lg:bottom-5 lg:right-5 lg:top-5 lg:w-[450px] lg:rounded-3xl ${
          panelOpen
            ? mobileSheetExpanded
              ? 'h-[66dvh] lg:h-auto lg:translate-x-0 lg:opacity-100'
              : 'h-[92px] lg:h-auto lg:translate-x-0 lg:opacity-100'
            : 'pointer-events-none translate-y-6 opacity-0 lg:translate-x-[480px] lg:translate-y-0'
        }`}
      >
        <button
          type="button"
          onClick={() => setMobileSheetExpanded((prev) => !prev)}
          className="flex shrink-0 items-center justify-between border-b border-ivory-200 bg-white/80 px-4 py-2.5 lg:hidden"
        >
          <span className="truncate text-xs font-semibold text-botanical-900">
            {activity.type === 'hub'
              ? 'Praktikum 3D · 5 Mode & Kasus Klinis'
              : activity.type === 'clinical'
                ? `Kasus Klinis (${caseIdx + 1}/${EPITOME_CLINICAL_CASES.length})`
                : activity.type === 'db_quiz'
                  ? activity.quiz.title
                  : `Mode ${activity.mode.toUpperCase()}`}
          </span>
          <span className="flex items-center gap-1 text-[11px] font-medium text-teal-700">
            {mobileSheetExpanded ? 'Tutup' : 'Buka'}
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform ${
                mobileSheetExpanded ? '' : 'rotate-180'
              }`}
            />
          </span>
        </button>

        <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-5">
          {/* ================= HUB: PILIH PRAKTIKUM (EPITOME R8) ================= */}
          {activity.type === 'hub' && (
            <div className="space-y-4">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-gold-600">
                  — PRAKTIKUM OSTEOLOGI · 5 MODE & OSPE
                </p>
                <h1 className="mt-0.5 font-serif text-2xl font-bold text-botanical-950">
                  Pilih praktikum
                </h1>
                <p className="mt-1 text-xs text-slate-600">
                  Setiap modul memiliki lima mode latihan, simulasi OSPE 3 stasiun, 8 kasus klinis
                  berrujukan, serta ujian resmi kelas.
                </p>
              </div>

              {/* 1. Module Picker */}
              <div>
                <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  1. Pilih Cakupan Modul
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  {(
                    [
                      { k: 'B', label: 'Bahu Terpadu', sub: '69 penanda (3 tulang)' },
                      { k: 'S', label: 'Scapula dextra', sub: '27 penanda · 6 insersi' },
                      { k: 'C', label: 'Clavicula dextra', sub: '15 penanda · 5 otot' },
                      { k: 'H', label: 'Humerus dexter', sub: '27 penanda · 3 faset' },
                      { k: 'A', label: 'Atlas Rangka', sub: '199 entri seluruh tubuh' },
                    ] as { k: ModuleKey; label: string; sub: string }[]
                  ).map((m) => (
                    <button
                      key={m.k}
                      type="button"
                      onClick={() => setSelectedModule(m.k)}
                      className={`rounded-xl border px-3 py-2 text-left transition ${
                        selectedModule === m.k
                          ? 'border-botanical-950 bg-botanical-950 text-white shadow-sm'
                          : 'border-ivory-200 bg-white text-botanical-900 hover:border-teal-500'
                      }`}
                    >
                      <div className="text-xs font-bold">{m.label}</div>
                      <div
                        className={`text-[10px] ${
                          selectedModule === m.k ? 'text-cyanGlow-400' : 'text-slate-500'
                        }`}
                      >
                        {m.sub}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* 2. Five Epitome Modes */}
              <div>
                <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  2. Pilih Mode Latihan
                </p>
                <div className="space-y-1.5">
                  {EPITOME_PRACTICE_MODES.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => startEpitomeMode(selectedModule, m.id)}
                      className="flex w-full items-center justify-between rounded-xl border border-ivory-200 bg-white px-3.5 py-2.5 text-left transition hover:border-teal-600 hover:bg-teal-50/40"
                    >
                      <div className="min-w-0 pr-2">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-botanical-950">{m.title}</span>
                          <span className="rounded-full bg-ivory-100 px-2 py-0.5 text-[10px] font-medium text-teal-800">
                            {m.badge.split('·')[0].trim()}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-slate-600">{m.summary}</p>
                      </div>
                      <ArrowRight className="h-4 w-4 shrink-0 text-teal-700" />
                    </button>
                  ))}
                </div>
              </div>

              {/* 3. Kasus Klinis (8 Epitome Cases) */}
              <button
                type="button"
                onClick={() => {
                  setCaseIdx(0);
                  setCasePickedGlobalIdx(null);
                  setCaseScore(0);
                  setCaseAnsweredCount(0);
                  setActivity({ type: 'clinical' });
                }}
                className="flex w-full items-center justify-between rounded-2xl bg-botanical-950 px-4 py-3.5 text-left text-white shadow-md transition hover:bg-botanical-900"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-500/20 text-cyanGlow-400">
                    <Stethoscope className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-sm font-bold">Kasus Klinis Bahu & Lengan</div>
                    <div className="text-[11px] text-white/75">
                      {EPITOME_CLINICAL_CASES.length} skenario klinis · Pembahasan pengecoh &
                      rujukan PubMed/StatPearls
                    </div>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-cyanGlow-400" />
              </button>

              {/* 4. Official Class Quizzes (PostgreSQL synced for Dosen CSV) */}
              <div className="rounded-2xl border border-ivory-200 bg-white p-3.5">
                <div className="mb-2 flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-botanical-950">
                    <GraduationCap className="h-4 w-4 text-teal-700" />
                    Ujian Resmi Kelas (Rekap Nilai DB)
                  </div>
                  <span className="text-[10px] font-semibold text-teal-700">Tersimpan ke Dosen</span>
                </div>
                {loadingQuizzes ? (
                  <div className="flex items-center gap-2 py-3 text-xs text-slate-500">
                    <Loader2 className="h-4 w-4 animate-spin" /> Memuat daftar ujian...
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    {quizzes.map((q) => (
                      <button
                        key={q.id}
                        type="button"
                        onClick={() => startDbQuiz(q.id)}
                        className="flex w-full items-center justify-between rounded-xl border border-ivory-200 bg-ivory-50/70 px-3 py-2 text-left transition hover:border-teal-500 hover:bg-white"
                      >
                        <div className="min-w-0 pr-2">
                          <div className="truncate text-xs font-semibold text-botanical-950">
                            {q.title}
                          </div>
                          <div className="text-[10px] text-slate-500">
                            {q.questionCount} soal · {q.durationMinutes} mnt
                            {q.bestAttempt ? ` · Terbaik: ${Math.round(q.bestAttempt.percentage)}%` : ''}
                          </div>
                        </div>
                        <ArrowRight className="h-3.5 w-3.5 shrink-0 text-teal-700" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ================= EPITOME 5-MODE SESSION ================= */}
          {activity.type === 'epitome' && (
            <div className="space-y-3.5">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setActivity({ type: 'hub' })}
                  className="inline-flex items-center gap-1 text-xs font-medium text-botanical-800 hover:text-teal-700"
                >
                  <ArrowLeft className="h-3.5 w-3.5" /> Kembali
                </button>
                <div className="flex items-center gap-2">
                  {activity.mode === 'challenge' && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800">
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

              {/* EXPLORE MODE: study cards + 3 closing questions */}
              {activity.mode === 'explore' && exploreIndex < getPoolForModule(activity.moduleKey).length && !sessionDone ? (
                (() => {
                  const pool = getPoolForModule(activity.moduleKey);
                  const cur = pool[exploreIndex];
                  return (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-[10px] font-bold text-teal-800">
                          EXPLORE · Struktur {exploreIndex + 1} / {pool.length}
                        </span>
                        <button
                          type="button"
                          onClick={() => setExploreIndex(pool.length)}
                          className="text-xs font-semibold text-teal-700 hover:underline"
                        >
                          Lanjut ke 3 Soal Penutup →
                        </button>
                      </div>

                      <div className="rounded-2xl border border-teal-200 bg-white p-4 shadow-sm">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-[10px] font-semibold uppercase tracking-wider text-gold-600">
                              {cur.boneLabel} · {cur.groupName}
                            </p>
                            <h2 className="mt-0.5 font-serif text-xl font-bold text-botanical-950">
                              {cur.name}
                            </h2>
                            <p className="text-xs font-semibold text-teal-700">{cur.alias}</p>
                          </div>
                          <span className="rounded-lg bg-ivory-100 px-2 py-0.5 text-[10px] font-bold text-botanical-900">
                            TA2 {cur.ta}
                          </span>
                        </div>
                        <p className="mt-3 text-xs leading-relaxed text-slate-700">{cur.note}</p>
                        {cur.synonyms.length > 0 && (
                          <p className="mt-2 text-[11px] text-slate-500">
                            Sinonim: {cur.synonyms.join(', ')}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setExploreIndex((i) => (i > 0 ? i - 1 : pool.length - 1))
                          }
                          className="rounded-xl border border-ivory-200 bg-white px-3.5 py-2 text-xs font-semibold text-botanical-900 hover:bg-ivory-50"
                        >
                          ← Sebelumnya
                        </button>
                        <button
                          type="button"
                          onClick={() => setExploreIndex((i) => i + 1)}
                          className="flex-1 rounded-xl bg-botanical-950 py-2 text-xs font-semibold text-white hover:bg-botanical-900"
                        >
                          {exploreIndex + 1 >= pool.length
                            ? 'Mulai 3 Soal Penutup →'
                            : 'Struktur Berikutnya →'}
                        </button>
                      </div>
                    </div>
                  );
                })()
              ) : sessionDone ? (
                /* SUMMARY SCREEN */
                <div className="space-y-4">
                  <div className="rounded-2xl border border-teal-200 bg-white p-5 text-center shadow-sm">
                    <Award className="mx-auto h-10 w-10 text-teal-700" />
                    <h2 className="mt-2 font-serif text-xl font-bold text-botanical-950">
                      {activity.mode === 'ospe'
                        ? 'Simulasi OSPE Selesai'
                        : `Sesi ${activity.mode.toUpperCase()} Selesai`}
                    </h2>
                    <div className="mt-2 text-3xl font-bold text-teal-700">
                      {Math.round((correctCount / Math.max(1, tasks.length)) * 100)}%
                    </div>
                    <p className="mt-1 text-xs text-slate-600">
                      Benar {correctCount} dari {tasks.length} soal
                      {activity.mode === 'challenge' ? ` · Rentetan terbaik: ${bestStreak}` : ''}
                    </p>
                  </div>

                  {/* Full review list (especially important for OSPE where feedback appears at the end!) */}
                  <div className="space-y-2">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Pembahasan Jawaban
                    </p>
                    {tasks.map((t, idx) => {
                      const ans = answeredMap[idx];
                      return (
                        <div
                          key={t.item.id + idx}
                          className={`rounded-xl border p-3 text-xs ${
                            ans?.correct
                              ? 'border-teal-200 bg-teal-50/50'
                              : 'border-red-200 bg-red-50/40'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-botanical-950">
                              {idx + 1}. {t.item.name}
                            </span>
                            {ans?.correct ? (
                              <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-700" />
                            ) : (
                              <XCircle className="h-4 w-4 shrink-0 text-red-600" />
                            )}
                          </div>
                          <p className="mt-0.5 text-[11px] text-slate-600">
                            {t.item.alias} · {t.item.boneLabel} ({t.item.groupName})
                          </p>
                          {!ans?.correct && (
                            <p className="mt-1 text-[11px] text-red-700">
                              Jawaban Anda: {ans?.given || '(Kosong)'} · Kunci: {ans?.expected}
                            </p>
                          )}
                          <p className="mt-1 text-[11px] leading-relaxed text-slate-700">
                            {t.item.note}
                          </p>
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
                      Menu Praktikum
                    </button>
                  </div>
                </div>
              ) : currentTask ? (
                /* ACTIVE QUESTION CARD */
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
                    <span>
                      {activity.mode === 'ospe'
                        ? `Stasiun ${currentTask.station}/3 · Tugas ${taskIdx + 1}/${tasks.length}`
                        : `Soal ${taskIdx + 1} / ${tasks.length}`}
                    </span>
                    <span className="rounded bg-ivory-200/80 px-2 py-0.5 text-[10px] font-bold text-botanical-900">
                      {currentTask.taskType === 'choice'
                        ? 'Pilihan Ganda Latin'
                        : currentTask.taskType === 'find'
                          ? 'Temukan Lokasi'
                          : 'Isian Nama Latin'}
                    </span>
                  </div>

                  {/* Question Prompt */}
                  <div className="rounded-2xl border border-ivory-200 bg-white p-4 shadow-sm">
                    {currentTask.taskType === 'find' ? (
                      <>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-teal-700">
                          Tunjuk letak struktur ini:
                        </p>
                        <h3 className="mt-1 font-serif text-lg font-bold text-botanical-950">
                          {currentTask.item.name}
                        </h3>
                        <p className="text-xs text-slate-500">({currentTask.item.alias})</p>
                      </>
                    ) : (
                      <>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-teal-700">
                          {currentTask.item.boneLabel} · {currentTask.item.groupName}
                        </p>
                        <p className="mt-1.5 text-xs leading-relaxed text-botanical-950">
                          {currentTask.item.note}
                        </p>
                        <p className="mt-2 text-[11px] font-medium text-slate-500">
                          Petunjuk Indonesia: <span className="text-teal-800">{currentTask.item.alias}</span>
                        </p>
                      </>
                    )}
                  </div>

                  {/* Answer Input Area */}
                  {currentTask.taskType === 'choice' && (
                    <div className="space-y-1.5">
                      {currentTask.options.map((opt) => {
                        const isPicked = pickedOptionId === opt.id;
                        const locked = Boolean(currentAnswer);
                        const isRight = opt.id === currentTask.item.id;
                        const showImmediate = locked && activity.mode !== 'ospe';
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
                              showImmediate && isRight
                                ? 'border-teal-600 bg-teal-50 text-teal-900'
                                : showImmediate && isPicked && !isRight
                                  ? 'border-red-400 bg-red-50 text-red-900'
                                  : isPicked
                                    ? 'border-botanical-950 bg-botanical-950 text-white'
                                    : 'border-ivory-200 bg-white text-botanical-900 hover:border-teal-500'
                            }`}
                          >
                            <span>{opt.name}</span>
                            <span className="text-[10px] opacity-60">TA2 {opt.ta}</span>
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
                        const showImmediate = locked && activity.mode !== 'ospe';
                        return (
                          <button
                            key={loc}
                            type="button"
                            disabled={locked}
                            onClick={() => {
                              setPickedFindLoc(loc);
                              submitCurrentTask(loc);
                            }}
                            className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs font-semibold transition ${
                              showImmediate && isRight
                                ? 'border-teal-600 bg-teal-50 text-teal-900'
                                : showImmediate && isPicked && !isRight
                                  ? 'border-red-400 bg-red-50 text-red-900'
                                  : isPicked
                                    ? 'border-botanical-950 bg-botanical-950 text-white'
                                    : 'border-ivory-200 bg-white text-botanical-900 hover:border-teal-500'
                            }`}
                          >
                            <span className="inline-flex items-center gap-1.5">
                              <Target className="h-3.5 w-3.5 text-teal-600" /> {loc}
                            </span>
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
                        placeholder="Ketik nama Latin lengkap (mis. Fossa supraspinata)"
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

                  {/* Feedback & Next Button */}
                  {currentAnswer && (
                    <div className="space-y-2.5">
                      {activity.mode !== 'ospe' ? (
                        <div
                          className={`rounded-xl border p-3 text-xs ${
                            currentAnswer.correct
                              ? 'border-teal-300 bg-teal-50 text-teal-900'
                              : 'border-red-200 bg-red-50 text-red-900'
                          }`}
                        >
                          <div className="font-bold">
                            {currentAnswer.correct
                              ? '✓ Tepat!'
                              : `✕ Belum tepat · Kunci: ${currentAnswer.expected}`}
                          </div>
                          <p className="mt-1 text-[11px] leading-relaxed text-slate-700">
                            {currentTask.item.note}
                          </p>
                        </div>
                      ) : (
                        <div className="rounded-xl border border-ivory-200 bg-ivory-50 p-2.5 text-[11px] text-slate-600">
                          Jawaban OSPE dikunci. Pembahasan lengkap tersedia setelah stasiun ke-3.
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={goNextTask}
                        className="w-full rounded-xl bg-botanical-950 py-2.5 text-xs font-semibold text-white hover:bg-botanical-900"
                      >
                        {taskIdx + 1 >= tasks.length ? 'Lihat Hasil & Pembahasan' : 'Soal Berikutnya →'}
                      </button>
                    </div>
                  )}
                </div>
              ) : null}
            </div>
          )}

          {/* ================= 8 KASUS KLINIS EPITOME R8 ================= */}
          {activity.type === 'clinical' && currentCase && (
            <div className="space-y-3.5">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setActivity({ type: 'hub' })}
                  className="inline-flex items-center gap-1 text-xs font-medium text-botanical-800 hover:text-teal-700"
                >
                  <ArrowLeft className="h-3.5 w-3.5" /> Kembali
                </button>
                <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-[10px] font-bold text-teal-800">
                  Kasus {caseIdx + 1}/{EPITOME_CLINICAL_CASES.length} · Skor {caseScore}/
                  {caseAnsweredCount}
                </span>
              </div>

              <div className="rounded-2xl border border-ivory-200 bg-white p-4 shadow-sm">
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-gold-600">
                    {currentCase.id}
                  </span>
                  <span className="rounded-full bg-ivory-100 px-2 py-0.5 text-[10px] font-semibold text-botanical-900">
                    Tingkat: {currentCase.level}
                  </span>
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
                      <span className="text-[10px] font-semibold text-slate-400">TA2 {lm.ta}</span>
                    </button>
                  );
                })}
              </div>

              {casePickedGlobalIdx !== null && (
                <div className="space-y-2.5">
                  <div
                    className={`rounded-xl border p-3.5 text-xs ${
                      casePickedGlobalIdx === currentCase.i
                        ? 'border-teal-300 bg-teal-50/70'
                        : 'border-amber-300 bg-amber-50/70'
                    }`}
                  >
                    <div className="font-bold text-botanical-950">
                      Kunci: {EPITOME_SHOULDER_69[currentCase.i]?.name}
                    </div>
                    <p className="mt-1 leading-relaxed text-slate-700">{currentCase.reason}</p>
                  </div>

                  {/* Distractor explanations */}
                  <div className="rounded-xl border border-ivory-200 bg-white p-3 space-y-1.5">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Pembahasan Pilihan Lain (Pengecoh)
                    </p>
                    {Object.entries(currentCase.other).map(([gIdx, reason]) => (
                      <p key={gIdx} className="text-[11px] leading-relaxed text-slate-600">
                        <span className="font-semibold italic text-botanical-900">
                          {EPITOME_SHOULDER_69[Number(gIdx)]?.name}
                        </span>{' '}
                        · {reason}
                      </p>
                    ))}
                  </div>

                  {/* References */}
                  <div className="flex flex-wrap gap-1.5">
                    {currentCase.refs.map((rk) => {
                      const ref = EPITOME_REFERENCES[rk];
                      if (!ref) return null;
                      return (
                        <a
                          key={rk}
                          href={ref.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg border border-teal-200 bg-white px-2.5 py-1 text-[10px] font-semibold text-teal-800 hover:bg-teal-50"
                        >
                          {ref.title} <ExternalLink className="h-2.5 w-2.5" />
                        </a>
                      );
                    })}
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setCaseIdx((i) => (i + 1) % EPITOME_CLINICAL_CASES.length);
                        setCasePickedGlobalIdx(null);
                      }}
                      className="flex-1 rounded-xl bg-botanical-950 py-2.5 text-xs font-semibold text-white hover:bg-botanical-900"
                    >
                      {caseIdx + 1 >= EPITOME_CLINICAL_CASES.length
                        ? 'Ulangi dari Kasus 1'
                        : 'Kasus Klinis Berikutnya →'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ================= OFFICIAL POSTGRESQL CLASS QUIZ ================= */}
          {activity.type === 'db_quiz' && (
            <div className="space-y-3.5">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setActivity({ type: 'hub' })}
                  className="inline-flex items-center gap-1 text-xs font-medium text-botanical-800 hover:text-teal-700"
                >
                  <ArrowLeft className="h-3.5 w-3.5" /> Keluar Ujian
                </button>
                <span className="inline-flex items-center gap-1 rounded-full bg-ivory-200/80 px-2.5 py-0.5 text-[11px] font-semibold text-botanical-900">
                  <Clock className="h-3 w-3" /> {Math.floor(dbElapsed / 60)}:
                  {String(dbElapsed % 60).padStart(2, '0')}
                </span>
              </div>

              {dbResult ? (
                <div className="space-y-3">
                  <div className="rounded-2xl border border-teal-200 bg-white p-5 text-center">
                    <Award className="mx-auto h-10 w-10 text-teal-700" />
                    <h2 className="mt-2 font-serif text-xl font-bold text-botanical-950">
                      {dbResult.attempt.percentage >= 70
                        ? 'Lulus Ujian Praktikum!'
                        : 'Perlu Latihan Lagi'}
                    </h2>
                    <div className="mt-1 text-3xl font-bold text-teal-700">
                      {Math.round(dbResult.attempt.percentage)}%
                    </div>
                    <p className="mt-1 text-xs text-slate-600">
                      Benar {dbResult.attempt.score} dari {dbResult.attempt.totalQuestions} soal ·
                      Nilai tersimpan ke database & rekap Dosen.
                    </p>
                  </div>
                  <div className="space-y-1.5">
                    {dbResult.results.map((rev, idx) => (
                      <div
                        key={rev.questionId}
                        className={`rounded-xl border p-3 text-xs ${
                          rev.isCorrect
                            ? 'border-teal-200 bg-teal-50/50'
                            : 'border-red-200 bg-red-50/40'
                        }`}
                      >
                        <div className="font-bold text-botanical-950">
                          {idx + 1}. {rev.promptText}
                        </div>
                        <p className="mt-1 text-[11px] text-slate-700">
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
                    Kembali ke Praktikum
                  </button>
                </div>
              ) : (
                (() => {
                  const q = activity.quiz.questions[dbQIdx];
                  const answeredTotal = Object.keys(dbAnswers).length;
                  return (
                    <div className="space-y-3">
                      <div className="text-[11px] font-semibold text-slate-500">
                        {activity.quiz.title} · Soal {dbQIdx + 1}/{activity.quiz.questions.length}
                      </div>
                      <div className="rounded-2xl border border-ivory-200 bg-white p-4">
                        <p className="text-xs font-semibold leading-relaxed text-botanical-950">
                          {q.promptText}
                        </p>
                      </div>
                      {q.questionType === 'IDENTIFY_3D' ? (
                        <div className="rounded-xl border border-teal-200 bg-teal-50/70 p-3.5 text-xs">
                          <p className="font-semibold text-botanical-950">
                            Ketuk langsung tulang yang diminta pada model 3D di belakang panel ini.
                          </p>
                          {dbAnswers[q.id] ? (
                            <p className="mt-1.5 font-bold text-teal-800">
                              ✓ Terpilih pada 3D: {dbAnswers[q.id]}
                            </p>
                          ) : (
                            <p className="mt-1 text-[11px] text-slate-500">
                              Belum ada tulang yang dipilih.
                            </p>
                          )}
                        </div>
                      ) : (
                        <div className="space-y-1.5">
                          {(q.options || []).map((opt) => {
                            const selected = dbAnswers[q.id] === opt;
                            return (
                              <button
                                key={opt}
                                type="button"
                                onClick={() =>
                                  setDbAnswers((prev) => ({ ...prev, [q.id]: opt }))
                                }
                                className={`w-full rounded-xl border px-3.5 py-2.5 text-left text-xs font-semibold transition ${
                                  selected
                                    ? 'border-botanical-950 bg-botanical-950 text-white'
                                    : 'border-ivory-200 bg-white text-botanical-900 hover:border-teal-500'
                                }`}
                              >
                                {opt}
                              </button>
                            );
                          })}
                        </div>
                      )}
                      <div className="flex items-center justify-between gap-2 pt-1">
                        <button
                          type="button"
                          disabled={dbQIdx === 0}
                          onClick={() => setDbQIdx((i) => Math.max(0, i - 1))}
                          className="rounded-xl border border-ivory-200 bg-white px-3.5 py-2 text-xs font-semibold disabled:opacity-40"
                        >
                          ← Sebelumnya
                        </button>
                        {dbQIdx + 1 < activity.quiz.questions.length ? (
                          <button
                            type="button"
                            onClick={() => setDbQIdx((i) => i + 1)}
                            className="flex-1 rounded-xl bg-botanical-950 py-2 text-xs font-semibold text-white"
                          >
                            Berikutnya →
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={dbSubmitting || answeredTotal < activity.quiz.questions.length}
                            onClick={submitDbQuiz}
                            className="flex-1 rounded-xl bg-teal-700 py-2 text-xs font-semibold text-white disabled:opacity-40"
                          >
                            {dbSubmitting ? 'Menilai...' : 'Kumpulkan & Simpan Nilai'}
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
