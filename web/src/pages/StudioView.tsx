import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Loader2,
  Sun,
} from 'lucide-react';
import { AnatomicalStructure, Region, RenderMode } from '../types/anatomy';
import { AnatomyViewport, PartMarker3D } from '../components/three/AnatomyViewport';
import { apiRequest } from '../lib/api';
import {
  AnatomicalComplex,
  ComplexId,
  getComplexById,
} from '../data/anatomicalComplexes';

interface StudioViewProps {
  regions: Region[];
  onRefreshAtlas?: () => Promise<void>;
}

type StudioPresetId = ComplexId | 'full';

const STUDIO_PRESETS: Array<{ id: StudioPresetId; label: string }> = [
  { id: 'shoulder', label: 'Bahu' },
  { id: 'skull', label: 'Tengkorak' },
  { id: 'thorax', label: 'Toraks' },
  { id: 'elbow', label: 'Siku' },
  { id: 'pelvis', label: 'Panggul' },
  { id: 'knee', label: 'Lutut' },
  { id: 'full', label: 'Rangka' },
];

export const StudioView: React.FC<StudioViewProps> = ({ regions, onRefreshAtlas }) => {
  const allStructures = useMemo(() => regions.flatMap((r) => r.structures), [regions]);

  const [panelOpen, setPanelOpen] = useState(true);
  const [mobileSheetExpanded, setMobileSheetExpanded] = useState(false);

  const [presetId, setPresetId] = useState<StudioPresetId>('shoulder');
  const [subTab, setSubTab] = useState<'inspect' | 'notes'>('inspect');
  const [renderMode, setRenderMode] = useState<RenderMode>('normal');
  const [showCartilage, setShowCartilage] = useState(true);
  const [sideLight, setSideLight] = useState(true);
  const [explodedFactor, setExplodedFactor] = useState(0);
  const [hiddenMeshKeys, setHiddenMeshKeys] = useState<string[]>([]);
  const [hiddenComplexBoneKeys, setHiddenComplexBoneKeys] = useState<string[]>([]);
  const [selectedStructure, setSelectedStructure] = useState<AnatomicalStructure | null>(
    allStructures.find((s) => s.meshKey === 'scapula_r') || allStructures[0] || null
  );

  const [notes, setNotes] = useState('');
  const [savingNote, setSavingNote] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const saveTimerRef = useRef<number | null>(null);

  const activeComplex = useMemo<AnatomicalComplex | null>(
    () => (presetId === 'full' ? null : getComplexById(presetId)),
    [presetId]
  );

  const studioLandmarks = useMemo(
    () => (activeComplex ? activeComplex.landmarks : []),
    [activeComplex]
  );

  const [selectedLmIdx, setSelectedLmIdx] = useState(0);
  useEffect(() => {
    setSelectedLmIdx(0);
    setHiddenComplexBoneKeys([]);
    setExplodedFactor(0);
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
    saveTimerRef.current = window.setTimeout(() => persistNote(sid, val), 650);
  };

  const toggleVisibility = (meshKey: string) => {
    setHiddenMeshKeys((prev) =>
      prev.includes(meshKey) ? prev.filter((k) => k !== meshKey) : [...prev, meshKey]
    );
  };

  const toggleComplexBoneVisibility = (boneKey: string) => {
    if (!activeComplex) return;
    setHiddenComplexBoneKeys((prev) => {
      if (prev.includes(boneKey)) return prev.filter((k) => k !== boneKey);
      if (prev.length >= activeComplex.bones.length - 1) return prev;
      return [...prev, boneKey];
    });
  };

  const { complexAllNodes, complexExplodeMap } = useMemo(() => {
    if (!activeComplex || activeComplex.id === 'shoulder') {
      return {
        complexAllNodes: [] as string[],
        complexExplodeMap: undefined as Record<string, [number, number, number]> | undefined,
      };
    }
    const nodes: string[] = [];
    const map: Record<string, [number, number, number]> = {};
    for (const b of activeComplex.bones) {
      for (const n of b.nodes) {
        nodes.push(n);
        map[n] = b.explodeVec;
      }
    }
    return { complexAllNodes: nodes, complexExplodeMap: map };
  }, [activeComplex]);

  const hiddenNodeNames = useMemo(() => {
    if (!activeComplex || hiddenComplexBoneKeys.length === 0) return [];
    const list: string[] = [];
    for (const b of activeComplex.bones) {
      if (hiddenComplexBoneKeys.includes(b.key)) {
        list.push(...b.nodes);
      }
    }
    return list;
  }, [activeComplex, hiddenComplexBoneKeys]);

  const activeLandmark = studioLandmarks[selectedLmIdx] || null;

  const activeStudioPartMarker: PartMarker3D | null =
    activeComplex && activeLandmark
      ? {
          id: activeLandmark.id,
          name: activeLandmark.name,
          alias: activeLandmark.alias,
          nodeName: activeLandmark.nodeName,
          normPos: activeLandmark.normPos,
          yaw: activeLandmark.yaw,
          pitch: activeLandmark.pitch,
        }
      : null;

  const studioPartPins = useMemo<PartMarker3D[]>(() => {
    if (!activeComplex || !activeLandmark) return [];
    return activeComplex.landmarks
      .filter((lm) => lm.boneKey === activeLandmark.boneKey)
      .slice(0, 12)
      .map((lm) => ({
        id: lm.id,
        name: lm.name,
        alias: lm.alias,
        nodeName: lm.nodeName,
        normPos: lm.normPos,
        yaw: lm.yaw,
        pitch: lm.pitch,
      }));
  }, [activeComplex, activeLandmark]);

  const currentLabel = activeComplex ? activeComplex.title : 'Rangka Utuh (199 tulang)';

  return (
    <div className="relative h-[calc(100dvh-3.5rem)] w-full overflow-hidden bg-botanical-950 sm:h-[calc(100vh-4rem)]">
      <AnatomyViewport
        mode={presetId === 'shoulder' ? 'shoulder' : 'skeleton'}
        complexNodes={complexAllNodes}
        complexExplodeMap={complexExplodeMap}
        hiddenNodeNames={hiddenNodeNames}
        showCartilage={showCartilage}
        onToggleCartilage={() => setShowCartilage((prev) => !prev)}
        sideLight={sideLight}
        onToggleSideLight={() => setSideLight((prev) => !prev)}
        regions={regions}
        activeStructure={presetId === 'full' ? selectedStructure : null}
        activeBoneNodes={activeLandmark ? [activeLandmark.nodeName] : []}
        partPins={studioPartPins}
        activePartMarker={activeStudioPartMarker}
        onSelectPartMarker={(part) => {
          const idx = studioLandmarks.findIndex((lm) => lm.id === part.id);
          if (idx >= 0) setSelectedLmIdx(idx);
        }}
        renderMode={renderMode}
        onRenderModeChange={setRenderMode}
        hiddenMeshKeys={presetId === 'full' ? hiddenMeshKeys : []}
        explodedFactor={activeComplex ? explodedFactor : 0}
        showLabelsDefault={true}
        panelOpen={panelOpen}
        mobileSheetExpanded={mobileSheetExpanded}
        onTogglePanel={() => setPanelOpen((prev) => !prev)}
        onSelectMesh={(meshKey) => {
          const found = allStructures.find((s) => s.meshKey === meshKey);
          if (found) setSelectedStructure(found);
          setPanelOpen(true);
        }}
        interactiveHint={`Studio 3D · ${currentLabel}`}
      />

      {/* ARCHIVAL MINIMALIST STUDIO DRAWER (UNIFIED 4-COLOR PALETTE) */}
      <aside
        className={`fixed inset-x-2.5 bottom-16 z-30 flex flex-col overflow-hidden rounded-2xl border border-black/[0.08] bg-ivory-100/[0.97] shadow-[0_24px_60px_rgba(3,18,22,0.42)] backdrop-blur-xl transition-all duration-300 lg:absolute lg:inset-x-auto lg:bottom-5 lg:right-5 lg:top-5 lg:w-[392px] lg:rounded-[26px] ${
          panelOpen
            ? mobileSheetExpanded
              ? 'h-[60dvh] lg:h-auto lg:translate-x-0 lg:opacity-100'
              : 'h-[86px] lg:h-auto lg:translate-x-0 lg:opacity-100'
            : 'pointer-events-none translate-y-6 opacity-0 lg:translate-x-[420px] lg:translate-y-0'
        }`}
      >
        <button
          type="button"
          onClick={() => setMobileSheetExpanded((prev) => !prev)}
          className="flex shrink-0 items-center justify-between border-b border-ivory-300 bg-white/90 px-4 py-2.5 lg:hidden"
        >
          <span className="truncate text-xs font-semibold text-botanical-950">
            Studio 3D · {currentLabel}
          </span>
          <span className="flex items-center gap-1 text-[11px] font-medium text-botanical-700">
            {mobileSheetExpanded ? 'Tutup' : 'Buka'}
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform ${mobileSheetExpanded ? '' : 'rotate-180'}`}
            />
          </span>
        </button>

        <div className="flex-1 space-y-3.5 overflow-y-auto px-4 py-4 sm:px-5">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-gold-600">
              STUDIO 3D · 6 KOMPLEKS + RANGKA
            </p>
            <h1 className="font-serif text-xl font-bold text-botanical-950">
              Inspeksi spesimen
            </h1>
          </div>

          {/* All 6 Complexes + Full Skeleton Pills */}
          <div className="flex flex-wrap gap-1.5">
            {STUDIO_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setPresetId(p.id);
                  setHiddenMeshKeys([]);
                }}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                  presetId === p.id
                    ? 'bg-botanical-950 text-white shadow-sm'
                    : 'border border-ivory-300 bg-white text-[#4E6268] hover:border-botanical-700 hover:text-botanical-950'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          {/* Compact Visual Bar */}
          <div className="rounded-2xl border border-ivory-300 bg-white p-3 space-y-2.5">
            <div className="grid grid-cols-3 gap-1 rounded-xl bg-ivory-200 p-1">
              {(
                [
                  { id: 'normal', label: 'Solid' },
                  { id: 'xray', label: 'X-Ray' },
                  { id: 'isolate', label: 'Isolasi' },
                ] as { id: RenderMode; label: string }[]
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setRenderMode(m.id)}
                  className={`rounded-lg py-1 text-xs font-semibold transition ${
                    renderMode === m.id
                      ? 'bg-white text-botanical-950 shadow-sm'
                      : 'text-[#4E6268] hover:text-botanical-950'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowCartilage((prev) => !prev)}
                className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl border py-1.5 text-xs font-semibold transition ${
                  showCartilage
                    ? 'border-[#0F635D]/40 bg-[#EBF5F3] text-[#0F635D]'
                    : 'border-ivory-300 bg-ivory-50 text-[#86969B]'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${showCartilage ? 'bg-[#0F635D]' : 'bg-[#86969B]'}`}
                />
                Kartilago
              </button>
              <button
                type="button"
                onClick={() => setSideLight((prev) => !prev)}
                className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl border py-1.5 text-xs font-semibold transition ${
                  sideLight
                    ? 'border-gold-500/45 bg-ivory-100 text-botanical-950'
                    : 'border-ivory-300 bg-ivory-50 text-[#86969B]'
                }`}
              >
                <Sun className={`h-3.5 w-3.5 ${sideLight ? 'text-gold-600' : ''}`} />
                Cahaya Relief
              </button>
            </div>

            {activeComplex && (
              <div className="pt-0.5">
                <div className="mb-1 flex items-center justify-between text-[11px]">
                  <span className="text-[#4E6268]">
                    Pisahkan sendi ({Math.round(explodedFactor * 100)}%)
                  </span>
                  <button
                    type="button"
                    onClick={() => setExplodedFactor((p) => (p > 0.1 ? 0 : 0.72))}
                    className="font-semibold text-[#0F635D] hover:underline"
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
                  className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-ivory-200 accent-[#0F635D]"
                />
              </div>
            )}
          </div>

          {/* 2-Tab Clean Bottom Section */}
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-ivory-200 p-1">
            <button
              type="button"
              onClick={() => setSubTab('inspect')}
              className={`rounded-lg py-1.5 text-xs font-semibold transition ${
                subTab === 'inspect' ? 'bg-white text-botanical-950 shadow-sm' : 'text-[#4E6268]'
              }`}
            >
              {presetId === 'full' ? 'Lapisan Tulang' : `Penanda (${studioLandmarks.length})`}
            </button>
            <button
              type="button"
              onClick={() => setSubTab('notes')}
              className={`rounded-lg py-1.5 text-xs font-semibold transition ${
                subTab === 'notes' ? 'bg-white text-botanical-950 shadow-sm' : 'text-[#4E6268]'
              }`}
            >
              Catatan Pribadi
            </button>
          </div>

          {subTab === 'inspect' ? (
            presetId === 'full' ? (
              <div className="rounded-2xl border border-ivory-300 bg-white p-3">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#86969B]">
                    Visibilitas Struktur
                  </span>
                  {hiddenMeshKeys.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setHiddenMeshKeys([])}
                      className="text-[11px] font-semibold text-[#0F635D]"
                    >
                      Tampilkan semua
                    </button>
                  )}
                </div>
                <div className="max-h-56 divide-y divide-ivory-200 overflow-y-auto">
                  {allStructures.map((st) => {
                    const hidden = hiddenMeshKeys.includes(st.meshKey);
                    return (
                      <div key={st.id} className="flex items-center justify-between py-2">
                        <button
                          type="button"
                          onClick={() => setSelectedStructure(st)}
                          className="truncate pr-2 text-left text-xs font-medium text-botanical-950 hover:text-[#0F635D]"
                        >
                          {st.nameLatin}
                          <span className="ml-1.5 text-[11px] font-normal text-[#86969B]">
                            · {st.nameId}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleVisibility(st.meshKey)}
                          className="shrink-0 p-1 text-[#86969B] hover:text-botanical-950"
                        >
                          {hidden ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : activeComplex && activeLandmark ? (
              <div className="space-y-2.5">
                <div className="rounded-2xl border border-ivory-300 border-l-[3px] border-l-gold-500 bg-white p-3.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-[#0F635D]">
                      {selectedLmIdx + 1} / {studioLandmarks.length}
                      {activeLandmark.ta ? ` · TA2 ${activeLandmark.ta}` : ''}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedLmIdx((p) => (p > 0 ? p - 1 : studioLandmarks.length - 1))
                        }
                        className="rounded-lg border border-ivory-300 p-1 text-[#4E6268] hover:bg-ivory-100"
                      >
                        <ChevronLeft className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedLmIdx((p) => (p + 1) % studioLandmarks.length)}
                        className="rounded-lg border border-ivory-300 p-1 text-[#4E6268] hover:bg-ivory-100"
                      >
                        <ChevronRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <div>
                    <div className="text-sm font-bold text-botanical-950">
                      {activeLandmark.name}
                    </div>
                    <div className="text-xs font-medium text-[#4E6268]">
                      {activeLandmark.alias} · {activeLandmark.groupName}
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-[#4E6268]">
                      {activeLandmark.note}
                    </p>
                  </div>
                </div>

                {/* Per-Bone Visibility Toggles for this Complex */}
                <div className="rounded-2xl border border-ivory-300 bg-white p-3">
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#86969B]">
                      Tulang pada {activeComplex.title}
                    </span>
                    {hiddenComplexBoneKeys.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setHiddenComplexBoneKeys([])}
                        className="text-[11px] font-semibold text-[#0F635D]"
                      >
                        Tampilkan semua
                      </button>
                    )}
                  </div>
                  <div className="divide-y divide-ivory-200">
                    {activeComplex.bones.map((b) => {
                      const isHidden = hiddenComplexBoneKeys.includes(b.key);
                      return (
                        <div key={b.key} className="flex items-center justify-between py-1.5">
                          <span
                            className={`truncate pr-2 text-xs font-medium ${
                              isHidden ? 'text-[#86969B] line-through' : 'text-botanical-950'
                            }`}
                          >
                            {b.label}
                          </span>
                          <button
                            type="button"
                            onClick={() => toggleComplexBoneVisibility(b.key)}
                            className="shrink-0 p-1 text-[#4E6268] hover:text-botanical-950"
                          >
                            {isHidden ? (
                              <EyeOff className="h-3.5 w-3.5 text-[#86969B]" />
                            ) : (
                              <Eye className="h-3.5 w-3.5 text-[#0F635D]" />
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : null
          ) : (
            <div className="rounded-2xl border border-ivory-300 bg-white p-3.5">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-bold text-botanical-950">
                  {selectedStructure ? selectedStructure.nameLatin : 'Catatan Belajar'}
                </span>
                {savingNote ? (
                  <span className="inline-flex items-center gap-1 text-[10px] text-[#86969B]">
                    <Loader2 className="h-3 w-3 animate-spin" /> Menyimpan
                  </span>
                ) : savedNotice ? (
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#0F635D]">
                    <CheckCircle2 className="h-3 w-3" /> Tersimpan
                  </span>
                ) : null}
              </div>
              <textarea
                rows={4}
                value={notes}
                onChange={(e) => handleNotesChange(e.target.value)}
                placeholder="Tulis catatan singkat atau korelasi klinis untuk struktur ini..."
                className="w-full rounded-xl border border-ivory-300 bg-ivory-50 p-2.5 text-xs text-botanical-950 outline-none focus:border-botanical-700 focus:bg-white"
              />
            </div>
          )}
        </div>
      </aside>
    </div>
  );
};
