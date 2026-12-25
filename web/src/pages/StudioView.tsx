import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Focus,
  Layers,
  RotateCcw,
  Sparkles,
  Sun,
} from 'lucide-react';
import { Region, RenderMode } from '../types/anatomy';
import { AnatomyViewport } from '../components/three/AnatomyViewport';
import { apiRequest } from '../lib/api';

interface StudioViewProps {
  regions: Region[];
  onRefreshAtlas: () => Promise<void>;
}

const STUDIO_SINGLE_PRESETS = [
  { meshKey: null, label: 'Rangka Utuh' },
  { meshKey: 'scapula_r', label: 'Belikat (Scapula)' },
  { meshKey: 'clavicle_r', label: 'Selangka (Clavicula)' },
  { meshKey: 'humerus_r', label: 'Lengan Atas' },
  { meshKey: 'cranium', label: 'Tengkorak' },
  { meshKey: 'femur_l', label: 'Tulang Paha' },
];

export const StudioView: React.FC<StudioViewProps> = ({ regions, onRefreshAtlas }) => {
  const allStructures = useMemo(() => regions.flatMap((r) => r.structures), [regions]);
  const [onlyMeshKey, setOnlyMeshKey] = useState<string | null>(null);
  const [selectedStructureId, setSelectedStructureId] = useState<string | null>(
    allStructures[0]?.id || null
  );
  const [renderMode, setRenderMode] = useState<RenderMode>('normal');
  const [showCartilage, setShowCartilage] = useState(true);
  const [sideLight, setSideLight] = useState(false);
  const [hiddenMeshKeys, setHiddenMeshKeys] = useState<string[]>([]);
  const [noteText, setNoteText] = useState('');
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [panelOpen, setPanelOpen] = useState(true);
  const [mobileSheetExpanded, setMobileSheetExpanded] = useState(false);

  const skipAutoSaveRef = useRef(true);
  const selectedStructure = useMemo(
    () => allStructures.find((s) => s.id === selectedStructureId) || null,
    [allStructures, selectedStructureId]
  );

  useEffect(() => {
    skipAutoSaveRef.current = true;
    setNoteText(selectedStructure?.userProgress?.personalNotes || '');
    setSaveState('idle');
  }, [selectedStructure?.id]);

  useEffect(() => {
    if (!selectedStructure) return;
    if (skipAutoSaveRef.current) {
      skipAutoSaveRef.current = false;
      return;
    }
    const existing = selectedStructure.userProgress?.personalNotes || '';
    if (noteText === existing) return;

    setSaveState('saving');
    const timer = window.setTimeout(async () => {
      try {
        await apiRequest(`/progress/${selectedStructure.id}`, {
          method: 'PUT',
          body: JSON.stringify({ personalNotes: noteText }),
        });
        await onRefreshAtlas();
        setSaveState('saved');
      } catch {
        setSaveState('idle');
      }
    }, 700);

    return () => window.clearTimeout(timer);
  }, [noteText, selectedStructure, onRefreshAtlas]);

  const toggleHideMesh = (meshKey: string) => {
    setHiddenMeshKeys((prev) =>
      prev.includes(meshKey) ? prev.filter((k) => k !== meshKey) : [...prev, meshKey]
    );
  };

  const handlePickStudioPreset = (meshKey: string | null) => {
    setOnlyMeshKey(meshKey);
    if (meshKey) {
      const found = allStructures.find((s) => s.meshKey === meshKey);
      if (found) setSelectedStructureId(found.id);
    }
  };

  return (
    <div className="relative h-[calc(100dvh-3.5rem)] w-full overflow-hidden sm:h-[calc(100vh-4rem)]">
      {/* FULL-SCREEN 3D STAGE */}
      <div className="absolute inset-0 h-full w-full">
        <AnatomyViewport
          mode="skeleton"
          onlyMeshKey={onlyMeshKey}
          showCartilage={showCartilage}
          onToggleCartilage={() => setShowCartilage((v) => !v)}
          sideLight={sideLight}
          onToggleSideLight={() => setSideLight((v) => !v)}
          regions={regions}
          activeStructure={onlyMeshKey ? null : selectedStructure}
          renderMode={renderMode}
          onRenderModeChange={setRenderMode}
          hiddenMeshKeys={onlyMeshKey ? [] : hiddenMeshKeys}
          panelOpen={panelOpen}
          mobileSheetExpanded={mobileSheetExpanded}
          onTogglePanel={() => setPanelOpen((v) => !v)}
          onSelectMesh={(meshKey) => {
            const found = allStructures.find((s) => s.meshKey === meshKey);
            if (found) {
              setSelectedStructureId(found.id);
              setPanelOpen(true);
            }
          }}
        />
      </div>

      {/* FLOATING GLASS STUDIO DRAWER */}
      {panelOpen && (
        <aside
          className={`fixed bottom-[62px] left-2 right-2 z-30 flex flex-col overflow-hidden rounded-2xl border border-ivory-300 bg-ivory-100/95 shadow-2xl backdrop-blur-xl transition-all duration-300 lg:absolute lg:bottom-4 lg:left-auto lg:right-4 lg:top-4 lg:w-[395px] ${
            mobileSheetExpanded ? 'max-h-[48dvh]' : 'max-h-[52px] lg:max-h-none'
          }`}
        >
          <button
            type="button"
            onClick={() => setMobileSheetExpanded((v) => !v)}
            className="flex shrink-0 flex-col border-b border-ivory-200 bg-ivory-50/95 px-4 pb-2.5 pt-2 text-left lg:hidden"
          >
            <span className="mx-auto mb-1.5 h-1 w-9 rounded-full bg-slate-300" />
            <div className="flex w-full items-center justify-between">
              <span className="truncate text-xs font-semibold text-botanical-900">
                Bedah 3D · {onlyMeshKey ? selectedStructure?.nameId : 'Rangka Utuh'}
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-botanical-700">
                {mobileSheetExpanded ? (
                  <>
                    Tutup <ChevronDown className="h-4 w-4" />
                  </>
                ) : (
                  <>
                    Kontrol <ChevronUp className="h-4 w-4" />
                  </>
                )}
              </span>
            </div>
          </button>

          <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-5 sm:py-5">
            <div className="mb-1 flex items-center gap-2">
              <span className="h-[1.5px] w-4 bg-gold-500" />
              <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gold-600">
                STUDIO BEDAH 3D
              </span>
            </div>
            <h1 className="font-serif text-2xl font-semibold text-botanical-900">
              Inspeksi Relief & Lapisan
            </h1>

            {/* 1-Click Single-Bone Studio Selector (Epitome Studio 3D Style) */}
            <div className="mt-3">
              <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                Fokus Objek 3D (1 Klik)
              </p>
              <div className="flex flex-wrap gap-1.5">
                {STUDIO_SINGLE_PRESETS.map((p) => {
                  const active = onlyMeshKey === p.meshKey;
                  return (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => handlePickStudioPreset(p.meshKey)}
                      className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                        active
                          ? 'border-botanical-800 bg-botanical-900 text-white'
                          : 'border-ivory-300 bg-white text-slate-700 hover:border-botanical-700/40'
                      }`}
                    >
                      {p.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Shader Modes + Studio Relief Toggles */}
            <div className="mt-3 grid grid-cols-3 gap-1.5">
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
                  className={`flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-semibold transition ${
                    renderMode === m.id
                      ? 'border-botanical-800 bg-botanical-900 text-white'
                      : 'border-ivory-300 bg-white text-slate-700 hover:border-botanical-700/40'
                  }`}
                >
                  {m.icon}
                  <span>{m.label}</span>
                </button>
              ))}
            </div>

            <div className="mt-2 grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => setShowCartilage((v) => !v)}
                className={`flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-semibold transition ${
                  showCartilage
                    ? 'border-cyanGlow-500/50 bg-cyan-50 text-botanical-900'
                    : 'border-ivory-300 bg-white text-slate-600'
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    showCartilage ? 'bg-cyanGlow-500' : 'bg-slate-300'
                  }`}
                />
                <span>Kartilago: {showCartilage ? 'ON' : 'OFF'}</span>
              </button>

              <button
                type="button"
                onClick={() => setSideLight((v) => !v)}
                className={`flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-semibold transition ${
                  sideLight
                    ? 'border-amber-400 bg-amber-50 text-amber-900'
                    : 'border-ivory-300 bg-white text-slate-600'
                }`}
              >
                <Sun className="h-3.5 w-3.5" />
                <span>Cahaya Samping</span>
              </button>
            </div>

            {selectedStructure && (
              <div className="mt-3.5 rounded-xl border border-ivory-300 bg-white p-3.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-serif text-base font-semibold text-botanical-900">
                      {selectedStructure.nameId}
                    </p>
                    <p className="text-[11px] italic text-slate-500">
                      {selectedStructure.nameLatin}
                    </p>
                  </div>
                  {!onlyMeshKey && (
                    <button
                      type="button"
                      onClick={() => toggleHideMesh(selectedStructure.meshKey)}
                      className="inline-flex items-center gap-1 rounded-lg border border-ivory-300 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-ivory-100"
                    >
                      {hiddenMeshKeys.includes(selectedStructure.meshKey) ? (
                        <>
                          <Eye className="h-3.5 w-3.5" /> Tampil
                        </>
                      ) : (
                        <>
                          <EyeOff className="h-3.5 w-3.5" /> Sembunyi
                        </>
                      )}
                    </button>
                  )}
                </div>

                <div className="mt-2.5 flex items-center justify-between">
                  <label className="text-[11px] font-semibold text-slate-700">
                    Catatan Pribadi
                  </label>
                  <span className="inline-flex items-center gap-1 text-[10px] font-medium text-emerald-700">
                    {saveState === 'saving' && 'Menyimpan...'}
                    {saveState === 'saved' && (
                      <>
                        <Check className="h-3 w-3" /> Tersimpan otomatis
                      </>
                    )}
                  </span>
                </div>
                <textarea
                  rows={2}
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  placeholder="Tulis catatan kecil agar mudah diingat (tersimpan otomatis)..."
                  className="mt-1 w-full rounded-lg border border-ivory-300 bg-ivory-50/70 p-2.5 text-xs text-slate-800 outline-none focus:border-botanical-700 focus:bg-white"
                />
              </div>
            )}

            {!onlyMeshKey && (
              <div className="mt-3.5">
                <div className="mb-1.5 flex items-center justify-between">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                    Lapisan ({allStructures.length - hiddenMeshKeys.length}/{allStructures.length})
                  </p>
                  {hiddenMeshKeys.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setHiddenMeshKeys([])}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-botanical-800 hover:underline"
                    >
                      <RotateCcw className="h-3 w-3" />
                      Tampilkan Semua
                    </button>
                  )}
                </div>

                <div className="max-h-56 divide-y divide-ivory-200 overflow-y-auto rounded-xl border border-ivory-300 bg-white">
                  {allStructures.map((s) => {
                    const hidden = hiddenMeshKeys.includes(s.meshKey);
                    const active = selectedStructureId === s.id;
                    return (
                      <div
                        key={s.id}
                        className={`flex items-center justify-between px-3 py-2 transition ${
                          active ? 'bg-botanical-900/[0.06]' : ''
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setSelectedStructureId(s.id)}
                          className="flex-1 text-left"
                        >
                          <p
                            className={`text-xs font-semibold ${
                              hidden ? 'text-slate-400 line-through' : 'text-botanical-900'
                            }`}
                          >
                            {s.nameId}
                          </p>
                          <p className="text-[10px] italic text-slate-400">{s.nameLatin}</p>
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleHideMesh(s.meshKey)}
                          className={`rounded-lg p-1.5 transition ${
                            hidden
                              ? 'bg-ivory-200 text-slate-500'
                              : 'text-botanical-700 hover:bg-ivory-100'
                          }`}
                        >
                          {hidden ? (
                            <EyeOff className="h-3.5 w-3.5" />
                          ) : (
                            <Eye className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </aside>
      )}
    </div>
  );
};
