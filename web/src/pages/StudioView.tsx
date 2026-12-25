import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  Eye,
  EyeOff,
  Focus,
  Layers,
  Loader2,
  NotebookPen,
  Sparkles,
  Sun,
} from 'lucide-react';
import { AnatomicalStructure, Region, RenderMode } from '../types/anatomy';
import { AnatomyViewport } from '../components/three/AnatomyViewport';
import { apiRequest } from '../lib/api';
import {
  EPITOME_CLAVICLE_15,
  EPITOME_HUMERUS_27,
  EPITOME_SCAPULA_27,
  EPITOME_SHOULDER_69,
  EPITOME_SHOULDER_COPY,
} from '../data/epitomeCatalog';

interface StudioViewProps {
  regions: Region[];
  onRefreshAtlas?: () => Promise<void>;
}

type StudioPresetId = 'shoulder_all' | 'scapula' | 'clavicle' | 'humerus' | 'full';

const STUDIO_PRESETS: Array<{
  id: StudioPresetId;
  label: string;
  subtitle: string;
  onlyMeshKey: string | null;
  isShoulderMode?: boolean;
}> = [
  {
    id: 'shoulder_all',
    label: 'Bahu kanan',
    subtitle: '3 tulang · 69 penanda',
    onlyMeshKey: null,
    isShoulderMode: true,
  },
  {
    id: 'scapula',
    label: 'Scapula dextra',
    subtitle: '27 penanda · 6 insersi',
    onlyMeshKey: 'scapula_r',
  },
  {
    id: 'clavicle',
    label: 'Clavicula dextra',
    subtitle: '15 penanda · 5 otot',
    onlyMeshKey: 'clavicle_r',
  },
  {
    id: 'humerus',
    label: 'Humerus dexter',
    subtitle: '27 penanda · 3 faset',
    onlyMeshKey: 'humerus_r',
  },
  {
    id: 'full',
    label: 'Rangka utuh',
    subtitle: '6 regio · 199 entri',
    onlyMeshKey: null,
  },
];

export const StudioView: React.FC<StudioViewProps> = ({ regions, onRefreshAtlas }) => {
  const allStructures = useMemo(() => regions.flatMap((r) => r.structures), [regions]);

  const [panelOpen, setPanelOpen] = useState(true);
  const [mobileSheetExpanded, setMobileSheetExpanded] = useState(false);

  const [presetId, setPresetId] = useState<StudioPresetId>('shoulder_all');
  const [renderMode, setRenderMode] = useState<RenderMode>('normal');
  const [showCartilage, setShowCartilage] = useState(true);
  const [sideLight, setSideLight] = useState(true);
  const [explodedFactor, setExplodedFactor] = useState(0);
  const [hiddenMeshKeys, setHiddenMeshKeys] = useState<string[]>([]);
  const [selectedStructure, setSelectedStructure] = useState<AnatomicalStructure | null>(
    allStructures.find((s) => s.meshKey === 'scapula_r') || allStructures[0] || null
  );

  // Personal notes synced to PostgreSQL
  const [notes, setNotes] = useState('');
  const [savingNote, setSavingNote] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const saveTimerRef = useRef<number | null>(null);

  const currentPreset = STUDIO_PRESETS.find((p) => p.id === presetId) || STUDIO_PRESETS[0];

  const studioLandmarks = useMemo(() => {
    if (presetId === 'scapula') return EPITOME_SCAPULA_27;
    if (presetId === 'clavicle') return EPITOME_CLAVICLE_15;
    if (presetId === 'humerus') return EPITOME_HUMERUS_27;
    if (presetId === 'shoulder_all') return EPITOME_SHOULDER_69;
    return [];
  }, [presetId]);

  const [selectedLmIdx, setSelectedLmIdx] = useState<number>(0);

  useEffect(() => {
    setSelectedLmIdx(0);
  }, [presetId]);

  useEffect(() => {
    if (!selectedStructure) return;
    setNotes(selectedStructure.userProgress?.personalNotes || '');
  }, [selectedStructure]);

  const persistNote = async (structureId: string, value: string) => {
    setSavingNote(true);
    try {
      await apiRequest(`/progress/${structureId}`, {
        method: 'PUT',
        body: JSON.stringify({ personalNotes: value }),
      });
      void onRefreshAtlas?.();
      setSavedNotice(true);
      window.setTimeout(() => setSavedNotice(false), 1800);
    } finally {
      setSavingNote(false);
    }
  };

  const handleNotesChange = (val: string) => {
    setNotes(val);
    if (!selectedStructure) return;
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    const sid = selectedStructure.id;
    saveTimerRef.current = window.setTimeout(() => {
      persistNote(sid, val);
    }, 650);
  };

  const toggleVisibility = (meshKey: string) => {
    setHiddenMeshKeys((prev) =>
      prev.includes(meshKey) ? prev.filter((k) => k !== meshKey) : [...prev, meshKey]
    );
  };

  const activeLandmark = studioLandmarks[selectedLmIdx] || null;

  return (
    <div className="relative h-[calc(100dvh-3.5rem)] w-full overflow-hidden bg-botanical-950 sm:h-[calc(100vh-4rem)]">
      <AnatomyViewport
        mode={currentPreset.isShoulderMode ? 'shoulder' : 'skeleton'}
        onlyMeshKey={currentPreset.onlyMeshKey}
        showCartilage={showCartilage}
        onToggleCartilage={() => setShowCartilage((prev) => !prev)}
        sideLight={sideLight}
        onToggleSideLight={() => setSideLight((prev) => !prev)}
        regions={regions}
        activeStructure={presetId === 'full' ? selectedStructure : null}
        renderMode={renderMode}
        onRenderModeChange={setRenderMode}
        hiddenMeshKeys={hiddenMeshKeys}
        explodedFactor={currentPreset.isShoulderMode ? explodedFactor : 0}
        showLabelsDefault={false}
        panelOpen={panelOpen}
        mobileSheetExpanded={mobileSheetExpanded}
        onTogglePanel={() => setPanelOpen((prev) => !prev)}
        onSelectMesh={(meshKey) => {
          const found = allStructures.find((s) => s.meshKey === meshKey);
          if (found) setSelectedStructure(found);
          setPanelOpen(true);
        }}
        interactiveHint={`Studio 3D · ${currentPreset.label} (${currentPreset.subtitle})`}
      />

      {/* FLOATING STUDIO 3D DRAWER */}
      <aside
        className={`fixed inset-x-2.5 bottom-16 z-30 flex flex-col overflow-hidden rounded-2xl border border-ivory-200/90 bg-ivory-100/95 shadow-2xl backdrop-blur-xl transition-all duration-300 lg:absolute lg:inset-x-auto lg:bottom-5 lg:right-5 lg:top-5 lg:w-[410px] lg:rounded-3xl ${
          panelOpen
            ? mobileSheetExpanded
              ? 'h-[62dvh] lg:h-auto lg:translate-x-0 lg:opacity-100'
              : 'h-[92px] lg:h-auto lg:translate-x-0 lg:opacity-100'
            : 'pointer-events-none translate-y-6 opacity-0 lg:translate-x-[440px] lg:translate-y-0'
        }`}
      >
        <button
          type="button"
          onClick={() => setMobileSheetExpanded((prev) => !prev)}
          className="flex shrink-0 items-center justify-between border-b border-ivory-200 bg-white/80 px-4 py-2.5 lg:hidden"
        >
          <span className="truncate text-xs font-semibold text-botanical-900">
            Studio 3D · {currentPreset.label}
          </span>
          <span className="flex items-center gap-1 text-[11px] font-medium text-teal-700">
            {mobileSheetExpanded ? 'Tutup' : 'Buka Studio'}
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform ${
                mobileSheetExpanded ? '' : 'rotate-180'
              }`}
            />
          </span>
        </button>

        <div className="flex-1 space-y-4 overflow-y-auto px-4 py-3.5 sm:px-5 sm:py-4">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-gold-600">
              — STUDIO 3D · PEMERIKSAAN RELIEF TULANG
            </p>
            <h1 className="mt-0.5 font-serif text-xl font-bold text-botanical-950">
              {currentPreset.label}
            </h1>
            <p className="mt-0.5 text-xs text-slate-600">
              {presetId === 'shoulder_all'
                ? EPITOME_SHOULDER_COPY.all.description
                : presetId === 'scapula'
                  ? EPITOME_SHOULDER_COPY.bones.S.help
                  : presetId === 'clavicle'
                    ? EPITOME_SHOULDER_COPY.bones.C.help
                    : presetId === 'humerus'
                      ? EPITOME_SHOULDER_COPY.bones.H.help
                      : 'Inspeksi penuh 199 tulang dengan mode Solid, X-Ray, Isolasi, dan kontrol lapisan.'}
            </p>
          </div>

          {/* 1-Click Specimen Selector */}
          <div>
            <label className="mb-1.5 block text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Pilih Spesimen 3D
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              {STUDIO_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setPresetId(p.id);
                    setHiddenMeshKeys([]);
                    if (p.onlyMeshKey) {
                      const st = allStructures.find((s) => s.meshKey === p.onlyMeshKey);
                      if (st) setSelectedStructure(st);
                    }
                  }}
                  className={`rounded-xl border px-3 py-2 text-left transition ${
                    presetId === p.id
                      ? 'border-botanical-950 bg-botanical-950 text-white shadow-sm'
                      : 'border-ivory-200 bg-white text-botanical-900 hover:border-teal-500'
                  }`}
                >
                  <div className="text-xs font-bold">{p.label}</div>
                  <div
                    className={`text-[10px] ${
                      presetId === p.id ? 'text-cyanGlow-400' : 'text-slate-500'
                    }`}
                  >
                    {p.subtitle}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Visual Controls: Kartilago + Cahaya Samping + Render Mode */}
          <div className="space-y-2 rounded-2xl border border-ivory-200 bg-white p-3">
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => setShowCartilage((prev) => !prev)}
                className={`flex items-center justify-center gap-1.5 rounded-lg border py-2 text-xs font-semibold transition ${
                  showCartilage
                    ? 'border-teal-500 bg-teal-50 text-teal-800'
                    : 'border-ivory-200 bg-ivory-50 text-slate-500'
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${showCartilage ? 'bg-teal-600' : 'bg-slate-400'}`}
                />
                Kartilago: {showCartilage ? 'ON' : 'OFF'}
              </button>
              <button
                type="button"
                onClick={() => setSideLight((prev) => !prev)}
                className={`flex items-center justify-center gap-1.5 rounded-lg border py-2 text-xs font-semibold transition ${
                  sideLight
                    ? 'border-amber-400 bg-amber-50 text-amber-900'
                    : 'border-ivory-200 bg-ivory-50 text-slate-500'
                }`}
              >
                <Sun className="h-3.5 w-3.5" />
                Cahaya Samping
              </button>
            </div>

            <div className="grid grid-cols-3 gap-1">
              {(
                [
                  { id: 'normal', label: 'Solid', icon: <Layers className="h-3.5 w-3.5" /> },
                  { id: 'xray', label: 'X-Ray', icon: <Sparkles className="h-3.5 w-3.5" /> },
                  { id: 'isolate', label: 'Isolasi', icon: <Focus className="h-3.5 w-3.5" /> },
                ] as { id: RenderMode; label: string; icon: React.ReactNode }[]
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setRenderMode(m.id)}
                  className={`flex items-center justify-center gap-1 rounded-lg py-1.5 text-[11px] font-semibold transition ${
                    renderMode === m.id
                      ? 'bg-botanical-950 text-white'
                      : 'bg-ivory-100 text-slate-600 hover:bg-ivory-200/70'
                  }`}
                >
                  {m.icon}
                  {m.label}
                </button>
              ))}
            </div>

            {currentPreset.isShoulderMode && (
              <div className="pt-1">
                <div className="mb-1 flex items-center justify-between text-[11px] font-medium text-botanical-900">
                  <span>Pemisahan sendi bahu ({Math.round(explodedFactor * 100)}%)</span>
                  <button
                    type="button"
                    onClick={() => setExplodedFactor((p) => (p > 0.1 ? 0 : 0.72))}
                    className="font-semibold text-teal-700 hover:underline"
                  >
                    {explodedFactor > 0.1 ? 'Satukan' : 'Pisahkan'}
                  </button>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={explodedFactor}
                  onChange={(e) => setExplodedFactor(parseFloat(e.target.value))}
                  className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-ivory-200 accent-teal-600"
                />
              </div>
            )}
          </div>

          {/* Landmark Reference Inspector for Scapula/Clavicula/Humerus/Shoulder */}
          {studioLandmarks.length > 0 && activeLandmark && (
            <div className="rounded-2xl border border-teal-200/80 bg-white p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-teal-700">
                  Penanda TA2 ({selectedLmIdx + 1}/{studioLandmarks.length})
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedLmIdx((prev) =>
                        prev > 0 ? prev - 1 : studioLandmarks.length - 1
                      )
                    }
                    className="rounded-md border border-ivory-200 px-2 py-0.5 text-[11px] font-semibold hover:bg-ivory-100"
                  >
                    ←
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedLmIdx((prev) => (prev + 1) % studioLandmarks.length)
                    }
                    className="rounded-md border border-ivory-200 px-2 py-0.5 text-[11px] font-semibold hover:bg-ivory-100"
                  >
                    →
                  </button>
                </div>
              </div>
              <div className="rounded-xl bg-teal-50/70 p-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-botanical-950">
                    {activeLandmark.name}
                  </span>
                  <span className="rounded bg-white px-1.5 py-0.5 text-[10px] font-bold text-teal-800">
                    TA2 {activeLandmark.ta}
                  </span>
                </div>
                <div className="text-[11px] font-medium text-teal-800">
                  {activeLandmark.alias} · {activeLandmark.groupName}
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
                  {activeLandmark.note}
                </p>
              </div>
            </div>
          )}

          {/* Layer Visibility when Full Skeleton */}
          {presetId === 'full' && (
            <div className="rounded-2xl border border-ivory-200 bg-white p-3.5">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Lapisan Struktur ({allStructures.length})
                </span>
                {hiddenMeshKeys.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setHiddenMeshKeys([])}
                    className="text-[11px] font-semibold text-teal-700 hover:underline"
                  >
                    Tampilkan semua
                  </button>
                )}
              </div>
              <div className="max-h-44 space-y-1 overflow-y-auto pr-0.5">
                {allStructures.map((st) => {
                  const hidden = hiddenMeshKeys.includes(st.meshKey);
                  return (
                    <div
                      key={st.id}
                      className="flex items-center justify-between rounded-lg border border-ivory-200/80 px-2.5 py-1.5"
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedStructure(st)}
                        className="truncate pr-2 text-left text-xs font-medium text-botanical-900 hover:text-teal-700"
                      >
                        {st.nameId}{' '}
                        <span className="italic text-slate-400">({st.nameLatin})</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleVisibility(st.meshKey)}
                        className="shrink-0 text-slate-400 hover:text-botanical-900"
                      >
                        {hidden ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Auto-saving Personal Study Notes (PostgreSQL) */}
          {selectedStructure && (
            <div className="rounded-2xl border border-ivory-200 bg-white p-3.5">
              <div className="mb-1.5 flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs font-bold text-botanical-950">
                  <NotebookPen className="h-3.5 w-3.5 text-teal-700" />
                  Catatan Pribadi · {selectedStructure.nameLatin}
                </div>
                {savingNote ? (
                  <span className="inline-flex items-center gap-1 text-[10px] text-slate-400">
                    <Loader2 className="h-3 w-3 animate-spin" /> Menyimpan...
                  </span>
                ) : savedNotice ? (
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-teal-700">
                    <CheckCircle2 className="h-3 w-3" /> Tersimpan
                  </span>
                ) : null}
              </div>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => handleNotesChange(e.target.value)}
                placeholder="Tulis catatan klinis, origo/insersi, atau poin penting untuk diingat..."
                className="w-full rounded-xl border border-ivory-200 bg-ivory-50 p-2.5 text-xs text-botanical-950 outline-none focus:border-teal-600 focus:bg-white"
              />
            </div>
          )}
        </div>
      </aside>
    </div>
  );
};
