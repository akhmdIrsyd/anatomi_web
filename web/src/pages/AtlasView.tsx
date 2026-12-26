import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  ExternalLink,
  Layers,
  Search,
  Stethoscope,
  X,
} from 'lucide-react';
import { AnatomicalStructure, AtlasSummary, Region, RenderMode } from '../types/anatomy';
import { AnatomyViewport, PartMarker3D } from '../components/three/AnatomyViewport';
import { RegionIcon } from '../components/RegionIcon';
import { apiRequest } from '../lib/api';
import { BonePartLandmark, getLandmarksForBone } from '../data/allRegionsLandmarks';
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

  const [panelOpen, setPanelOpen] = useState(true);
  const [mobileSheetExpanded, setMobileSheetExpanded] = useState(false);

  // Clean linear flow: Home (6 regions) -> Region (subgroups & bones) -> Bone Detail | OR Shoulder Complex (2 clean tabs)
  const [selectedRegionIdx, setSelectedRegionIdx] = useState<number | null>(null);
  const [activeSubgroupFilter, setActiveSubgroupFilter] = useState<string>('ALL');
  const [activeBone, setActiveBone] = useState<EpitomeBone | null>(null);
  const [boneDetailTab, setBoneDetailTab] = useState<'parts' | 'info'>('parts');
  const [selectedBonePart, setSelectedBonePart] = useState<BonePartLandmark | null>(null);
  const [activeDbStructure, setActiveDbStructure] = useState<AnatomicalStructure | null>(null);
  const [hoveredRegionSlug, setHoveredRegionSlug] = useState<string | null>(null);

  const [localBookmarked, setLocalBookmarked] = useState<Record<string, boolean>>({});
  const [localCompleted, setLocalCompleted] = useState<Record<string, boolean>>({});

  const [searchQuery, setSearchQuery] = useState('');
  const [renderMode, setRenderMode] = useState<RenderMode>('normal');
  const [showCartilage, setShowCartilage] = useState(true);
  const [sideLight, setSideLight] = useState(false);

  // Kompleks bahu kanan (clean 2-tab layout: 'joints' | 'landmarks')
  const [shoulderMode, setShoulderMode] = useState(false);
  const [shoulderSubTab, setShoulderSubTab] = useState<'joints' | 'landmarks'>('joints');
  const [explodedFactor, setExplodedFactor] = useState(0);
  const [shoulderJointFocus, setShoulderJointFocus] = useState<'all' | 'AC' | 'GH' | 'SC'>('all');
  const [shoulderSoloBone, setShoulderSoloBone] = useState<ShoulderBoneKey | null>(null);
  const [hiddenShoulderBones, setHiddenShoulderBones] = useState<ShoulderBoneKey[]>([]);
  const [shoulderBoneTab, setShoulderBoneTab] = useState<ShoulderBoneKey>('S');
  const [shoulderGroupIdx, setShoulderGroupIdx] = useState<number>(0);
  const [selectedShoulderLandmark, setSelectedShoulderLandmark] = useState<ShoulderLandmark>(
    EPITOME_SCAPULA_27[0]
  );
  const [selectedFacetIdx, setSelectedFacetIdx] = useState<number>(0);
  const [shoulderRefViewId, setShoulderRefViewId] = useState<string>('free');

  const isStructureBookmarked = (s: AnatomicalStructure) =>
    localBookmarked[s.id] !== undefined
      ? localBookmarked[s.id]
      : Boolean(s.userProgress?.isBookmarked);
  const isStructureCompleted = (s: AnatomicalStructure) =>
    localCompleted[s.id] !== undefined
      ? localCompleted[s.id]
      : s.userProgress?.status === 'VIEWED' || s.userProgress?.status === 'MASTERED';

  const activeRegionSlug =
    activeBone !== null
      ? REGION_INDEX_TO_SLUG[activeBone.r]
      : selectedRegionIdx !== null
        ? REGION_INDEX_TO_SLUG[selectedRegionIdx]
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
      if (shoulderSoloBone) return [EPITOME_SHOULDER_COPY.bones[shoulderSoloBone].nodeName];
      if (shoulderSubTab === 'joints') {
        if (shoulderJointFocus === 'AC') return ['right-clavicle', 'right-scapula'];
        if (shoulderJointFocus === 'GH') return ['right-scapula', 'right-humerus'];
        if (shoulderJointFocus === 'SC') return ['right-clavicle'];
        return [];
      }
      return [EPITOME_SHOULDER_COPY.bones[shoulderBoneTab].nodeName];
    }
    return activeBone ? activeBone.nodes : [];
  }, [shoulderMode, shoulderSubTab, shoulderSoloBone, shoulderJointFocus, shoulderBoneTab, activeBone]);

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
        if (searchQuery) setSearchQuery('');
        else if (shoulderMode) {
          setShoulderMode(false);
          setShoulderSoloBone(null);
          setShoulderJointFocus('all');
          setExplodedFactor(0);
        } else if (activeBone) {
          setActiveBone(null);
          setActiveDbStructure(null);
        } else if (selectedRegionIdx !== null) {
          setSelectedRegionIdx(null);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [searchQuery, shoulderMode, activeBone, selectedRegionIdx]);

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
          setSelectedRegionIdx(matchedBone.r);
          setActiveDbStructure(st);
          setPanelOpen(true);
          setMobileSheetExpanded(true);
        }
        onClearInitialStructure?.();
        return;
      }
    }
  }, [initialStructureSlug, regions, onClearInitialStructure]);

  const findMatchingDbStructure = (bone: EpitomeBone): AnatomicalStructure | null => {
    const regionSlug = REGION_INDEX_TO_SLUG[bone.r];
    const dbRegion = regions.find((r) => r.slug === regionSlug);
    if (!dbRegion) return null;
    const latinLow = bone.name.toLowerCase();
    const enLow = bone.en.toLowerCase();
    for (const s of dbRegion.structures) {
      const sl = s.nameLatin.toLowerCase();
      if (
        sl.includes(latinLow.split(' ')[0]) ||
        latinLow.includes(sl.split(' ')[0]) ||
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
        ((enLow.includes('radius') || enLow.includes('ulna')) && s.meshKey === 'radius_ulna_r') ||
        (bone.g === 'Neurokranium' && s.meshKey === 'skull_cranium')
      ) {
        return s;
      }
    }
    return dbRegion.structures[0] || null;
  };

  const activeBoneParts = useMemo(() => {
    if (!activeBone) return [];
    return getLandmarksForBone(activeBone);
  }, [activeBone]);

  const handleSelectBone = async (bone: EpitomeBone) => {
    setHoveredRegionSlug(null);
    setShoulderMode(false);
    setActiveBone(bone);
    setBoneDetailTab('parts');
    const parts = getLandmarksForBone(bone);
    setSelectedBonePart(parts[0] || null);
    setSelectedRegionIdx(bone.r);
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
    setSelectedRegionIdx(idx);
    setActiveSubgroupFilter('ALL');
    setPanelOpen(true);
    setMobileSheetExpanded(true);
  };

  const handleSelectMeshFrom3D = (
    meshKey: string,
    _regionGroup?: string,
    boneNodeName?: string
  ) => {
    if (shoulderMode) {
      const k: ShoulderBoneKey =
        meshKey === 'clavicle_r' ? 'C' : meshKey === 'humerus_r' ? 'H' : 'S';
      setShoulderBoneTab(k);
      setShoulderGroupIdx(0);
      setShoulderSubTab('landmarks');
      setSelectedShoulderLandmark(
        k === 'S' ? EPITOME_SCAPULA_27[0] : k === 'C' ? EPITOME_CLAVICLE_15[0] : EPITOME_HUMERUS_27[0]
      );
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
  };

  const openShoulderComplex = (
    initialBone: ShoulderBoneKey = 'S',
    tab: 'joints' | 'landmarks' = 'joints',
    landmark?: ShoulderLandmark
  ) => {
    setHoveredRegionSlug(null);
    setShoulderMode(true);
    setShoulderSubTab(tab);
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

  const toggleShoulderBoneVisibility = (key: ShoulderBoneKey) => {
    setShoulderSoloBone(null);
    setHiddenShoulderBones((prev) => {
      if (prev.includes(key)) return prev.filter((k) => k !== key);
      if (prev.length >= 2) return prev;
      return [...prev, key];
    });
  };

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return null;
    const bones = EPITOME_BONES.filter(
      (b) =>
        b.name.toLowerCase().includes(q) ||
        b.label.toLowerCase().includes(q) ||
        b.en.toLowerCase().includes(q) ||
        b.g.toLowerCase().includes(q) ||
        b.hint.toLowerCase().includes(q)
    ).slice(0, 20);
    const landmarks = EPITOME_SHOULDER_69.filter(
      (lm) =>
        lm.name.toLowerCase().includes(q) ||
        lm.alias.toLowerCase().includes(q) ||
        lm.note.toLowerCase().includes(q) ||
        lm.synonyms.some((syn) => syn.toLowerCase().includes(q))
    ).slice(0, 12);
    return { bones, landmarks };
  }, [searchQuery]);

  const regionSubgroups = useMemo(() => {
    if (selectedRegionIdx === null) return [];
    return getBoneSubgroups(selectedRegionIdx);
  }, [selectedRegionIdx]);

  const regionBoneList = useMemo(() => {
    if (selectedRegionIdx === null) return [];
    const list = EPITOME_BONES.filter((b) => b.r === selectedRegionIdx);
    if (activeSubgroupFilter === 'ALL') return list;
    return list.filter((b) => b.g === activeSubgroupFilter);
  }, [selectedRegionIdx, activeSubgroupFilter]);

  const activeBoneIdxInRegion = activeBone
    ? EPITOME_BONES.filter((b) => b.r === activeBone.r).findIndex((b) => b.id === activeBone.id)
    : -1;
  const activeRegionAllBones = activeBone ? EPITOME_BONES.filter((b) => b.r === activeBone.r) : [];

  const activeShoulderList = useMemo(() => {
    const pool =
      shoulderBoneTab === 'S'
        ? EPITOME_SCAPULA_27
        : shoulderBoneTab === 'C'
          ? EPITOME_CLAVICLE_15
          : EPITOME_HUMERUS_27;
    return pool.filter((item) => item.group === shoulderGroupIdx);
  }, [shoulderBoneTab, shoulderGroupIdx]);

  // Unified 3D part pins & active golden spotlight for BOTH Kompleks Bahu (69 penanda) AND ALL 199 bones across ALL 6 regions!
  const { partPins3D, activePartMarker3D } = useMemo<{
    partPins3D: PartMarker3D[];
    activePartMarker3D: PartMarker3D | null;
  }>(() => {
    if (shoulderMode && shoulderSubTab === 'landmarks') {
      const toMarker = (lm: ShoulderLandmark): PartMarker3D => ({
        id: lm.uid,
        name: lm.name,
        alias: lm.alias,
        nodeName: EPITOME_SHOULDER_COPY.bones[lm.bone].nodeName,
        normPos: lm.normPos,
        yaw: lm.yaw,
        pitch: lm.pitch,
      });
      return {
        partPins3D: activeShoulderList.map(toMarker),
        activePartMarker3D: toMarker(selectedShoulderLandmark),
      };
    }

    if (!shoulderMode && activeBone && activeBoneParts.length > 0) {
      const defaultNode = activeBone.nodes[0] || '';
      const toMarker = (p: BonePartLandmark): PartMarker3D => ({
        id: p.id,
        name: p.name,
        alias: p.alias,
        nodeName: p.nodeName || defaultNode,
        normPos: p.normPos,
        yaw: p.yaw,
        pitch: p.pitch,
      });
      return {
        partPins3D: activeBoneParts.slice(0, 12).map(toMarker),
        activePartMarker3D: selectedBonePart ? toMarker(selectedBonePart) : null,
      };
    }

    return { partPins3D: [], activePartMarker3D: null };
  }, [
    shoulderMode,
    shoulderSubTab,
    activeShoulderList,
    selectedShoulderLandmark,
    activeBone,
    activeBoneParts,
    selectedBonePart,
  ]);

  const viewportHint = shoulderMode
    ? shoulderSubTab === 'landmarks'
      ? `${selectedShoulderLandmark.name} · ${selectedShoulderLandmark.alias}`
      : 'Kompleks bahu kanan · 3 tulang · 2 sendi'
    : activeBone
      ? `${activeBone.name}${activeBone.side ? ` (${activeBone.side})` : ''} · ${activeBone.label}`
      : selectedRegionIdx !== null
        ? `${EPITOME_REGIONS[selectedRegionIdx].name} · ${EPITOME_REGIONS[selectedRegionIdx].boneCount} tulang`
        : 'Ketuk tulang pada 3D atau pilih regio';

  return (
    <div className="relative h-[calc(100dvh-3.5rem)] w-full overflow-hidden bg-botanical-950 sm:h-[calc(100vh-4rem)]">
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
        partPins={partPins3D}
        activePartMarker={activePartMarker3D}
        onSelectPartMarker={(part) => {
          if (shoulderMode) {
            const found = EPITOME_SHOULDER_69.find((lm) => lm.uid === part.id);
            if (found) {
              setShoulderBoneTab(found.bone);
              setShoulderGroupIdx(found.group);
              setSelectedShoulderLandmark(found);
            }
          } else {
            const found = activeBoneParts.find((p) => p.id === part.id);
            if (found) setSelectedBonePart(found);
          }
        }}
        hoveredRegionSlug={
          selectedRegionIdx === null && !activeBone && !shoulderMode ? hoveredRegionSlug : null
        }
        renderMode={renderMode}
        onRenderModeChange={setRenderMode}
        hiddenMeshKeys={hiddenMeshKeys}
        explodedFactor={explodedFactor}
        panelOpen={panelOpen}
        mobileSheetExpanded={mobileSheetExpanded}
        onTogglePanel={() => setPanelOpen((prev) => !prev)}
        onSelectRegion={handleSelectRegionFrom3D}
        onSelectMesh={handleSelectMeshFrom3D}
        interactiveHint={viewportHint}
      />

      {/* ARCHIVAL MINIMALIST FLOATING DRAWER */}
      <aside
        className={`fixed inset-x-2.5 bottom-16 z-30 flex flex-col overflow-hidden rounded-2xl border border-black/[0.08] bg-[#faf8f4]/96 shadow-[0_24px_60px_rgba(3,18,22,0.42)] backdrop-blur-xl transition-all duration-300 lg:absolute lg:inset-x-auto lg:bottom-5 lg:right-5 lg:top-5 lg:w-[392px] lg:rounded-[26px] ${
          panelOpen
            ? mobileSheetExpanded
              ? 'h-[62dvh] lg:h-auto lg:translate-x-0 lg:opacity-100'
              : 'h-[88px] lg:h-auto lg:translate-x-0 lg:opacity-100'
            : 'pointer-events-none translate-y-6 opacity-0 lg:translate-x-[430px] lg:translate-y-0'
        }`}
      >
        {/* Mobile Handle */}
        <button
          type="button"
          onClick={() => setMobileSheetExpanded((prev) => !prev)}
          className="flex shrink-0 items-center justify-between border-b border-ivory-200 bg-white/85 px-4 py-2.5 lg:hidden"
        >
          <span className="truncate text-xs font-semibold text-botanical-950">
            {shoulderMode
              ? 'Kompleks bahu kanan'
              : activeBone
                ? `${activeBone.name} · ${activeBone.label}`
                : selectedRegionIdx !== null
                  ? EPITOME_REGIONS[selectedRegionIdx].name
                  : 'Atlas tulang · 199 entri'}
          </span>
          <span className="flex shrink-0 items-center gap-1 text-[11px] font-medium text-teal-700">
            {mobileSheetExpanded ? 'Tutup' : 'Buka'}
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform ${mobileSheetExpanded ? '' : 'rotate-180'}`}
            />
          </span>
        </button>

        {/* Sticky Search Header */}
        <div className="shrink-0 border-b border-ivory-200/70 bg-ivory-100/80 px-4 pb-3 pt-3.5 sm:px-5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onFocus={() => setMobileSheetExpanded(true)}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari tulang atau penanda bahu..."
              className="w-full rounded-xl border border-ivory-200 bg-white py-2 pl-9 pr-9 text-xs text-botanical-950 outline-none transition placeholder:text-slate-400 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/10 sm:text-sm"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-0.5 text-slate-400 hover:text-botanical-900"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : (
              <kbd className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 rounded border border-ivory-200 bg-ivory-50 px-1.5 py-0.5 text-[10px] text-slate-400 sm:inline">
                /
              </kbd>
            )}
          </div>
        </div>

        {/* Main Scrollable View */}
        <div className="flex-1 overflow-y-auto px-4 py-3.5 sm:px-5">
          {searchResults ? (
            /* ================= SEARCH RESULTS ================= */
            <div className="space-y-4">
              {searchResults.bones.length === 0 && searchResults.landmarks.length === 0 ? (
                <p className="py-8 text-center text-xs text-slate-500">
                  Tidak ada hasil untuk &ldquo;{searchQuery}&rdquo;.
                </p>
              ) : (
                <>
                  {searchResults.bones.length > 0 && (
                    <div className="space-y-1">
                      <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Tulang ({searchResults.bones.length})
                      </p>
                      {searchResults.bones.map((bone) => (
                        <button
                          key={bone.id}
                          type="button"
                          onClick={() => {
                            setSearchQuery('');
                            handleSelectBone(bone);
                          }}
                          className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left transition hover:bg-white"
                        >
                          <div className="min-w-0 pr-2">
                            <div className="truncate text-xs font-semibold text-botanical-950">
                              {bone.name}
                              {bone.side && (
                                <span className="ml-1.5 text-[10px] font-normal text-slate-400">
                                  · {bone.side}
                                </span>
                              )}
                            </div>
                            <div className="truncate text-[11px] text-slate-500">
                              {bone.label} · {bone.g}
                            </div>
                          </div>
                          <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                        </button>
                      ))}
                    </div>
                  )}

                  {searchResults.landmarks.length > 0 && (
                    <div className="space-y-1">
                      <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-teal-700">
                        Penanda Bahu ({searchResults.landmarks.length})
                      </p>
                      {searchResults.landmarks.map((lm) => (
                        <button
                          key={lm.uid}
                          type="button"
                          onClick={() => {
                            setSearchQuery('');
                            openShoulderComplex(lm.bone, 'landmarks', lm);
                          }}
                          className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left transition hover:bg-white"
                        >
                          <div className="min-w-0 pr-2">
                            <div className="truncate text-xs font-semibold text-botanical-950">
                              {lm.name}
                            </div>
                            <div className="truncate text-[11px] text-slate-500">
                              {lm.alias} · {lm.groupName}
                            </div>
                          </div>
                          <span className="shrink-0 text-[10px] font-semibold text-teal-700">
                            TA2 {lm.ta}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          ) : shoulderMode ? (
            /* ================= KOMPLEKS BAHU KANAN (CLEAN 2-TAB FLOW) ================= */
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
                  className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-botanical-950"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Atlas tulang
                </button>
                <span className="text-[11px] font-medium text-slate-500">
                  3 tulang · 69 penanda
                </span>
              </div>

              <div>
                <h2 className="font-serif text-xl font-bold text-botanical-950">
                  Kompleks bahu kanan
                </h2>
              </div>

              {/* Primary 2-Tab Split: Sendi & 3D | 69 Penanda */}
              <div className="grid grid-cols-2 gap-1 rounded-xl bg-ivory-200/70 p-1">
                <button
                  type="button"
                  onClick={() => setShoulderSubTab('joints')}
                  className={`rounded-lg py-1.5 text-xs font-semibold transition ${
                    shoulderSubTab === 'joints'
                      ? 'bg-white text-botanical-950 shadow-sm'
                      : 'text-slate-600 hover:text-botanical-950'
                  }`}
                >
                  Sendi & 3D
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShoulderSubTab('landmarks');
                    setShoulderSoloBone(null);
                  }}
                  className={`rounded-lg py-1.5 text-xs font-semibold transition ${
                    shoulderSubTab === 'landmarks'
                      ? 'bg-white text-botanical-950 shadow-sm'
                      : 'text-slate-600 hover:text-botanical-950'
                  }`}
                >
                  69 Penanda (TA2)
                </button>
              </div>

              {shoulderSubTab === 'joints' ? (
                <div className="space-y-3">
                  {/* Sendi Selector */}
                  <div className="grid grid-cols-4 gap-1 rounded-xl border border-ivory-200 bg-white p-1">
                    {(
                      [
                        { id: 'all', label: 'Semua' },
                        { id: 'AC', label: 'AC' },
                        { id: 'GH', label: 'GH' },
                        { id: 'SC', label: 'SC' },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => {
                          setShoulderJointFocus(tab.id);
                          setShoulderSoloBone(null);
                          setShoulderRefViewId(
                            tab.id === 'AC'
                              ? 'ac_superior'
                              : tab.id === 'GH'
                                ? 'gh_lateral'
                                : tab.id === 'SC'
                                  ? 'anterior'
                                  : 'free'
                          );
                        }}
                        className={`rounded-lg py-1.5 text-xs font-semibold transition ${
                          shoulderJointFocus === tab.id
                            ? 'bg-botanical-950 text-white'
                            : 'text-slate-600 hover:bg-ivory-100'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  {/* Active Joint Card */}
                  <div className="rounded-2xl border border-ivory-200 bg-white p-3.5 space-y-2.5">
                    <div>
                      <h3 className="text-sm font-bold text-botanical-950">
                        {shoulderJointFocus === 'all'
                          ? EPITOME_SHOULDER_COPY.all.title
                          : EPITOME_SHOULDER_COPY[shoulderJointFocus].title}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">
                        {shoulderJointFocus === 'all'
                          ? EPITOME_SHOULDER_COPY.all.description
                          : EPITOME_SHOULDER_COPY[shoulderJointFocus].description}
                      </p>
                    </div>

                    {shoulderJointFocus !== 'all' && (
                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        {EPITOME_SHOULDER_COPY[shoulderJointFocus].surfaces.map((surf) => (
                          <button
                            key={surf.label}
                            type="button"
                            onClick={() => setShoulderSoloBone(surf.key)}
                            className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                              shoulderSoloBone === surf.key
                                ? 'border-botanical-950 bg-botanical-950 text-white'
                                : 'border-ivory-200 bg-ivory-50 text-botanical-900 hover:border-teal-500'
                            }`}
                          >
                            {surf.label}
                          </button>
                        ))}
                        {shoulderSoloBone && (
                          <button
                            type="button"
                            onClick={() => setShoulderSoloBone(null)}
                            className="rounded-lg bg-teal-50 px-2.5 py-1 text-[11px] font-semibold text-teal-800"
                          >
                            Pasangan
                          </button>
                        )}
                      </div>
                    )}

                    {shoulderJointFocus !== 'all' &&
                      EPITOME_REFERENCES[EPITOME_SHOULDER_COPY[shoulderJointFocus].refKey] && (
                        <a
                          href={
                            EPITOME_REFERENCES[EPITOME_SHOULDER_COPY[shoulderJointFocus].refKey].url
                          }
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-teal-700 hover:underline"
                        >
                          Rujukan ilmiah <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                  </div>

                  {/* Clean Exploded Slider */}
                  <div className="rounded-2xl border border-ivory-200 bg-white p-3.5">
                    <div className="mb-1.5 flex items-center justify-between text-xs">
                      <span className="font-medium text-botanical-900">
                        Pisahkan tulang ({Math.round(explodedFactor * 100)}%)
                      </span>
                      <button
                        type="button"
                        disabled={Boolean(shoulderSoloBone)}
                        onClick={() => setExplodedFactor((p) => (p > 0.1 ? 0 : 0.72))}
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

                  {/* 3 Bones Quick List */}
                  <div className="divide-y divide-ivory-200/70 overflow-hidden rounded-2xl border border-ivory-200 bg-white">
                    {(['C', 'S', 'H'] as const).map((k) => {
                      const info = EPITOME_SHOULDER_COPY.bones[k];
                      const isHidden = hiddenShoulderBones.includes(k);
                      return (
                        <div key={k} className="flex items-center gap-2 px-3 py-2.5">
                          <button
                            type="button"
                            onClick={() => toggleShoulderBoneVisibility(k)}
                            title={isHidden ? 'Tampilkan' : 'Sembunyikan'}
                            className={`rounded-lg p-1.5 transition ${
                              isHidden
                                ? 'text-slate-300 hover:text-slate-600'
                                : 'text-teal-700 hover:bg-teal-50'
                            }`}
                          >
                            {isHidden ? (
                              <EyeOff className="h-4 w-4" />
                            ) : (
                              <Eye className="h-4 w-4" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setShoulderBoneTab(k);
                              setShoulderGroupIdx(0);
                              setShoulderSubTab('landmarks');
                              setSelectedShoulderLandmark(
                                k === 'S'
                                  ? EPITOME_SCAPULA_27[0]
                                  : k === 'C'
                                    ? EPITOME_CLAVICLE_15[0]
                                    : EPITOME_HUMERUS_27[0]
                              );
                            }}
                            className="flex flex-1 items-center justify-between text-left"
                          >
                            <div>
                              <div className="text-xs font-bold text-botanical-950">
                                {info.title}
                              </div>
                              <div className="text-[11px] text-slate-500">{info.subtitle}</div>
                            </div>
                            <ChevronRight className="h-4 w-4 text-slate-400" />
                          </button>
                        </div>
                      );
                    })}
                  </div>

                  {/* Compact Muscle Paths */}
                  <div>
                    <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Jalur Otot (Origo → Insersi)
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {EPITOME_MUSCLE_PATHS.map((mp) => (
                        <button
                          key={mp.muscle}
                          type="button"
                          onClick={() => {
                            const lm = EPITOME_SHOULDER_69[mp.originIndex];
                            if (lm) {
                              setShoulderBoneTab(lm.bone);
                              setShoulderGroupIdx(lm.group);
                              setSelectedShoulderLandmark(lm);
                              setShoulderSubTab('landmarks');
                            }
                          }}
                          className="rounded-full border border-ivory-200 bg-white px-2.5 py-1 text-[11px] font-medium text-botanical-900 transition hover:border-teal-500 hover:text-teal-800"
                        >
                          {mp.muscle}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                /* TAB 2: 69 PENANDA (TA2) */
                <div className="space-y-3">
                  {/* Bone Picker */}
                  <div className="grid grid-cols-3 gap-1 rounded-xl border border-ivory-200 bg-white p-1">
                    {(
                      [
                        { k: 'S', label: 'Scapula · 27' },
                        { k: 'C', label: 'Clavicula · 15' },
                        { k: 'H', label: 'Humerus · 27' },
                      ] as const
                    ).map((b) => (
                      <button
                        key={b.k}
                        type="button"
                        onClick={() => {
                          setShoulderBoneTab(b.k);
                          setShoulderGroupIdx(0);
                          setSelectedShoulderLandmark(
                            b.k === 'S'
                              ? EPITOME_SCAPULA_27[0]
                              : b.k === 'C'
                                ? EPITOME_CLAVICLE_15[0]
                                : EPITOME_HUMERUS_27[0]
                          );
                        }}
                        className={`rounded-lg py-1.5 text-[11px] font-semibold transition ${
                          shoulderBoneTab === b.k
                            ? 'bg-botanical-950 text-white'
                            : 'text-slate-600 hover:bg-ivory-100'
                        }`}
                      >
                        {b.label}
                      </button>
                    ))}
                  </div>

                  {/* Group Tabs */}
                  <div className="flex items-center gap-1.5">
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
                        className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                          shoulderGroupIdx === idx
                            ? 'bg-teal-700 text-white'
                            : 'bg-white text-slate-600 hover:bg-ivory-200/70'
                        }`}
                      >
                        {tabLabel}
                      </button>
                    ))}
                  </div>

                  {/* Active Landmark Reading Card */}
                  <div className="rounded-2xl border border-teal-200/80 bg-white p-3.5 shadow-sm">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-bold text-botanical-950">
                          {selectedShoulderLandmark.name}
                        </div>
                        <div className="text-xs font-medium text-teal-700">
                          {selectedShoulderLandmark.alias}
                        </div>
                      </div>
                      <span className="shrink-0 rounded-md bg-ivory-100 px-2 py-0.5 text-[10px] font-bold text-botanical-900">
                        TA2 {selectedShoulderLandmark.ta}
                      </span>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-slate-700">
                      {selectedShoulderLandmark.note}
                    </p>
                    {selectedShoulderLandmark.ta === '1184' && (
                      <div className="mt-2.5 rounded-xl bg-ivory-50 p-2.5">
                        <div className="flex gap-1">
                          {EPITOME_FACETS_3.map((f, idx) => (
                            <button
                              key={f.caption}
                              type="button"
                              onClick={() => setSelectedFacetIdx(idx)}
                              className={`flex-1 rounded-lg py-1 text-[10px] font-semibold transition ${
                                selectedFacetIdx === idx
                                  ? 'bg-botanical-950 text-white'
                                  : 'bg-white text-slate-600'
                              }`}
                            >
                              {f.caption.replace('Faset ', '')}
                            </button>
                          ))}
                        </div>
                        <p className="mt-1.5 text-[11px] text-slate-700">
                          <b>{EPITOME_FACETS_3[selectedFacetIdx].alias}:</b>{' '}
                          {EPITOME_FACETS_3[selectedFacetIdx].note}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Clean Compact Numbered List */}
                  <div className="divide-y divide-ivory-200/70 overflow-hidden rounded-2xl border border-ivory-200 bg-white">
                    {activeShoulderList.map((lm, idx) => {
                      const isActive = selectedShoulderLandmark.uid === lm.uid;
                      return (
                        <button
                          key={lm.uid}
                          type="button"
                          onClick={() => setSelectedShoulderLandmark(lm)}
                          className={`flex w-full items-center gap-2.5 px-3 py-2 text-left transition ${
                            isActive ? 'bg-teal-50/90' : 'hover:bg-ivory-50'
                          }`}
                        >
                          <span
                            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                              isActive
                                ? 'bg-botanical-950 text-cyanGlow-400'
                                : 'bg-ivory-100 text-slate-500'
                            }`}
                          >
                            {idx + 1}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-xs font-semibold text-botanical-950">
                              {lm.name}
                            </div>
                            <div className="truncate text-[10px] text-slate-500">{lm.alias}</div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          ) : activeBone ? (
            /* ================= STEP 3: BONE DETAIL (CLEAN, MINIMALIST) ================= */
            <div className="space-y-3.5">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => {
                    setActiveBone(null);
                    setActiveDbStructure(null);
                  }}
                  className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-botanical-950"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  {EPITOME_REGIONS[activeBone.r]?.name}
                </button>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={activeBoneIdxInRegion <= 0}
                    onClick={() => {
                      const prev = activeRegionAllBones[activeBoneIdxInRegion - 1];
                      if (prev) handleSelectBone(prev);
                    }}
                    title="Tulang sebelumnya"
                    className="rounded-lg border border-ivory-200 bg-white p-1 text-slate-600 hover:text-botanical-950 disabled:opacity-30"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={activeBoneIdxInRegion >= activeRegionAllBones.length - 1}
                    onClick={() => {
                      const next = activeRegionAllBones[activeBoneIdxInRegion + 1];
                      if (next) handleSelectBone(next);
                    }}
                    title="Tulang berikutnya"
                    className="rounded-lg border border-ivory-200 bg-white p-1 text-slate-600 hover:text-botanical-950 disabled:opacity-30"
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-gold-600">
                    {activeBone.g} · {activeBone.id}
                  </p>
                  <h2 className="mt-0.5 font-serif text-xl font-bold text-botanical-950">
                    {activeBone.name}
                  </h2>
                  <p className="text-sm font-medium text-teal-800">
                    {activeBone.label}
                    {activeBone.side ? ` (${activeBone.side})` : ''}
                  </p>
                </div>

                {/* Interactive 3D Parts & Landmarks for EVERY Bone Across ALL 6 Regions! */}
              {activeBoneParts.length > 0 && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-teal-700">
                      Bagian & Penanda 3D ({activeBoneParts.length})
                    </span>
                    <span className="text-[10px] text-slate-400">Klik untuk sorot di 3D</span>
                  </div>

                  {selectedBonePart && (
                    <div className="rounded-2xl border border-amber-300/80 bg-amber-50/70 p-3.5 shadow-sm">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-sm font-bold text-botanical-950">
                            {selectedBonePart.name}
                          </div>
                          <div className="text-xs font-medium text-amber-800">
                            {selectedBonePart.alias}
                          </div>
                        </div>
                        {selectedBonePart.ta && (
                          <span className="shrink-0 rounded-md bg-white px-2 py-0.5 text-[10px] font-bold text-botanical-900">
                            TA2 {selectedBonePart.ta}
                          </span>
                        )}
                      </div>
                      <p className="mt-2 text-xs leading-relaxed text-slate-700">
                        {selectedBonePart.note}
                      </p>
                    </div>
                  )}

                  <div className="max-h-56 divide-y divide-ivory-200/70 overflow-y-auto rounded-2xl border border-ivory-200 bg-white">
                    {activeBoneParts.map((part, idx) => {
                      const isAct = selectedBonePart?.id === part.id;
                      return (
                        <button
                          key={part.id}
                          type="button"
                          onClick={() => setSelectedBonePart(part)}
                          className={`flex w-full items-center gap-2.5 px-3 py-2 text-left transition ${
                            isAct ? 'bg-amber-50/90' : 'hover:bg-ivory-50'
                          }`}
                        >
                          <span
                            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                              isAct
                                ? 'bg-amber-400 text-botanical-950'
                                : 'bg-ivory-100 text-slate-500'
                            }`}
                          >
                            {idx + 1}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-xs font-semibold text-botanical-950">
                              {part.name}
                            </div>
                            <div className="truncate text-[10px] text-slate-500">{part.alias}</div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {activeDbStructure && (
                  <button
                    type="button"
                    onClick={() => handleToggleBookmark(activeDbStructure)}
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
                          : 'S',
                      'landmarks'
                    )
                  }
                  className="flex w-full items-center justify-between rounded-xl bg-botanical-950 px-3.5 py-2.5 text-left text-white transition hover:bg-botanical-900"
                >
                  <span className="text-xs font-semibold">Lihat penanda TA2 & sendi bahu</span>
                  <ArrowRight className="h-4 w-4 text-cyanGlow-400" />
                </button>
              )}

              {/* Clean 2-Tab Split for Bone Detail: Penanda 3D | Ringkasan */}
              {activeDbStructure && (
                <div className="grid grid-cols-2 gap-1 rounded-xl bg-black/[0.045] p-1">
                  <button
                    type="button"
                    onClick={() => setBoneDetailTab('parts')}
                    className={`rounded-lg py-1.5 text-xs font-semibold transition ${
                      boneDetailTab === 'parts'
                        ? 'bg-white text-botanical-950 shadow-sm'
                        : 'text-slate-500 hover:text-botanical-900'
                    }`}
                  >
                    Penanda 3D ({activeBoneParts.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setBoneDetailTab('info')}
                    className={`rounded-lg py-1.5 text-xs font-semibold transition ${
                      boneDetailTab === 'info'
                        ? 'bg-white text-botanical-950 shadow-sm'
                        : 'text-slate-500 hover:text-botanical-900'
                    }`}
                  >
                    Ringkasan & Klinis
                  </button>
                </div>
              )}

              {/* TAB 1: Interactive 3D Parts & Landmarks */}
              {(boneDetailTab === 'parts' || !activeDbStructure) && activeBoneParts.length > 0 && (
                <div className="space-y-2.5">
                  {selectedBonePart && (
                    <div className="rounded-2xl border border-stone-200/90 border-l-[3px] border-l-amber-500 bg-white p-3.5 shadow-xs">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-sm font-semibold text-botanical-950">
                            {selectedBonePart.name}
                          </div>
                          <div className="text-xs font-medium text-teal-700">
                            {selectedBonePart.alias}
                          </div>
                        </div>
                        {selectedBonePart.ta && (
                          <span className="shrink-0 rounded-md bg-stone-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                            TA2 {selectedBonePart.ta}
                          </span>
                        )}
                      </div>
                      <p className="mt-2 text-xs leading-relaxed text-slate-600">
                        {selectedBonePart.note}
                      </p>
                    </div>
                  )}

                  <div className="max-h-[300px] divide-y divide-stone-200/60 overflow-y-auto rounded-2xl border border-stone-200/80 bg-white">
                    {activeBoneParts.map((part, idx) => {
                      const isAct = selectedBonePart?.id === part.id;
                      return (
                        <button
                          key={part.id}
                          type="button"
                          onClick={() => setSelectedBonePart(part)}
                          className={`flex w-full items-center gap-2.5 px-3 py-2.5 text-left transition ${
                            isAct ? 'bg-teal-50/70' : 'hover:bg-stone-50'
                          }`}
                        >
                          <span
                            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold transition ${
                              isAct
                                ? 'bg-botanical-950 text-amber-300'
                                : 'bg-stone-100 text-slate-500'
                            }`}
                          >
                            {idx + 1}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-xs font-semibold text-botanical-950">
                              {part.name}
                            </div>
                            <div className="truncate text-[11px] text-slate-500">{part.alias}</div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* TAB 2: Summary & Clinical Notes */}
              {boneDetailTab === 'info' && activeDbStructure && (
                <div className="space-y-2.5">
                  <div className="space-y-2.5 rounded-2xl border border-stone-200/80 bg-white p-4">
                    <p className="text-xs leading-relaxed text-slate-700">
                      {activeDbStructure.description}
                    </p>
                    {activeDbStructure.articulation && (
                      <div className="border-t border-stone-200/70 pt-2.5">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          Persendian
                        </span>
                        <p className="mt-0.5 text-xs text-slate-700">
                          {activeDbStructure.articulation}
                        </p>
                      </div>
                    )}
                  </div>

                  {activeDbStructure.clinicalNotes && (
                    <div className="rounded-2xl border border-teal-200/70 bg-teal-50/50 p-4">
                      <div className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-botanical-950">
                        <Stethoscope className="h-3.5 w-3.5 text-teal-700" />
                        Korelasi Klinis
                      </div>
                      <p className="text-xs leading-relaxed text-slate-700">
                        {activeDbStructure.clinicalNotes}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : selectedRegionIdx !== null ? (
            /* ================= STEP 2: CLEAN REGION VIEW (SUBGROUP PILLS + BONE LIST) ================= */
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setSelectedRegionIdx(null)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-botanical-950"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Atlas tulang
                </button>
                <span className="text-xs font-medium text-slate-500">
                  {EPITOME_REGIONS[selectedRegionIdx].boneCount} entri
                </span>
              </div>

              <div>
                <h2 className="font-serif text-xl font-bold text-botanical-950">
                  {EPITOME_REGIONS[selectedRegionIdx].name}
                </h2>
                <p className="text-xs italic text-slate-500">
                  {EPITOME_REGIONS[selectedRegionIdx].latinName}
                </p>
              </div>

              {/* Subgroup Filter Pills */}
              {regionSubgroups.length > 1 && (
                <div className="flex flex-wrap gap-1">
                  <button
                    type="button"
                    onClick={() => setActiveSubgroupFilter('ALL')}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                      activeSubgroupFilter === 'ALL'
                        ? 'bg-botanical-950 text-white'
                        : 'bg-white text-slate-600 hover:bg-ivory-200/70'
                    }`}
                  >
                    Semua
                  </button>
                  {regionSubgroups.map(({ group }) => (
                    <button
                      key={group}
                      type="button"
                      onClick={() => setActiveSubgroupFilter(group)}
                      className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                        activeSubgroupFilter === group
                          ? 'bg-botanical-950 text-white'
                          : 'bg-white text-slate-600 hover:bg-ivory-200/70'
                      }`}
                    >
                      {group}
                    </button>
                  ))}
                </div>
              )}

              {/* Clean Bone List */}
              <div className="divide-y divide-ivory-200/70 overflow-hidden rounded-2xl border border-ivory-200 bg-white">
                {regionBoneList.map((bone) => (
                  <button
                    key={bone.id}
                    type="button"
                    onClick={() => handleSelectBone(bone)}
                    className="flex w-full items-center justify-between px-3.5 py-2.5 text-left transition hover:bg-teal-50/50"
                  >
                    <div className="min-w-0 pr-2">
                      <div className="truncate text-xs font-semibold text-botanical-950">
                        {bone.name}
                      </div>
                      <div className="truncate text-[11px] text-slate-500">
                        {bone.label}
                        {bone.side ? ` · ${bone.side}` : ''}
                      </div>
                    </div>
                    <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  </button>
                ))}
              </div>
            </div>
          ) : (
            /* ================= STEP 1: MINIMALIST HOME (6 REGIONS + SHOULDER COMPLEX) ================= */
            <div className="space-y-3.5">
              <div className="flex items-end justify-between">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-gold-600">
                    OSTEOLOGI
                  </p>
                  <h1 className="font-serif text-2xl font-bold text-botanical-950">
                    Atlas tulang
                  </h1>
                </div>
                <span className="text-xs font-medium text-slate-500">6 regio · 199 entri</span>
              </div>

              <div className="divide-y divide-ivory-200/70 overflow-hidden rounded-2xl border border-ivory-200 bg-white">
                {EPITOME_REGIONS.map((epReg) => {
                  const slug = REGION_INDEX_TO_SLUG[epReg.index] || epReg.slug;
                  return (
                    <button
                      key={epReg.slug}
                      type="button"
                      onMouseEnter={() => setHoveredRegionSlug(slug)}
                      onMouseLeave={() => setHoveredRegionSlug(null)}
                      onClick={() => {
                        setHoveredRegionSlug(null);
                        setSelectedRegionIdx(epReg.index);
                        setActiveSubgroupFilter('ALL');
                        setMobileSheetExpanded(true);
                      }}
                      className="flex w-full items-center gap-3 px-3.5 py-3 text-left transition hover:bg-teal-50/50"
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
                        <ChevronRight className="h-4 w-4" />
                      </div>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => openShoulderComplex('S', 'joints')}
                className="group flex w-full items-center justify-between rounded-2xl bg-botanical-950 px-4 py-3.5 text-left text-white shadow-md transition hover:bg-botanical-900"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-500/20 text-cyanGlow-400">
                    <Layers className="h-4 w-4" />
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
            </div>
          )}
        </div>
      </aside>
    </div>
  );
};
