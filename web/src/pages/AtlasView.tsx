import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Layers,
  Search,
  Stethoscope,
  X,
} from 'lucide-react';
import { AnatomicalStructure, AtlasSummary, Region, RenderMode } from '../types/anatomy';
import { AnatomyViewport } from '../components/three/AnatomyViewport';
import { RegionIcon } from '../components/RegionIcon';
import { apiRequest } from '../lib/api';

interface AtlasViewProps {
  regions: Region[];
  summary: AtlasSummary;
  onRefreshAtlas: () => Promise<void>;
  initialStructureSlug?: string | null;
  onClearInitialStructure?: () => void;
}

export const AtlasView: React.FC<AtlasViewProps> = ({
  regions,
  summary,
  onRefreshAtlas,
  initialStructureSlug,
  onClearInitialStructure,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedRegionSlug, setExpandedRegionSlug] = useState<string | null>(null);
  const [selectedStructureId, setSelectedStructureId] = useState<string | null>(null);
  const [selectedLandmarkId, setSelectedLandmarkId] = useState<string | null>(null);
  const [hoveredLandmarkId, setHoveredLandmarkId] = useState<string | null>(null);
  const [hoveredRegionSlug, setHoveredRegionSlug] = useState<string | null>(null);
  const [renderMode, setRenderMode] = useState<RenderMode>('normal');
  const [shoulderMode, setShoulderMode] = useState(false);
  const [shoulderExploded, setShoulderExploded] = useState(0);
  const [activeShoulderMesh, setActiveShoulderMesh] = useState<string>('clavicle_r');
  const [panelOpen, setPanelOpen] = useState(true);
  const [mobileSheetExpanded, setMobileSheetExpanded] = useState(false);
  const [savingProgress, setSavingProgress] = useState(false);

  const searchInputRef = useRef<HTMLInputElement>(null);

  const allStructures = useMemo(() => regions.flatMap((r) => r.structures), [regions]);
  const selectedStructure = useMemo(
    () => allStructures.find((s) => s.id === selectedStructureId) || null,
    [allStructures, selectedStructureId]
  );
  const shoulderStructures = useMemo(
    () => allStructures.filter((s) => s.isFeaturedComplex),
    [allStructures]
  );
  const activeShoulderStructure = useMemo(
    () =>
      shoulderStructures.find((s) => s.meshKey === activeShoulderMesh) ||
      shoulderStructures[0] ||
      null,
    [shoulderStructures, activeShoulderMesh]
  );

  const currentStructureIndex = useMemo(
    () => (selectedStructure ? allStructures.findIndex((s) => s.id === selectedStructure.id) : -1),
    [allStructures, selectedStructure]
  );

  const currentRegionForStructure = useMemo(() => {
    if (!selectedStructure) return null;
    return regions.find((r) => r.id === selectedStructure.regionId) || null;
  }, [regions, selectedStructure]);

  useEffect(() => {
    if (!initialStructureSlug) return;
    const found = allStructures.find((s) => s.slug === initialStructureSlug);
    if (found) {
      const parentRegion = regions.find((r) => r.id === found.regionId);
      setShoulderMode(false);
      setExpandedRegionSlug(parentRegion?.slug || null);
      setSelectedStructureId(found.id);
      setSelectedLandmarkId(null);
      setPanelOpen(true);
      onClearInitialStructure?.();
    }
  }, [initialStructureSlug, allStructures, regions, onClearInitialStructure]);

  const markStructureViewed = async (structure: AnatomicalStructure) => {
    if (
      structure.userProgress?.status === 'MASTERED' ||
      structure.userProgress?.status === 'VIEWED'
    ) {
      return;
    }
    try {
      await apiRequest(`/progress/${structure.id}`, {
        method: 'PUT',
        body: JSON.stringify({ status: 'VIEWED' }),
      });
      await onRefreshAtlas();
    } catch {
      // silent
    }
  };

  const handleOpenStructure = (structure: AnatomicalStructure) => {
    const parentRegion = regions.find((r) => r.id === structure.regionId);
    if (parentRegion) {
      setExpandedRegionSlug(parentRegion.slug);
    }
    setShoulderMode(false);
    setSelectedStructureId(structure.id);
    setSelectedLandmarkId(null);
    setHoveredLandmarkId(null);
    setSearchQuery('');
    setPanelOpen(true);
    setMobileSheetExpanded(true);
    void markStructureViewed(structure);
  };

  const handleStepStructure = (delta: -1 | 1) => {
    if (currentStructureIndex < 0 || allStructures.length === 0) return;
    const nextIdx = (currentStructureIndex + delta + allStructures.length) % allStructures.length;
    handleOpenStructure(allStructures[nextIdx]);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (e.key === '/' && tag !== 'INPUT' && tag !== 'TEXTAREA') {
        e.preventDefault();
        setPanelOpen(true);
        setTimeout(() => searchInputRef.current?.focus(), 40);
        return;
      }
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (e.key === 'ArrowRight' && selectedStructureId) {
        e.preventDefault();
        handleStepStructure(1);
      } else if (e.key === 'ArrowLeft' && selectedStructureId) {
        e.preventDefault();
        handleStepStructure(-1);
      } else if (e.key === 'Escape') {
        if (selectedStructureId) {
          setSelectedStructureId(null);
          setSelectedLandmarkId(null);
        } else if (shoulderMode) {
          setShoulderMode(false);
          setShoulderExploded(0);
        } else if (expandedRegionSlug) {
          setExpandedRegionSlug(null);
        } else if (searchQuery) {
          setSearchQuery('');
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const filteredResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return null;
    const matchedRegions = regions.filter(
      (r) => r.nameId.toLowerCase().includes(q) || r.nameLatin.toLowerCase().includes(q)
    );
    const matchedStructures = allStructures.filter(
      (s) =>
        s.nameId.toLowerCase().includes(q) ||
        s.nameLatin.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q)
    );
    return { matchedRegions, matchedStructures };
  }, [searchQuery, regions, allStructures]);

  const handleSelectMeshFrom3D = (meshKey: string) => {
    if (shoulderMode) {
      setActiveShoulderMesh(meshKey);
      return;
    }
    const found = allStructures.find((s) => s.meshKey === meshKey);
    if (found) {
      handleOpenStructure(found);
    }
  };

  const handleToggleMastered = async (structure: AnatomicalStructure) => {
    setSavingProgress(true);
    try {
      const nextStatus = structure.userProgress?.status === 'MASTERED' ? 'VIEWED' : 'MASTERED';
      await apiRequest(`/progress/${structure.id}`, {
        method: 'PUT',
        body: JSON.stringify({ status: nextStatus }),
      });
      await onRefreshAtlas();
    } finally {
      setSavingProgress(false);
    }
  };

  const handleToggleBookmark = async (structure: AnatomicalStructure) => {
    setSavingProgress(true);
    try {
      const nextBookmark = !structure.userProgress?.isBookmarked;
      await apiRequest(`/progress/${structure.id}`, {
        method: 'PUT',
        body: JSON.stringify({ isBookmarked: nextBookmark }),
      });
      await onRefreshAtlas();
    } finally {
      setSavingProgress(false);
    }
  };

  return (
    <div className="relative h-[calc(100dvh-3.5rem)] w-full overflow-hidden sm:h-[calc(100vh-4rem)]">
      {/* FULL-SCREEN 3D STAGE (100% Width & Height!) */}
      <div className="absolute inset-0 h-full w-full">
        <AnatomyViewport
          mode={shoulderMode ? 'shoulder' : 'skeleton'}
          regions={regions}
          activeRegionSlug={expandedRegionSlug}
          activeStructure={shoulderMode ? activeShoulderStructure : selectedStructure}
          activeLandmarkId={selectedLandmarkId}
          hoveredLandmarkId={hoveredLandmarkId}
          hoveredRegionSlug={hoveredRegionSlug}
          renderMode={renderMode}
          onRenderModeChange={setRenderMode}
          explodedFactor={shoulderExploded}
          panelOpen={panelOpen}
          mobileSheetExpanded={mobileSheetExpanded}
          onTogglePanel={() => setPanelOpen((v) => !v)}
          onSelectRegion={(r) => {
            setShoulderMode(false);
            setSelectedStructureId(null);
            setSelectedLandmarkId(null);
            setExpandedRegionSlug((prev) => (prev === r.slug ? null : r.slug));
            setPanelOpen(true);
          }}
          onSelectMesh={handleSelectMeshFrom3D}
          onSelectLandmark={(lm) =>
            setSelectedLandmarkId((prev) => (prev === lm.id ? null : lm.id))
          }
        />
      </div>

      {/* FLOATING GLASSMORPHIC DRAWER OVER FULL-SCREEN 3D */}
      {panelOpen && (
        <aside
          className={`fixed bottom-[62px] left-2 right-2 z-30 flex flex-col overflow-hidden rounded-2xl border border-ivory-300 bg-ivory-100/95 shadow-2xl backdrop-blur-xl transition-all duration-300 lg:absolute lg:bottom-4 lg:left-auto lg:right-4 lg:top-4 lg:w-[390px] ${
            mobileSheetExpanded ? 'max-h-[48dvh]' : 'max-h-[52px] lg:max-h-none'
          }`}
        >
          {/* Mobile Compact Sheet Handle (Tap to Expand/Collapse over Full 3D) */}
          <button
            type="button"
            onClick={() => setMobileSheetExpanded((v) => !v)}
            className="flex shrink-0 flex-col border-b border-ivory-200 bg-ivory-50/95 px-4 pb-2.5 pt-2 text-left lg:hidden"
          >
            <span className="mx-auto mb-1.5 h-1 w-9 rounded-full bg-slate-300" />
            <div className="flex w-full items-center justify-between">
              <div className="flex min-w-0 items-center gap-2 pr-2">
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-botanical-700" />
                <span className="truncate text-xs font-semibold text-botanical-900">
                  {selectedStructure
                    ? selectedStructure.nameId
                    : shoulderMode
                      ? 'Sendi bahu kanan'
                      : 'Jelajah tulang · 6 bagian tubuh'}
                </span>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-botanical-700">
                {mobileSheetExpanded ? (
                  <>
                    Tutup <ChevronDown className="h-4 w-4" />
                  </>
                ) : (
                  <>
                    Buka <ChevronUp className="h-4 w-4" />
                  </>
                )}
              </span>
            </div>
          </button>

          {/* Scrollable Floating Drawer Content */}
          <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-5 sm:py-5">
            {/* Persistent Quick Search Bar */}
            <div className="relative mb-3.5">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama tulang (mis. paha, rusuk, tengkorak)"
                className="w-full rounded-xl border border-ivory-300 bg-white/95 py-2 pl-9 pr-9 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-botanical-700 focus:ring-2 focus:ring-botanical-700/15"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                >
                  <X className="h-4 w-4" />
                </button>
              ) : (
                <kbd className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 rounded border border-ivory-300 bg-ivory-100 px-1.5 py-0.5 font-mono text-[10px] text-slate-400 sm:inline-block">
                  /
                </kbd>
              )}
            </div>

            {filteredResults ? (
              <div className="space-y-3">
                {filteredResults.matchedStructures.length === 0 &&
                filteredResults.matchedRegions.length === 0 ? (
                  <div className="rounded-xl border border-ivory-300 bg-white p-5 text-center text-xs text-slate-500">
                    Tidak ditemukan struktur untuk "{searchQuery}".
                  </div>
                ) : (
                  <>
                    {filteredResults.matchedStructures.length > 0 && (
                      <div className="divide-y divide-ivory-200 rounded-xl border border-ivory-300 bg-white">
                        {filteredResults.matchedStructures.map((s) => (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => handleOpenStructure(s)}
                            className="flex w-full items-center justify-between px-3.5 py-2.5 text-left hover:bg-ivory-50"
                          >
                            <div>
                              <p className="text-sm font-semibold text-botanical-900">{s.nameId}</p>
                              <p className="text-xs italic text-slate-500">{s.nameLatin}</p>
                            </div>
                            <ChevronRight className="h-4 w-4 text-slate-400" />
                          </button>
                        ))}
                      </div>
                    )}
                    {filteredResults.matchedRegions.length > 0 && (
                      <div className="divide-y divide-ivory-200 rounded-xl border border-ivory-300 bg-white">
                        {filteredResults.matchedRegions.map((r) => (
                          <button
                            key={r.id}
                            type="button"
                            onClick={() => {
                              setShoulderMode(false);
                              setSelectedStructureId(null);
                              setExpandedRegionSlug(r.slug);
                              setSearchQuery('');
                            }}
                            className="flex w-full items-center justify-between px-3.5 py-2.5 text-left hover:bg-ivory-50"
                          >
                            <div>
                              <p className="text-sm font-semibold text-botanical-900">{r.nameId}</p>
                              <p className="text-xs italic text-slate-500">{r.nameLatin}</p>
                            </div>
                            <ChevronRight className="h-4 w-4 text-slate-400" />
                          </button>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>
            ) : selectedStructure ? (
              /* BONE DETAIL IN FLOATING GLASS DRAWER */
              <div className="flex flex-col">
                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedStructureId(null);
                      setSelectedLandmarkId(null);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-botanical-800 hover:bg-botanical-900/5"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>Semua Bagian</span>
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleStepStructure(-1)}
                      title="Sebelumnya (←)"
                      className="rounded-lg border border-ivory-300 bg-white p-1.5 text-slate-700 hover:border-botanical-700/40"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleStepStructure(1)}
                      title="Berikutnya (→)"
                      className="rounded-lg border border-ivory-300 bg-white p-1.5 text-slate-700 hover:border-botanical-700/40"
                    >
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {currentRegionForStructure && currentRegionForStructure.structures.length > 1 && (
                  <div className="mb-3 flex gap-1.5 overflow-x-auto pb-1">
                    {currentRegionForStructure.structures.map((sibling) => (
                      <button
                        key={sibling.id}
                        type="button"
                        onClick={() => handleOpenStructure(sibling)}
                        className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                          sibling.id === selectedStructure.id
                            ? 'border-botanical-800 bg-botanical-900 text-white'
                            : 'border-ivory-300 bg-white text-slate-600 hover:border-botanical-700/40'
                        }`}
                      >
                        {sibling.nameId.split('(')[0].trim()}
                      </button>
                    ))}
                  </div>
                )}

                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-gold-600">
                      {currentRegionForStructure?.nameId || 'RANGKA TUBUH'}
                    </p>
                    <h1 className="font-serif text-2xl font-semibold leading-snug text-botanical-900">
                      {selectedStructure.nameId}
                    </h1>
                    <p className="text-xs italic text-slate-500">{selectedStructure.nameLatin}</p>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      disabled={savingProgress}
                      onClick={() => handleToggleMastered(selectedStructure)}
                      title="Tandai dikuasai"
                      className={`flex h-8 items-center gap-1 rounded-lg border px-2.5 text-xs font-semibold transition ${
                        selectedStructure.userProgress?.status === 'MASTERED'
                          ? 'border-emerald-600/30 bg-emerald-50 text-emerald-800'
                          : 'border-botanical-800 bg-botanical-900 text-white hover:bg-botanical-800'
                      }`}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>
                        {selectedStructure.userProgress?.status === 'MASTERED'
                          ? 'Dikuasai'
                          : 'Kuasai'}
                      </span>
                    </button>
                    <button
                      type="button"
                      disabled={savingProgress}
                      onClick={() => handleToggleBookmark(selectedStructure)}
                      className={`flex h-8 w-8 items-center justify-center rounded-lg border transition ${
                        selectedStructure.userProgress?.isBookmarked
                          ? 'border-gold-500/40 bg-amber-50 text-gold-600'
                          : 'border-ivory-300 bg-white text-slate-400 hover:text-botanical-800'
                      }`}
                    >
                      <Bookmark
                        className="h-3.5 w-3.5"
                        fill={selectedStructure.userProgress?.isBookmarked ? 'currentColor' : 'none'}
                      />
                    </button>
                  </div>
                </div>

                <div className="mt-3 space-y-2.5 text-xs leading-relaxed text-slate-700 sm:text-[13px]">
                  <div className="rounded-xl border border-ivory-300 bg-white p-3.5">
                    <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Fungsi & Penjelasan
                    </p>
                    <p>{selectedStructure.description}</p>
                  </div>

                  <div className="rounded-xl border border-botanical-700/20 bg-botanical-900/[0.05] p-3.5">
                    <div className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold text-botanical-800">
                      <Stethoscope className="h-3.5 w-3.5 text-botanical-700" />
                      <span>Fakta Menarik & Kesehatan Sehari-hari</span>
                    </div>
                    <p>{selectedStructure.clinicalNotes}</p>
                  </div>

                  <div className="rounded-xl border border-ivory-300 bg-white p-3.5">
                    <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Terhubung Dengan
                    </p>
                    <p>{selectedStructure.articulation}</p>
                  </div>

                  {selectedStructure.landmarks.length > 0 && (
                    <div>
                      <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                        Bagian Penting ({selectedStructure.landmarks.length}) · Arahkan / klik
                      </p>
                      <div className="space-y-1.5">
                        {selectedStructure.landmarks.map((lm, idx) => {
                          const isSelected = selectedLandmarkId === lm.id;
                          return (
                            <button
                              key={lm.id}
                              type="button"
                              onMouseEnter={() => setHoveredLandmarkId(lm.id)}
                              onMouseLeave={() => setHoveredLandmarkId(null)}
                              onClick={() =>
                                setSelectedLandmarkId((prev) => (prev === lm.id ? null : lm.id))
                              }
                              className={`flex w-full items-start gap-2.5 rounded-xl border p-2.5 text-left transition ${
                                isSelected
                                  ? 'border-amber-400 bg-amber-50/80'
                                  : 'border-ivory-300 bg-white hover:border-amber-400/60'
                              }`}
                            >
                              <span
                                className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                                  isSelected
                                    ? 'bg-amber-400 text-botanical-950'
                                    : 'bg-botanical-900/10 text-botanical-800'
                                }`}
                              >
                                {idx + 1}
                              </span>
                              <div>
                                <p className="text-xs font-semibold text-slate-900">
                                  {lm.nameId}{' '}
                                  <span className="font-normal italic text-slate-500">
                                    ({lm.nameLatin})
                                  </span>
                                </p>
                                <p className="mt-0.5 text-[11px] text-slate-600">
                                  {lm.description}
                                </p>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : shoulderMode ? (
              /* KOMPLEKS BAHU KANAN INLINE IN FLOATING DRAWER */
              <div>
                <button
                  type="button"
                  onClick={() => {
                    setShoulderMode(false);
                    setShoulderExploded(0);
                  }}
                  className="mb-2.5 inline-flex items-center gap-1.5 text-xs font-semibold text-botanical-800"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Kembali ke Atlas</span>
                </button>

                <h1 className="font-serif text-2xl font-semibold text-botanical-900">
                  Cara Kerja Sendi Bahu
                </h1>
                <p className="text-xs italic text-slate-500">
                  3 tulang penyusun · 2 sendi utama
                </p>

                <div className="mt-3 rounded-xl border border-ivory-300 bg-white p-3">
                  <div className="mb-1 flex items-center justify-between text-xs font-semibold text-botanical-900">
                    <span>Pisahkan Tulang (Lihat Bagian Dalam)</span>
                    <span className="tabular-nums text-botanical-700">
                      {Math.round(shoulderExploded * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={shoulderExploded}
                    onChange={(e) => setShoulderExploded(Number(e.target.value))}
                    className="h-1.5 w-full cursor-pointer accent-botanical-800"
                  />
                </div>

                <div className="mt-3 grid grid-cols-3 gap-1.5">
                  {shoulderStructures.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setActiveShoulderMesh(s.meshKey)}
                      className={`rounded-xl border py-2 text-xs font-semibold transition ${
                        activeShoulderStructure?.id === s.id
                          ? 'border-botanical-800 bg-botanical-900 text-white'
                          : 'border-ivory-300 bg-white text-slate-700 hover:border-botanical-700/40'
                      }`}
                    >
                      {s.nameLatin.replace('Os ', '')}
                    </button>
                  ))}
                </div>

                {activeShoulderStructure && (
                  <div className="mt-3 space-y-2.5 text-xs leading-relaxed text-slate-700">
                    <div className="rounded-xl border border-ivory-300 bg-white p-3.5">
                      <p className="font-serif text-base font-semibold text-botanical-900">
                        {activeShoulderStructure.nameId}
                      </p>
                      <p className="mt-1">{activeShoulderStructure.description}</p>
                    </div>
                    <div className="rounded-xl border border-botanical-700/20 bg-botanical-900/[0.05] p-3.5">
                      <p className="mb-1 font-semibold text-botanical-800">Fakta Kesehatan</p>
                      <p>{activeShoulderStructure.clinicalNotes}</p>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              /* ATLAS OVERVIEW ACCORDION IN FLOATING GLASS DRAWER */
              <div>
                <div className="mb-1 flex items-center gap-2">
                  <span className="h-[1.5px] w-4 bg-gold-500" />
                  <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gold-600">
                    RANGKA TUBUH MANUSIA
                  </span>
                </div>
                <div className="flex items-baseline justify-between">
                  <h1 className="font-serif text-2xl font-semibold text-botanical-900">
                    Jelajah Tulang
                  </h1>
                  <span className="text-xs font-medium text-slate-500">
                    {summary.regionCount} bagian · 242 tulang 3D
                  </span>
                </div>

                <div className="mt-3 divide-y divide-ivory-200/90">
                  {regions.map((region) => {
                    const isOpen = expandedRegionSlug === region.slug;
                    return (
                      <div key={region.id} className="py-0.5">
                        <button
                          type="button"
                          onMouseEnter={() => setHoveredRegionSlug(region.slug)}
                          onMouseLeave={() => setHoveredRegionSlug(null)}
                          onClick={() =>
                            setExpandedRegionSlug((prev) =>
                              prev === region.slug ? null : region.slug
                            )
                          }
                          className={`group flex w-full items-center justify-between rounded-xl px-2 py-2 text-left transition ${
                            isOpen ? 'bg-botanical-900/[0.06]' : 'hover:bg-botanical-900/[0.03]'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-ivory-200/70">
                              <RegionIcon slug={region.slug} className="h-7 w-7" />
                            </div>
                            <div>
                              <p className="text-sm font-semibold text-botanical-900">
                                {region.nameId}
                              </p>
                              <p className="text-[11px] italic text-slate-500">
                                {region.nameLatin}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <span className="text-xs font-medium tabular-nums text-slate-500">
                              {region.totalEntriesDisplay}
                            </span>
                            {isOpen ? (
                              <ChevronDown className="h-4 w-4 text-botanical-800" />
                            ) : (
                              <ChevronRight className="h-4 w-4 text-slate-400" />
                            )}
                          </div>
                        </button>

                        {isOpen && (
                          <div className="mb-2 mt-1 ml-3 flex flex-wrap gap-1.5 border-l-2 border-botanical-700/25 pl-3">
                            {region.structures.map((s) => (
                              <button
                                key={s.id}
                                type="button"
                                onClick={() => handleOpenStructure(s)}
                                className="inline-flex items-center gap-1 rounded-lg border border-ivory-300 bg-white px-2.5 py-1 text-[11px] font-medium text-botanical-900 transition hover:border-botanical-700 hover:bg-botanical-900 hover:text-white"
                              >
                                <span>{s.nameId}</span>
                                {s.userProgress?.status === 'MASTERED' && (
                                  <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                                )}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Featured Shoulder Complex CTA */}
                <button
                  type="button"
                  onClick={() => {
                    setShoulderMode(true);
                    setExpandedRegionSlug(null);
                    setSelectedStructureId(null);
                  }}
                  className="group mt-3.5 flex w-full items-center justify-between rounded-xl bg-gradient-to-r from-botanical-900 to-botanical-700 px-4 py-3 text-left text-white shadow-md transition hover:brightness-110"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 text-cyanGlow-400">
                      <Layers className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-white">Bedah Sendi Bahu Kanan</p>
                      <p className="text-[11px] text-white/70">
                        Lihat cara kerja 3 tulang bahu secara interaktif
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 text-cyanGlow-400 transition group-hover:translate-x-1" />
                </button>
              </div>
            )}
          </div>
        </aside>
      )}
    </div>
  );
};
