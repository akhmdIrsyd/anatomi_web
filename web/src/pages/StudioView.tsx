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
  count: string;
  onlyMeshKey: string | null;
  isShoulderMode?: boolean;
}> = [
  { id: 'shoulder_all', label: 'Bahu kanan', count: '69 penanda', onlyMeshKey: null, isShoulderMode: true },
  { id: 'scapula', label: 'Scapula', count: '27', onlyMeshKey: 'scapula_r' },
  { id: 'clavicle', label: 'Clavicula', count: '15', onlyMeshKey: 'clavicle_r' },
  { id: 'humerus', label: 'Humerus', count: '27', onlyMeshKey: 'humerus_r' },
  { id: 'full', label: 'Rangka', count: '199', onlyMeshKey: null },
];

export const StudioView: React.FC<StudioViewProps> = ({ regions, onRefreshAtlas }) => {
  const allStructures = useMemo(() => regions.flatMap((r) => r.structures), [regions]);

  const [panelOpen, setPanelOpen] = useState(true);
  const [mobileSheetExpanded, setMobileSheetExpanded] = useState(false);

  const [presetId, setPresetId] = useState<StudioPresetId>('shoulder_all');
  const [subTab, setSubTab] = useState<'inspect' | 'notes'>('inspect');
  const [renderMode, setRenderMode] = useState<RenderMode>('normal');
  const [showCartilage, setShowCartilage] = useState(true);
  const [sideLight, setSideLight] = useState(true);
  const [explodedFactor, setExplodedFactor] = useState(0);
  const [hiddenMeshKeys, setHiddenMeshKeys] = useState<string[]>([]);
  const [selectedStructure, setSelectedStructure] = useState<AnatomicalStructure | null>(
    allStructures.find((s) => s.meshKey === 'scapula_r') || allStructures[0] || null
  );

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

  const [selectedLmIdx, setSelectedLmIdx] = useState(0);
  useEffect(() => setSelectedLmIdx(0), [presetId]);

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

  const activeLandmark = studioLandmarks[selectedLmIdx] || null;

  const activeStudioPartMarker: PartMarker3D | null =
    presetId !== 'full' && activeLandmark
      ? {
          id: activeLandmark.uid,
          name: activeLandmark.name,
          alias: activeLandmark.alias,
          nodeName: EPITOME_SHOULDER_COPY.bones[activeLandmark.bone].nodeName,
          normPos: activeLandmark.normPos,
          yaw: activeLandmark.yaw,
          pitch: activeLandmark.pitch,
        }
      : null;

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
        partPins={activeStudioPartMarker ? [activeStudioPartMarker] : []}
        activePartMarker={activeStudioPartMarker}
        renderMode={renderMode}
        onRenderModeChange={setRenderMode}
        hiddenMeshKeys={hiddenMeshKeys}
        explodedFactor={currentPreset.isShoulderMode ? explodedFactor : 0}
        showLabelsDefault={true}
        panelOpen={panelOpen}
        mobileSheetExpanded={mobileSheetExpanded}
        onTogglePanel={() => setPanelOpen((prev) => !prev)}
        onSelectMesh={(meshKey) => {
          const found = allStructures.find((s) => s.meshKey === meshKey);
          if (found) setSelectedStructure(found);
          setPanelOpen(true);
        }}
        interactiveHint={`Studio 3D · ${currentPreset.label}`}
      />

      {/* ARCHIVAL MINIMALIST STUDIO DRAWER */}
      <aside
        className={`fixed inset-x-2.5 bottom-16 z-30 flex flex-col overflow-hidden rounded-2xl border border-black/[0.08] bg-[#faf8f4]/96 shadow-[0_24px_60px_rgba(3,18,22,0.42)] backdrop-blur-xl transition-all duration-300 lg:absolute lg:inset-x-auto lg:bottom-5 lg:right-5 lg:top-5 lg:w-[392px] lg:rounded-[26px] ${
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
          className="flex shrink-0 items-center justify-between border-b border-ivory-200 bg-white/85 px-4 py-2.5 lg:hidden"
        >
          <span className="truncate text-xs font-semibold text-botanical-950">
            Studio 3D · {currentPreset.label}
          </span>
          <span className="flex items-center gap-1 text-[11px] font-medium text-teal-700">
            {mobileSheetExpanded ? 'Tutup' : 'Buka'}
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform ${mobileSheetExpanded ? '' : 'rotate-180'}`}
            />
          </span>
        </button>

        <div className="flex-1 space-y-3.5 overflow-y-auto px-4 py-4 sm:px-5">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-gold-600">
              STUDIO 3D
            </p>
            <h1 className="font-serif text-xl font-bold text-botanical-950">
              Inspeksi spesimen
            </h1>
          </div>

          {/* 1-Row Compact Specimen Pills */}
          <div className="flex flex-wrap gap-1.5">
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
                className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                  presetId === p.id
                    ? 'bg-botanical-950 text-white shadow-sm'
                    : 'border border-ivory-200 bg-white text-botanical-900 hover:border-teal-500'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          {/* Compact Visual Bar */}
          <div className="rounded-2xl border border-ivory-200 bg-white p-3 space-y-2.5">
            <div className="grid grid-cols-3 gap-1 rounded-xl bg-ivory-100 p-1">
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
                      : 'text-slate-500 hover:text-botanical-900'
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
                    ? 'border-teal-500 bg-teal-50 text-teal-800'
                    : 'border-ivory-200 bg-ivory-50 text-slate-500'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${showCartilage ? 'bg-teal-600' : 'bg-slate-400'}`}
                />
                Kartilago
              </button>
              <button
                type="button"
                onClick={() => setSideLight((prev) => !prev)}
                className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl border py-1.5 text-xs font-semibold transition ${
                  sideLight
                    ? 'border-amber-400 bg-amber-50 text-amber-900'
                    : 'border-ivory-200 bg-ivory-50 text-slate-500'
                }`}
              >
                <Sun className="h-3.5 w-3.5" />
                Cahaya Relief
              </button>
            </div>

            {currentPreset.isShoulderMode && (
              <div className="pt-0.5">
                <div className="mb-1 flex items-center justify-between text-[11px]">
                  <span className="text-slate-600">
                    Pisahkan sendi ({Math.round(explodedFactor * 100)}%)
                  </span>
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

          {/* 2-Tab Clean Bottom Section: Penanda/Lapisan | Catatan */}
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-ivory-200/70 p-1">
            <button
              type="button"
              onClick={() => setSubTab('inspect')}
              className={`rounded-lg py-1.5 text-xs font-semibold transition ${
                subTab === 'inspect' ? 'bg-white text-botanical-950 shadow-sm' : 'text-slate-600'
              }`}
            >
              {presetId === 'full' ? 'Lapisan Tulang' : `Penanda TA2 (${studioLandmarks.length})`}
            </button>
            <button
              type="button"
              onClick={() => setSubTab('notes')}
              className={`rounded-lg py-1.5 text-xs font-semibold transition ${
                subTab === 'notes' ? 'bg-white text-botanical-950 shadow-sm' : 'text-slate-600'
              }`}
            >
              Catatan Pribadi
            </button>
          </div>

          {subTab === 'inspect' ? (
            presetId === 'full' ? (
              <div className="rounded-2xl border border-ivory-200 bg-white p-3">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Visibilitas Struktur
                  </span>
                  {hiddenMeshKeys.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setHiddenMeshKeys([])}
                      className="text-[11px] font-semibold text-teal-700"
                    >
                      Tampilkan semua
                    </button>
                  )}
                </div>
                <div className="max-h-56 divide-y divide-ivory-200/70 overflow-y-auto">
                  {allStructures.map((st) => {
                    const hidden = hiddenMeshKeys.includes(st.meshKey);
                    return (
                      <div key={st.id} className="flex items-center justify-between py-2">
                        <button
                          type="button"
                          onClick={() => setSelectedStructure(st)}
                          className="truncate pr-2 text-left text-xs font-medium text-botanical-900 hover:text-teal-700"
                        >
                          {st.nameLatin}
                          <span className="ml-1.5 text-[11px] font-normal text-slate-400">
                            · {st.nameId}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleVisibility(st.meshKey)}
                          className="shrink-0 p-1 text-slate-400 hover:text-botanical-950"
                        >
                          {hidden ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : activeLandmark ? (
              <div className="rounded-2xl border border-ivory-200 bg-white p-3.5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-teal-700">
                    {selectedLmIdx + 1} / {studioLandmarks.length} · TA2 {activeLandmark.ta}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedLmIdx((p) => (p > 0 ? p - 1 : studioLandmarks.length - 1))
                      }
                      className="rounded-lg border border-ivory-200 p-1 text-slate-600 hover:bg-ivory-100"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedLmIdx((p) => (p + 1) % studioLandmarks.length)}
                      className="rounded-lg border border-ivory-200 p-1 text-slate-600 hover:bg-ivory-100"
                    >
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <div>
                  <div className="text-sm font-bold text-botanical-950">{activeLandmark.name}</div>
                  <div className="text-xs font-medium text-slate-500">
                    {activeLandmark.alias} · {activeLandmark.groupName}
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-slate-700">
                    {activeLandmark.note}
                  </p>
                </div>
              </div>
            ) : null
          ) : (
            <div className="rounded-2xl border border-ivory-200 bg-white p-3.5">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-bold text-botanical-950">
                  {selectedStructure ? selectedStructure.nameLatin : 'Catatan Belajar'}
                </span>
                {savingNote ? (
                  <span className="inline-flex items-center gap-1 text-[10px] text-slate-400">
                    <Loader2 className="h-3 w-3 animate-spin" /> Menyimpan
                  </span>
                ) : savedNotice ? (
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-teal-700">
                    <CheckCircle2 className="h-3 w-3" /> Tersimpan
                  </span>
                ) : null}
              </div>
              <textarea
                rows={4}
                value={notes}
                onChange={(e) => handleNotesChange(e.target.value)}
                placeholder="Tulis catatan singkat atau korelasi klinis untuk struktur ini..."
                className="w-full rounded-xl border border-ivory-200 bg-ivory-50 p-2.5 text-xs text-botanical-950 outline-none focus:border-teal-600 focus:bg-white"
              />
            </div>
          )}
        </div>
      </aside>
    </div>
  );
};
