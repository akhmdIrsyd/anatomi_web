import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Eye,
  EyeOff,
  ExternalLink,
  Layers,
  Search,
  Sparkles,
  Stethoscope,
  X,
} from 'lucide-react';
import { AnatomicalStructure, AtlasSummary, Region, RenderMode } from '../types/anatomy';
import { AnatomyViewport } from '../components/three/AnatomyViewport';
import { RegionIcon } from '../components/RegionIcon';
import { apiRequest } from '../lib/api';
import {
  EPITOME_BONES,
  EPITOME_CLAVICLE_15,
  EPITOME_FACETS_3,
  EPITOME_HUMERUS_27,
  EPITOME_MUSCLE_PATHS,
  EPITOME_REFERENCES,
  EPITOME_REGIONS,
  EPITOME_SCAPULA_27,
  EPITOME_SHOULDER_69,
  EPITOME_SHOULDER_COPY,
  EpitomeBone,
  findEpitomeBoneByNode,
  getBoneSubgroups,
  ShoulderBoneKey,
  ShoulderLandmark,
} from '../data/epitomeCatalog';
import { SHOULDER_REFERENCE_VIEWS } from '../data/anatomyDeepData';

interface AtlasViewProps {
  regions: Region[];
  summary: AtlasSummary;
  onRefreshAtlas: () => Promise<void>;
  initialStructureSlug?: string | null;
  onClearInitialStructure?: () => void;
}

const REGION_INDEX_TO_SLUG = [
  'kepala-dan-leher',
  'toraks',
  'tulang-belakang',
  'ekstremitas-atas',
  'panggul',
  'ekstremitas-bawah',
];

const REGION_SLUG_TO_INDEX: Record<string, number> = {
  'kepala-dan-leher': 0,
  'kepala-leher': 0,
  toraks: 1,
  'tulang-belakang': 2,
  'ekstremitas-atas': 3,
  panggul: 4,
  'ekstremitas-bawah': 5,
};

export const AtlasView: React.FC<AtlasViewProps> = ({
  regions,
  onRefreshAtlas,
  initialStructureSlug,
  onClearInitialStructure,
}) => {
  const searchInputRef = useRef<HTMLInputElement>(null);

  const [localBookmarked, setLocalBookmarked] = useState<Record<string, boolean>>({});
  const [localCompleted, setLocalCompleted] = useState<Record<string, boolean>>({});

  const isStructureBookmarked = (s: AnatomicalStructure) =>
    localBookmarked[s.id] !== undefined ? localBookmarked[s.id] : Boolean(s.userProgress?.isBookmarked);
  const isStructureCompleted = (s: AnatomicalStructure) =>
    localCompleted[s.id] !== undefined
      ? localCompleted[s.id]
      : s.userProgress?.status === 'VIEWED' || s.userProgress?.status === 'MASTERED';

  // Panel visibility
  const [panelOpen, setPanelOpen] = useState(true);
  const [mobileSheetExpanded, setMobileSheetExpanded] = useState(false);

  // Navigation state (mirrors Epitome Anatomica R8)
  const [expandedRegionIdx, setExpandedRegionIdx] = useState<number | null>(null);
  const [activeBone, setActiveBone] = useState<EpitomeBone | null>(null);
  const [activeDbStructure, setActiveDbStructure] = useState<AnatomicalStructure | null>(null);
  const [hoveredRegionSlug, setHoveredRegionSlug] = useState<string | null>(null);
  const [activeLandmarkId, setActiveLandmarkId] = useState<string | null>(null);
  const [hoveredLandmarkId, setHoveredLandmarkId] = useState<string | null>(null);

  // Search
  const [searchQuery, setSearchQuery] = useState('');

  // Render controls
  const [renderMode, setRenderMode] = useState<RenderMode>('normal');
  const [showCartilage, setShowCartilage] = useState(true);
  const [sideLight, setSideLight] = useState(false);

  // Kompleks bahu kanan (3 tulang · 2 sendi · 69 penanda)
  const [shoulderMode, setShoulderMode] = useState(false);
  const [explodedFactor, setExplodedFactor] = useState(0);
  const [shoulderJointFocus, setShoulderJointFocus] = useState<'all' | 'AC' | 'GH' | 'SC'>('all');
  const [shoulderSoloBone, setShoulderSoloBone] = useState<ShoulderBoneKey | null>(null);
  const [hiddenShoulderBones, setHiddenShoulderBones] = useState<ShoulderBoneKey[]>([]);
  const [shoulderBoneTab, setShoulderBoneTab] = useState<ShoulderBoneKey>('S');
  const [shoulderGroupIdx, setShoulderGroupIdx] = useState<number>(0);
  const [selectedShoulderLandmark, setSelectedShoulderLandmark] = useState<ShoulderLandmark | null>(
    EPITOME_SCAPULA_27[0]
  );
  const [selectedFacetIdx, setSelectedFacetIdx] = useState<number>(0);
  const [shoulderRefViewId, setShoulderRefViewId] = useState<string>('free');

  const activeRegionSlug =
    activeBone !== null
      ? REGION_INDEX_TO_SLUG[activeBone.r]
      : expandedRegionIdx !== null
        ? REGION_INDEX_TO_SLUG[expandedRegionIdx]
        : null;

  const currentRefDirection = useMemo<[number, number, number] | null>(() => {
    if (!shoulderMode || shoulderRefViewId === 'free') return null;
    return SHOULDER_REFERENCE_VIEWS.find((v) => v.id === shoulderRefViewId)?.direction || null;
  }, [shoulderMode, shoulderRefViewId]);

  const hiddenMeshKeys = useMemo(() => {
    if (!shoulderMode) return [];
    const map: Record<ShoulderBoneKey, string> = {
      S: 'scapula_r',
      C: 'clavicle_r',
      H: 'humerus_r',
    };
    return hiddenShoulderBones.map((k) => map[k]);
  }, [shoulderMode, hiddenShoulderBones]);

  const activeBoneNodes = useMemo(() => {
    if (shoulderMode) {
      if (shoulderSoloBone) {
        return [EPITOME_SHOULDER_COPY.bones[shoulderSoloBone].nodeName];
      }
      if (shoulderJointFocus === 'AC') return ['right-clavicle', 'right-scapula'];
      if (shoulderJointFocus === 'GH') return ['right-scapula', 'right-humerus'];
      if (shoulderJointFocus === 'SC') return ['right-clavicle'];
      return [EPITOME_SHOULDER_COPY.bones[shoulderBoneTab].nodeName];
    }
    return activeBone ? activeBone.nodes : [];
  }, [shoulderMode, shoulderSoloBone, shoulderJointFocus, shoulderBoneTab, activeBone]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === '/') {
        e.preventDefault();
        setPanelOpen(true);
        setMobileSheetExpanded(true);
        setTimeout(() => searchInputRef.current?.focus(), 60);
      } else if (e.key.toLowerCase() === 'k') {
        setShowCartilage((prev) => !prev);
      } else if (e.key === 'Escape') {
        if (searchQuery) {
          setSearchQuery('');
        } else if (shoulderMode) {
          setShoulderMode(false);
          setShoulderSoloBone(null);
          setShoulderJointFocus('all');
          setExplodedFactor(0);
        } else if (activeBone) {
          setActiveBone(null);
          setActiveDbStructure(null);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [searchQuery, shoulderMode, activeBone]);

  // Find matching PostgreSQL structure for extra notes & bookmarking
  const findMatchingDbStructure = (bone: EpitomeBone): AnatomicalStructure | null => {
    const regionSlug = REGION_INDEX_TO_SLUG[bone.r];
    const dbRegion = regions.find((r) => r.slug === regionSlug);
    if (!dbRegion) return null;
    const latinLow = bone.name.toLowerCase();
    const labelLow = bone.label.toLowerCase();
    const enLow = bone.en.toLowerCase();
    for (const s of dbRegion.structures) {
      const sl = s.nameLatin.toLowerCase();
      const si = s.nameId.toLowerCase();
      if (
        sl.includes(latinLow.split(' ')[0]) ||
        latinLow.includes(sl.split(' ')[0]) ||
        si.includes(labelLow.split(' ')[0]) ||
        (enLow.includes('scapula') && s.meshKey === 'scapula_r') ||
        (enLow.includes('clavicle') && s.meshKey === 'clavicle_r') ||
        (enLow.includes('humerus') && s.meshKey === 'humerus_r') ||
        (enLow.includes('femur') && s.meshKey === 'femur_r') ||
        (enLow.includes('patella') && s.meshKey === 'patella_r') ||
        (enLow.includes('tibia') && s.meshKey === 'tibia_r') ||
        (enLow.includes('fibula') && s.meshKey === 'fibula_r') ||
        (enLow.includes('sternum') && s.meshKey === 'sternum') ||
        (enLow.includes('rib') && s.meshKey === 'ribs') ||
        (enLow.includes('mandible') && s.meshKey === 'mandible') ||
        (enLow.includes('hip bone') && s.meshKey === 'pelvis_coxae') ||
        (enLow.includes('sacrum') && s.meshKey === 'sacrum') ||
        (enLow.includes('radius') && s.meshKey === 'radius_ulna_r') ||
        (enLow.includes('ulna') && s.meshKey === 'radius_ulna_r') ||
        (bone.g === 'Neurokranium' && s.meshKey === 'skull_cranium')
      ) {
        return s;
      }
    }
    return dbRegion.structures[0] || null;
  };

  useEffect(() => {
    if (!initialStructureSlug) return;
    for (const r of regions) {
      const st = r.structures.find((s) => s.slug === initialStructureSlug);
      if (st) {
        const idx = REGION_SLUG_TO_INDEX[r.slug] ?? 0;
        const matchedBone =
          EPITOME_BONES.find(
            (b) =>
              b.r === idx &&
              (b.name.toLowerCase().includes(st.nameLatin.toLowerCase().split(' ')[0]) ||
                b.label.toLowerCase().includes(st.nameId.toLowerCase().split(' ')[0]))
          ) || EPITOME_BONES.find((b) => b.r === idx);
        if (matchedBone) {
          setActiveBone(matchedBone);
          setExpandedRegionIdx(matchedBone.r);
          setActiveDbStructure(st);
          setPanelOpen(true);
          setMobileSheetExpanded(true);
        }
        onClearInitialStructure?.();
        return;
      }
    }
  }, [initialStructureSlug, regions, onClearInitialStructure]);

  const handleSelectBone = async (bone: EpitomeBone) => {
    setShoulderMode(false);
    setActiveBone(bone);
    setExpandedRegionIdx(bone.r);
    setActiveLandmarkId(null);
    setPanelOpen(true);
    setMobileSheetExpanded(true);

    const dbStruct = findMatchingDbStructure(bone);
    setActiveDbStructure(dbStruct);
    if (dbStruct && !isStructureCompleted(dbStruct)) {
      setLocalCompleted((prev) => ({ ...prev, [dbStruct.id]: true }));
      try {
        await apiRequest(`/progress/${dbStruct.id}`, {
          method: 'PUT',
          body: JSON.stringify({ status: 'VIEWED' }),
        });
        void onRefreshAtlas();
      } catch {
        // non-blocking
      }
    }
  };

  const handleToggleBookmark = async (structure: AnatomicalStructure) => {
    const nextVal = !isStructureBookmarked(structure);
    setLocalBookmarked((prev) => ({ ...prev, [structure.id]: nextVal }));
    try {
      await apiRequest(`/progress/${structure.id}`, {
        method: 'PUT',
        body: JSON.stringify({ isBookmarked: nextVal }),
      });
      void onRefreshAtlas();
    } catch {
      // ignore
    }
  };

  const handleSelectRegionFrom3D = (region: Region) => {
    const idx = REGION_SLUG_TO_INDEX[region.slug] ?? 0;
    setShoulderMode(false);
    setActiveBone(null);
    setActiveDbStructure(null);
    setExpandedRegionIdx(idx);
    setPanelOpen(true);
    setMobileSheetExpanded(true);
  };

  const handleSelectMeshFrom3D = (
    meshKey: string,
    _regionGroup?: string,
    boneNodeName?: string
  ) => {
    if (shoulderMode) {
      if (meshKey === 'clavicle_r') {
        setShoulderBoneTab('C');
        setShoulderGroupIdx(0);
        setSelectedShoulderLandmark(EPITOME_CLAVICLE_15[0]);
      } else if (meshKey === 'scapula_r') {
        setShoulderBoneTab('S');
        setShoulderGroupIdx(0);
        setSelectedShoulderLandmark(EPITOME_SCAPULA_27[0]);
      } else if (meshKey === 'humerus_r') {
        setShoulderBoneTab('H');
        setShoulderGroupIdx(0);
        setSelectedShoulderLandmark(EPITOME_HUMERUS_27[0]);
      }
      setPanelOpen(true);
      setMobileSheetExpanded(true);
      return;
    }

    if (boneNodeName) {
      const exact = findEpitomeBoneByNode(boneNodeName);
      if (exact) {
        handleSelectBone(exact);
        return;
      }
    }

    // Fallback: match by region
    for (const r of regions) {
      const s = r.structures.find((st) => st.meshKey === meshKey);
      if (s) {
        const idx = REGION_SLUG_TO_INDEX[r.slug] ?? 0;
        setExpandedRegionIdx(idx);
        setPanelOpen(true);
        setMobileSheetExpanded(true);
        return;
      }
    }
  };

  const openShoulderComplex = (initialBone: ShoulderBoneKey = 'S', landmark?: ShoulderLandmark) => {
    setShoulderMode(true);
    setActiveBone(null);
    setActiveDbStructure(null);
    setShoulderJointFocus('all');
    setShoulderSoloBone(null);
    setHiddenShoulderBones([]);
    setShoulderBoneTab(initialBone);
    if (landmark) {
      setShoulderGroupIdx(landmark.group);
      setSelectedShoulderLandmark(landmark);
    } else {
      setShoulderGroupIdx(0);
      setSelectedShoulderLandmark(
        initialBone === 'S'
          ? EPITOME_SCAPULA_27[0]
          : initialBone === 'C'
            ? EPITOME_CLAVICLE_15[0]
            : EPITOME_HUMERUS_27[0]
      );
    }
    setPanelOpen(true);
    setMobileSheetExpanded(true);
  };

  const jumpToShoulderLandmarkByGlobalIndex = (globalIdx: number, facetIdx?: number) => {
    const lm = EPITOME_SHOULDER_69[globalIdx];
    if (!lm) return;
    setShoulderMode(true);
    setShoulderSoloBone(null);
    setShoulderJointFocus('all');
    setShoulderBoneTab(lm.bone);
    setShoulderGroupIdx(lm.group);
    setSelectedShoulderLandmark(lm);
    if (typeof facetIdx === 'number') setSelectedFacetIdx(facetIdx);
  };

  const toggleShoulderBoneVisibility = (key: ShoulderBoneKey) => {
    setShoulderSoloBone(null);
    setHiddenShoulderBones((prev) => {
      if (prev.includes(key)) return prev.filter((k) => k !== key);
      if (prev.length >= 2) return prev; // keep at least 1 bone visible
      return [...prev, key];
    });
  };

  // Search across all 199 bones + all 69 shoulder landmarks
  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return null;
    const bones = EPITOME_BONES.filter(
      (b) =>
        b.name.toLowerCase().includes(q) ||
        b.label.toLowerCase().includes(q) ||
        b.en.toLowerCase().includes(q) ||
        b.g.toLowerCase().includes(q) ||
        b.hint.toLowerCase().includes(q) ||
        b.id.toLowerCase().includes(q)
    ).slice(0, 28);

    const landmarks = EPITOME_SHOULDER_69.filter(
      (lm) =>
        lm.name.toLowerCase().includes(q) ||
        lm.alias.toLowerCase().includes(q) ||
        lm.note.toLowerCase().includes(q) ||
        lm.ta.toLowerCase().includes(q) ||
        lm.synonyms.some((syn) => syn.toLowerCase().includes(q))
    ).slice(0, 18);

    return { bones, landmarks };
  }, [searchQuery]);

  const activeShoulderList = useMemo(() => {
    const pool =
      shoulderBoneTab === 'S'
        ? EPITOME_SCAPULA_27
        : shoulderBoneTab === 'C'
          ? EPITOME_CLAVICLE_15
          : EPITOME_HUMERUS_27;
    return pool.filter((item) => item.group === shoulderGroupIdx);
  }, [shoulderBoneTab, shoulderGroupIdx]);

  const activeBoneSubgroups = useMemo(() => {
    if (expandedRegionIdx === null) return [];
    return getBoneSubgroups(expandedRegionIdx);
  }, [expandedRegionIdx]);

  const viewportHint = shoulderMode
    ? shoulderSoloBone
      ? `${EPITOME_SHOULDER_COPY.bones[shoulderSoloBone].title} · Fokus bidang sendi`
      : selectedShoulderLandmark
        ? `${selectedShoulderLandmark.name} (${selectedShoulderLandmark.alias})`
        : 'Kompleks bahu kanan · 3 tulang · 2 sendi · 69 penanda'
    : activeBone
      ? `${activeBone.name}${activeBone.side ? ` (${activeBone.side})` : ''} · ${activeBone.label}`
      : 'Klik tulang mana saja di 3D · 6 regio · 199 entri';

  return (
    <div className="relative h-[calc(100dvh-3.5rem)] w-full overflow-hidden bg-botanical-950 sm:h-[calc(100vh-4rem)]">
      {/* FULL-SCREEN 3D STAGE */}
      <AnatomyViewport
        mode={shoulderMode ? 'shoulder' : 'skeleton'}
        shoulderJointFocus={shoulderJointFocus}
        shoulderSoloBone={shoulderSoloBone}
        customDirectionOverride={currentRefDirection}
        showCartilage={showCartilage}
        onToggleCartilage={() => setShowCartilage((prev) => !prev)}
        sideLight={sideLight}
        onToggleSideLight={() => setSideLight((prev) => !prev)}
        regions={regions}
        activeRegionSlug={activeRegionSlug}
        activeStructure={null}
        activeBoneNodes={activeBoneNodes}
        activeLandmarkId={activeLandmarkId}
        hoveredLandmarkId={hoveredLandmarkId}
        hoveredRegionSlug={hoveredRegionSlug}
        renderMode={renderMode}
        onRenderModeChange={setRenderMode}
        hiddenMeshKeys={hiddenMeshKeys}
        explodedFactor={explodedFactor}
        panelOpen={panelOpen}
        mobileSheetExpanded={mobileSheetExpanded}
        onTogglePanel={() => setPanelOpen((prev) => !prev)}
        onSelectRegion={handleSelectRegionFrom3D}
        onSelectMesh={handleSelectMeshFrom3D}
        onSelectLandmark={(lm) => setActiveLandmarkId(lm.id)}
        interactiveHint={viewportHint}
      />

      {/* FLOATING DRAWER (Desktop right card + Mobile expandable bottom sheet) */}
      <aside
        className={`fixed inset-x-2.5 bottom-16 z-30 flex flex-col overflow-hidden rounded-2xl border border-ivory-200/90 bg-ivory-100/95 shadow-2xl backdrop-blur-xl transition-all duration-300 lg:absolute lg:inset-x-auto lg:bottom-5 lg:right-5 lg:top-5 lg:w-[430px] lg:rounded-3xl ${
          panelOpen
            ? mobileSheetExpanded
              ? 'h-[62dvh] lg:h-auto lg:translate-x-0 lg:opacity-100'
              : 'h-[98px] lg:h-auto lg:translate-x-0 lg:opacity-100'
            : 'pointer-events-none translate-y-6 opacity-0 lg:translate-x-[460px] lg:translate-y-0'
        }`}
      >
        {/* Mobile Drag Handle Bar */}
        <button
          type="button"
          onClick={() => setMobileSheetExpanded((prev) => !prev)}
          className="flex shrink-0 items-center justify-between border-b border-ivory-200 bg-white/80 px-4 py-2.5 lg:hidden"
        >
          <div className="flex min-w-0 items-center gap-2">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-teal-600" />
            <span className="truncate text-xs font-semibold text-botanical-900">
              {shoulderMode
                ? 'Kompleks bahu kanan · 69 penanda'
                : activeBone
                  ? `${activeBone.name} · ${activeBone.label}`
                  : 'Atlas tulang · 6 regio · 199 entri'}
            </span>
          </div>
          <span className="flex shrink-0 items-center gap-1 text-[11px] font-medium text-teal-700">
            {mobileSheetExpanded ? 'Tutup' : 'Buka Atlas'}
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform ${
                mobileSheetExpanded ? '' : 'rotate-180'
              }`}
            />
          </span>
        </button>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-4 py-3.5 sm:px-5 sm:py-4">
          {/* Top Search Bar */}
          <div className="relative mb-3.5">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onFocus={() => setMobileSheetExpanded(true)}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama tulang, regio, atau 69 penanda bahu..."
              className="w-full rounded-xl border border-ivory-200 bg-white py-2.5 pl-10 pr-10 text-sm text-botanical-950 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-ivory-100 hover:text-botanical-900"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : (
              <kbd className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 rounded-md border border-ivory-200 bg-ivory-50 px-1.5 py-0.5 text-[10px] font-medium text-slate-500 sm:inline">
                /
              </kbd>
            )}
          </div>

          {/* SEARCH RESULTS */}
          {searchResults ? (
            <div className="space-y-4">
              <div>
                <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Atlas Tulang ({searchResults.bones.length} hasil dari 199 entri)
                </p>
                {searchResults.bones.length === 0 ? (
                  <p className="rounded-xl border border-ivory-200 bg-white p-3 text-xs text-slate-500">
                    Tidak ada tulang yang cocok dengan &ldquo;{searchQuery}&rdquo;.
                  </p>
                ) : (
                  <div className="space-y-1">
                    {searchResults.bones.map((bone) => (
                      <button
                        key={bone.id}
                        type="button"
                        onClick={() => {
                          setSearchQuery('');
                          handleSelectBone(bone);
                        }}
                        className="flex w-full items-center justify-between rounded-xl border border-ivory-200 bg-white px-3 py-2 text-left transition hover:border-teal-500 hover:bg-teal-50/40"
                      >
                        <div className="min-w-0 pr-2">
                          <div className="truncate text-xs font-semibold text-botanical-950">
                            {bone.name}
                            {bone.side && (
                              <span className="ml-1.5 rounded bg-ivory-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                                {bone.side}
                              </span>
                            )}
                          </div>
                          <div className="truncate text-[11px] text-slate-500">
                            {bone.label} · {EPITOME_REGIONS[bone.r]?.name} · {bone.g}
                          </div>
                        </div>
                        <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {searchResults.landmarks.length > 0 && (
                <div>
                  <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-teal-700">
                    Kompleks Bahu Kanan · 69 Penanda ({searchResults.landmarks.length})
                  </p>
                  <div className="space-y-1">
                    {searchResults.landmarks.map((lm) => (
                      <button
                        key={lm.uid}
                        type="button"
                        onClick={() => {
                          setSearchQuery('');
                          openShoulderComplex(lm.bone, lm);
                        }}
                        className="flex w-full items-center justify-between rounded-xl border border-teal-200/80 bg-teal-50/50 px-3 py-2 text-left transition hover:border-teal-500"
                      >
                        <div className="min-w-0 pr-2">
                          <div className="truncate text-xs font-semibold text-botanical-950">
                            {lm.name}
                          </div>
                          <div className="truncate text-[11px] text-slate-600">
                            {lm.alias} ·{' '}
                            {lm.bone === 'S'
                              ? 'Scapula'
                              : lm.bone === 'C'
                                ? 'Clavicula'
                                : 'Humerus'}{' '}
                            · {lm.groupName}
                          </div>
                        </div>
                        <span className="shrink-0 rounded bg-white px-1.5 py-0.5 text-[10px] font-semibold text-teal-700">
                          TA2 {lm.ta}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : shoulderMode ? (
            /* ================= KOMPLEKS BAHU KANAN (3 TULANG · 2 SENDI · 69 PENANDA) ================= */
            <div className="space-y-3.5">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => {
                    setShoulderMode(false);
                    setShoulderSoloBone(null);
                    setShoulderJointFocus('all');
                    setExplodedFactor(0);
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-botanical-800 hover:text-teal-700"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Kembali ke Atlas tulang
                </button>
                <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-[10px] font-semibold text-teal-800">
                  3 tulang · 2 sendi · 69 penanda
                </span>
              </div>

              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-gold-600">
                  — KOMPLEKS BAHU KANAN
                </p>
                <h2 className="mt-0.5 font-serif text-xl font-bold text-botanical-950">
                  {shoulderJointFocus === 'all'
                    ? EPITOME_SHOULDER_COPY.all.title
                    : EPITOME_SHOULDER_COPY[shoulderJointFocus].title}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  {shoulderJointFocus === 'all'
                    ? EPITOME_SHOULDER_COPY.all.description
                    : EPITOME_SHOULDER_COPY[shoulderJointFocus].description}
                </p>
              </div>

              {/* Sendi Tabs: Semua | Sendi AC | Sendi GH | Sendi SC */}
              <div className="grid grid-cols-4 gap-1 rounded-xl border border-ivory-200 bg-white p-1">
                {(
                  [
                    { id: 'all', label: 'Semua' },
                    { id: 'AC', label: 'Sendi AC' },
                    { id: 'GH', label: 'Sendi GH' },
                    { id: 'SC', label: 'Sendi SC' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setShoulderJointFocus(tab.id);
                      setShoulderSoloBone(null);
                      if (tab.id === 'AC') setShoulderRefViewId('ac_superior');
                      else if (tab.id === 'GH') setShoulderRefViewId('gh_lateral');
                      else if (tab.id === 'SC') setShoulderRefViewId('anterior');
                      else setShoulderRefViewId('free');
                    }}
                    className={`rounded-lg py-1.5 text-[11px] font-semibold transition ${
                      shoulderJointFocus === tab.id
                        ? 'bg-botanical-950 text-white shadow-sm'
                        : 'text-slate-600 hover:bg-ivory-100'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Paired Joint Surfaces (Exact Epitome Solo Surface Buttons!) */}
              {shoulderJointFocus !== 'all' && (
                <div className="rounded-xl border border-teal-200/80 bg-teal-50/50 p-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {EPITOME_SHOULDER_COPY[shoulderJointFocus].surfaces.map((surf) => (
                      <button
                        key={surf.label}
                        type="button"
                        onClick={() => {
                          setShoulderSoloBone(surf.key);
                          setShoulderBoneTab(surf.key);
                          const lm = EPITOME_SHOULDER_69[surf.landmarkIndex];
                          if (lm) {
                            setShoulderGroupIdx(lm.group);
                            setSelectedShoulderLandmark(lm);
                          }
                        }}
                        className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                          shoulderSoloBone === surf.key
                            ? 'border-botanical-950 bg-botanical-950 text-white'
                            : 'border-teal-200 bg-white text-botanical-900 hover:border-teal-500'
                        }`}
                      >
                        {surf.label}
                      </button>
                    ))}
                    {shoulderSoloBone && (
                      <button
                        type="button"
                        onClick={() => setShoulderSoloBone(null)}
                        className="rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-900"
                      >
                        Pasangan
                      </button>
                    )}
                  </div>
                  {EPITOME_REFERENCES[EPITOME_SHOULDER_COPY[shoulderJointFocus].refKey] && (
                    <a
                      href={EPITOME_REFERENCES[EPITOME_SHOULDER_COPY[shoulderJointFocus].refKey].url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-teal-800 hover:underline"
                    >
                      {EPITOME_REFERENCES[EPITOME_SHOULDER_COPY[shoulderJointFocus].refKey].title}
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              )}

              {/* Camera Angle + Cartilage + Exploded Slider */}
              <div className="rounded-xl border border-ivory-200 bg-white p-3 space-y-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={shoulderRefViewId}
                    onChange={(e) => setShoulderRefViewId(e.target.value)}
                    className="flex-1 rounded-lg border border-ivory-200 bg-ivory-50 px-2.5 py-1.5 text-[11px] font-medium text-botanical-900 outline-none focus:border-teal-600"
                  >
                    <option value="free">Sudut pandang bebas</option>
                    {SHOULDER_REFERENCE_VIEWS.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.label}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => setShowCartilage((prev) => !prev)}
                    className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition ${
                      showCartilage
                        ? 'border-teal-500 bg-teal-50 text-teal-800'
                        : 'border-ivory-200 bg-ivory-50 text-slate-500'
                    }`}
                  >
                    Kartilago: {showCartilage ? 'ON' : 'OFF'}
                  </button>
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between text-[11px] font-medium text-botanical-900">
                    <span>Pemisahan ilustrasi ({Math.round(explodedFactor * 100)}%)</span>
                    <button
                      type="button"
                      disabled={Boolean(shoulderSoloBone)}
                      onClick={() => setExplodedFactor((prev) => (prev > 0.1 ? 0 : 0.72))}
                      className="font-semibold text-teal-700 hover:underline disabled:opacity-40"
                    >
                      {explodedFactor > 0.1 ? 'Satukan' : 'Pisahkan'}
                    </button>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.01}
                    disabled={Boolean(shoulderSoloBone)}
                    value={explodedFactor}
                    onChange={(e) => setExplodedFactor(parseFloat(e.target.value))}
                    className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-ivory-200 accent-teal-600 disabled:opacity-40"
                  />
                </div>
              </div>

              {/* 3 Bones Visibility List (Clavicula, Scapula, Humerus) */}
              <div className="space-y-1.5">
                {(['C', 'S', 'H'] as const).map((k) => {
                  const info = EPITOME_SHOULDER_COPY.bones[k];
                  const isHidden = hiddenShoulderBones.includes(k);
                  const isSelectedBone = shoulderBoneTab === k;
                  return (
                    <div
                      key={k}
                      className={`flex items-center gap-1.5 rounded-xl border p-1.5 transition ${
                        isSelectedBone
                          ? 'border-teal-500 bg-teal-50/60'
                          : 'border-ivory-200 bg-white'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => toggleShoulderBoneVisibility(k)}
                        title={isHidden ? 'Tampilkan tulang' : 'Sembunyikan tulang'}
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition ${
                          isHidden
                            ? 'border-ivory-200 bg-ivory-50 text-slate-400'
                            : 'border-teal-200 bg-white text-teal-700 hover:bg-teal-50'
                        }`}
                      >
                        {isHidden ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setShoulderBoneTab(k);
                          setShoulderGroupIdx(0);
                          setShoulderSoloBone(null);
                          setSelectedShoulderLandmark(
                            k === 'S'
                              ? EPITOME_SCAPULA_27[0]
                              : k === 'C'
                                ? EPITOME_CLAVICLE_15[0]
                                : EPITOME_HUMERUS_27[0]
                          );
                        }}
                        className="flex flex-1 items-center justify-between px-1.5 text-left"
                      >
                        <div>
                          <div className="text-xs font-bold text-botanical-950">{info.title}</div>
                          <div className="text-[11px] text-slate-500">{info.subtitle}</div>
                        </div>
                        <ChevronRight className="h-4 w-4 text-slate-400" />
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* 5 Jalur Otot (Teaching Paths: Origo -> Insersi) */}
              <div className="rounded-xl border border-ivory-200 bg-white p-3">
                <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  Jalur Otot (Origo → Insersi)
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {EPITOME_MUSCLE_PATHS.map((mp) => (
                    <button
                      key={mp.muscle}
                      type="button"
                      onClick={() => jumpToShoulderLandmarkByGlobalIndex(mp.originIndex, mp.facetIndex)}
                      className="rounded-lg border border-ivory-200 bg-ivory-50 px-2 py-1 text-[11px] font-medium text-botanical-900 transition hover:border-teal-500 hover:bg-teal-50"
                    >
                      {mp.muscle}
                    </button>
                  ))}
                </div>
              </div>

              {/* Active Bone Landmarks (All 69 TA2 Landmarks!) */}
              <div className="rounded-2xl border border-ivory-200 bg-white p-3.5 space-y-3">
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold text-botanical-950">
                      {EPITOME_SHOULDER_COPY.bones[shoulderBoneTab].title}
                    </h3>
                    <span className="text-[10px] font-medium text-teal-700">
                      {shoulderBoneTab === 'C' ? '15 penanda' : '27 penanda'}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-slate-600">
                    {EPITOME_SHOULDER_COPY.bones[shoulderBoneTab].description}
                  </p>
                </div>

                {/* Group Tabs (Bilah/Prosesus/Insersi | Medial/Lateral/Otot | Proksimal/Batang/Distal) */}
                <div className="grid grid-cols-3 gap-1 rounded-lg bg-ivory-100 p-1">
                  {EPITOME_SHOULDER_COPY.bones[shoulderBoneTab].tabs.map((tabLabel, idx) => (
                    <button
                      key={tabLabel}
                      type="button"
                      onClick={() => {
                        setShoulderGroupIdx(idx);
                        const list = (
                          shoulderBoneTab === 'S'
                            ? EPITOME_SCAPULA_27
                            : shoulderBoneTab === 'C'
                              ? EPITOME_CLAVICLE_15
                              : EPITOME_HUMERUS_27
                        ).filter((item) => item.group === idx);
                        if (list[0]) setSelectedShoulderLandmark(list[0]);
                      }}
                      className={`rounded-md py-1.5 text-[11px] font-semibold transition ${
                        shoulderGroupIdx === idx
                          ? 'bg-white text-botanical-950 shadow-sm'
                          : 'text-slate-600 hover:text-botanical-900'
                      }`}
                    >
                      {tabLabel}
                    </button>
                  ))}
                </div>

                {/* Selected Landmark Detail Box */}
                {selectedShoulderLandmark &&
                  selectedShoulderLandmark.bone === shoulderBoneTab && (
                    <div className="rounded-xl border border-teal-200 bg-teal-50/60 p-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-xs font-bold text-botanical-950">
                            {selectedShoulderLandmark.name}
                          </div>
                          <div className="text-[11px] font-medium text-teal-800">
                            {selectedShoulderLandmark.alias}
                          </div>
                        </div>
                        <span className="shrink-0 rounded-md bg-white px-2 py-0.5 text-[10px] font-bold text-teal-800 shadow-sm">
                          TA2 {selectedShoulderLandmark.ta}
                        </span>
                      </div>
                      <p className="mt-2 text-xs leading-relaxed text-slate-700">
                        {selectedShoulderLandmark.note}
                      </p>
                      {selectedShoulderLandmark.synonyms.length > 0 && (
                        <p className="mt-1.5 text-[10px] text-slate-500">
                          Sinonim: {selectedShoulderLandmark.synonyms.join(', ')}
                        </p>
                      )}

                      {/* 3 Rotator Cuff Facets under Tuberculum majus (TA2 1184) */}
                      {selectedShoulderLandmark.ta === '1184' && (
                        <div className="mt-2.5 rounded-lg border border-teal-200/80 bg-white p-2.5">
                          <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-teal-700">
                            3 Faset Insersi Manset Rotator
                          </p>
                          <div className="grid grid-cols-3 gap-1">
                            {EPITOME_FACETS_3.map((f, idx) => (
                              <button
                                key={f.caption}
                                type="button"
                                onClick={() => setSelectedFacetIdx(idx)}
                                className={`rounded-md px-1.5 py-1 text-[10px] font-semibold transition ${
                                  selectedFacetIdx === idx
                                    ? 'bg-botanical-950 text-white'
                                    : 'bg-ivory-100 text-botanical-900'
                                }`}
                              >
                                {f.caption.replace('Faset ', '')}
                              </button>
                            ))}
                          </div>
                          <div className="mt-2 text-[11px]">
                            <span className="font-bold text-botanical-950">
                              {EPITOME_FACETS_3[selectedFacetIdx].alias}
                            </span>
                            <p className="mt-0.5 text-slate-600">
                              {EPITOME_FACETS_3[selectedFacetIdx].note}
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                {/* Landmark List for Active Bone + Group */}
                <div className="max-h-[260px] space-y-1 overflow-y-auto pr-0.5">
                  {activeShoulderList.map((lm, idx) => {
                    const isActive = selectedShoulderLandmark?.uid === lm.uid;
                    return (
                      <button
                        key={lm.uid}
                        type="button"
                        onClick={() => setSelectedShoulderLandmark(lm)}
                        className={`flex w-full items-center justify-between rounded-lg border px-2.5 py-2 text-left transition ${
                          isActive
                            ? 'border-teal-600 bg-teal-50/80'
                            : 'border-ivory-200 bg-ivory-50/50 hover:border-teal-300 hover:bg-white'
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <span
                            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                              isActive
                                ? 'bg-botanical-950 text-cyanGlow-400'
                                : 'bg-white text-slate-500'
                            }`}
                          >
                            {idx + 1}
                          </span>
                          <div className="min-w-0">
                            <div className="truncate text-xs font-semibold text-botanical-950">
                              {lm.name}
                            </div>
                            <div className="truncate text-[10px] text-slate-500">{lm.alias}</div>
                          </div>
                        </div>
                        <span className="ml-2 shrink-0 text-[10px] font-medium text-slate-400">
                          {lm.ta}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : activeBone ? (
            /* ================= INDIVIDUAL BONE DETAIL (OUT OF 199 ENTRIES) ================= */
            <div className="space-y-3.5">
              <button
                type="button"
                onClick={() => {
                  setActiveBone(null);
                  setActiveDbStructure(null);
                }}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-botanical-800 hover:text-teal-700"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Kembali ke {EPITOME_REGIONS[activeBone.r]?.name}
              </button>

              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-gold-600">
                    — {EPITOME_REGIONS[activeBone.r]?.name} · {activeBone.g}
                  </p>
                  <h2 className="mt-0.5 font-serif text-xl font-bold leading-tight text-botanical-950">
                    {activeBone.name}
                  </h2>
                  <p className="text-sm font-medium text-teal-800">
                    {activeBone.label}
                    {activeBone.side ? ` · Sisi ${activeBone.side}` : ''}
                  </p>
                  <p className="text-xs italic text-slate-500">{activeBone.en}</p>
                </div>

                {activeDbStructure && (
                  <button
                    type="button"
                    onClick={() => handleToggleBookmark(activeDbStructure)}
                    title={
                      isStructureBookmarked(activeDbStructure)
                        ? 'Hapus penanda belajar'
                        : 'Tandai untuk dipelajari lagi'
                    }
                    className={`rounded-xl border p-2 transition ${
                      isStructureBookmarked(activeDbStructure)
                        ? 'border-gold-500 bg-gold-500/15 text-gold-600'
                        : 'border-ivory-200 bg-white text-slate-400 hover:text-botanical-900'
                    }`}
                  >
                    <Bookmark
                      className="h-4 w-4"
                      fill={isStructureBookmarked(activeDbStructure) ? 'currentColor' : 'none'}
                    />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap gap-1.5">
                <span className="rounded-full bg-ivory-200/80 px-2.5 py-0.5 text-[11px] font-medium text-botanical-900">
                  {activeBone.id}
                </span>
                <span className="rounded-full bg-ivory-200/80 px-2.5 py-0.5 text-[11px] font-medium text-botanical-900">
                  {activeBone.g}
                </span>
                {activeBone.side && (
                  <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-medium text-teal-800">
                    {activeBone.side}
                  </span>
                )}
                {activeDbStructure && isStructureCompleted(activeDbStructure) && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-semibold text-teal-700">
                    <CheckCircle2 className="h-3 w-3" /> Dipelajari
                  </span>
                )}
              </div>

              {/* Shortcut to Kompleks Bahu Kanan if user clicked Clavicula, Scapula, or Humerus */}
              {(activeBone.en.toLowerCase().includes('scapula') ||
                activeBone.en.toLowerCase().includes('clavicle') ||
                activeBone.en.toLowerCase().includes('humerus')) && (
                <button
                  type="button"
                  onClick={() =>
                    openShoulderComplex(
                      activeBone.en.toLowerCase().includes('clavicle')
                        ? 'C'
                        : activeBone.en.toLowerCase().includes('humerus')
                          ? 'H'
                          : 'S'
                    )
                  }
                  className="flex w-full items-center justify-between rounded-xl bg-botanical-950 px-3.5 py-3 text-left text-white shadow-md transition hover:bg-botanical-900"
                >
                  <div>
                    <div className="text-xs font-bold">Buka Modul Detail Kompleks Bahu</div>
                    <div className="text-[11px] text-cyanGlow-400">
                      Lihat 69 penanda TA2, sendi AC/GH & perlekatan otot
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 text-cyanGlow-400" />
                </button>
              )}

              {/* Rich Notes from PostgreSQL DB */}
              {activeDbStructure && (
                <div className="space-y-2.5">
                  <div className="rounded-xl border border-ivory-200 bg-white p-3.5">
                    <div className="mb-1 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      <BookOpen className="h-3.5 w-3.5 text-teal-700" />
                      Ringkasan Anatomi & Fungsi
                    </div>
                    <p className="text-xs leading-relaxed text-slate-700">
                      {activeDbStructure.description}
                    </p>
                  </div>

                  {activeDbStructure.articulation && (
                    <div className="rounded-xl border border-ivory-200 bg-white p-3.5">
                      <div className="mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        Persendian & Hubungan
                      </div>
                      <p className="text-xs leading-relaxed text-slate-700">
                        {activeDbStructure.articulation}
                      </p>
                    </div>
                  )}

                  {activeDbStructure.clinicalNotes && (
                    <div className="rounded-xl border border-teal-200/80 bg-teal-50/50 p-3.5">
                      <div className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-botanical-900">
                        <Stethoscope className="h-3.5 w-3.5 text-teal-700" />
                        Korelasi Klinis & Info Kesehatan
                      </div>
                      <p className="text-xs leading-relaxed text-slate-700">
                        {activeDbStructure.clinicalNotes}
                      </p>
                    </div>
                  )}

                  {activeDbStructure.landmarks.length > 0 && (
                    <div>
                      <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        Penanda Utama ({activeDbStructure.landmarks.length})
                      </p>
                      <div className="space-y-1.5">
                        {activeDbStructure.landmarks.map((lm, idx) => (
                          <button
                            key={lm.id}
                            type="button"
                            onMouseEnter={() => setHoveredLandmarkId(lm.id)}
                            onMouseLeave={() => setHoveredLandmarkId(null)}
                            onClick={() => setActiveLandmarkId(lm.id)}
                            className={`flex w-full items-start gap-2.5 rounded-xl border p-2.5 text-left transition ${
                              activeLandmarkId === lm.id
                                ? 'border-teal-600 bg-teal-50/70'
                                : 'border-ivory-200 bg-white hover:border-teal-400'
                            }`}
                          >
                            <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-ivory-200 text-[10px] font-bold text-botanical-900">
                              {idx + 1}
                            </span>
                            <div>
                              <div className="text-xs font-semibold text-botanical-950">
                                {lm.nameId}{' '}
                                <span className="font-normal italic text-slate-500">
                                  ({lm.nameLatin})
                                </span>
                              </div>
                              <p className="mt-0.5 text-[11px] leading-relaxed text-slate-600">
                                {lm.description}
                              </p>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Quick sibling bones in the same subgroup */}
              <div className="rounded-xl border border-ivory-200 bg-white p-3">
                <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Tulang Lain di {activeBone.g}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {EPITOME_BONES.filter(
                    (b) => b.r === activeBone.r && b.g === activeBone.g
                  ).map((sib) => (
                    <button
                      key={sib.id}
                      type="button"
                      onClick={() => handleSelectBone(sib)}
                      className={`rounded-lg border px-2 py-1 text-[11px] font-medium transition ${
                        sib.id === activeBone.id
                          ? 'border-botanical-950 bg-botanical-950 text-white'
                          : 'border-ivory-200 bg-ivory-50 text-botanical-900 hover:border-teal-500'
                      }`}
                    >
                      {sib.name}
                      {sib.side ? ` (${sib.side[0]})` : ''}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            /* ================= HOME: ATLAS TULANG · 6 REGIO · 199 ENTRI ================= */
            <div>
              <div className="mb-3 flex items-end justify-between">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-gold-600">
                    — OSTEOLOGI · BODYPARTS3D
                  </p>
                  <h1 className="mt-0.5 font-serif text-2xl font-bold text-botanical-950">
                    Atlas tulang
                  </h1>
                </div>
                <span className="text-xs font-medium text-slate-500">
                  {EPITOME_REGIONS.length} regio · {EPITOME_BONES.length} entri
                </span>
              </div>

              {/* 6 Regions Accordion with Subgroups & All 199 Bones */}
              <div className="divide-y divide-ivory-200/80 overflow-hidden rounded-2xl border border-ivory-200 bg-white">
                {EPITOME_REGIONS.map((epReg) => {
                  const isExpanded = expandedRegionIdx === epReg.index;
                  const slug = REGION_INDEX_TO_SLUG[epReg.index] || epReg.slug;
                  return (
                    <div key={epReg.slug} className="transition">
                      <button
                        type="button"
                        onMouseEnter={() => setHoveredRegionSlug(slug)}
                        onMouseLeave={() => setHoveredRegionSlug(null)}
                        onClick={() => {
                          setExpandedRegionIdx(isExpanded ? null : epReg.index);
                          setMobileSheetExpanded(true);
                        }}
                        className={`flex w-full items-center gap-3 px-3.5 py-2.5 text-left transition ${
                          isExpanded ? 'bg-teal-50/75' : 'hover:bg-ivory-50'
                        }`}
                      >
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-ivory-100">
                          <RegionIcon slug={slug} className="h-7 w-7" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-sm font-semibold text-botanical-950">
                            {epReg.name}
                          </div>
                          <div className="truncate text-xs italic text-slate-500">
                            {epReg.latinName}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 text-slate-400">
                          <span className="text-xs font-semibold text-botanical-800">
                            {epReg.boneCount}
                          </span>
                          {isExpanded ? (
                            <ChevronDown className="h-4 w-4 text-teal-700" />
                          ) : (
                            <ChevronRight className="h-4 w-4" />
                          )}
                        </div>
                      </button>

                      {/* Expanded Subgroups & Bones (1-Click Bone Highlight!) */}
                      {isExpanded && (
                        <div className="space-y-2.5 border-t border-ivory-200/70 bg-ivory-50/80 px-3 py-3">
                          {activeBoneSubgroups.map(({ group, bones }) => (
                            <div key={group}>
                              <div className="mb-1.5 flex items-center justify-between">
                                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                                  {group}
                                </span>
                                <span className="text-[10px] text-slate-400">
                                  {bones.length} tulang
                                </span>
                              </div>
                              <div className="flex flex-wrap gap-1.5">
                                {bones.map((bone) => (
                                  <button
                                    key={bone.id}
                                    type="button"
                                    onClick={() => handleSelectBone(bone)}
                                    className="inline-flex items-center gap-1 rounded-lg border border-ivory-200 bg-white px-2 py-1 text-[11px] font-medium text-botanical-900 shadow-sm transition hover:border-teal-500 hover:bg-teal-50"
                                  >
                                    <span>{bone.name}</span>
                                    {bone.side && (
                                      <span className="rounded bg-ivory-100 px-1 text-[9px] font-semibold text-slate-500">
                                        {bone.side === 'Kanan' ? 'Ka' : 'Ki'}
                                      </span>
                                    )}
                                  </button>
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Kompleks Bahu Kanan Banner (Exact Epitome Anatomica Featured Card) */}
              <button
                type="button"
                onClick={() => openShoulderComplex('S')}
                className="group mt-3.5 flex w-full items-center justify-between rounded-2xl bg-botanical-950 px-4 py-3.5 text-left text-white shadow-lg transition hover:bg-botanical-900"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-500/20 text-cyanGlow-400">
                    <Layers className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold">Kompleks bahu kanan</div>
                    <div className="text-[11px] text-white/70">
                      3 tulang · 2 sendi · 69 penanda
                    </div>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-cyanGlow-400 transition-transform group-hover:translate-x-1" />
              </button>

              <p className="mt-3 flex items-center gap-1.5 text-[11px] text-slate-500">
                <Sparkles className="h-3.5 w-3.5 shrink-0 text-teal-600" />
                <span>
                  Tip: Ketuk langsung tulang pada 3D untuk memilih 1 dari 199 entri · Tekan{' '}
                  <kbd className="rounded border border-ivory-200 bg-white px-1 font-mono text-[10px]">
                    K
                  </kbd>{' '}
                  untuk kartilago.
                </span>
              </p>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
};
