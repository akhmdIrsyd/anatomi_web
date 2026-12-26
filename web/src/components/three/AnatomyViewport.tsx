import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Html, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import {
  Minus,
  PanelRightClose,
  PanelRightOpen,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Sun,
  Tag,
} from 'lucide-react';
import {
  AnatomicalStructure,
  CameraPreset,
  Landmark,
  Region,
  RenderMode,
} from '../../types/anatomy';
import { SkeletonBoundsMap, SkeletonScene } from './SkeletonScene';

export interface PartMarker3D {
  id: string;
  name: string;
  alias: string;
  nodeName: string;
  normPos: [number, number, number];
  yaw: number;
  pitch: number;
  blind?: boolean;
  pinLabel?: string;
}

function getDirectionFromYawPitch(yawDeg: number, pitchDeg: number): [number, number, number] {
  const yaw = (yawDeg * Math.PI) / 180;
  const pitch = (pitchDeg * Math.PI) / 180;
  return [
    Math.sin(yaw) * Math.cos(pitch),
    Math.sin(pitch),
    Math.cos(yaw) * Math.cos(pitch),
  ];
}

function computeNodesBounds(
  nodeNames: string[],
  bounds: SkeletonBoundsMap | null
): { center: [number, number, number]; radius: number } | null {
  if (!bounds?.nodes || nodeNames.length === 0) return null;
  const bx = new THREE.Box3();
  let count = 0;
  for (const n of nodeNames) {
    const nb = bounds.nodes[n];
    if (!nb) continue;
    bx.expandByPoint(new THREE.Vector3(...nb.min));
    bx.expandByPoint(new THREE.Vector3(...nb.max));
    count++;
  }
  if (count === 0) return null;
  const c = new THREE.Vector3();
  const s = new THREE.Sphere();
  bx.getCenter(c);
  bx.getBoundingSphere(s);
  return { center: [c.x, c.y, c.z], radius: Math.max(0.2, s.radius) };
}

function getPartWorldPos(
  part: PartMarker3D,
  bounds: SkeletonBoundsMap | null,
  mode: 'skeleton' | 'shoulder',
  onlyMeshKey: string | null,
  complexNodes: string[],
  complexExplodeMap: Record<string, [number, number, number]> | undefined,
  explodedFactor: number
): { pos: [number, number, number]; radius: number } | null {
  if (!bounds?.nodes) return null;
  const nb = bounds.nodes[part.nodeName];
  if (!nb) return null;

  const [u, v, w] = part.normPos;
  let x = nb.min[0] + u * (nb.max[0] - nb.min[0]);
  let y = nb.min[1] + v * (nb.max[1] - nb.min[1]);
  let z = nb.min[2] + w * (nb.max[2] - nb.min[2]);

  if (complexNodes.length > 0) {
    const cb = computeNodesBounds(complexNodes, bounds);
    if (cb) {
      x -= cb.center[0];
      y -= cb.center[1];
      z -= cb.center[2];
    }
    const ev = complexExplodeMap?.[part.nodeName];
    if (ev && explodedFactor > 0) {
      x += ev[0] * explodedFactor;
      y += ev[1] * explodedFactor;
      z += ev[2] * explodedFactor;
    }
  } else if (mode === 'shoulder') {
    x -= bounds.shoulder.center[0];
    y -= bounds.shoulder.center[1];
    z -= bounds.shoulder.center[2];
    if (explodedFactor > 0) {
      const s = explodedFactor * 0.26;
      if (part.nodeName === 'right-clavicle') {
        x += 0.05 * s;
        y += 0.9 * s;
        z += 0.45 * s;
      } else if (part.nodeName === 'right-scapula') {
        x += 0.45 * s;
        y -= 0.15 * s;
        z -= 0.8 * s;
      } else if (part.nodeName === 'right-humerus') {
        x -= 1.05 * s;
        y -= 0.45 * s;
        z += 0.1 * s;
      }
    }
  } else if (onlyMeshKey) {
    x -= nb.center[0];
    y -= nb.center[1];
    z -= nb.center[2];
  }

  return { pos: [x, y, z], radius: nb.radius };
}

function getDirectionForPreset(preset: CameraPreset): [number, number, number] {
  switch (preset) {
    case 'posterior':
      return [0, 0.04, -1];
    case 'lateral_r':
      return [-1, 0.04, 0.05];
    case 'lateral_l':
      return [1, 0.04, 0.05];
    case 'superior':
      return [0, 0.98, 0.18];
    case 'inferior':
      return [0, -0.98, 0.18];
    case 'anterior':
    default:
      return [0, 0.04, 1];
  }
}

interface CameraRigProps {
  desiredPosition: [number, number, number];
  desiredTarget: [number, number, number];
  zoomScale: number;
  autoRotate: boolean;
  controlsRef: React.RefObject<OrbitControlsImpl>;
  isInteractingRef: React.MutableRefObject<boolean>;
}

const IS_MOBILE_DEVICE = typeof window !== 'undefined' && window.innerWidth < 768;

const CameraRig: React.FC<CameraRigProps> = ({
  desiredPosition,
  desiredTarget,
  zoomScale,
  autoRotate,
  controlsRef,
  isInteractingRef,
}) => {
  const { camera, gl, invalidate } = useThree();
  const animating = useRef(false);
  const goalPos = useRef(new THREE.Vector3(...desiredPosition));
  const goalTarget = useRef(new THREE.Vector3(...desiredTarget));
  const dprTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const targetVec = new THREE.Vector3(...desiredTarget);
    const posVec = new THREE.Vector3(...desiredPosition);
    const dir = posVec.clone().sub(targetVec);
    dir.divideScalar(Math.max(0.45, zoomScale));
    goalPos.current.copy(targetVec.clone().add(dir));
    goalTarget.current.copy(targetVec);
    animating.current = true;
    invalidate();
  }, [desiredPosition, desiredTarget, zoomScale, invalidate]);

  useEffect(() => {
    if (autoRotate) {
      invalidate();
    }
  }, [autoRotate, invalidate]);

  useEffect(() => {
    return () => {
      if (dprTimerRef.current) window.clearTimeout(dprTimerRef.current);
    };
  }, []);

  useFrame((_, delta) => {
    const controls = controlsRef.current;
    if (!controls) return;

    if (animating.current) {
      // Frame-rate independent exponential smoothing (silky at 60Hz, 90Hz & 120Hz!)
      const alpha = 1 - Math.exp(-8.5 * Math.min(delta, 0.05));
      camera.position.lerp(goalPos.current, alpha);
      controls.target.lerp(goalTarget.current, alpha);
      controls.update();

      if (
        camera.position.distanceTo(goalPos.current) < 0.012 &&
        controls.target.distanceTo(goalTarget.current) < 0.012
      ) {
        camera.position.copy(goalPos.current);
        controls.target.copy(goalTarget.current);
        controls.update();
        animating.current = false;
      } else {
        invalidate();
      }
    } else if (autoRotate) {
      controls.update();
      invalidate();
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.075}
      rotateSpeed={0.85}
      zoomSpeed={0.95}
      panSpeed={0.85}
      autoRotate={autoRotate}
      autoRotateSpeed={1.0}
      minDistance={0.45}
      maxDistance={12}
      onStart={() => {
        animating.current = false;
        isInteractingRef.current = true;
        if (dprTimerRef.current) window.clearTimeout(dprTimerRef.current);
        // Drop to 1.0 DPR while orbiting for locked 60-120fps smoothness on mobile & laptops
        gl.setPixelRatio(1);
      }}
      onEnd={() => {
        isInteractingRef.current = false;
        if (dprTimerRef.current) window.clearTimeout(dprTimerRef.current);
        // Restore crisp resting DPR after inertia settles
        dprTimerRef.current = window.setTimeout(() => {
          const maxDpr = IS_MOBILE_DEVICE ? 1.25 : 1.5;
          gl.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
          invalidate();
        }, 180);
      }}
      onChange={() => {
        invalidate();
      }}
    />
  );
};

// Isolated tooltip micro-component: updates text via ref callback WITHOUT re-rendering Canvas!
interface TooltipHandle {
  setText: (text: string | null) => void;
}

const HoverTooltipBanner = React.forwardRef<
  TooltipHandle,
  {
    fallbackText: string | null;
    panelOpen: boolean;
  }
>(({ fallbackText, panelOpen }, ref) => {
  const [hoverText, setHoverText] = useState<string | null>(null);

  React.useImperativeHandle(ref, () => ({
    setText: (t) => setHoverText(t),
  }));

  const text = hoverText || fallbackText;
  if (!text) return null;

  return (
    <div
      className={`pointer-events-none absolute bottom-[168px] z-20 max-w-[88%] -translate-x-1/2 lg:bottom-16 ${
        panelOpen ? 'left-1/2 lg:left-[34%]' : 'left-1/2'
      }`}
    >
      <div className="truncate rounded-full border border-cyanGlow-400/40 bg-botanical-950/90 px-4 py-1.5 text-xs font-medium text-cyanGlow-400 shadow-xl backdrop-blur-md">
        {text}
      </div>
    </div>
  );
});

export interface AnatomyViewportProps {
  mode?: 'skeleton' | 'shoulder';
  onlyMeshKey?: string | null;
  complexNodes?: string[];
  complexExplodeMap?: Record<string, [number, number, number]>;
  hiddenNodeNames?: string[];
  shoulderJointFocus?: 'all' | 'AC' | 'GH' | 'SC';
  shoulderSoloBone?: 'S' | 'C' | 'H' | null;
  customDirectionOverride?: [number, number, number] | null;
  showCartilage?: boolean;
  onToggleCartilage?: () => void;
  sideLight?: boolean;
  onToggleSideLight?: () => void;
  regions: Region[];
  activeRegionSlug?: string | null;
  activeStructure?: AnatomicalStructure | null;
  activeBoneNodes?: string[];
  partPins?: PartMarker3D[];
  activePartMarker?: PartMarker3D | null;
  alwaysShowPartPins?: boolean;
  onSelectPartMarker?: (part: PartMarker3D) => void;
  activeLandmarkId?: string | null;
  hoveredLandmarkId?: string | null;
  hoveredRegionSlug?: string | null;
  renderMode?: RenderMode;
  onRenderModeChange?: (mode: RenderMode) => void;
  hiddenMeshKeys?: string[];
  explodedFactor?: number;
  highlightMeshOverride?: string | null;
  showLabelsDefault?: boolean;
  interactiveHint?: string | null;
  panelOpen?: boolean;
  mobileSheetExpanded?: boolean;
  onTogglePanel?: () => void;
  onSelectRegion?: (region: Region) => void;
  onSelectMesh?: (meshKey: string, regionGroup?: string, boneNodeName?: string) => void;
  onSelectLandmark?: (landmark: Landmark) => void;
}

export const AnatomyViewport: React.FC<AnatomyViewportProps> = ({
  mode = 'skeleton',
  onlyMeshKey = null,
  complexNodes = [],
  complexExplodeMap,
  hiddenNodeNames = [],
  shoulderJointFocus = 'all',
  shoulderSoloBone = null,
  customDirectionOverride = null,
  showCartilage = true,
  onToggleCartilage,
  sideLight = false,
  onToggleSideLight,
  regions,
  activeRegionSlug,
  activeStructure,
  activeBoneNodes = [],
  partPins = [],
  activePartMarker = null,
  alwaysShowPartPins = false,
  onSelectPartMarker,
  activeLandmarkId,
  hoveredLandmarkId: externalHoveredLandmarkId,
  hoveredRegionSlug,
  renderMode = 'normal',
  onRenderModeChange,
  hiddenMeshKeys = [],
  explodedFactor = 0,
  highlightMeshOverride,
  showLabelsDefault = true,
  panelOpen = true,
  mobileSheetExpanded = false,
  onTogglePanel,
  onSelectRegion,
  onSelectMesh,
  onSelectLandmark,
}) => {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const tooltipRef = useRef<TooltipHandle>(null);
  const isInteractingRef = useRef(false);

  const [bounds, setBounds] = useState<SkeletonBoundsMap | null>(null);
  const [preset, setPreset] = useState<CameraPreset>('anterior');
  const [manualPresetOverride, setManualPresetOverride] = useState(false);
  const [showLabels, setShowLabels] = useState(showLabelsDefault);

  // Whenever user picks a new bone part/landmark, release manual preset override so camera flies to that part's optimal angle!
  useEffect(() => {
    if (activePartMarker) {
      setManualPresetOverride(false);
    }
  }, [activePartMarker?.id]);
  const [autoRotate, setAutoRotate] = useState(false);
  const [zoomScale, setZoomScale] = useState(1);
  const [surroundingOpacity, setSurroundingOpacity] = useState(0.25);
  const [localHoveredLandmarkId, setLocalHoveredLandmarkId] = useState<string | null>(null);

  // Sync opacity cleanly when user switches between Solid / Isolasi
  useEffect(() => {
    if (renderMode === 'isolate') {
      setSurroundingOpacity(0.1);
    } else if (renderMode === 'normal') {
      setSurroundingOpacity((prev) => (prev < 0.15 ? 0.25 : prev));
    }
  }, [renderMode]);

  const hoveredLandmarkId = externalHoveredLandmarkId ?? localHoveredLandmarkId;
  const activeRegion = regions.find((r) => r.slug === activeRegionSlug) || null;
  const hoveredRegion = regions.find((r) => r.slug === hoveredRegionSlug) || null;
  const activeLandmark =
    activeStructure?.landmarks.find((lm) => lm.id === activeLandmarkId) || null;

  const effectiveMeshKey = highlightMeshOverride ?? activeStructure?.meshKey ?? null;

  const hasActiveFocus =
    activeBoneNodes.length > 0 ||
    Boolean(activePartMarker) ||
    Boolean(effectiveMeshKey) ||
    Boolean(activeRegion) ||
    (mode === 'shoulder' && shoulderJointFocus !== 'all');

  const handleBoundsReady = useCallback((b: SkeletonBoundsMap) => {
    setBounds(b);
  }, []);

  const { desiredPosition, desiredTarget } = useMemo(() => {
    const landmarkDir =
      activePartMarker && !manualPresetOverride
        ? getDirectionFromYawPitch(activePartMarker.yaw, activePartMarker.pitch)
        : null;
    const [dx, dy, dz] =
      customDirectionOverride || landmarkDir || getDirectionForPreset(preset);
    const dirVec = new THREE.Vector3(dx, dy, dz).normalize();

    const isDesktop = typeof window !== 'undefined' && window.innerWidth >= 1024;
    const xShift = isDesktop && panelOpen ? 0.32 : 0;
    const yShift = !isDesktop ? (mobileSheetExpanded ? -0.78 : -0.18) : 0;

    if (!bounds) {
      return {
        desiredTarget: [xShift, yShift, 0] as [number, number, number],
        desiredPosition: [xShift + dirVec.x * 6.2, yShift + dirVec.y * 6.2, dirVec.z * 6.2] as [
          number,
          number,
          number,
        ],
      };
    }

    // Universal 3D Part Focus (works on ALL 199 bones & ALL 6 Anatomical Complexes + Studio 3D!)
    if (activePartMarker) {
      const hit = getPartWorldPos(
        activePartMarker,
        bounds,
        mode,
        onlyMeshKey,
        complexNodes,
        complexExplodeMap,
        explodedFactor
      );
      if (hit) {
        const { pos, radius } = hit;
        const complexBounds =
          complexNodes.length > 0 ? computeNodesBounds(complexNodes, bounds) : null;
        const baseR = complexBounds
          ? Math.max(radius, complexBounds.radius * 0.65)
          : mode === 'shoulder'
            ? Math.max(radius, bounds.shoulder.radius * 0.72)
            : radius;
        const dist = Math.max(0.68, Math.min(2.6, baseR * (isDesktop ? 2.75 : 3.15)));
        const shiftX = isDesktop && panelOpen ? dist * 0.1 : 0;
        const shiftY = !isDesktop && mobileSheetExpanded ? -dist * 0.16 : 0;
        const target: [number, number, number] = [pos[0] + shiftX, pos[1] + shiftY, pos[2]];
        return {
          desiredTarget: target,
          desiredPosition: [
            target[0] + dirVec.x * dist,
            target[1] + dirVec.y * dist,
            target[2] + dirVec.z * dist,
          ] as [number, number, number],
        };
      }
    }

    if (complexNodes.length > 0) {
      const cb = computeNodesBounds(complexNodes, bounds);
      if (cb) {
        const dist = Math.max(1.05, Math.min(4.2, cb.radius * (isDesktop ? 2.95 : 3.35)));
        const tX = isDesktop && panelOpen ? dist * 0.09 : 0;
        const tY = !isDesktop && mobileSheetExpanded ? -dist * 0.16 : 0;
        return {
          desiredTarget: [tX, tY, 0] as [number, number, number],
          desiredPosition: [tX + dirVec.x * dist, tY + dirVec.y * dist, dirVec.z * dist] as [
            number,
            number,
            number,
          ],
        };
      }
    }

    if (mode === 'shoulder') {
      const dist = Math.max(1.35, bounds.shoulder.radius * (isDesktop ? 3.05 : 3.35));
      const tX = isDesktop && panelOpen ? 0.16 : 0;
      const tY = !isDesktop && mobileSheetExpanded ? -0.22 : 0;
      return {
        desiredTarget: [tX, tY, 0] as [number, number, number],
        desiredPosition: [tX + dirVec.x * dist, tY + dirVec.y * dist, dirVec.z * dist] as [
          number,
          number,
          number,
        ],
      };
    }

    if (onlyMeshKey && bounds.structures[onlyMeshKey]) {
      const st = bounds.structures[onlyMeshKey];
      const dist = Math.max(0.95, Math.min(2.6, st.radius * 2.75));
      const tX = isDesktop && panelOpen ? dist * 0.1 : 0;
      const tY = !isDesktop && mobileSheetExpanded ? -dist * 0.18 : 0;
      return {
        desiredTarget: [tX, tY, 0] as [number, number, number],
        desiredPosition: [tX + dirVec.x * dist, tY + dirVec.y * dist, dirVec.z * dist] as [
          number,
          number,
          number,
        ],
      };
    }

    if (activeBoneNodes.length > 0 && bounds.nodes) {
      const matchedBounds = activeBoneNodes
        .map((n) => bounds.nodes[n])
        .filter(Boolean);
      if (matchedBounds.length > 0) {
        let cx = 0;
        let cy = 0;
        let cz = 0;
        let maxR = 0.22;
        for (const mb of matchedBounds) {
          cx += mb.center[0];
          cy += mb.center[1];
          cz += mb.center[2];
          maxR = Math.max(maxR, mb.radius);
        }
        cx /= matchedBounds.length;
        cy /= matchedBounds.length;
        cz /= matchedBounds.length;
        const dist = Math.max(0.85, Math.min(3.2, maxR * 3.4));
        const shift = isDesktop && panelOpen ? dist * 0.09 : 0;
        const mobileY = !isDesktop && mobileSheetExpanded ? -dist * 0.16 : 0;
        const target: [number, number, number] = [cx + shift, cy + mobileY, cz];
        return {
          desiredTarget: target,
          desiredPosition: [
            target[0] + dirVec.x * dist,
            target[1] + dirVec.y * dist,
            target[2] + dirVec.z * dist,
          ] as [number, number, number],
        };
      }
    }

    if (effectiveMeshKey && bounds.structures[effectiveMeshKey]) {
      const st = bounds.structures[effectiveMeshKey];
      const dist = Math.max(1.05, Math.min(3.6, st.radius * 3.25));
      const shift = isDesktop && panelOpen ? dist * 0.08 : 0;
      const mobileY = !isDesktop && mobileSheetExpanded ? -dist * 0.16 : 0;
      const target: [number, number, number] = [
        st.center[0] + shift,
        st.center[1] + mobileY,
        st.center[2],
      ];

      let focusDir = dirVec.clone();
      if (activeLandmark && activeLandmark.position3d[2] < -0.08) {
        focusDir = new THREE.Vector3(0, 0.05, -1).normalize();
      }

      return {
        desiredTarget: target,
        desiredPosition: [
          target[0] + focusDir.x * dist,
          target[1] + focusDir.y * dist,
          target[2] + focusDir.z * dist,
        ] as [number, number, number],
      };
    }

    if (activeRegion && bounds.regions[activeRegion.meshGroupKey]) {
      const rg = bounds.regions[activeRegion.meshGroupKey];
      const dist = Math.max(1.8, Math.min(4.6, rg.radius * 2.95));
      const shift = isDesktop && panelOpen ? dist * 0.08 : 0;
      const mobileY = !isDesktop && mobileSheetExpanded ? -dist * 0.16 : 0;
      const target: [number, number, number] = [
        rg.center[0] + shift,
        rg.center[1] + mobileY,
        rg.center[2],
      ];
      return {
        desiredTarget: target,
        desiredPosition: [
          target[0] + dirVec.x * dist,
          target[1] + dirVec.y * dist,
          target[2] + dirVec.z * dist,
        ] as [number, number, number],
      };
    }

    const fullDist = Math.max(isDesktop ? 5.6 : 6.4, bounds.full.radius * (isDesktop ? 2.85 : 3.25));
    const target: [number, number, number] = [xShift, 0.02 + yShift, 0];
    return {
      desiredTarget: target,
      desiredPosition: [
        target[0] + dirVec.x * fullDist,
        target[1] + dirVec.y * fullDist,
        target[2] + dirVec.z * fullDist,
      ] as [number, number, number],
    };
  }, [
    bounds,
    mode,
    onlyMeshKey,
    complexNodes,
    complexExplodeMap,
    explodedFactor,
    activePartMarker,
    manualPresetOverride,
    customDirectionOverride,
    preset,
    effectiveMeshKey,
    activeBoneNodes,
    activeRegion,
    activeLandmark,
    panelOpen,
    mobileSheetExpanded,
  ]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.code === 'Space') {
        e.preventDefault();
        setAutoRotate((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleReset = () => {
    setAutoRotate(false);
    setZoomScale(1);
    setPreset('anterior');
  };

  const handleZoom = (delta: number) => {
    setZoomScale((prev) => Math.min(2.4, Math.max(0.55, Number((prev + delta).toFixed(2)))));
  };

  const structureByMeshKey = useMemo(() => {
    const map = new Map<string, AnatomicalStructure>();
    for (const r of regions) {
      for (const s of r.structures) {
        map.set(s.meshKey, s);
      }
    }
    return map;
  }, [regions]);

  // Zero-rerender hover handler: updates ONLY the tiny HoverTooltipBanner!
  const handleHoverMesh = useCallback(
    (meshKey: string | null, _regionGroup: string | null, boneDisplayName: string | null) => {
      if (!meshKey) {
        tooltipRef.current?.setText(null);
        return;
      }
      if (boneDisplayName) {
        tooltipRef.current?.setText(boneDisplayName);
        return;
      }
      const found = structureByMeshKey.get(meshKey);
      tooltipRef.current?.setText(found ? `${found.nameLatin} · ${found.nameId}` : meshKey);
    },
    [structureByMeshKey]
  );

  const getRegionPinPosition = (region: Region): [number, number, number] => {
    const rb = bounds?.regions[region.meshGroupKey];
    if (!rb) return [0, 0, 0];
    const [cx, cy, cz] = rb.center;
    const [sx, , sz] = rb.size;
    if (region.meshGroupKey === 'region_upper_limb') {
      return [cx - sx * 0.42, cy + 0.25, cz + sz * 0.2];
    }
    if (region.meshGroupKey === 'region_lower_limb') {
      return [cx + sx * 0.36, cy + 0.35, cz + sz * 0.25];
    }
    if (region.meshGroupKey === 'region_pelvis') {
      return [cx - sx * 0.36, cy + 0.04, cz + sz * 0.28];
    }
    if (region.meshGroupKey === 'region_thorax') {
      return [cx + sx * 0.28, cy + 0.12, cz + sz * 0.38];
    }
    if (region.meshGroupKey === 'region_spine') {
      return [cx, cy - 0.18, cz + sz * 0.25];
    }
    return [cx, cy + 0.12, cz + sz * 0.42];
  };

  const getLandmarkPinPosition = (
    structure: AnatomicalStructure,
    idx: number,
    total: number
  ): [number, number, number] => {
    const sb = bounds?.structures[structure.meshKey];
    if (!sb) return [0, 0, 0];
    const [cx, cy, cz] = sb.center;
    const [sx, sy, sz] = sb.size;
    const spread = total > 1 ? idx / (total - 1) - 0.5 : 0;
    const side = idx % 2 === 0 ? 1 : -1;
    return [cx + side * sx * 0.32, cy + spread * sy * 0.55, cz + sz * 0.35];
  };

  // Suppress duplicate bottom pill when a 3D part callout is already visible on the model
  const fallbackTooltip = activePartMarker
    ? null
    : activeLandmark
      ? `${activeLandmark.nameId} · ${activeLandmark.nameLatin}`
      : null;

  return (
    <div className="viewport-radial relative h-full w-full overflow-hidden select-none">
      {/* Subtle Anatomical Compass Ring Overlay */}
      <svg
        aria-hidden="true"
        viewBox="0 0 600 600"
        className={`pointer-events-none absolute inset-y-0 m-auto h-[84%] w-[84%] max-h-[680px] max-w-[680px] opacity-25 transition-all duration-500 ${
          panelOpen ? 'inset-x-0 lg:-translate-x-36' : 'inset-x-0'
        }`}
      >
        <circle
          cx="300"
          cy="300"
          r="252"
          fill="none"
          stroke="#38d9c0"
          strokeWidth="0.7"
          strokeOpacity="0.45"
        />
        <circle
          cx="300"
          cy="300"
          r="192"
          fill="none"
          stroke="#38d9c0"
          strokeWidth="0.6"
          strokeDasharray="3 6"
          strokeOpacity="0.35"
        />
        <circle
          cx="300"
          cy="300"
          r="128"
          fill="none"
          stroke="#38d9c0"
          strokeWidth="0.5"
          strokeOpacity="0.25"
        />
        {Array.from({ length: 48 }).map((_, i) => {
          const angle = (i / 48) * Math.PI * 2;
          const r1 = i % 4 === 0 ? 240 : 246;
          const r2 = 252;
          return (
            <line
              key={i}
              x1={300 + Math.cos(angle) * r1}
              y1={300 + Math.sin(angle) * r1}
              x2={300 + Math.cos(angle) * r2}
              y2={300 + Math.sin(angle) * r2}
              stroke="#38d9c0"
              strokeWidth={i % 4 === 0 ? '1' : '0.6'}
              strokeOpacity="0.45"
            />
          );
        })}
      </svg>

      {/* Top-Left Minimalist Unified Glass Bar */}
      <div className="absolute left-3.5 top-3.5 z-20 flex flex-wrap items-center gap-2 sm:left-5 sm:top-5">
        <div className="flex items-center gap-0.5 rounded-full border border-white/10 bg-botanical-950/65 p-1 shadow-lg backdrop-blur-xl">
          {(
            [
              { id: 'anterior', label: 'Depan' },
              { id: 'posterior', label: 'Belakang' },
              { id: 'lateral_r', label: 'Samping' },
              { id: 'superior', label: 'Atas' },
            ] as { id: CameraPreset; label: string }[]
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setManualPresetOverride(true);
                setPreset(item.id);
              }}
              className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition sm:text-xs ${
                preset === item.id && manualPresetOverride
                  ? 'bg-white/15 text-white'
                  : 'text-white/65 hover:bg-white/10 hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}

          {onRenderModeChange && (
            <>
              <span className="mx-1 hidden h-3.5 w-px bg-white/15 sm:inline-block" />
              {(
                [
                  { id: 'normal', label: 'Solid' },
                  { id: 'xray', label: 'X-Ray' },
                ] as { id: RenderMode; label: string }[]
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onRenderModeChange(m.id)}
                  className={`hidden rounded-full px-2.5 py-1 text-xs font-medium transition sm:inline-flex ${
                    renderMode === m.id || (m.id === 'normal' && renderMode === 'isolate')
                      ? 'bg-cyanGlow-400/20 text-cyanGlow-300'
                      : 'text-white/60 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </>
          )}

          {onToggleCartilage && (
            <button
              type="button"
              onClick={onToggleCartilage}
              title="Tampilkan / sembunyikan kartilago (K)"
              className={`hidden items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium transition md:inline-flex ${
                showCartilage
                  ? 'text-cyanGlow-300'
                  : 'text-white/45 hover:text-white/80'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  showCartilage ? 'bg-cyanGlow-400' : 'bg-white/30'
                }`}
              />
              <span>Kartilago</span>
            </button>
          )}

          {onToggleSideLight && (
            <button
              type="button"
              onClick={onToggleSideLight}
              title="Cahaya samping relief tulang"
              className={`hidden rounded-full p-1.5 transition md:inline-flex ${
                sideLight
                  ? 'bg-gold-400/20 text-gold-400'
                  : 'text-white/55 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Sun className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Sleek Surrounding Bone Opacity Control (0%–100%) */}
        {!onlyMeshKey && renderMode !== 'xray' && hasActiveFocus && (
          <div className="flex items-center gap-2 rounded-full border border-white/10 bg-botanical-950/65 px-3 py-1.5 shadow-lg backdrop-blur-xl">
            <span className="text-[11px] font-medium text-white/70">Tulang lain</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              aria-label="Opasitas tulang sekitar"
              value={surroundingOpacity}
              onChange={(e) => setSurroundingOpacity(parseFloat(e.target.value))}
              className="h-1 w-16 cursor-pointer appearance-none rounded-full bg-white/25 accent-cyanGlow-400 sm:w-20"
            />
            <span className="w-7 text-right text-[10px] font-semibold tabular-nums text-white/85">
              {Math.round(surroundingOpacity * 100)}%
            </span>
          </div>
        )}
      </div>

      {/* Zero-rerender Floating Bone Hover Tooltip */}
      <HoverTooltipBanner ref={tooltipRef} fallbackText={fallbackTooltip} panelOpen={panelOpen} />

      {/* Loading Indicator */}
      {!bounds && (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
          <div className="flex items-center gap-3 rounded-2xl border border-cyanGlow-400/30 bg-botanical-950/85 px-5 py-3 text-white shadow-2xl backdrop-blur-md">
            <div className="h-5 w-5 animate-spin rounded-full border-2 border-cyanGlow-400 border-t-transparent" />
            <span className="text-xs font-medium text-white/90">
              Memuat kerangka 3D tubuh manusia (242 tulang)...
            </span>
          </div>
        </div>
      )}

      {/* Full-Screen 3D Canvas (frameloop="demand" + adaptive DPR during orbit + delegated events) */}
      <div className="absolute inset-0 h-full w-full">
        <Canvas
          frameloop="demand"
          dpr={IS_MOBILE_DEVICE ? [1, 1.25] : [1, 1.5]}
          camera={{ position: [0, 0.15, 6.2], fov: 36, near: 0.08, far: 60 }}
          gl={{
            antialias: true,
            alpha: true,
            stencil: false,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.04,
          }}
        >
          {/* Streamlined 3-light medical rig + Raking Side Light mode for bone surface relief! */}
          <hemisphereLight args={['#fffaf0', '#0a2626', sideLight ? 0.42 : 0.95]} />
          <directionalLight
            position={sideLight ? [8.5, 1.5, 1.2] : [4.5, 6, 5.5]}
            intensity={sideLight ? 2.15 : 1.45}
            color="#fff7eb"
          />
          <directionalLight
            position={sideLight ? [-7.5, -1.5, -2.5] : [-5, 2.5, -4]}
            intensity={sideLight ? 0.55 : 0.9}
            color="#6ce6d4"
          />

          <SkeletonScene
            mode={mode}
            onlyMeshKey={onlyMeshKey}
            complexNodes={complexNodes}
            complexExplodeMap={complexExplodeMap}
            hiddenNodeNames={hiddenNodeNames}
            shoulderJointFocus={shoulderJointFocus}
            shoulderSoloBone={shoulderSoloBone}
            showCartilage={showCartilage}
            surroundingOpacity={surroundingOpacity}
            isInteractingRef={isInteractingRef}
            activeRegionGroup={activeRegion?.meshGroupKey || null}
            activeMeshKey={effectiveMeshKey}
            activeBoneNodes={activeBoneNodes}
            hoveredRegionGroup={hoveredRegion?.meshGroupKey || null}
            renderMode={renderMode}
            hiddenMeshKeys={hiddenMeshKeys}
            explodedFactor={explodedFactor}
            onSelectMesh={onSelectMesh}
            onHoverMesh={handleHoverMesh}
            onBoundsReady={handleBoundsReady}
          />

          {/* Universal 3D Golden Part Spotlight + Always-Visible Callout (ALL 6 Regions & 199 Bones!) */}
          {bounds &&
            activePartMarker &&
            (() => {
              const hit = getPartWorldPos(
                activePartMarker,
                bounds,
                mode,
                onlyMeshKey,
                complexNodes,
                complexExplodeMap,
                explodedFactor
              );
              if (!hit) return null;
              const { pos, radius } = hit;
              const coreR = Math.max(0.011, Math.min(0.024, radius * 0.068));
              const glowR = Math.max(0.028, Math.min(0.068, radius * 0.19));
              return (
                <group position={pos}>
                  {/* Refined translucent antique-gold area spotlight */}
                  <mesh renderOrder={8}>
                    <sphereGeometry args={[glowR, 20, 20]} />
                    <meshBasicMaterial
                      color="#e2b768"
                      transparent
                      opacity={0.26}
                      depthTest={false}
                      depthWrite={false}
                    />
                  </mesh>
                  {/* Crisp antique-gold pinpoint beacon */}
                  <mesh renderOrder={10}>
                    <sphereGeometry args={[coreR, 18, 18]} />
                    <meshStandardMaterial
                      color="#faf0d7"
                      emissive="#c5933e"
                      emissiveIntensity={1.35}
                      roughness={0.25}
                      depthTest={false}
                    />
                  </mesh>
                  {/* Clean editorial dark-glass callout pill (or anonymous '?' quiz badge when blind=true) */}
                  <Html center zIndexRange={[60, 50]}>
                    {activePartMarker.blind ? (
                      <div className="pointer-events-none relative flex items-center">
                        <span className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-gold-400 bg-botanical-950/95 text-[11px] font-bold text-gold-400 shadow-[0_0_16px_rgba(226,183,104,0.85)]">
                          {activePartMarker.pinLabel || '?'}
                        </span>
                        <div className="absolute left-7 flex items-center">
                          <span className="h-px w-4 bg-gold-400/75" />
                          <div className="whitespace-nowrap rounded-lg border border-gold-400/40 bg-botanical-950/92 px-2.5 py-1 shadow-xl backdrop-blur-md">
                            <div className="text-[11px] font-semibold leading-tight text-gold-400">
                              {activePartMarker.name}
                            </div>
                            {activePartMarker.alias && (
                              <div className="text-[10px] leading-tight text-white/65">
                                {activePartMarker.alias}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="pointer-events-none relative flex items-center">
                        <span className="flex h-4 w-4 items-center justify-center rounded-full border border-gold-400/90 bg-botanical-950/90 shadow-[0_0_12px_rgba(226,183,104,0.65)]">
                          <span className="h-1.5 w-1.5 rounded-full bg-gold-400" />
                        </span>
                        <div className="absolute left-5 flex items-center">
                          <span className="h-px w-5 bg-gold-400/75" />
                          <div className="whitespace-nowrap rounded-lg border border-gold-400/35 bg-botanical-950/92 px-2.5 py-1 shadow-xl backdrop-blur-md">
                            <div className="text-[11px] font-semibold leading-tight text-ivory-50">
                              {activePartMarker.name}
                            </div>
                            <div className="text-[10px] leading-tight text-white/65">
                              {activePartMarker.alias}
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </Html>
                </group>
              );
            })()}

          {/* Interactive Numbered/Lettered 3D Pins for All Parts of the Active Bone or Quiz Candidates */}
          {bounds &&
            (showLabels || alwaysShowPartPins) &&
            partPins.length > 0 &&
            partPins.map((part, idx) => {
              const isAct = activePartMarker?.id === part.id;
              if (isAct) return null; // Active part already has the glowing golden spotlight + callout above
              const hit = getPartWorldPos(
                part,
                bounds,
                mode,
                onlyMeshKey,
                complexNodes,
                complexExplodeMap,
                explodedFactor
              );
              if (!hit) return null;
              const labelText = part.pinLabel || String(idx + 1);
              return (
                <Html key={part.id} position={hit.pos} center zIndexRange={[25, 15]}>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectPartMarker?.(part);
                    }}
                    title={part.blind ? `Pilih lokasi ${labelText}` : `${part.name} (${part.alias})`}
                    className={`flex items-center justify-center rounded-full border font-bold shadow-md transition hover:scale-125 ${
                      part.blind
                        ? 'h-6 w-6 border-gold-400 bg-botanical-950/92 text-[11px] text-gold-400 shadow-[0_0_10px_rgba(226,183,104,0.45)] hover:bg-gold-400 hover:text-botanical-950'
                        : 'h-4 w-4 border-white/45 bg-botanical-950/85 text-[9px] text-white/90 hover:border-gold-400 hover:bg-gold-400 hover:text-botanical-950'
                    }`}
                  >
                    {labelText}
                  </button>
                </Html>
              );
            })}

          {/* 3D Region Callouts (hidden in complex mode or when a specific bone is focused) */}
          {bounds &&
            mode === 'skeleton' &&
            complexNodes.length === 0 &&
            !onlyMeshKey &&
            showLabels &&
            !activeStructure &&
            activeBoneNodes.length === 0 &&
            !highlightMeshOverride &&
            regions.map((region) => {
              const isAct =
                activeRegionSlug === region.slug || hoveredRegionSlug === region.slug;
              const pos = getRegionPinPosition(region);
              const isLeft = region.calloutSide === 'left';

              return (
                <Html key={region.id} position={pos} center zIndexRange={[10, 0]}>
                  <button
                    type="button"
                    onClick={() => onSelectRegion?.(region)}
                    className="group relative flex items-center focus:outline-none"
                  >
                    <span
                      className={`flex h-4 w-4 items-center justify-center rounded-full border transition ${
                        isAct
                          ? 'scale-110 border-gold-400 bg-gold-400/25 shadow-[0_0_12px_rgba(226,183,104,0.6)]'
                          : 'border-white/75 bg-botanical-950/75 group-hover:border-cyanGlow-400'
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          isAct ? 'bg-gold-400' : 'bg-white'
                        }`}
                      />
                    </span>

                    <div
                      className={`pointer-events-auto hidden items-center md:flex ${
                        isLeft
                          ? 'absolute right-4 flex-row-reverse'
                          : 'absolute left-4 flex-row'
                      }`}
                    >
                      <span
                        className={`h-[1px] w-14 xl:w-20 transition ${
                          isAct
                            ? 'bg-gold-400/90'
                            : 'bg-white/35 group-hover:bg-cyanGlow-400/80'
                        }`}
                      />
                      <span
                        className={`whitespace-nowrap px-2 py-0.5 text-xs font-medium tracking-wide drop-shadow transition ${
                          isAct
                            ? 'font-semibold text-gold-400'
                            : 'text-white/90 group-hover:text-cyanGlow-400'
                        }`}
                      >
                        {region.nameId}
                      </span>
                    </div>
                  </button>
                </Html>
              );
            })}

          {/* Numbered Landmark Pins */}
          {bounds &&
            mode === 'skeleton' &&
            showLabels &&
            activeStructure &&
            activeStructure.landmarks.map((lm, idx) => {
              const isFocused = activeLandmarkId === lm.id || hoveredLandmarkId === lm.id;
              const pos = getLandmarkPinPosition(
                activeStructure,
                idx,
                activeStructure.landmarks.length
              );
              const showTooltipLeft = idx % 2 === 1;
              return (
                <Html
                  key={lm.id}
                  position={pos}
                  center
                  zIndexRange={isFocused ? [30, 20] : [15, 5]}
                >
                  <div className="relative flex items-center">
                    <button
                      type="button"
                      onMouseEnter={() => setLocalHoveredLandmarkId(lm.id)}
                      onMouseLeave={() => setLocalHoveredLandmarkId(null)}
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectLandmark?.(lm);
                      }}
                      title={`${lm.nameId} (${lm.nameLatin})`}
                      className={`flex h-5 w-5 items-center justify-center rounded-full border text-[10px] font-bold shadow-md transition ${
                        isFocused
                          ? 'scale-125 border-gold-400 bg-gold-400 text-botanical-950 shadow-[0_0_14px_rgba(226,183,104,0.8)]'
                          : 'border-gold-400/80 bg-botanical-950/90 text-gold-400 hover:scale-110 hover:bg-gold-400 hover:text-botanical-950'
                      }`}
                    >
                      {idx + 1}
                    </button>

                    {isFocused && (
                      <div
                        className={`pointer-events-none absolute flex items-center ${
                          showTooltipLeft
                            ? 'right-6 flex-row-reverse'
                            : 'left-6 flex-row'
                        }`}
                      >
                        <span className="h-[1px] w-6 bg-gold-400/90" />
                        <span className="whitespace-nowrap rounded-lg border border-gold-400/40 bg-botanical-950/95 px-2.5 py-1 text-[11px] font-semibold text-ivory-50 shadow-xl backdrop-blur-md">
                          {lm.nameId}
                        </span>
                      </div>
                    )}
                  </div>
                </Html>
              );
            })}

          <CameraRig
            desiredPosition={desiredPosition}
            desiredTarget={desiredTarget}
            zoomScale={zoomScale}
            autoRotate={autoRotate}
            controlsRef={controlsRef}
            isInteractingRef={isInteractingRef}
          />
        </Canvas>
      </div>

      {/* Bottom Floating Control Pill (Raised above mobile nav & sheet so it is ALWAYS accessible!) */}
      <div
        className={`absolute z-20 flex -translate-x-1/2 items-center gap-0.5 rounded-full border border-white/15 bg-botanical-950/85 px-2 py-1 text-white/90 shadow-2xl backdrop-blur-md transition-all duration-300 sm:gap-1 sm:px-2.5 sm:py-1.5 ${
          mobileSheetExpanded
            ? 'pointer-events-none opacity-0 lg:pointer-events-auto lg:bottom-4 lg:opacity-100'
            : 'bottom-[122px] opacity-100 lg:bottom-4'
        } ${panelOpen ? 'left-1/2 lg:left-[34%]' : 'left-1/2'}`}
      >
        <button
          type="button"
          onClick={() => setAutoRotate((v) => !v)}
          className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium transition ${
            autoRotate ? 'bg-cyanGlow-400/20 text-cyanGlow-400' : 'hover:bg-white/10'
          }`}
        >
          {autoRotate ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
          <span className="hidden sm:inline">Putar 360°</span>
        </button>

        <span className="mx-0.5 h-4 w-[1px] bg-white/15" />

        <button
          type="button"
          onClick={() => handleZoom(-0.2)}
          aria-label="Perkecil"
          className="flex h-7 w-7 items-center justify-center rounded-full transition hover:bg-white/10"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>

        <span className="min-w-[30px] text-center text-xs font-medium tabular-nums text-white/80">
          {zoomScale.toFixed(1).replace('.0', '')}×
        </span>

        <button
          type="button"
          onClick={() => handleZoom(0.2)}
          aria-label="Perbesar"
          className="flex h-7 w-7 items-center justify-center rounded-full transition hover:bg-white/10"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>

        <span className="mx-0.5 h-4 w-[1px] bg-white/15" />

        <button
          type="button"
          onClick={() => setShowLabels((v) => !v)}
          title="Tampilkan / sembunyikan label 3D"
          className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium transition ${
            showLabels ? 'bg-cyanGlow-400/20 text-cyanGlow-400' : 'text-white/70 hover:bg-white/10'
          }`}
        >
          <Tag className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Label</span>
        </button>

        <button
          type="button"
          onClick={handleReset}
          title="Reset kamera"
          className="flex h-7 w-7 items-center justify-center rounded-full transition hover:bg-white/10"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>

        {onTogglePanel && (
          <>
            <span className="mx-0.5 h-4 w-[1px] bg-white/15" />
            <button
              type="button"
              onClick={onTogglePanel}
              title={panelOpen ? 'Sembunyikan panel (Fokus Full 3D)' : 'Buka panel materi'}
              className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium transition ${
                !panelOpen
                  ? 'bg-cyanGlow-400/20 text-cyanGlow-400'
                  : 'text-white/80 hover:bg-white/10'
              }`}
            >
              {panelOpen ? (
                <PanelRightClose className="h-3.5 w-3.5" />
              ) : (
                <PanelRightOpen className="h-3.5 w-3.5" />
              )}
              <span className="hidden md:inline">{panelOpen ? 'Full 3D' : 'Panel'}</span>
            </button>
          </>
        )}
      </div>

      <div className="pointer-events-none absolute bottom-3 left-4 z-10 hidden text-[11px] text-white/45 sm:block">
        BodyParts3D · DBCLS · 242 struktur 3D
      </div>
    </div>
  );
};
