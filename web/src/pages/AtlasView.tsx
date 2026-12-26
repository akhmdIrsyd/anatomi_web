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
  EPITOME_FACETS_3,
  EPITOME_REFERENCES,
  EPITOME_REGIONS,
  EPITOME_SHOULDER_COPY,
  EpitomeBone,
  findEpitomeBoneByNode,
  getBoneSubgroups,
} from '../data/epitomeCatalog';
import {
  ANATOMICAL_COMPLEXES,
  AnatomicalComplex,
  ComplexId,
  ComplexLandmark,
  getComplexById,
} from '../data/anatomicalComplexes';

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

function findComplexForBone(bone: EpitomeBone): { complex: AnatomicalComplex; boneKey: string } | null {
  for (const c of ANATOMICAL_COMPLEXES) {
    for (const cb of c.bones) {
      if (bone.nodes.some((n) => cb.nodes.includes(n))) {
        return { complex: c, boneKey: cb.key };
      }
    }
  }
  return null;
}

export const AtlasView: React.FC<AtlasViewProps> = ({
  regions,
  onRefreshAtlas,
  initialStructureSlug,
  onClearInitialStructure,
}) => {
  const searchInputRef = useRef<HTMLInputElement>(null);

  const [panelOpen, setPanelOpen] = useState(true);
  const [mobileSheetExpanded, setMobileSheetExpanded] = useState(false);

  // Clean navigation: Home (Atlas 199 | Kompleks 6) -> Region -> Bone Detail | OR Any of the 6 Anatomical Complexes
  const [homeTab, setHomeTab] = useState<'atlas' | 'complexes'>('atlas');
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

  // Unified Multi-Complex State (ALL 6 Anatomical Complexes!)
  const [activeComplexId, setActiveComplexId] = useState<ComplexId | null>(null);
  const [complexSubTab, setComplexSubTab] = useState<'joints' | 'landmarks'>('joints');
  const [explodedFactor, setExplodedFactor] = useState(0);
  const [complexJointId, setComplexJointId] = useState<string>('all');
  const [hiddenComplexBoneKeys, setHiddenComplexBoneKeys] = useState<string[]>([]);
  const [complexBoneKeyFilter, setComplexBoneKeyFilter] = useState<string>('');
  const [complexGroupFilter, setComplexGroupFilter] = useState<string>('ALL');
  const [selectedComplexLandmark, setSelectedComplexLandmark] = useState<ComplexLandmark | null>(null);
  const [selectedFacetIdx, setSelectedFacetIdx] = useState<number>(0);

  const activeComplex = useMemo<AnatomicalComplex | null>(
    () => (activeComplexId ? getComplexById(activeComplexId) : null),
    [activeComplexId]
  );

  const isShoulderComplex = activeComplex?.id === 'shoulder';

  const isStructureBookmarked = (s: AnatomicalStructure) =>
    localBookmarked[s.id] !== undefined
      ? localBookmarked[s.id]
      : Boolean(s.userProgress?.isBookmarked);
  const isStructureCompleted = (s: AnatomicalStructure) =>
    localCompleted[s.id] !== undefined
      ? localCompleted[s.id]
      : s.userProgress?.status === 'VIEWED' || s.userProgress?.status === 'MASTERED';

  const activeRegionSlug =
    activeComplex !== null
      ? null
      : activeBone !== null
        ? REGION_INDEX_TO_SLUG[activeBone.r]
        : selectedRegionIdx !== null
          ? REGION_INDEX_TO_SLUG[selectedRegionIdx]
          : null;

  // All 3D nodes & explode vectors for any active non-shoulder complex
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

  // Hidden node names (works uniformly across ALL 6 complexes!)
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

  // Camera view direction override when a joint tab is focused in Sendi & 3D
  const currentRefDirection = useMemo<[number, number, number] | null>(() => {
    if (!activeComplex || complexSubTab !== 'joints' || complexJointId === 'all') return null;
    const joint = activeComplex.joints.find((j) => j.id === complexJointId);
    return joint?.viewDirection || null;
  }, [activeComplex, complexSubTab, complexJointId]);

  const activeBoneNodes = useMemo(() => {
    if (activeComplex) {
      if (complexSubTab === 'joints') {
        if (complexJointId === 'all') return [];
        const joint = activeComplex.joints.find((j) => j.id === complexJointId);
        return joint ? joint.highlightNodes : [];
      }
      if (selectedComplexLandmark) {
        return [selectedComplexLandmark.nodeName];
      }
      const boneObj = activeComplex.bones.find((b) => b.key === complexBoneKeyFilter);
      return boneObj ? boneObj.nodes : [];
    }
    return activeBone ? activeBone.nodes : [];
  }, [activeComplex, complexSubTab, complexJointId, selectedComplexLandmark, complexBoneKeyFilter, activeBone]);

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
        else if (activeComplexId) {
          setActiveComplexId(null);
          setComplexJointId('all');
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
  }, [searchQuery, activeComplexId, activeBone, selectedRegionIdx]);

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

  const matchingComplexForActiveBone = useMemo(
    () => (activeBone ? findComplexForBone(activeBone) : null),
    [activeBone]
  );

  const openComplex = (
    id: ComplexId,
    tab: 'joints' | 'landmarks' = 'joints',
    initialBoneKey?: string,
    targetLandmark?: ComplexLandmark
  ) => {
    const c = getComplexById(id);
    setHoveredRegionSlug(null);
    setActiveBone(null);
    setActiveDbStructure(null);
    setActiveComplexId(id);
    setHomeTab('complexes');
    setComplexSubTab(tab);
    setComplexJointId('all');
    setExplodedFactor(0);
    setHiddenComplexBoneKeys([]);

    const bonesWithLandmarks = c.bones.filter((b) =>
      c.landmarks.some((lm) => lm.boneKey === b.key)
    );
    const chosenBoneKey =
      targetLandmark?.boneKey ||
      (initialBoneKey && bonesWithLandmarks.some((b) => b.key === initialBoneKey)
        ? initialBoneKey
        : bonesWithLandmarks[0]?.key || c.bones[0]?.key || '');

    setComplexBoneKeyFilter(chosenBoneKey);
    if (targetLandmark) {
      setComplexGroupFilter(targetLandmark.groupName || 'ALL');
      setSelectedComplexLandmark(targetLandmark);
    } else {
      const firstForBone = c.landmarks.find((lm) => lm.boneKey === chosenBoneKey) || c.landmarks[0] || null;
      const groupsForBone = Array.from(
        new Set(
          c.landmarks
            .filter((lm) => lm.boneKey === chosenBoneKey)
            .map((lm) => lm.groupName)
            .filter((g): g is string => Boolean(g))
        )
      );
      setComplexGroupFilter(groupsForBone.length > 1 ? groupsForBone[0] : 'ALL');
      setSelectedComplexLandmark(firstForBone);
    }
    setPanelOpen(true);
    setMobileSheetExpanded(true);
  };

  const handleSelectBone = async (bone: EpitomeBone) => {
    setHoveredRegionSlug(null);
    setActiveComplexId(null);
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
    setActiveComplexId(null);
    setActiveBone(null);
    setActiveDbStructure(null);
    setSelectedRegionIdx(idx);
    setActiveSubgroupFilter('ALL');
    setPanelOpen(true);
    setMobileSheetExpanded(true);
  };

  const handleSelectMeshFrom3D = (
    _meshKey: string,
    _regionGroup?: string,
    boneNodeName?: string
  ) => {
    if (activeComplex && boneNodeName) {
      const matchedBone = activeComplex.bones.find((b) => b.nodes.includes(boneNodeName));
      if (matchedBone) {
        const lms = activeComplex.landmarks.filter((lm) => lm.boneKey === matchedBone.key);
        if (lms.length > 0) {
          setComplexBoneKeyFilter(matchedBone.key);
          const groups = Array.from(
            new Set(lms.map((l) => l.groupName).filter((g): g is string => Boolean(g)))
          );
          setComplexGroupFilter(groups.length > 1 ? groups[0] : 'ALL');
          setSelectedComplexLandmark(lms[0]);
          setComplexSubTab('landmarks');
          setPanelOpen(true);
          setMobileSheetExpanded(true);
          return;
        }
      }
      return;
    }

    if (boneNodeName) {
      const exact = findEpitomeBoneByNode(boneNodeName);
      if (exact) {
        handleSelectBone(exact);
      }
    }
  };

  const toggleComplexBoneVisibility = (boneKey: string) => {
    if (!activeComplex) return;
    setHiddenComplexBoneKeys((prev) => {
      if (prev.includes(boneKey)) return prev.filter((k) => k !== boneKey);
      if (prev.length >= activeComplex.bones.length - 1) return prev;
      return [...prev, boneKey];
    });
  };

  // Search across ALL 199 bones AND ALL landmarks across ALL 6 complexes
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
    ).slice(0, 18);

    const complexMatches: Array<{ complex: AnatomicalComplex; landmark: ComplexLandmark }> = [];
    for (const c of ANATOMICAL_COMPLEXES) {
      for (const lm of c.landmarks) {
        if (
          lm.name.toLowerCase().includes(q) ||
          lm.alias.toLowerCase().includes(q) ||
          lm.note.toLowerCase().includes(q)
        ) {
          complexMatches.push({ complex: c, landmark: lm });
          if (complexMatches.length >= 12) break;
        }
      }
      if (complexMatches.length >= 12) break;
    }
    return { bones, complexMatches };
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

  // Complex landmarks filtered by bone + subgroup
  const complexBonesWithLandmarks = useMemo(() => {
    if (!activeComplex) return [];
    return activeComplex.bones
      .map((b) => ({
        ...b,
        count: activeComplex.landmarks.filter((lm) => lm.boneKey === b.key).length,
      }))
      .filter((b) => b.count > 0);
  }, [activeComplex]);

  const complexGroupsForActiveBone = useMemo(() => {
    if (!activeComplex) return [];
    return Array.from(
      new Set(
        activeComplex.landmarks
          .filter((lm) => lm.boneKey === complexBoneKeyFilter)
          .map((lm) => lm.groupName)
          .filter((g): g is string => Boolean(g))
      )
    );
  }, [activeComplex, complexBoneKeyFilter]);

  const activeComplexLandmarkList = useMemo(() => {
    if (!activeComplex) return [];
    const byBone = activeComplex.landmarks.filter((lm) => lm.boneKey === complexBoneKeyFilter);
    if (complexGroupFilter === 'ALL' || complexGroupsForActiveBone.length <= 1) return byBone;
    return byBone.filter((lm) => lm.groupName === complexGroupFilter);
  }, [activeComplex, complexBoneKeyFilter, complexGroupFilter, complexGroupsForActiveBone]);

  // Unified 3D part pins & active golden spotlight for ALL 6 Complexes AND ALL 199 Bones!
  const { partPins3D, activePartMarker3D } = useMemo<{
    partPins3D: PartMarker3D[];
    activePartMarker3D: PartMarker3D | null;
  }>(() => {
    if (activeComplex && complexSubTab === 'landmarks') {
      const toMarker = (lm: ComplexLandmark): PartMarker3D => ({
        id: lm.id,
        name: lm.name,
        alias: lm.alias,
        nodeName: lm.nodeName,
        normPos: lm.normPos,
        yaw: lm.yaw,
        pitch: lm.pitch,
      });
      return {
        partPins3D: activeComplexLandmarkList.slice(0, 14).map(toMarker),
        activePartMarker3D: selectedComplexLandmark ? toMarker(selectedComplexLandmark) : null,
      };
    }

    if (!activeComplex && activeBone && activeBoneParts.length > 0) {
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
    activeComplex,
    complexSubTab,
    activeComplexLandmarkList,
    selectedComplexLandmark,
    activeBone,
    activeBoneParts,
    selectedBonePart,
  ]);

  const viewportHint = activeComplex
    ? complexSubTab === 'landmarks' && selectedComplexLandmark
      ? `${selectedComplexLandmark.name} · ${selectedComplexLandmark.alias}`
      : `${activeComplex.title} · ${activeComplex.subtitle}`
    : activeBone
      ? `${activeBone.name}${activeBone.side ? ` (${activeBone.side})` : ''} · ${activeBone.label}`
      : selectedRegionIdx !== null
        ? `${EPITOME_REGIONS[selectedRegionIdx].name} · ${EPITOME_REGIONS[selectedRegionIdx].boneCount} tulang`
        : 'Ketuk tulang pada 3D atau pilih regio';

  const activeJointObj =
    activeComplex && complexJointId !== 'all'
      ? activeComplex.joints.find((j) => j.id === complexJointId) || null
      : null;

  return (
    <div className="relative h-[calc(100dvh-3.5rem)] w-full overflow-hidden bg-botanical-950 sm:h-[calc(100vh-4rem)]">
      <AnatomyViewport
        mode={isShoulderComplex ? 'shoulder' : 'skeleton'}
        complexNodes={complexAllNodes}
        complexExplodeMap={complexExplodeMap}
        hiddenNodeNames={hiddenNodeNames}
        shoulderJointFocus={
          isShoulderComplex && (complexJointId === 'AC' || complexJointId === 'GH' || complexJointId === 'SC')
            ? complexJointId
            : 'all'
        }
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
          if (activeComplex) {
            const found = activeComplex.landmarks.find((lm) => lm.id === part.id);
            if (found) {
              setComplexBoneKeyFilter(found.boneKey);
              if (complexGroupsForActiveBone.length > 1 && found.groupName) {
                setComplexGroupFilter(found.groupName);
              }
              setSelectedComplexLandmark(found);
            }
          } else {
            const found = activeBoneParts.find((p) => p.id === part.id);
            if (found) setSelectedBonePart(found);
          }
        }}
        hoveredRegionSlug={
          selectedRegionIdx === null && !activeBone && !activeComplex ? hoveredRegionSlug : null
        }
        renderMode={renderMode}
        onRenderModeChange={setRenderMode}
        explodedFactor={explodedFactor}
        panelOpen={panelOpen}
        mobileSheetExpanded={mobileSheetExpanded}
        onTogglePanel={() => setPanelOpen((prev) => !prev)}
        onSelectRegion={handleSelectRegionFrom3D}
        onSelectMesh={handleSelectMeshFrom3D}
        interactiveHint={viewportHint}
      />

      {/* ARCHIVAL MINIMALIST FLOATING DRAWER (UNIFIED 4-COLOR PALETTE) */}
      <aside
        className={`fixed inset-x-2.5 bottom-16 z-30 flex flex-col overflow-hidden rounded-2xl border border-black/[0.08] bg-ivory-100/[0.97] shadow-[0_24px_60px_rgba(3,18,22,0.42)] backdrop-blur-xl transition-all duration-300 lg:absolute lg:inset-x-auto lg:bottom-5 lg:right-5 lg:top-5 lg:w-[392px] lg:rounded-[26px] ${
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
          className="flex shrink-0 items-center justify-between border-b border-ivory-300 bg-white/90 px-4 py-2.5 lg:hidden"
        >
          <span className="truncate text-xs font-semibold text-botanical-950">
            {activeComplex
              ? activeComplex.title
              : activeBone
                ? `${activeBone.name} · ${activeBone.label}`
                : selectedRegionIdx !== null
                  ? EPITOME_REGIONS[selectedRegionIdx].name
                  : homeTab === 'complexes'
                    ? 'Kompleks sendi · 6 kompleks'
                    : 'Atlas tulang · 199 entri'}
          </span>
          <span className="flex shrink-0 items-center gap-1 text-[11px] font-medium text-botanical-700">
            {mobileSheetExpanded ? 'Tutup' : 'Buka'}
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform ${mobileSheetExpanded ? '' : 'rotate-180'}`}
            />
          </span>
        </button>

        {/* Sticky Search Header */}
        <div className="shrink-0 border-b border-ivory-300/80 bg-ivory-100 px-4 pb-3 pt-3.5 sm:px-5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#86969B]" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onFocus={() => setMobileSheetExpanded(true)}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari tulang, sendi, atau penanda..."
              className="w-full rounded-xl border border-ivory-300 bg-white py-2 pl-9 pr-9 text-xs text-botanical-950 outline-none transition placeholder:text-[#86969B] focus:border-botanical-700 focus:ring-2 focus:ring-botanical-700/10 sm:text-sm"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-0.5 text-[#86969B] hover:text-botanical-950"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : (
              <kbd className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 rounded border border-ivory-300 bg-ivory-50 px-1.5 py-0.5 text-[10px] text-[#86969B] sm:inline">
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
              {searchResults.bones.length === 0 && searchResults.complexMatches.length === 0 ? (
                <p className="py-8 text-center text-xs text-[#4E6268]">
                  Tidak ada hasil untuk &ldquo;{searchQuery}&rdquo;.
                </p>
              ) : (
                <>
                  {searchResults.bones.length > 0 && (
                    <div className="space-y-1">
                      <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-[#86969B]">
                        Tulang ({searchResults.bones.length})
                      </p>
                      <div className="divide-y divide-ivory-200 overflow-hidden rounded-2xl border border-ivory-300 bg-white">
                        {searchResults.bones.map((bone) => (
                          <button
                            key={bone.id}
                            type="button"
                            onClick={() => {
                              setSearchQuery('');
                              handleSelectBone(bone);
                            }}
                            className="flex w-full items-center justify-between px-3.5 py-2.5 text-left transition hover:bg-ivory-50"
                          >
                            <div className="min-w-0 pr-2">
                              <div className="truncate text-xs font-semibold text-botanical-950">
                                {bone.name}
                                {bone.side && (
                                  <span className="ml-1.5 text-[10px] font-normal text-[#86969B]">
                                    · {bone.side}
                                  </span>
                                )}
                              </div>
                              <div className="truncate text-[11px] text-[#4E6268]">
                                {bone.label} · {bone.g}
                              </div>
                            </div>
                            <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#86969B]" />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {searchResults.complexMatches.length > 0 && (
                    <div className="space-y-1">
                      <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-botanical-700">
                        Penanda Kompleks ({searchResults.complexMatches.length})
                      </p>
                      <div className="divide-y divide-ivory-200 overflow-hidden rounded-2xl border border-ivory-300 bg-white">
                        {searchResults.complexMatches.map(({ complex, landmark }) => (
                          <button
                            key={`${complex.id}-${landmark.id}`}
                            type="button"
                            onClick={() => {
                              setSearchQuery('');
                              openComplex(complex.id, 'landmarks', landmark.boneKey, landmark);
                            }}
                            className="flex w-full items-center justify-between px-3.5 py-2.5 text-left transition hover:bg-ivory-50"
                          >
                            <div className="min-w-0 pr-2">
                              <div className="truncate text-xs font-semibold text-botanical-950">
                                {landmark.name}
                              </div>
                              <div className="truncate text-[11px] text-[#4E6268]">
                                {landmark.alias} · {complex.title}
                              </div>
                            </div>
                            {landmark.ta && (
                              <span className="shrink-0 text-[10px] font-semibold text-botanical-700">
                                TA2 {landmark.ta}
                              </span>
                            )}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          ) : activeComplex ? (
            /* ================= ANY OF THE 6 ANATOMICAL COMPLEXES ================= */
            <div className="space-y-3.5">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => {
                    setActiveComplexId(null);
                    setComplexJointId('all');
                    setExplodedFactor(0);
                    setHiddenComplexBoneKeys([]);
                  }}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#4E6268] hover:text-botanical-950"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Kompleks sendi
                </button>
                <span className="text-[11px] font-medium text-[#86969B]">
                  {activeComplex.bones.length} grup · {activeComplex.landmarks.length} penanda
                </span>
              </div>

              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-gold-600">
                  KOMPLEKS SENDI 3D
                </p>
                <h2 className="mt-0.5 font-serif text-xl font-bold text-botanical-950">
                  {activeComplex.title}
                </h2>
                <p className="text-xs italic text-[#4E6268]">{activeComplex.latinTitle}</p>
              </div>

              {/* Primary 2-Tab Split: Sendi & 3D | Penanda */}
              <div className="grid grid-cols-2 gap-1 rounded-xl bg-ivory-200 p-1">
                <button
                  type="button"
                  onClick={() => setComplexSubTab('joints')}
                  className={`rounded-lg py-1.5 text-xs font-semibold transition ${
                    complexSubTab === 'joints'
                      ? 'bg-white text-botanical-950 shadow-sm'
                      : 'text-[#4E6268] hover:text-botanical-950'
                  }`}
                >
                  Sendi & 3D
                </button>
                <button
                  type="button"
                  onClick={() => setComplexSubTab('landmarks')}
                  className={`rounded-lg py-1.5 text-xs font-semibold transition ${
                    complexSubTab === 'landmarks'
                      ? 'bg-white text-botanical-950 shadow-sm'
                      : 'text-[#4E6268] hover:text-botanical-950'
                  }`}
                >
                  Penanda ({activeComplex.landmarks.length})
                </button>
              </div>

              {complexSubTab === 'joints' ? (
                <div className="space-y-3">
                  {/* Joint Focus Selector */}
                  <div className="flex flex-wrap gap-1 rounded-xl border border-ivory-300 bg-white p-1">
                    <button
                      type="button"
                      onClick={() => setComplexJointId('all')}
                      className={`flex-1 rounded-lg px-2 py-1.5 text-xs font-semibold transition ${
                        complexJointId === 'all'
                          ? 'bg-botanical-950 text-white'
                          : 'text-[#4E6268] hover:bg-ivory-100'
                      }`}
                    >
                      Semua
                    </button>
                    {activeComplex.joints.map((j) => (
                      <button
                        key={j.id}
                        type="button"
                        onClick={() => setComplexJointId(j.id)}
                        className={`flex-1 whitespace-nowrap rounded-lg px-2 py-1.5 text-xs font-semibold transition ${
                          complexJointId === j.id
                            ? 'bg-botanical-950 text-white'
                            : 'text-[#4E6268] hover:bg-ivory-100'
                        }`}
                      >
                        {j.shortLabel}
                      </button>
                    ))}
                  </div>

                  {/* Active Joint Card */}
                  <div className="rounded-2xl border border-ivory-300 bg-white p-3.5 space-y-2">
                    <h3 className="text-sm font-bold text-botanical-950">
                      {activeJointObj ? activeJointObj.title : activeComplex.overviewTitle}
                    </h3>
                    <p className="text-xs leading-relaxed text-[#4E6268]">
                      {activeJointObj ? activeJointObj.description : activeComplex.overviewDesc}
                    </p>
                    {isShoulderComplex &&
                      activeJointObj &&
                      (activeJointObj.id === 'AC' ||
                        activeJointObj.id === 'GH' ||
                        activeJointObj.id === 'SC') &&
                      EPITOME_REFERENCES[EPITOME_SHOULDER_COPY[activeJointObj.id].refKey] && (
                        <a
                          href={
                            EPITOME_REFERENCES[EPITOME_SHOULDER_COPY[activeJointObj.id].refKey].url
                          }
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 pt-0.5 text-[11px] font-semibold text-botanical-700 hover:underline"
                        >
                          Rujukan ilmiah <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                  </div>

                  {/* Clean Exploded Slider (works for ALL 6 complexes!) */}
                  <div className="rounded-2xl border border-ivory-300 bg-white p-3.5">
                    <div className="mb-1.5 flex items-center justify-between text-xs">
                      <span className="font-medium text-botanical-950">
                        Pisahkan tulang ({Math.round(explodedFactor * 100)}%)
                      </span>
                      <button
                        type="button"
                        onClick={() => setExplodedFactor((p) => (p > 0.1 ? 0 : 0.72))}
                        className="font-semibold text-botanical-700 hover:underline"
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

                  {/* Bones Visibility & Quick Jump List */}
                  <div className="divide-y divide-ivory-200 overflow-hidden rounded-2xl border border-ivory-300 bg-white">
                    {activeComplex.bones.map((bone) => {
                      const isHidden = hiddenComplexBoneKeys.includes(bone.key);
                      const hasLm = activeComplex.landmarks.some((l) => l.boneKey === bone.key);
                      return (
                        <div key={bone.key} className="flex items-center gap-2 px-3 py-2.5">
                          <button
                            type="button"
                            onClick={() => toggleComplexBoneVisibility(bone.key)}
                            title={isHidden ? 'Tampilkan tulang' : 'Sembunyikan tulang'}
                            className={`rounded-lg p-1.5 transition ${
                              isHidden
                                ? 'text-[#86969B]/50 hover:text-[#4E6268]'
                                : 'text-botanical-700 hover:bg-[#EBF5F3]'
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
                            disabled={!hasLm}
                            onClick={() => {
                              const first = activeComplex.landmarks.find(
                                (l) => l.boneKey === bone.key
                              );
                              if (!first) return;
                              setComplexBoneKeyFilter(bone.key);
                              const groups = Array.from(
                                new Set(
                                  activeComplex.landmarks
                                    .filter((l) => l.boneKey === bone.key)
                                    .map((l) => l.groupName)
                                    .filter((g): g is string => Boolean(g))
                                )
                              );
                              setComplexGroupFilter(groups.length > 1 ? groups[0] : 'ALL');
                              setSelectedComplexLandmark(first);
                              setComplexSubTab('landmarks');
                            }}
                            className="flex flex-1 items-center justify-between text-left disabled:cursor-default"
                          >
                            <div className="min-w-0 pr-2">
                              <div
                                className={`truncate text-xs font-semibold ${
                                  isHidden ? 'text-[#86969B] line-through' : 'text-botanical-950'
                                }`}
                              >
                                {bone.label}
                              </div>
                              <div className="truncate text-[11px] text-[#4E6268]">
                                {bone.latinName}
                              </div>
                            </div>
                            {hasLm && <ChevronRight className="h-4 w-4 shrink-0 text-[#86969B]" />}
                          </button>
                        </div>
                      );
                    })}
                  </div>

                  {/* Muscle Paths */}
                  {activeComplex.musclePaths.length > 0 && (
                    <div>
                      <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-[#86969B]">
                        Jalur Otot (Origo → Insersi)
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {activeComplex.musclePaths.map((mp) => (
                          <button
                            key={mp.muscle}
                            type="button"
                            title={mp.summary}
                            onClick={() => {
                              const found = activeComplex.landmarks.find(
                                (lm) => lm.id === mp.targetLandmarkId
                              );
                              if (found) {
                                setComplexBoneKeyFilter(found.boneKey);
                                setComplexGroupFilter(found.groupName || 'ALL');
                                setSelectedComplexLandmark(found);
                                setComplexSubTab('landmarks');
                              }
                            }}
                            className="rounded-full border border-ivory-300 bg-white px-2.5 py-1 text-[11px] font-medium text-botanical-900 transition hover:border-botanical-700 hover:bg-[#EBF5F3] hover:text-botanical-950"
                          >
                            {mp.muscle}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                /* TAB 2: PENANDA 3D (ALL 6 COMPLEXES) */
                <div className="space-y-3">
                  {/* Bone Filter Pills */}
                  {complexBonesWithLandmarks.length > 1 && (
                    <div className="flex flex-wrap gap-1.5">
                      {complexBonesWithLandmarks.map((b) => (
                        <button
                          key={b.key}
                          type="button"
                          onClick={() => {
                            setComplexBoneKeyFilter(b.key);
                            const list = activeComplex.landmarks.filter(
                              (l) => l.boneKey === b.key
                            );
                            const groups = Array.from(
                              new Set(
                                list.map((l) => l.groupName).filter((g): g is string => Boolean(g))
                              )
                            );
                            setComplexGroupFilter(groups.length > 1 ? groups[0] : 'ALL');
                            if (list[0]) setSelectedComplexLandmark(list[0]);
                          }}
                          className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                            complexBoneKeyFilter === b.key
                              ? 'bg-botanical-950 text-white'
                              : 'border border-ivory-300 bg-white text-[#4E6268] hover:border-botanical-700 hover:text-botanical-950'
                          }`}
                        >
                          {b.label.split(' ')[0]} · {b.count}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Optional Subgroup Filter Pills (e.g. Bilah / Prosesus / Insersi) */}
                  {complexGroupsForActiveBone.length > 1 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {complexGroupsForActiveBone.map((grp) => (
                        <button
                          key={grp}
                          type="button"
                          onClick={() => {
                            setComplexGroupFilter(grp);
                            const first = activeComplex.landmarks.find(
                              (l) => l.boneKey === complexBoneKeyFilter && l.groupName === grp
                            );
                            if (first) setSelectedComplexLandmark(first);
                          }}
                          className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                            complexGroupFilter === grp
                              ? 'bg-[#0F635D] text-white'
                              : 'bg-ivory-200 text-[#4E6268] hover:text-botanical-950'
                          }`}
                        >
                          {grp}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Active Landmark Reading Card */}
                  {selectedComplexLandmark && (
                    <div className="rounded-2xl border border-ivory-300 border-l-[3px] border-l-gold-500 bg-white p-3.5 shadow-sm">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-sm font-bold text-botanical-950">
                            {selectedComplexLandmark.name}
                          </div>
                          <div className="text-xs font-medium text-[#0F635D]">
                            {selectedComplexLandmark.alias}
                          </div>
                        </div>
                        {selectedComplexLandmark.ta && (
                          <span className="shrink-0 rounded-md bg-ivory-200 px-2 py-0.5 text-[10px] font-bold text-botanical-900">
                            TA2 {selectedComplexLandmark.ta}
                          </span>
                        )}
                      </div>
                      <p className="mt-2 text-xs leading-relaxed text-[#4E6268]">
                        {selectedComplexLandmark.note}
                      </p>

                      {selectedComplexLandmark.ta === '1184' && (
                        <div className="mt-2.5 rounded-xl bg-ivory-100 p-2.5">
                          <div className="flex gap-1">
                            {EPITOME_FACETS_3.map((f, idx) => (
                              <button
                                key={f.caption}
                                type="button"
                                onClick={() => setSelectedFacetIdx(idx)}
                                className={`flex-1 rounded-lg py-1 text-[10px] font-semibold transition ${
                                  selectedFacetIdx === idx
                                    ? 'bg-botanical-950 text-white'
                                    : 'bg-white text-[#4E6268]'
                                }`}
                              >
                                {f.caption.replace('Faset ', '')}
                              </button>
                            ))}
                          </div>
                          <p className="mt-1.5 text-[11px] text-[#4E6268]">
                            <b className="text-botanical-950">
                              {EPITOME_FACETS_3[selectedFacetIdx].alias}:
                            </b>{' '}
                            {EPITOME_FACETS_3[selectedFacetIdx].note}
                          </p>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Clean Compact Numbered Landmark List */}
                  <div className="max-h-[300px] divide-y divide-ivory-200 overflow-y-auto rounded-2xl border border-ivory-300 bg-white">
                    {activeComplexLandmarkList.map((lm, idx) => {
                      const isAct = selectedComplexLandmark?.id === lm.id;
                      return (
                        <button
                          key={lm.id}
                          type="button"
                          onClick={() => setSelectedComplexLandmark(lm)}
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
                              {lm.name}
                            </div>
                            <div className="truncate text-[10px] text-[#4E6268]">{lm.alias}</div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          ) : activeBone ? (
            /* ================= STEP 3: BONE DETAIL (CLEAN, UNIFIED PALETTE) ================= */
            <div className="space-y-3.5">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => {
                    setActiveBone(null);
                    setActiveDbStructure(null);
                  }}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#4E6268] hover:text-botanical-950"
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
                    className="rounded-lg border border-ivory-300 bg-white p-1 text-[#4E6268] hover:text-botanical-950 disabled:opacity-30"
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
                    className="rounded-lg border border-ivory-300 bg-white p-1 text-[#4E6268] hover:text-botanical-950 disabled:opacity-30"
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
                  <p className="text-sm font-medium text-[#0F635D]">
                    {activeBone.label}
                    {activeBone.side ? ` (${activeBone.side})` : ''}
                  </p>
                </div>

                {activeDbStructure && (
                  <button
                    type="button"
                    onClick={() => handleToggleBookmark(activeDbStructure)}
                    className={`rounded-xl border p-2 transition ${
                      isStructureBookmarked(activeDbStructure)
                        ? 'border-gold-500 bg-gold-500/10 text-gold-600'
                        : 'border-ivory-300 bg-white text-[#86969B] hover:text-botanical-950'
                    }`}
                  >
                    <Bookmark
                      className="h-4 w-4"
                      fill={isStructureBookmarked(activeDbStructure) ? 'currentColor' : 'none'}
                    />
                  </button>
                )}
              </div>

              {/* Direct Shortcut to the Matching Anatomical Complex (Works for ALL 6 Complexes!) */}
              {matchingComplexForActiveBone && (
                <button
                  type="button"
                  onClick={() =>
                    openComplex(
                      matchingComplexForActiveBone.complex.id,
                      'joints',
                      matchingComplexForActiveBone.boneKey
                    )
                  }
                  className="flex w-full items-center justify-between rounded-xl bg-botanical-950 px-3.5 py-2.5 text-left text-white transition hover:bg-botanical-800"
                >
                  <span className="truncate pr-2 text-xs font-semibold">
                    Buka {matchingComplexForActiveBone.complex.title}
                  </span>
                  <ArrowRight className="h-4 w-4 shrink-0 text-cyanGlow-400" />
                </button>
              )}

              {/* Clean 2-Tab Split: Penanda 3D | Ringkasan & Klinis */}
              {activeDbStructure && (
                <div className="grid grid-cols-2 gap-1 rounded-xl bg-ivory-200 p-1">
                  <button
                    type="button"
                    onClick={() => setBoneDetailTab('parts')}
                    className={`rounded-lg py-1.5 text-xs font-semibold transition ${
                      boneDetailTab === 'parts'
                        ? 'bg-white text-botanical-950 shadow-sm'
                        : 'text-[#4E6268] hover:text-botanical-950'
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
                        : 'text-[#4E6268] hover:text-botanical-950'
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
                    <div className="rounded-2xl border border-ivory-300 border-l-[3px] border-l-gold-500 bg-white p-3.5 shadow-sm">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-sm font-semibold text-botanical-950">
                            {selectedBonePart.name}
                          </div>
                          <div className="text-xs font-medium text-[#0F635D]">
                            {selectedBonePart.alias}
                          </div>
                        </div>
                        {selectedBonePart.ta && (
                          <span className="shrink-0 rounded-md bg-ivory-200 px-2 py-0.5 text-[10px] font-semibold text-botanical-900">
                            TA2 {selectedBonePart.ta}
                          </span>
                        )}
                      </div>
                      <p className="mt-2 text-xs leading-relaxed text-[#4E6268]">
                        {selectedBonePart.note}
                      </p>
                    </div>
                  )}

                  <div className="max-h-[300px] divide-y divide-ivory-200 overflow-y-auto rounded-2xl border border-ivory-300 bg-white">
                    {activeBoneParts.map((part, idx) => {
                      const isAct = selectedBonePart?.id === part.id;
                      return (
                        <button
                          key={part.id}
                          type="button"
                          onClick={() => setSelectedBonePart(part)}
                          className={`flex w-full items-center gap-2.5 px-3 py-2.5 text-left transition ${
                            isAct ? 'bg-[#EBF5F3]' : 'hover:bg-ivory-50'
                          }`}
                        >
                          <span
                            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold transition ${
                              isAct
                                ? 'bg-botanical-950 text-gold-400'
                                : 'bg-ivory-200 text-[#4E6268]'
                            }`}
                          >
                            {idx + 1}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-xs font-semibold text-botanical-950">
                              {part.name}
                            </div>
                            <div className="truncate text-[11px] text-[#4E6268]">{part.alias}</div>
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
                  <div className="space-y-2.5 rounded-2xl border border-ivory-300 bg-white p-4">
                    <p className="text-xs leading-relaxed text-[#4E6268]">
                      {activeDbStructure.description}
                    </p>
                    {activeDbStructure.articulation && (
                      <div className="border-t border-ivory-200 pt-2.5">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#86969B]">
                          Persendian
                        </span>
                        <p className="mt-0.5 text-xs text-botanical-950">
                          {activeDbStructure.articulation}
                        </p>
                      </div>
                    )}
                  </div>

                  {activeDbStructure.clinicalNotes && (
                    <div className="rounded-2xl border border-ivory-300 bg-[#EBF5F3]/75 p-4">
                      <div className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-botanical-950">
                        <Stethoscope className="h-3.5 w-3.5 text-[#0F635D]" />
                        Korelasi Klinis
                      </div>
                      <p className="text-xs leading-relaxed text-[#4E6268]">
                        {activeDbStructure.clinicalNotes}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : selectedRegionIdx !== null ? (
            /* ================= STEP 2: REGION BONE LIST ================= */
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setSelectedRegionIdx(null)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#4E6268] hover:text-botanical-950"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Atlas tulang
                </button>
                <span className="text-xs font-medium text-[#86969B]">
                  {EPITOME_REGIONS[selectedRegionIdx].boneCount} entri
                </span>
              </div>

              <div>
                <h2 className="font-serif text-xl font-bold text-botanical-950">
                  {EPITOME_REGIONS[selectedRegionIdx].name}
                </h2>
                <p className="text-xs italic text-[#4E6268]">
                  {EPITOME_REGIONS[selectedRegionIdx].latinName}
                </p>
              </div>

              {regionSubgroups.length > 1 && (
                <div className="flex flex-wrap gap-1">
                  <button
                    type="button"
                    onClick={() => setActiveSubgroupFilter('ALL')}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                      activeSubgroupFilter === 'ALL'
                        ? 'bg-botanical-950 text-white'
                        : 'border border-ivory-300 bg-white text-[#4E6268] hover:text-botanical-950'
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
                          : 'border border-ivory-300 bg-white text-[#4E6268] hover:text-botanical-950'
                      }`}
                    >
                      {group}
                    </button>
                  ))}
                </div>
              )}

              <div className="divide-y divide-ivory-200 overflow-hidden rounded-2xl border border-ivory-300 bg-white">
                {regionBoneList.map((bone) => (
                  <button
                    key={bone.id}
                    type="button"
                    onClick={() => handleSelectBone(bone)}
                    className="flex w-full items-center justify-between px-3.5 py-2.5 text-left transition hover:bg-ivory-50"
                  >
                    <div className="min-w-0 pr-2">
                      <div className="truncate text-xs font-semibold text-botanical-950">
                        {bone.name}
                      </div>
                      <div className="truncate text-[11px] text-[#4E6268]">
                        {bone.label}
                        {bone.side ? ` · ${bone.side}` : ''}
                      </div>
                    </div>
                    <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#86969B]" />
                  </button>
                ))}
              </div>
            </div>
          ) : (
            /* ================= STEP 1: CLEAN 2-TAB HOME (ATLAS 199 | KOMPLEKS SENDI 6) ================= */
            <div className="space-y-3.5">
              <div className="grid grid-cols-2 gap-1 rounded-xl bg-ivory-200 p-1">
                <button
                  type="button"
                  onClick={() => setHomeTab('atlas')}
                  className={`rounded-lg py-1.5 text-xs font-semibold transition ${
                    homeTab === 'atlas'
                      ? 'bg-white text-botanical-950 shadow-sm'
                      : 'text-[#4E6268] hover:text-botanical-950'
                  }`}
                >
                  Atlas Tulang (199)
                </button>
                <button
                  type="button"
                  onClick={() => setHomeTab('complexes')}
                  className={`rounded-lg py-1.5 text-xs font-semibold transition ${
                    homeTab === 'complexes'
                      ? 'bg-white text-botanical-950 shadow-sm'
                      : 'text-[#4E6268] hover:text-botanical-950'
                  }`}
                >
                  Kompleks Sendi (6)
                </button>
              </div>

              {homeTab === 'atlas' ? (
                <>
                  <div className="flex items-end justify-between">
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-gold-600">
                        OSTEOLOGI
                      </p>
                      <h1 className="font-serif text-2xl font-bold text-botanical-950">
                        Atlas tulang
                      </h1>
                    </div>
                    <span className="text-xs font-medium text-[#86969B]">6 regio · 199 entri</span>
                  </div>

                  <div className="divide-y divide-ivory-200 overflow-hidden rounded-2xl border border-ivory-300 bg-white">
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
                          className="flex w-full items-center gap-3 px-3.5 py-3 text-left transition hover:bg-ivory-50"
                        >
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-ivory-100">
                            <RegionIcon slug={slug} className="h-7 w-7" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-sm font-semibold text-botanical-950">
                              {epReg.name}
                            </div>
                            <div className="truncate text-xs italic text-[#4E6268]">
                              {epReg.latinName}
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 text-[#86969B]">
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
                    onClick={() => setHomeTab('complexes')}
                    className="group flex w-full items-center justify-between rounded-2xl bg-botanical-950 px-4 py-3.5 text-left text-white shadow-md transition hover:bg-botanical-800"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-cyanGlow-400">
                        <Layers className="h-4 w-4" />
                      </div>
                      <div>
                        <div className="text-sm font-semibold">6 Kompleks Sendi 3D</div>
                        <div className="text-[11px] text-white/70">
                          Bahu, Tengkorak, Toraks, Siku, Panggul & Lutut
                        </div>
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 text-cyanGlow-400 transition-transform group-hover:translate-x-1" />
                  </button>
                </>
              ) : (
                <>
                  <div className="flex items-end justify-between">
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-gold-600">
                        ARTROLOGI & BEDAH 3D
                      </p>
                      <h1 className="font-serif text-2xl font-bold text-botanical-950">
                        Kompleks sendi
                      </h1>
                    </div>
                    <span className="text-xs font-medium text-[#86969B]">6 kompleks lengkap</span>
                  </div>

                  <div className="divide-y divide-ivory-200 overflow-hidden rounded-2xl border border-ivory-300 bg-white">
                    {ANATOMICAL_COMPLEXES.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => openComplex(c.id, 'joints')}
                        className="flex w-full items-center justify-between gap-3 px-3.5 py-3 text-left transition hover:bg-ivory-50"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-sm font-semibold text-botanical-950">
                            {c.title}
                          </div>
                          <div className="truncate text-[11px] italic text-[#0F635D]">
                            {c.latinTitle}
                          </div>
                          <div className="mt-0.5 truncate text-[11px] text-[#4E6268]">
                            {c.subtitle}
                          </div>
                        </div>
                        <ChevronRight className="h-4 w-4 shrink-0 text-[#86969B]" />
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
};
