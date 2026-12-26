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
import { AnatomyViewport, PartMarker3D } from '../components/three/AnatomyViewport';
import { apiRequest } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import {
  EPITOME_BONES,
  EPITOME_CLINICAL_CASES,
  EPITOME_PRACTICE_MODES,
  EPITOME_REFERENCES,
  EPITOME_SHOULDER_69,
  EPITOME_SHOULDER_COPY,
} from '../data/epitomeCatalog';
import { getLandmarksForBone } from '../data/allRegionsLandmarks';
import { ComplexId, getComplexById } from '../data/anatomicalComplexes';

interface PracticumViewProps {
  regions: Region[];
}

type ModuleKey = ComplexId | 'all';
type PracticeModeId = 'explore' | 'identify' | 'find' | 'challenge' | 'ospe';
type HubTrack = 'offline_practice' | 'online_class';
type OfflineSubTab = 'modes' | 'clinical';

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
  nodeName: string;
  nodeNames: string[];
  normPos: [number, number, number];
  yaw: number;
  pitch: number;
  synonyms: string[];
}

const PIN_LETTERS = ['A', 'B', 'C', 'D'];

const MODULE_OPTIONS: Array<{ key: ModuleKey; label: string }> = [
  { key: 'shoulder', label: 'Bahu (69)' },
  { key: 'skull', label: 'Tengkorak (28)' },
  { key: 'thorax', label: 'Toraks (15)' },
  { key: 'elbow', label: 'Siku (20)' },
  { key: 'pelvis', label: 'Panggul (19)' },
  { key: 'knee', label: 'Lutut (24)' },
  { key: 'all', label: 'Rangka (199)' },
];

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

function getPoolForModule(moduleKey: ModuleKey): PracticeItem[] {
  if (moduleKey !== 'all') {
    const complex = getComplexById(moduleKey);
    const boneLabelMap = new Map(complex.bones.map((b) => [b.key, b.label]));
    return complex.landmarks.map((lm) => ({
      id: lm.id,
      name: lm.name,
      alias: lm.alias,
      note: lm.note,
      boneLabel: boneLabelMap.get(lm.boneKey) || complex.title,
      groupName: lm.groupName || complex.title,
      ta: lm.ta || '',
      nodeName: lm.nodeName,
      nodeNames: [lm.nodeName],
      normPos: lm.normPos,
      yaw: lm.yaw,
      pitch: lm.pitch,
      synonyms: [lm.alias],
    }));
  }

  return EPITOME_BONES.map((b) => {
    const primary = getLandmarksForBone(b)[0];
    const nodeName = primary?.nodeName || b.nodes[0] || '';
    return {
      id: b.id,
      name: b.name,
      alias: `${b.label}${b.side ? ` (${b.side})` : ''}`,
      note: primary?.note || `Kelompok ${b.g} · ${b.en}${b.hint ? ` · ${b.hint}` : ''}.`,
      boneLabel: b.g,
      groupName: b.g,
      ta: b.id,
      nodeName,
      nodeNames: b.nodes,
      normPos: primary?.normPos || [0.5, 0.5, 0.7],
      yaw: primary?.yaw ?? 0,
      pitch: primary?.pitch ?? 8,
      synonyms: [b.label, b.en],
    };
  });
}

function getComplexNodesForModule(moduleKey: ModuleKey): string[] {
  if (moduleKey === 'all' || moduleKey === 'shoulder') return [];
  const complex = getComplexById(moduleKey);
  return complex.bones.flatMap((b) => b.nodes);
}

interface GeneratedTask {
  item: PracticeItem;
  taskType: 'choice' | 'find' | 'write';
  station: number;
  options: PracticeItem[]; // 4 distinct PracticeItems (1 correct + 3 distractors)
}

export const PracticumView: React.FC<PracticumViewProps> = ({ regions }) => {
  const { user, isOnline, isOfflineGuest } = useAuth();
  const [quizzes, setQuizzes] = useState<PracticumQuizListItem[]>([]);
  const [loadingQuizzes, setLoadingQuizzes] = useState(true);

  const [panelOpen, setPanelOpen] = useState(true);
  const [mobileSheetExpanded, setMobileSheetExpanded] = useState(true);

  const [hubTrack, setHubTrack] = useState<HubTrack>('offline_practice');
  const [offlineSubTab, setOfflineSubTab] = useState<OfflineSubTab>('modes');
  const [selectedModule, setSelectedModule] = useState<ModuleKey>('shoulder');
  const [activity, setActivity] = useState<ActiveActivity>({ type: 'hub' });

  // Epitome session state
  const [tasks, setTasks] = useState<GeneratedTask[]>([]);
  const [taskIdx, setTaskIdx] = useState(0);
  const [pickedOptionId, setPickedOptionId] = useState<string | null>(null);
  const [writtenAnswer, setWrittenAnswer] = useState('');
  const [showAliasHint, setShowAliasHint] = useState(false);
  const [reviewFocusIdx, setReviewFocusIdx] = useState<number | null>(null);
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
  const [dbReviewMeshKey, setDbReviewMeshKey] = useState<string | null>(null);

  const allStructures = useMemo(() => regions.flatMap((r) => r.structures), [regions]);
  const structureByMeshKey = useMemo(
    () => new Map(allStructures.map((s) => [s.meshKey, s])),
    [allStructures]
  );

  // Memoize active module pool so we never recompute on every render
  const activePool = useMemo(() => {
    const key = activity.type === 'epitome' ? activity.moduleKey : selectedModule;
    return getPoolForModule(key);
  }, [activity, selectedModule]);

  const loadQuizzes = () => {
    if (isOfflineGuest || !isOnline) {
      setQuizzes([]);
      setLoadingQuizzes(false);
      return;
    }
    setLoadingQuizzes(true);
    apiRequest<{ quizzes: PracticumQuizListItem[] }>('/practicum/quizzes')
      .then((res) => setQuizzes(res.quizzes || []))
      .catch(() => setQuizzes([]))
      .finally(() => setLoadingQuizzes(false));
  };

  useEffect(() => {
    loadQuizzes();
  }, [isOnline, isOfflineGuest, user?.classroomId]);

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
    setWrittenAnswer('');
    setShowAliasHint(false);
    setReviewFocusIdx(null);
    setAnsweredMap({});
    setStreak(0);
    setBestStreak(0);
    setExploreIndex(0);
    setMobileSheetExpanded(true);

    const sampleSize =
      mode === 'explore'
        ? Math.min(3, pool.length)
        : mode === 'ospe'
          ? Math.min(9, pool.length)
          : Math.min(10, pool.length);

    const chosen = shuffle(pool).slice(0, sampleSize);

    const built: GeneratedTask[] = chosen.map((item, idx) => {
      // Pick 3 distractors that are spatially distinct when possible
      const distractors = shuffle(
        pool.filter((p) => p.id !== item.id && p.name !== item.name)
      ).slice(0, 3);
      const options = shuffle([item, ...distractors]);

      let taskType: 'choice' | 'find' | 'write' = 'choice';
      if (mode === 'find') taskType = 'find';
      else if (mode === 'ospe') taskType = (['choice', 'find', 'write'] as const)[idx % 3];

      return { item, taskType, station: Math.floor(idx / 3) + 1, options };
    });

    setTasks(built);
    setTimeLeft(mode === 'challenge' ? 15 : mode === 'ospe' ? 30 : null);
  };

  const submitCurrentTask = (overrideOptionId?: string) => {
    if (activity.type !== 'epitome') return;
    const cur = tasks[taskIdx];
    if (!cur || answeredMap[taskIdx]) return;

    let isCorrect = false;
    let given = '';
    const expected = cur.item.name;

    if (cur.taskType === 'choice' || cur.taskType === 'find') {
      const chosenId = overrideOptionId ?? pickedOptionId;
      const picked = cur.options.find((o) => o.id === chosenId);
      given = picked ? picked.name : '';
      isCorrect = picked?.id === cur.item.id;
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
      setReviewFocusIdx(0);
      setTimeLeft(null);
      return;
    }
    setTaskIdx((i) => i + 1);
    setPickedOptionId(null);
    setWrittenAnswer('');
    setShowAliasHint(false);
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
    setDbReviewMeshKey(null);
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

  const currentTask = tasks[taskIdx];
  const currentAnswer = answeredMap[taskIdx];

  // Unified 3D viewport state across ALL 5 Practicum Modes, Clinical Cases, and Official Exams!
  const viewportState = useMemo<{
    mode: 'shoulder' | 'skeleton';
    complexNodes: string[];
    activeBoneNodes: string[];
    partPins: PartMarker3D[];
    activePartMarker: PartMarker3D | null;
    alwaysShowPartPins: boolean;
    highlightMeshOverride: string | null;
    renderMode: 'normal' | 'isolate';
    hint: string;
  }>(() => {
    // 1. EPITOME 5-MODE SESSION
    if (activity.type === 'epitome') {
      const isShoulder = activity.moduleKey === 'shoulder';
      const complexNodes = getComplexNodesForModule(activity.moduleKey);

      // 1A. EXPLORE PHASE: Show real 3D golden spotlight + callout + clickable sibling pins!
      if (activity.mode === 'explore' && exploreIndex < activePool.length && !sessionDone) {
        const cur = activePool[exploreIndex];
        const siblingPins: PartMarker3D[] = activePool
          .filter((p) => p.nodeName === cur.nodeName)
          .slice(0, 12)
          .map((p) => ({
            id: p.id,
            name: p.name,
            alias: p.alias,
            nodeName: p.nodeName,
            normPos: p.normPos,
            yaw: p.yaw,
            pitch: p.pitch,
          }));
        return {
          mode: isShoulder ? 'shoulder' : 'skeleton',
          complexNodes,
          activeBoneNodes: cur.nodeNames,
          partPins: siblingPins,
          activePartMarker: {
            id: cur.id,
            name: cur.name,
            alias: cur.alias,
            nodeName: cur.nodeName,
            normPos: cur.normPos,
            yaw: cur.yaw,
            pitch: cur.pitch,
          },
          alwaysShowPartPins: true,
          highlightMeshOverride: null,
          renderMode: 'normal',
          hint: `${cur.name} · ${cur.alias}`,
        };
      }

      // 1B. SESSION REVIEW: Click any reviewed item to spotlight it in 3D!
      if (sessionDone) {
        const revTask = reviewFocusIdx !== null ? tasks[reviewFocusIdx] : tasks[0];
        if (revTask) {
          const it = revTask.item;
          return {
            mode: isShoulder ? 'shoulder' : 'skeleton',
            complexNodes,
            activeBoneNodes: it.nodeNames,
            partPins: [],
            activePartMarker: {
              id: it.id,
              name: it.name,
              alias: it.alias,
              nodeName: it.nodeName,
              normPos: it.normPos,
              yaw: it.yaw,
              pitch: it.pitch,
            },
            alwaysShowPartPins: false,
            highlightMeshOverride: null,
            renderMode: 'normal',
            hint: `Ulasan · ${it.name}`,
          };
        }
      }

      // 1C. ACTIVE QUIZ TASK (Identify / Find / Challenge / OSPE / Explore closing questions)
      if (currentTask) {
        const it = currentTask.item;
        const locked = Boolean(currentAnswer);
        const revealAnswer = locked && activity.mode !== 'ospe';

        if (currentTask.taskType === 'find') {
          if (revealAnswer) {
            return {
              mode: isShoulder ? 'shoulder' : 'skeleton',
              complexNodes,
              activeBoneNodes: it.nodeNames,
              partPins: [],
              activePartMarker: {
                id: it.id,
                name: it.name,
                alias: it.alias,
                nodeName: it.nodeName,
                normPos: it.normPos,
                yaw: it.yaw,
                pitch: it.pitch,
              },
              alwaysShowPartPins: false,
              highlightMeshOverride: null,
              renderMode: 'normal',
              hint: `Lokasi benar · ${it.name}`,
            };
          }

          // BEFORE answering Find: show 4 clickable A/B/C/D pins on the 3D model (NO spoiler!)
          const candidatePins: PartMarker3D[] = currentTask.options.map((opt, idx) => ({
            id: opt.id,
            name: `Lokasi ${PIN_LETTERS[idx]}`,
            alias: 'Ketuk pin untuk memilih',
            nodeName: opt.nodeName,
            normPos: opt.normPos,
            yaw: opt.yaw,
            pitch: opt.pitch,
            blind: true,
            pinLabel: PIN_LETTERS[idx],
          }));

          return {
            mode: isShoulder ? 'shoulder' : 'skeleton',
            complexNodes,
            activeBoneNodes: [], // Never highlight answer bone before answering Find!
            partPins: candidatePins,
            activePartMarker: null,
            alwaysShowPartPins: true,
            highlightMeshOverride: null,
            renderMode: 'normal',
            hint: `Ketuk pin A–D di 3D untuk menemukan ${it.name}`,
          };
        }

        // CHOICE or WRITE task: point 3D golden spotlight right at the landmark!
        // Before answer (or during OSPE): blind '?' badge so answer is NEVER leaked!
        return {
          mode: isShoulder ? 'shoulder' : 'skeleton',
          complexNodes,
          activeBoneNodes: it.nodeNames,
          partPins: [],
          activePartMarker: revealAnswer
            ? {
                id: it.id,
                name: it.name,
                alias: it.alias,
                nodeName: it.nodeName,
                normPos: it.normPos,
                yaw: it.yaw,
                pitch: it.pitch,
              }
            : {
                id: it.id,
                name:
                  activity.mode === 'ospe'
                    ? `Stasiun ${currentTask.station} · ?`
                    : 'Identifikasi titik ini',
                alias:
                  locked && activity.mode === 'ospe'
                    ? 'Jawaban dikunci'
                    : `${it.boneLabel}`,
                nodeName: it.nodeName,
                normPos: it.normPos,
                yaw: it.yaw,
                pitch: it.pitch,
                blind: true,
                pinLabel: '?',
              },
          alwaysShowPartPins: false,
          highlightMeshOverride: null,
          renderMode: 'normal',
          hint: `Soal ${taskIdx + 1}/${tasks.length}`,
        };
      }
    }

    // 2. CLINICAL CASES (8 KASUS)
    if (activity.type === 'clinical' && currentCase) {
      const targetLm = EPITOME_SHOULDER_69[currentCase.i];
      const targetNode = targetLm ? EPITOME_SHOULDER_COPY.bones[targetLm.bone].nodeName : '';
      if (casePickedGlobalIdx !== null && targetLm) {
        return {
          mode: 'shoulder',
          complexNodes: [],
          activeBoneNodes: [targetNode],
          partPins: [],
          activePartMarker: {
            id: targetLm.uid,
            name: targetLm.name,
            alias: targetLm.alias,
            nodeName: targetNode,
            normPos: targetLm.normPos,
            yaw: targetLm.yaw,
            pitch: targetLm.pitch,
          },
          alwaysShowPartPins: false,
          highlightMeshOverride: null,
          renderMode: 'normal',
          hint: `Kunci · ${targetLm.name}`,
        };
      }

      // Before answering clinical case: show 4 clickable A–D candidate pins on the 3D shoulder!
      const clinicalPins: PartMarker3D[] = currentCaseOptions.map((lm, idx) => ({
        id: String(lm.globalIndex),
        name: `Opsi ${PIN_LETTERS[idx]}`,
        alias: 'Ketuk untuk memilih',
        nodeName: EPITOME_SHOULDER_COPY.bones[lm.bone].nodeName,
        normPos: lm.normPos,
        yaw: lm.yaw,
        pitch: lm.pitch,
        blind: true,
        pinLabel: PIN_LETTERS[idx],
      }));

      return {
        mode: 'shoulder',
        complexNodes: [],
        activeBoneNodes: [],
        partPins: clinicalPins,
        activePartMarker: null,
        alwaysShowPartPins: true,
        highlightMeshOverride: null,
        renderMode: 'normal',
        hint: `Kasus ${caseIdx + 1}/${EPITOME_CLINICAL_CASES.length} · Inspeksi pin A–D di 3D`,
      };
    }

    // 3. OFFICIAL DB EXAM (POSTGRESQL)
    if (activity.type === 'db_quiz') {
      if (dbResult) {
        return {
          mode: 'skeleton',
          complexNodes: [],
          activeBoneNodes: [],
          partPins: [],
          activePartMarker: null,
          alwaysShowPartPins: false,
          highlightMeshOverride: dbReviewMeshKey,
          renderMode: dbReviewMeshKey ? 'isolate' : 'normal',
          hint: 'Hasil ujian kelas',
        };
      }
      const q = activity.quiz.questions[dbQIdx];
      const selectedMeshForIdentify =
        q?.questionType === 'IDENTIFY_3D' ? dbAnswers[q.id] || null : null;
      const effectiveHighlight = q?.highlightMeshKey || selectedMeshForIdentify || null;
      return {
        mode: 'skeleton',
        complexNodes: [],
        activeBoneNodes: [],
        partPins: [],
        activePartMarker: null,
        alwaysShowPartPins: false,
        highlightMeshOverride: effectiveHighlight,
        renderMode: effectiveHighlight ? 'isolate' : 'normal',
        hint: `Soal ${dbQIdx + 1}/${activity.quiz.questions.length}`,
      };
    }

    // 4. HUB PREVIEW: Show the currently selected module's 3D complex!
    const isHubExam = hubTrack === 'online_class';
    const isHubClinical = hubTrack === 'offline_practice' && offlineSubTab === 'clinical';
    const hubMode = isHubClinical
      ? 'shoulder'
      : isHubExam || selectedModule === 'all'
        ? 'skeleton'
        : selectedModule === 'shoulder'
          ? 'shoulder'
          : 'skeleton';
    const hubComplexNodes =
      !isHubExam && !isHubClinical ? getComplexNodesForModule(selectedModule) : [];

    return {
      mode: hubMode,
      complexNodes: hubComplexNodes,
      activeBoneNodes: [],
      partPins: [],
      activePartMarker: null,
      alwaysShowPartPins: false,
      highlightMeshOverride: null,
      renderMode: 'normal',
      hint: isHubExam ? 'Kuis Kelas (Online)' : 'Kuis Latihan (Bisa Offline)',
    };
  }, [
    activity,
    activePool,
    exploreIndex,
    sessionDone,
    reviewFocusIdx,
    tasks,
    taskIdx,
    currentTask,
    currentAnswer,
    currentCase,
    currentCaseOptions,
    casePickedGlobalIdx,
    caseIdx,
    dbResult,
    dbReviewMeshKey,
    dbQIdx,
    dbAnswers,
    hubTrack,
    offlineSubTab,
    selectedModule,
  ]);

  const handleSelect3DPartMarker = (part: PartMarker3D) => {
    if (activity.type === 'epitome') {
      // In Explore: clicking any 3D pin jumps straight to that structure!
      if (activity.mode === 'explore' && exploreIndex < activePool.length && !sessionDone) {
        const idx = activePool.findIndex((p) => p.id === part.id);
        if (idx >= 0) setExploreIndex(idx);
        return;
      }
      // In Find: clicking pin A–D directly submits that location!
      if (currentTask && currentTask.taskType === 'find' && !currentAnswer) {
        setPickedOptionId(part.id);
        submitCurrentTask(part.id);
      }
      return;
    }

    // In Clinical Case: clicking pin A–D directly picks that structure!
    if (activity.type === 'clinical' && casePickedGlobalIdx === null && currentCase) {
      const gIdx = Number(part.id);
      if (!Number.isNaN(gIdx)) {
        setCasePickedGlobalIdx(gIdx);
        setCaseAnsweredCount((c) => c + 1);
        if (gIdx === currentCase.i) setCaseScore((s) => s + 1);
      }
    }
  };

  const correctCount = Object.values(answeredMap).filter((a) => a.correct).length;

  return (
    <div className="relative h-[calc(100dvh-3.5rem)] w-full overflow-hidden bg-botanical-950 sm:h-[calc(100vh-4rem)]">
      <AnatomyViewport
        mode={viewportState.mode}
        complexNodes={viewportState.complexNodes}
        regions={regions}
        activeBoneNodes={viewportState.activeBoneNodes}
        partPins={viewportState.partPins}
        activePartMarker={viewportState.activePartMarker}
        alwaysShowPartPins={viewportState.alwaysShowPartPins}
        onSelectPartMarker={handleSelect3DPartMarker}
        highlightMeshOverride={viewportState.highlightMeshOverride}
        renderMode={viewportState.renderMode}
        showLabelsDefault={true}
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
        interactiveHint={viewportState.hint}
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
          className="flex shrink-0 items-center justify-between border-b border-ivory-300 bg-white/90 px-4 py-2.5 lg:hidden"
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
          <span className="flex items-center gap-1 text-[11px] font-medium text-[#0F635D]">
            {mobileSheetExpanded ? 'Tutup' : 'Buka'}
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform ${mobileSheetExpanded ? '' : 'rotate-180'}`}
            />
          </span>
        </button>

        <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-5">
          {/* ================= CLEAN 2-TRACK HUB: OFFLINE PRACTICE vs ONLINE CLASS QUIZ ================= */}
          {activity.type === 'hub' && (
            <div className="space-y-4">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-gold-600">
                  PRAKTIKUM & KUIS 3D
                </p>
                <h1 className="font-serif text-2xl font-bold text-botanical-950">
                  Pilih jenis kuis
                </h1>
              </div>

              {/* 2-Track Main Separation: Kuis Latihan (Offline) | Kuis Kelas (Online) */}
              <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-ivory-200 p-1">
                <button
                  type="button"
                  onClick={() => setHubTrack('offline_practice')}
                  className={`flex flex-col items-center rounded-lg px-2 py-2 text-center transition ${
                    hubTrack === 'offline_practice'
                      ? 'bg-white text-botanical-950 shadow-sm'
                      : 'text-[#4E6268] hover:text-botanical-950'
                  }`}
                >
                  <span className="text-xs font-bold">Kuis Latihan</span>
                  <span className="mt-0.5 text-[10px] font-medium text-[#0F635D]">
                    Bisa Offline · Mandiri
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setHubTrack('online_class')}
                  className={`flex flex-col items-center rounded-lg px-2 py-2 text-center transition ${
                    hubTrack === 'online_class'
                      ? 'bg-white text-botanical-950 shadow-sm'
                      : 'text-[#4E6268] hover:text-botanical-950'
                  }`}
                >
                  <span className="text-xs font-bold">Kuis Kelas</span>
                  <span className="mt-0.5 text-[10px] font-medium text-gold-600">
                    Online · Nilai Kelas
                  </span>
                </button>
              </div>

              {/* TRACK 1: KUIS LATIHAN (OFFLINE & MANDIRI) */}
              {hubTrack === 'offline_practice' && (
                <div className="space-y-3.5">
                  <div className="flex items-center justify-between rounded-xl border border-ivory-300 bg-white px-3 py-2 text-[11px] text-[#4E6268]">
                    <span>Tersedia penuh saat offline · Nilai latihan lokal</span>
                    <span className="shrink-0 rounded-full bg-[#EBF5F3] px-2 py-0.5 text-[10px] font-bold text-[#0F635D]">
                      Offline OK
                    </span>
                  </div>

                  {/* Inner Switch: 5 Mode 3D | 8 Kasus Klinis */}
                  <div className="grid grid-cols-2 gap-1 rounded-xl border border-ivory-300 bg-white p-1">
                    <button
                      type="button"
                      onClick={() => setOfflineSubTab('modes')}
                      className={`rounded-lg py-1.5 text-xs font-semibold transition ${
                        offlineSubTab === 'modes'
                          ? 'bg-botanical-950 text-white'
                          : 'text-[#4E6268] hover:text-botanical-950'
                      }`}
                    >
                      Latihan 3D (5 Mode)
                    </button>
                    <button
                      type="button"
                      onClick={() => setOfflineSubTab('clinical')}
                      className={`rounded-lg py-1.5 text-xs font-semibold transition ${
                        offlineSubTab === 'clinical'
                          ? 'bg-botanical-950 text-white'
                          : 'text-[#4E6268] hover:text-botanical-950'
                      }`}
                    >
                      Kasus Klinis (8)
                    </button>
                  </div>

                  {offlineSubTab === 'modes' ? (
                    <div className="space-y-3">
                      <div>
                        <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-[#86969B]">
                          Cakupan materi (6 Kompleks + Rangka)
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {MODULE_OPTIONS.map((m) => (
                            <button
                              key={m.key}
                              type="button"
                              onClick={() => setSelectedModule(m.key)}
                              className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                                selectedModule === m.key
                                  ? 'bg-botanical-950 text-white'
                                  : 'border border-ivory-300 bg-white text-[#4E6268] hover:border-botanical-700 hover:text-botanical-950'
                              }`}
                            >
                              {m.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="divide-y divide-ivory-200 overflow-hidden rounded-2xl border border-ivory-300 bg-white">
                        {EPITOME_PRACTICE_MODES.map((m) => (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => startEpitomeMode(selectedModule, m.id)}
                            className="flex w-full items-center justify-between px-4 py-3 text-left transition hover:bg-ivory-50"
                          >
                            <div className="min-w-0 pr-3">
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-bold text-botanical-950">
                                  {m.title}
                                </span>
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
                              <p className="mt-0.5 text-xs text-[#4E6268]">{m.summary}</p>
                            </div>
                            <ArrowRight className="h-4 w-4 shrink-0 text-[#0F635D]" />
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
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
                        className="flex w-full items-center justify-between rounded-2xl bg-botanical-950 px-4 py-3 text-left text-white transition hover:bg-botanical-800"
                      >
                        <div>
                          <div className="text-sm font-bold">Mulai dari Kasus 1</div>
                          <div className="text-[11px] text-white/70">
                            8 skenario klinis + pin kandidat A–D di 3D & rujukan
                          </div>
                        </div>
                        <ArrowRight className="h-4 w-4 text-cyanGlow-400" />
                      </button>

                      <div className="divide-y divide-ivory-200 overflow-hidden rounded-2xl border border-ivory-300 bg-white">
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
                            className="flex w-full items-center justify-between px-3.5 py-2.5 text-left transition hover:bg-ivory-50"
                          >
                            <div className="min-w-0 pr-2">
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-bold text-botanical-950">
                                  Kasus {idx + 1} · {c.id}
                                </span>
                                <span className="rounded bg-ivory-200 px-1.5 py-0.5 text-[10px] font-medium text-[#4E6268]">
                                  {c.level}
                                </span>
                              </div>
                              <p className="mt-0.5 truncate text-[11px] text-[#4E6268]">{c.lead}</p>
                            </div>
                            <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#86969B]" />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* TRACK 2: KUIS KELAS RESMI (WAJIB ONLINE & TERCATAT KE DOSEN) */}
              {hubTrack === 'online_class' && (
                <div className="space-y-3">
                  {isOfflineGuest || !isOnline ? (
                    <div className="rounded-2xl border border-ivory-300 border-l-[3px] border-l-gold-500 bg-white p-4 text-xs text-botanical-950">
                      <p className="font-bold">
                        {isOfflineGuest
                          ? 'Kuis Kelas Hanya untuk Akun Online'
                          : 'Koneksi Sedang Offline'}
                      </p>
                      <p className="mt-1.5 leading-relaxed text-[#4E6268]">
                        {isOfflineGuest
                          ? 'Anda sedang masuk sebagai Guest (Offline). Kuis Kelas hanya dapat dikerjakan saat online menggunakan akun Mahasiswa agar nilai tercatat ke Dokter/Dosen.'
                          : 'Kuis Kelas membutuhkan koneksi online ke server agar soal kelas dan nilai resmi tersimpan ke Dokter/Dosen.'}
                      </p>
                      <button
                        type="button"
                        onClick={() => setHubTrack('offline_practice')}
                        className="mt-3 rounded-xl bg-botanical-950 px-3.5 py-2 text-[11px] font-semibold text-white hover:bg-botanical-800"
                      >
                        Buka Kuis Latihan (Offline) →
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center justify-between rounded-xl border border-ivory-300 bg-white px-3 py-2 text-[11px]">
                        <span className="text-[#4E6268]">
                          {user?.role === 'STUDENT' && user?.classroom
                            ? `Kelas aktif: ${user.classroom.code} · ${user.classroom.name}`
                            : 'Kuis resmi online · Nilai masuk ke Progres & Dosen'}
                        </span>
                        <span className="shrink-0 rounded-full bg-[#EBF5F3] px-2 py-0.5 text-[10px] font-bold text-[#0F635D]">
                          Online
                        </span>
                      </div>

                      {loadingQuizzes ? (
                        <div className="flex items-center gap-2 py-6 text-xs text-[#4E6268]">
                          <Loader2 className="h-4 w-4 animate-spin" /> Memuat kuis kelas...
                        </div>
                      ) : quizzes.length === 0 ? (
                        <div className="rounded-2xl border border-ivory-300 bg-white p-5 text-center text-xs text-[#4E6268]">
                          Belum ada kuis online yang dipublikasikan untuk kelas Anda.
                        </div>
                      ) : (
                        <div className="divide-y divide-ivory-200 overflow-hidden rounded-2xl border border-ivory-300 bg-white">
                          {quizzes.map((q) => (
                            <button
                              key={q.id}
                              type="button"
                              onClick={() => startDbQuiz(q.id)}
                              className="flex w-full items-center justify-between px-4 py-3 text-left transition hover:bg-ivory-50"
                            >
                              <div className="min-w-0 pr-2">
                                <div className="flex items-center gap-1.5">
                                  <span className="rounded bg-ivory-200 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-botanical-900">
                                    {q.classroom ? q.classroom.code : 'Semua Kelas'}
                                  </span>
                                  <span className="truncate text-xs font-bold text-botanical-950">
                                    {q.title}
                                  </span>
                                </div>
                                <div className="mt-1 text-[11px] text-[#4E6268]">
                                  {q.questionCount} soal · {q.durationMinutes} mnt
                                  {q.bestAttempt
                                    ? ` · Terbaik ${Math.round(q.bestAttempt.percentage)}%`
                                    : ''}
                                </div>
                              </div>
                              <ArrowRight className="h-4 w-4 shrink-0 text-[#0F635D]" />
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
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#4E6268] hover:text-botanical-950"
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

              {/* EXPLORE PHASE WITH LIVE 3D SPOTLIGHT + QUICK JUMP LIST */}
              {activity.mode === 'explore' && exploreIndex < activePool.length && !sessionDone ? (
                (() => {
                  const cur = activePool[exploreIndex];
                  return (
                    <div className="space-y-3">
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-ivory-200">
                        <div
                          className="h-full rounded-full bg-[#0F635D] transition-all"
                          style={{ width: `${((exploreIndex + 1) / activePool.length) * 100}%` }}
                        />
                      </div>

                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-semibold text-[#4E6268]">
                          Struktur {exploreIndex + 1} / {activePool.length}
                        </span>
                        <button
                          type="button"
                          onClick={() => setExploreIndex(activePool.length)}
                          className="font-semibold text-[#0F635D] hover:underline"
                        >
                          Ke 3 Soal Penutup →
                        </button>
                      </div>

                      <div className="rounded-2xl border border-ivory-300 border-l-[3px] border-l-gold-500 bg-white p-4">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-gold-600">
                          {cur.boneLabel} · {cur.groupName}
                          {cur.ta ? ` · TA2 ${cur.ta}` : ''}
                        </p>
                        <h2 className="mt-0.5 font-serif text-xl font-bold text-botanical-950">
                          {cur.name}
                        </h2>
                        <p className="text-xs font-medium text-[#0F635D]">{cur.alias}</p>
                        <p className="mt-2.5 text-xs leading-relaxed text-[#4E6268]">{cur.note}</p>
                      </div>

                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setExploreIndex((i) => (i > 0 ? i - 1 : activePool.length - 1))
                          }
                          className="rounded-xl border border-ivory-300 bg-white px-4 py-2.5 text-xs font-semibold text-botanical-950 hover:bg-ivory-50"
                        >
                          ←
                        </button>
                        <button
                          type="button"
                          onClick={() => setExploreIndex((i) => i + 1)}
                          className="flex-1 rounded-xl bg-botanical-950 py-2.5 text-xs font-semibold text-white hover:bg-botanical-800"
                        >
                          {exploreIndex + 1 >= activePool.length
                            ? 'Mulai 3 Soal Penutup'
                            : 'Berikutnya →'}
                        </button>
                      </div>

                      {/* Quick Jump Structure List */}
                      <div className="max-h-52 divide-y divide-ivory-200 overflow-y-auto rounded-2xl border border-ivory-300 bg-white">
                        {activePool.map((item, idx) => {
                          const isAct = idx === exploreIndex;
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => setExploreIndex(idx)}
                              className={`flex w-full items-center gap-2.5 px-3 py-2 text-left transition ${
                                isAct ? 'bg-[#EBF5F3]' : 'hover:bg-ivory-50'
                              }`}
                            >
                              <span
                                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                                  isAct
                                    ? 'bg-botanical-950 text-gold-400'
                                    : 'bg-ivory-200 text-[#4E6268]'
                                }`}
                              >
                                {idx + 1}
                              </span>
                              <div className="min-w-0 flex-1">
                                <div className="truncate text-xs font-semibold text-botanical-950">
                                  {item.name}
                                </div>
                                <div className="truncate text-[10px] text-[#4E6268]">
                                  {item.alias}
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()
              ) : sessionDone ? (
                /* SESSION SUMMARY & INTERACTIVE 3D REVIEW */
                <div className="space-y-3.5">
                  <div className="rounded-2xl border border-ivory-300 bg-white p-5 text-center">
                    <Award className="mx-auto h-9 w-9 text-[#0F635D]" />
                    <div className="mt-2 text-3xl font-bold text-botanical-950">
                      {Math.round((correctCount / Math.max(1, tasks.length)) * 100)}%
                    </div>
                    <p className="mt-1 text-xs text-[#4E6268]">
                      Benar {correctCount} dari {tasks.length} soal
                      {activity.mode === 'challenge' ? ` · Rentetan terbaik ${bestStreak}` : ''}
                    </p>
                  </div>

                  <p className="text-[11px] text-[#4E6268]">
                    Ketuk soal di bawah untuk menyorot lokasinya di model 3D:
                  </p>

                  <div className="divide-y divide-ivory-200 overflow-hidden rounded-2xl border border-ivory-300 bg-white">
                    {tasks.map((t, idx) => {
                      const ans = answeredMap[idx];
                      const isReviewing = reviewFocusIdx === idx;
                      return (
                        <button
                          key={t.item.id + idx}
                          type="button"
                          onClick={() => setReviewFocusIdx(idx)}
                          className={`block w-full p-3 text-left text-xs transition ${
                            isReviewing ? 'bg-[#EBF5F3]' : 'hover:bg-ivory-50'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-botanical-950">
                              {idx + 1}. {t.item.name}
                            </span>
                            {ans?.correct ? (
                              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0F635D]" />
                            ) : (
                              <XCircle className="h-4 w-4 shrink-0 text-red-500" />
                            )}
                          </div>
                          {!ans?.correct && (
                            <p className="mt-0.5 text-[11px] text-red-600">
                              Jawaban: {ans?.given || '(Kosong)'} · Kunci: {ans?.expected}
                            </p>
                          )}
                          <p className="mt-1 text-[11px] text-[#4E6268]">{t.item.note}</p>
                        </button>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => startEpitomeMode(activity.moduleKey, activity.mode)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-botanical-950 py-2.5 text-xs font-semibold text-white hover:bg-botanical-800"
                    >
                      <RotateCcw className="h-3.5 w-3.5" /> Ulangi
                    </button>
                    <button
                      type="button"
                      onClick={() => setActivity({ type: 'hub' })}
                      className="rounded-xl border border-ivory-300 bg-white py-2.5 text-xs font-semibold text-botanical-950 hover:bg-ivory-50"
                    >
                      Selesai
                    </button>
                  </div>
                </div>
              ) : currentTask ? (
                /* ACTIVE QUESTION (IDENTIFY / FIND / CHALLENGE / OSPE) */
                <div className="space-y-3">
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-ivory-200">
                    <div
                      className="h-full rounded-full bg-[#0F635D] transition-all"
                      style={{ width: `${((taskIdx + 1) / tasks.length) * 100}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-[#4E6268]">
                    <span className="font-semibold">
                      {activity.mode === 'ospe'
                        ? `Stasiun ${currentTask.station}/3 · Tugas ${taskIdx + 1}/${tasks.length}`
                        : `Soal ${taskIdx + 1} / ${tasks.length}`}
                    </span>
                    <span>
                      {currentTask.taskType === 'choice'
                        ? 'Identifikasi 3D'
                        : currentTask.taskType === 'find'
                          ? 'Cari Pin di 3D'
                          : 'Isian Latin'}
                    </span>
                  </div>

                  <div className="rounded-2xl border border-ivory-300 border-l-[3px] border-l-gold-500 bg-white p-4">
                    {currentTask.taskType === 'find' ? (
                      <>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[#0F635D]">
                          Ketuk pin A–D yang sesuai pada model 3D
                        </p>
                        <h3 className="mt-1 font-serif text-lg font-bold text-botanical-950">
                          {currentTask.item.name}
                        </h3>
                        <p className="text-xs text-[#4E6268]">{currentTask.item.alias}</p>
                      </>
                    ) : (
                      <>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[#0F635D]">
                          Perhatikan titik emas (?) pada 3D · {currentTask.item.boneLabel}
                        </p>
                        <p className="mt-1.5 text-xs leading-relaxed text-botanical-950">
                          {currentTask.item.note}
                        </p>
                        {activity.mode !== 'ospe' && activity.mode !== 'challenge' && (
                          <div className="mt-2">
                            {showAliasHint ? (
                              <p className="text-[11px] text-[#4E6268]">
                                Petunjuk:{' '}
                                <span className="font-semibold text-[#0F635D]">
                                  {currentTask.item.alias}
                                </span>
                              </p>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setShowAliasHint(true)}
                                className="text-[11px] font-semibold text-[#0F635D] hover:underline"
                              >
                                Tampilkan petunjuk alias
                              </button>
                            )}
                          </div>
                        )}
                      </>
                    )}
                  </div>

                  {currentTask.taskType === 'choice' && (
                    <div className="space-y-1.5">
                      {currentTask.options.map((opt, idx) => {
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
                            className={`flex w-full items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-left text-xs font-semibold transition ${
                              showFeedback && isRight
                                ? 'border-[#0F635D] bg-[#EBF5F3] text-botanical-950'
                                : showFeedback && isPicked && !isRight
                                  ? 'border-red-400 bg-red-50 text-red-900'
                                  : isPicked
                                    ? 'border-botanical-950 bg-botanical-950 text-white'
                                    : 'border-ivory-300 bg-white text-botanical-950 hover:border-botanical-700'
                            }`}
                          >
                            <span
                              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                                isPicked && !showFeedback
                                  ? 'bg-white/20 text-white'
                                  : 'bg-ivory-200 text-[#4E6268]'
                              }`}
                            >
                              {PIN_LETTERS[idx]}
                            </span>
                            <span>{opt.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {currentTask.taskType === 'find' && (
                    <div className="space-y-1.5">
                      {currentTask.options.map((opt, idx) => {
                        const locked = Boolean(currentAnswer);
                        const isRight = opt.id === currentTask.item.id;
                        const isPicked = pickedOptionId === opt.id;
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
                            className={`flex w-full items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-left text-xs font-semibold transition ${
                              showFeedback && isRight
                                ? 'border-[#0F635D] bg-[#EBF5F3] text-botanical-950'
                                : showFeedback && isPicked && !isRight
                                  ? 'border-red-400 bg-red-50 text-red-900'
                                  : isPicked
                                    ? 'border-botanical-950 bg-botanical-950 text-white'
                                    : 'border-ivory-300 bg-white text-botanical-950 hover:border-botanical-700'
                            }`}
                          >
                            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-botanical-950 text-[10px] font-bold text-gold-400">
                              {PIN_LETTERS[idx]}
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="truncate">
                                Pin {PIN_LETTERS[idx]} · {opt.boneLabel}
                              </div>
                              <div className="truncate text-[10px] font-normal text-[#4E6268]">
                                {showFeedback ? opt.name : opt.groupName}
                              </div>
                            </div>
                            <Target className="h-3.5 w-3.5 shrink-0 text-[#0F635D]" />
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
                        className="w-full rounded-xl border border-ivory-300 bg-white px-3.5 py-2.5 text-xs text-botanical-950 outline-none focus:border-botanical-700"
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
                              ? 'border-[#0F635D]/35 bg-[#EBF5F3] text-botanical-950'
                              : 'border-red-200 bg-red-50 text-red-900'
                          }`}
                        >
                          <div className="font-bold">
                            {currentAnswer.correct
                              ? 'Tepat!'
                              : `Kunci: ${currentAnswer.expected}`}
                          </div>
                          <p className="mt-1 text-[11px] text-[#4E6268]">{currentTask.item.note}</p>
                        </div>
                      ) : (
                        <p className="text-center text-[11px] text-[#4E6268]">
                          Jawaban dikunci · Pembahasan tampil di akhir stasiun ke-3.
                        </p>
                      )}

                      <button
                        type="button"
                        onClick={goNextTask}
                        className="w-full rounded-xl bg-botanical-950 py-2.5 text-xs font-semibold text-white hover:bg-botanical-800"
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
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#4E6268] hover:text-botanical-950"
                >
                  <ArrowLeft className="h-3.5 w-3.5" /> Kasus Klinis
                </button>
                <span className="text-[11px] font-semibold text-[#0F635D]">
                  {caseIdx + 1}/{EPITOME_CLINICAL_CASES.length} · Skor {caseScore}/{caseAnsweredCount}
                </span>
              </div>

              <div className="rounded-2xl border border-ivory-300 border-l-[3px] border-l-gold-500 bg-white p-4">
                <div className="mb-1 flex items-center justify-between text-[10px]">
                  <span className="font-bold uppercase tracking-wider text-gold-600">
                    {currentCase.id}
                  </span>
                  <span className="font-medium text-[#86969B]">{currentCase.level}</span>
                </div>
                <p className="text-xs leading-relaxed text-[#4E6268]">{currentCase.stem}</p>
                <p className="mt-2.5 text-xs font-bold text-botanical-950">{currentCase.lead}</p>
              </div>

              <div className="space-y-1.5">
                {currentCaseOptions.map((lm, idx) => {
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
                      className={`flex w-full items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-left transition ${
                        locked && isRight
                          ? 'border-[#0F635D] bg-[#EBF5F3] text-botanical-950'
                          : locked && isPicked && !isRight
                            ? 'border-red-400 bg-red-50 text-red-900'
                            : 'border-ivory-300 bg-white text-botanical-950 hover:border-botanical-700'
                      }`}
                    >
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-botanical-950 text-[10px] font-bold text-gold-400">
                        {PIN_LETTERS[idx]}
                      </span>
                      <div>
                        <div className="text-xs font-bold">{lm.name}</div>
                        <div className="text-[10px] text-[#4E6268]">{lm.alias}</div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {casePickedGlobalIdx !== null && (
                <div className="space-y-2.5">
                  <div className="rounded-2xl border border-[#0F635D]/30 bg-[#EBF5F3] p-3.5 text-xs">
                    <div className="font-bold text-botanical-950">
                      Kunci: {EPITOME_SHOULDER_69[currentCase.i]?.name}
                    </div>
                    <p className="mt-1 leading-relaxed text-[#4E6268]">{currentCase.reason}</p>
                  </div>

                  <details className="rounded-2xl border border-ivory-300 bg-white p-3 text-xs">
                    <summary className="cursor-pointer font-semibold text-botanical-950">
                      Pembahasan pengecoh & rujukan ({currentCase.refs.length})
                    </summary>
                    <div className="mt-2 space-y-1.5">
                      {Object.entries(currentCase.other).map(([gIdx, reason]) => (
                        <p key={gIdx} className="text-[11px] leading-relaxed text-[#4E6268]">
                          <span className="font-semibold italic text-botanical-950">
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
                              className="inline-flex items-center gap-1 rounded-lg border border-ivory-300 px-2 py-1 text-[10px] font-semibold text-[#0F635D] hover:bg-[#EBF5F3]"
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
                    className="w-full rounded-xl bg-botanical-950 py-2.5 text-xs font-semibold text-white hover:bg-botanical-800"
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
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#4E6268] hover:text-botanical-950"
                >
                  <ArrowLeft className="h-3.5 w-3.5" /> Keluar
                </button>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-botanical-950">
                  <Clock className="h-3.5 w-3.5" /> {Math.floor(dbElapsed / 60)}:
                  {String(dbElapsed % 60).padStart(2, '0')}
                </span>
              </div>

              {dbResult ? (
                <div className="space-y-3">
                  <div className="rounded-2xl border border-ivory-300 bg-white p-5 text-center">
                    <Award className="mx-auto h-9 w-9 text-[#0F635D]" />
                    <div className="mt-2 text-3xl font-bold text-botanical-950">
                      {Math.round(dbResult.attempt.percentage)}%
                    </div>
                    <p className="mt-1 text-xs text-[#4E6268]">
                      Benar {dbResult.attempt.score}/{dbResult.attempt.totalQuestions} · Tersimpan
                      ke Progres & Dokter/Dosen.
                    </p>
                  </div>
                  <div className="divide-y divide-ivory-200 overflow-hidden rounded-2xl border border-ivory-300 bg-white">
                    {dbResult.results.map((rev, idx) => {
                      const matchedStruct = allStructures.find(
                        (s) =>
                          s.meshKey === rev.correctAnswer ||
                          s.nameLatin === rev.targetStructureName
                      );
                      return (
                        <button
                          key={rev.questionId}
                          type="button"
                          onClick={() => {
                            if (matchedStruct) setDbReviewMeshKey(matchedStruct.meshKey);
                          }}
                          className="block w-full p-3 text-left text-xs transition hover:bg-ivory-50"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-botanical-950">
                              {idx + 1}. {rev.promptText}
                            </span>
                            {rev.isCorrect ? (
                              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0F635D]" />
                            ) : (
                              <XCircle className="h-4 w-4 shrink-0 text-red-500" />
                            )}
                          </div>
                          <p className="mt-1 text-[11px] text-[#4E6268]">
                            Kunci: <b>{rev.targetStructureName || rev.correctAnswer}</b> ·{' '}
                            {rev.explanation}
                          </p>
                        </button>
                      );
                    })}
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
                  const pickedStruct = dbAnswers[q.id]
                    ? structureByMeshKey.get(dbAnswers[q.id])
                    : null;
                  return (
                    <div className="space-y-3">
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-ivory-200">
                        <div
                          className="h-full rounded-full bg-[#0F635D] transition-all"
                          style={{
                            width: `${((dbQIdx + 1) / activity.quiz.questions.length) * 100}%`,
                          }}
                        />
                      </div>

                      <div className="flex items-center justify-between text-[11px] font-semibold text-[#4E6268]">
                        <span>
                          Soal {dbQIdx + 1} / {activity.quiz.questions.length}
                        </span>
                        <span>
                          Terjawab {answeredTotal}/{activity.quiz.questions.length}
                        </span>
                      </div>

                      <div className="rounded-2xl border border-ivory-300 bg-white p-4">
                        <p className="text-xs font-semibold leading-relaxed text-botanical-950">
                          {q.promptText}
                        </p>
                      </div>

                      {q.questionType === 'IDENTIFY_3D' ? (
                        <div className="rounded-xl border border-[#0F635D]/30 bg-[#EBF5F3] p-3.5 text-xs">
                          <p className="font-medium text-botanical-950">
                            Ketuk langsung tulang pada model 3D.
                          </p>
                          {dbAnswers[q.id] && (
                            <p className="mt-1 font-bold text-[#0F635D]">
                              ✓ Terpilih:{' '}
                              {pickedStruct
                                ? `${pickedStruct.nameLatin} (${pickedStruct.nameId})`
                                : dbAnswers[q.id]}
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
                                  : 'border-ivory-300 bg-white text-botanical-950 hover:border-botanical-700'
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
                          className="rounded-xl border border-ivory-300 bg-white px-4 py-2.5 text-xs font-semibold disabled:opacity-40"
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
                            className="flex-1 rounded-xl bg-[#0F635D] py-2.5 text-xs font-semibold text-white disabled:opacity-40"
                          >
                            {dbSubmitting
                              ? 'Menilai...'
                              : `Kumpulkan (${answeredTotal}/${activity.quiz.questions.length})`}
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
