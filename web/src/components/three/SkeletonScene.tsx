import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { ThreeEvent, useThree } from '@react-three/fiber';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { RenderMode } from '../../types/anatomy';
import { BoneClassification, classifyBodyPartsNode } from '../../lib/boneMapping';
import { findEpitomeBoneByNode } from '../../data/epitomeCatalog';

export interface BoundsInfo {
  center: [number, number, number];
  size: [number, number, number];
  min: [number, number, number];
  max: [number, number, number];
  radius: number;
}

export interface SkeletonBoundsMap {
  full: BoundsInfo;
  shoulder: BoundsInfo;
  regions: Record<string, BoundsInfo>;
  structures: Record<string, BoundsInfo>;
  nodes: Record<string, BoundsInfo>;
}

interface ParsedBoneEntry {
  nodeName: string;
  geometry: THREE.BufferGeometry;
  position: [number, number, number];
  quaternion: [number, number, number, number];
  scale: [number, number, number];
  classification: BoneClassification;
  hoverLabel: string;
  center: THREE.Vector3;
  box: THREE.Box3;
}

interface LoadedSkeletonData {
  bones: ParsedBoneEntry[];
  fullCenter: [number, number, number];
  bounds: SkeletonBoundsMap;
  shoulderJointPositions: {
    glenohumeral: [number, number, number];
    acromioclavicular: [number, number, number];
  };
}

// Singleton PBR materials: strict museum-grade 4-color botanical palette (Ivory, Deep Sea-Teal, Neutral Gray, Antique Gold)
const SHARED_MATERIALS = {
  boneNormal: new THREE.MeshStandardMaterial({
    color: '#e3dccb',
    roughness: 0.48,
    metalness: 0.03,
  }),
  boneSurrounding: new THREE.MeshStandardMaterial({
    color: '#848a8e',
    roughness: 0.64,
    metalness: 0.02,
    transparent: true,
    opacity: 0.25,
    depthWrite: false,
  }),
  cartilageNormal: new THREE.MeshStandardMaterial({
    color: '#95aeb0',
    roughness: 0.38,
    metalness: 0.05,
    transparent: true,
    opacity: 0.82,
  }),
  cartilageSurrounding: new THREE.MeshStandardMaterial({
    color: '#6e757a',
    roughness: 0.6,
    metalness: 0.02,
    transparent: true,
    opacity: 0.2,
    depthWrite: false,
  }),
  boneHighlight: new THREE.MeshStandardMaterial({
    color: '#2ab8a3',
    emissive: '#095c52',
    emissiveIntensity: 0.28,
    roughness: 0.34,
    metalness: 0.05,
  }),
  boneHover: new THREE.MeshStandardMaterial({
    color: '#6ad8c8',
    emissive: '#0d6b5e',
    emissiveIntensity: 0.2,
    roughness: 0.38,
    metalness: 0.04,
  }),
  boneXray: new THREE.MeshStandardMaterial({
    color: '#89c4be',
    emissive: '#144c49',
    emissiveIntensity: 0.22,
    roughness: 0.3,
    metalness: 0.04,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
  }),
  jointHalo: new THREE.MeshStandardMaterial({
    color: '#a8bfc2',
    emissive: '#2c6b70',
    emissiveIntensity: 0.2,
    transparent: true,
    opacity: 0.3,
    roughness: 0.2,
    metalness: 0.1,
    depthWrite: false,
  }),
  jointHaloActive: new THREE.MeshStandardMaterial({
    color: '#45d3bd',
    emissive: '#0f766e',
    emissiveIntensity: 0.45,
    transparent: true,
    opacity: 0.46,
    roughness: 0.18,
    metalness: 0.1,
    depthWrite: false,
  }),
};

let skeletonLoadPromise: Promise<LoadedSkeletonData> | null = null;

function boxToBoundsInfo(box: THREE.Box3): BoundsInfo {
  const center = new THREE.Vector3();
  const size = new THREE.Vector3();
  box.getCenter(center);
  box.getSize(size);
  const sphere = new THREE.Sphere();
  box.getBoundingSphere(sphere);
  return {
    center: [center.x, center.y, center.z],
    size: [size.x, size.y, size.z],
    min: [box.min.x, box.min.y, box.min.z],
    max: [box.max.x, box.max.y, box.max.z],
    radius: Math.max(0.18, sphere.radius),
  };
}

export function preloadRealSkeleton(): Promise<LoadedSkeletonData> {
  if (skeletonLoadPromise) return skeletonLoadPromise;

  skeletonLoadPromise = (async () => {
    await MeshoptDecoder.ready;
    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);

    const gltf = await loader.loadAsync('/models/skeleton.glb');
    gltf.scene.updateMatrixWorld(true);

    const rawBones: ParsedBoneEntry[] = [];
    const fullBox = new THREE.Box3();
    const regionBoxes: Record<string, THREE.Box3> = {};
    const structureBoxes: Record<string, THREE.Box3> = {};
    const shoulderBox = new THREE.Box3();
    const shoulderIndividualBoxes: Record<string, THREE.Box3> = {};

    const pos = new THREE.Vector3();
    const quat = new THREE.Quaternion();
    const scl = new THREE.Vector3();

    gltf.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        const nodeName = mesh.name || mesh.parent?.name || 'unknown-bone';
        const classification = classifyBodyPartsNode(nodeName);
        const epBone = findEpitomeBoneByNode(nodeName);
        const hoverLabel = epBone
          ? `${epBone.name}${epBone.side ? ` (${epBone.side})` : ''} · ${epBone.label}`
          : classification.displayName;

        // Preserve native KHR_mesh_quantization Int16 BufferGeometry untouched!
        mesh.matrixWorld.decompose(pos, quat, scl);
        if (!mesh.geometry.boundingSphere) {
          mesh.geometry.computeBoundingSphere();
        }

        const box = new THREE.Box3().setFromObject(mesh);
        const center = new THREE.Vector3();
        box.getCenter(center);

        fullBox.union(box);

        if (!regionBoxes[classification.regionGroup]) {
          regionBoxes[classification.regionGroup] = new THREE.Box3();
        }
        regionBoxes[classification.regionGroup].union(box);

        if (!structureBoxes[classification.meshKey]) {
          structureBoxes[classification.meshKey] = new THREE.Box3();
        }
        structureBoxes[classification.meshKey].union(box);

        if (classification.isRightShoulder) {
          shoulderBox.union(box);
          shoulderIndividualBoxes[nodeName.toLowerCase()] = box.clone();
        }

        rawBones.push({
          nodeName,
          geometry: mesh.geometry,
          position: [pos.x, pos.y, pos.z],
          quaternion: [quat.x, quat.y, quat.z, quat.w],
          scale: [scl.x, scl.y, scl.z],
          classification,
          hoverLabel,
          center,
          box,
        });
      }
    });

    const fullCenterVec = new THREE.Vector3();
    fullBox.getCenter(fullCenterVec);
    const negCenter = fullCenterVec.clone().negate();

    for (const b of rawBones) {
      b.box.translate(negCenter);
      b.center.add(negCenter);
    }
    fullBox.translate(negCenter);
    shoulderBox.translate(negCenter);
    Object.values(regionBoxes).forEach((bx) => bx.translate(negCenter));
    Object.values(structureBoxes).forEach((bx) => bx.translate(negCenter));
    Object.values(shoulderIndividualBoxes).forEach((bx) => bx.translate(negCenter));

    const regions: Record<string, BoundsInfo> = {};
    for (const [k, bx] of Object.entries(regionBoxes)) {
      regions[k] = boxToBoundsInfo(bx);
    }
    const structures: Record<string, BoundsInfo> = {};
    for (const [k, bx] of Object.entries(structureBoxes)) {
      structures[k] = boxToBoundsInfo(bx);
    }
    const nodes: Record<string, BoundsInfo> = {};
    for (const b of rawBones) {
      nodes[b.nodeName] = boxToBoundsInfo(b.box);
    }

    const clavBox = shoulderIndividualBoxes['right-clavicle'];
    const scapBox = shoulderIndividualBoxes['right-scapula'];
    const humBox = shoulderIndividualBoxes['right-humerus'];

    const humTop = humBox
      ? new THREE.Vector3(
          (humBox.min.x + humBox.max.x) * 0.5,
          humBox.max.y - 0.08,
          (humBox.min.z + humBox.max.z) * 0.5
        )
      : new THREE.Vector3(-0.42, 1.05, 0);

    const scapLat = scapBox
      ? new THREE.Vector3(
          scapBox.min.x + 0.06,
          scapBox.max.y - 0.14,
          (scapBox.min.z + scapBox.max.z) * 0.5
        )
      : new THREE.Vector3(-0.36, 1.05, -0.05);

    const glenohumeral = humTop.clone().lerp(scapLat, 0.45);
    const acromioclavicular = clavBox
      ? new THREE.Vector3(clavBox.min.x + 0.02, clavBox.max.y - 0.02, clavBox.min.z + 0.04)
      : new THREE.Vector3(-0.4, 1.18, 0);

    return {
      bones: rawBones,
      fullCenter: [fullCenterVec.x, fullCenterVec.y, fullCenterVec.z],
      bounds: {
        full: boxToBoundsInfo(fullBox),
        shoulder: boxToBoundsInfo(shoulderBox),
        regions,
        structures,
        nodes,
      },
      shoulderJointPositions: {
        glenohumeral: [glenohumeral.x, glenohumeral.y, glenohumeral.z],
        acromioclavicular: [acromioclavicular.x, acromioclavicular.y, acromioclavicular.z],
      },
    };
  })();

  return skeletonLoadPromise;
}

export interface SkeletonSceneProps {
  mode?: 'skeleton' | 'shoulder';
  onlyMeshKey?: string | null;
  complexNodes?: string[];
  complexExplodeMap?: Record<string, [number, number, number]>;
  hiddenNodeNames?: string[];
  shoulderJointFocus?: 'all' | 'AC' | 'GH' | 'SC';
  shoulderSoloBone?: 'S' | 'C' | 'H' | null;
  showCartilage?: boolean;
  surroundingOpacity?: number;
  isInteractingRef?: React.MutableRefObject<boolean>;
  activeRegionGroup?: string | null;
  activeMeshKey?: string | null;
  activeBoneNodes?: string[];
  hoveredRegionGroup?: string | null;
  renderMode?: RenderMode;
  hiddenMeshKeys?: string[];
  explodedFactor?: number;
  onSelectMesh?: (meshKey: string, regionGroup: string, boneNodeName: string) => void;
  onHoverMesh?: (
    meshKey: string | null,
    regionGroup: string | null,
    boneDisplayName: string | null
  ) => void;
  onBoundsReady?: (bounds: SkeletonBoundsMap) => void;
}

const IS_COARSE_POINTER =
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(pointer: coarse)').matches;

export const SkeletonScene: React.FC<SkeletonSceneProps> = React.memo(
  ({
    mode = 'skeleton',
    onlyMeshKey = null,
    complexNodes = [],
    complexExplodeMap,
    hiddenNodeNames = [],
    shoulderJointFocus = 'all',
    shoulderSoloBone = null,
    showCartilage = true,
    surroundingOpacity = 1,
    isInteractingRef,
    activeRegionGroup,
    activeMeshKey,
    activeBoneNodes = [],
    hoveredRegionGroup,
    renderMode = 'normal',
    hiddenMeshKeys = [],
    explodedFactor = 0,
    onSelectMesh,
    onHoverMesh,
    onBoundsReady,
  }) => {
    const { invalidate } = useThree();
    const [data, setData] = useState<LoadedSkeletonData | null>(null);
    const notifiedRef = useRef(false);

    // Direct Three.js hover tracking with single delegated group listener (ZERO 242-mesh closures!)
    const hoveredMeshRef = useRef<{ mesh: THREE.Mesh; nodeName: string } | null>(null);
    const baseMatMapRef = useRef<Map<string, THREE.Material>>(new Map());
    const lastHoverTsRef = useRef(0);

    useEffect(() => {
      let mounted = true;
      preloadRealSkeleton()
        .then((loaded) => {
          if (!mounted) return;
          setData(loaded);
          invalidate();
          if (!notifiedRef.current) {
            notifiedRef.current = true;
            onBoundsReady?.(loaded.bounds);
          }
        })
        .catch((err) => {
          console.error('Failed to load BodyParts3D skeleton.glb:', err);
        });
      return () => {
        mounted = false;
      };
    }, [onBoundsReady, invalidate]);

    // Update surrounding bone opacity directly in Three.js singleton material (ZERO geometry/mesh re-render!)
    useEffect(() => {
      const clamped = Math.max(0, Math.min(1, surroundingOpacity));
      const needsTransparency = clamped < 0.99;
      const mat = SHARED_MATERIALS.boneSurrounding;
      const cartMat = SHARED_MATERIALS.cartilageSurrounding;

      if (mat.transparent !== needsTransparency) {
        mat.transparent = needsTransparency;
        mat.needsUpdate = true;
      }
      mat.opacity = clamped;
      mat.visible = clamped > 0.01;
      mat.depthWrite = clamped >= 0.85;
      mat.color.set('#848a8e');

      cartMat.opacity = Math.min(0.82, clamped * 0.8);
      cartMat.visible = clamped > 0.01;
      cartMat.depthWrite = false;
      cartMat.color.set('#6e757a');

      invalidate();
    }, [surroundingOpacity, invalidate]);

    useEffect(() => {
      // React already committed the fresh material={mat} prop on every mesh; NEVER overwrite with stale baseMat!
      hoveredMeshRef.current = null;
      invalidate();
    }, [
      mode,
      onlyMeshKey,
      complexNodes,
      hiddenNodeNames,
      shoulderJointFocus,
      shoulderSoloBone,
      showCartilage,
      activeRegionGroup,
      activeMeshKey,
      activeBoneNodes,
      hoveredRegionGroup,
      renderMode,
      hiddenMeshKeys,
      explodedFactor,
      invalidate,
    ]);

    const hiddenSet = useMemo(() => new Set(hiddenMeshKeys), [hiddenMeshKeys]);
    const hiddenNodeSet = useMemo(() => new Set(hiddenNodeNames), [hiddenNodeNames]);
    const activeNodeSet = useMemo(() => new Set(activeBoneNodes), [activeBoneNodes]);
    const complexNodeSet = useMemo(() => new Set(complexNodes), [complexNodes]);

    const visibleBones = useMemo(() => {
      if (!data) return [];
      if (complexNodeSet.size > 0) {
        return data.bones.filter((b) => complexNodeSet.has(b.nodeName));
      }
      if (mode === 'shoulder') {
        const sh = data.bones.filter((b) => b.classification.isRightShoulder);
        if (shoulderSoloBone) {
          const mapKey =
            shoulderSoloBone === 'S'
              ? 'scapula_r'
              : shoulderSoloBone === 'C'
                ? 'clavicle_r'
                : 'humerus_r';
          return sh.filter((b) => b.classification.meshKey === mapKey);
        }
        return sh;
      }
      if (onlyMeshKey) {
        const matching = data.bones.filter((b) => b.classification.meshKey === onlyMeshKey);
        const rightOnly = matching.filter((b) => b.nodeName.toLowerCase().startsWith('right-'));
        return rightOnly.length > 0 ? rightOnly : matching;
      }
      return data.bones;
    }, [data, mode, onlyMeshKey, shoulderSoloBone, complexNodeSet]);

    const customCenter = useMemo<[number, number, number] | null>(() => {
      if (!data || (!onlyMeshKey && complexNodeSet.size === 0) || visibleBones.length === 0) {
        return null;
      }
      const bx = new THREE.Box3();
      for (const b of visibleBones) bx.union(b.box);
      const c = new THREE.Vector3();
      bx.getCenter(c);
      return [c.x, c.y, c.z];
    }, [data, onlyMeshKey, complexNodeSet, visibleBones]);

    // Single delegated click handler on parent <group>
    const handleGroupClick = useCallback(
      (e: ThreeEvent<MouseEvent>) => {
        if (e.delta > 6) return; // ignore drag-release clicks
        e.stopPropagation();
        if (hoveredMeshRef.current) {
          const prevBase = baseMatMapRef.current.get(hoveredMeshRef.current.nodeName);
          if (prevBase) hoveredMeshRef.current.mesh.material = prevBase;
          hoveredMeshRef.current = null;
        }
        const ud = e.object?.userData as
          | { nodeName?: string; meshKey?: string; regionGroup?: string }
          | undefined;
        if (ud?.meshKey && ud?.regionGroup && ud?.nodeName) {
          onSelectMesh?.(ud.meshKey, ud.regionGroup, ud.nodeName);
        }
      },
      [onSelectMesh]
    );

    // Single throttled hover handler (disabled on touch devices & while dragging/orbiting!)
    const handleGroupPointerMove = useCallback(
      (e: ThreeEvent<PointerEvent>) => {
        if (IS_COARSE_POINTER || e.buttons !== 0 || isInteractingRef?.current) return;
        const now = performance.now();
        if (now - lastHoverTsRef.current < 55) return;
        lastHoverTsRef.current = now;

        e.stopPropagation();
        const targetMesh = e.object as THREE.Mesh;
        const ud = targetMesh?.userData as
          | { nodeName?: string; meshKey?: string; regionGroup?: string; hoverLabel?: string }
          | undefined;
        if (!ud?.nodeName) return;

        if (hoveredMeshRef.current?.mesh === targetMesh) return;

        if (hoveredMeshRef.current) {
          const prevBase = baseMatMapRef.current.get(hoveredMeshRef.current.nodeName);
          if (prevBase) hoveredMeshRef.current.mesh.material = prevBase;
          hoveredMeshRef.current = null;
        }

        const baseMat = baseMatMapRef.current.get(ud.nodeName);
        if (baseMat && baseMat !== SHARED_MATERIALS.boneHighlight) {
          targetMesh.material = SHARED_MATERIALS.boneHover;
          hoveredMeshRef.current = { mesh: targetMesh, nodeName: ud.nodeName };
          invalidate();
        }
        document.body.style.cursor = 'pointer';
        onHoverMesh?.(ud.meshKey || null, ud.regionGroup || null, ud.hoverLabel || null);
      },
      [isInteractingRef, onHoverMesh, invalidate]
    );

    const handleGroupPointerOut = useCallback(() => {
      if (IS_COARSE_POINTER) return;
      if (hoveredMeshRef.current) {
        const prevBase = baseMatMapRef.current.get(hoveredMeshRef.current.nodeName);
        if (prevBase) hoveredMeshRef.current.mesh.material = prevBase;
        hoveredMeshRef.current = null;
        invalidate();
      }
      document.body.style.cursor = 'auto';
      onHoverMesh?.(null, null, null);
    }, [onHoverMesh, invalidate]);

    if (!data) {
      return null;
    }

    const [fcx, fcy, fcz] = data.fullCenter;
    const [scx, scy, scz] = data.bounds.shoulder.center;
    const groupPosition: [number, number, number] =
      complexNodeSet.size > 0 && customCenter
        ? [-fcx - customCenter[0], -fcy - customCenter[1], -fcz - customCenter[2]]
        : mode === 'shoulder'
          ? [-fcx - scx, -fcy - scy, -fcz - scz]
          : customCenter
            ? [-fcx - customCenter[0], -fcy - customCenter[1], -fcz - customCenter[2]]
            : [-fcx, -fcy, -fcz];

    const hasExactNodeSelection = activeNodeSet.size > 0;
    const hasAnySelection =
      hasExactNodeSelection ||
      Boolean(activeMeshKey) ||
      Boolean(activeRegionGroup) ||
      (mode === 'shoulder' && shoulderJointFocus !== 'all');

    return (
      <group
        position={groupPosition}
        onClick={handleGroupClick}
        onPointerMove={IS_COARSE_POINTER ? undefined : handleGroupPointerMove}
        onPointerOut={IS_COARSE_POINTER ? undefined : handleGroupPointerOut}
      >
        {visibleBones.map((bone) => {
          const { meshKey, regionGroup, isCartilage } = bone.classification;

          if (hiddenSet.has(meshKey) || hiddenNodeSet.has(bone.nodeName)) return null;
          if (!showCartilage && isCartilage) return null;

          const isJointFocused =
            mode === 'shoulder' &&
            ((shoulderJointFocus === 'AC' &&
              (meshKey === 'clavicle_r' || meshKey === 'scapula_r')) ||
              (shoulderJointFocus === 'GH' &&
                (meshKey === 'scapula_r' || meshKey === 'humerus_r')) ||
              (shoulderJointFocus === 'SC' && meshKey === 'clavicle_r'));

          const isHighlighted =
            !onlyMeshKey &&
            (hasExactNodeSelection
              ? activeNodeSet.has(bone.nodeName)
              : activeMeshKey === meshKey ||
                (!activeMeshKey && activeRegionGroup === regionGroup) ||
                isJointFocused);

          const isRegionHovered =
            !hasAnySelection &&
            Boolean(hoveredRegionGroup) &&
            hoveredRegionGroup === regionGroup;

          const useSurroundingMat = hasAnySelection && !isHighlighted;

          let mat: THREE.Material;
          if (isHighlighted) {
            mat = SHARED_MATERIALS.boneHighlight;
          } else if (isRegionHovered) {
            mat = SHARED_MATERIALS.boneHover;
          } else if (renderMode === 'xray') {
            mat = SHARED_MATERIALS.boneXray;
          } else if (useSurroundingMat) {
            mat = isCartilage
              ? SHARED_MATERIALS.cartilageSurrounding
              : SHARED_MATERIALS.boneSurrounding;
          } else {
            mat = isCartilage ? SHARED_MATERIALS.cartilageNormal : SHARED_MATERIALS.boneNormal;
          }

          baseMatMapRef.current.set(bone.nodeName, mat);

          let ex = 0;
          let ey = 0;
          let ez = 0;
          if (explodedFactor > 0) {
            const customVec = complexExplodeMap?.[bone.nodeName];
            if (customVec) {
              ex = customVec[0] * explodedFactor;
              ey = customVec[1] * explodedFactor;
              ez = customVec[2] * explodedFactor;
            } else if (mode === 'shoulder') {
              const s = explodedFactor * 0.26;
              if (meshKey === 'clavicle_r') {
                ex = 0.05 * s;
                ey = 0.9 * s;
                ez = 0.45 * s;
              } else if (meshKey === 'scapula_r') {
                ex = 0.45 * s;
                ey = -0.15 * s;
                ez = -0.8 * s;
              } else if (meshKey === 'humerus_r') {
                ex = -1.05 * s;
                ey = -0.45 * s;
                ez = 0.1 * s;
              }
            }
          }

          return (
            <mesh
              key={bone.nodeName}
              geometry={bone.geometry}
              material={mat}
              renderOrder={isHighlighted ? 2 : 0}
              position={[bone.position[0] + ex, bone.position[1] + ey, bone.position[2] + ez]}
              quaternion={bone.quaternion}
              scale={bone.scale}
              userData={{
                nodeName: bone.nodeName,
                meshKey,
                regionGroup,
                hoverLabel: bone.hoverLabel,
              }}
            />
          );
        })}

        {mode === 'shoulder' && showCartilage && (
          <>
            <mesh
              position={[
                data.shoulderJointPositions.glenohumeral[0] + fcx,
                data.shoulderJointPositions.glenohumeral[1] + fcy,
                data.shoulderJointPositions.glenohumeral[2] + fcz,
              ]}
              material={
                shoulderJointFocus === 'GH'
                  ? SHARED_MATERIALS.jointHaloActive
                  : SHARED_MATERIALS.jointHalo
              }
            >
              <sphereGeometry args={[0.088, 20, 20]} />
            </mesh>
            <mesh
              position={[
                data.shoulderJointPositions.acromioclavicular[0] + fcx,
                data.shoulderJointPositions.acromioclavicular[1] + fcy,
                data.shoulderJointPositions.acromioclavicular[2] + fcz,
              ]}
              material={
                shoulderJointFocus === 'AC'
                  ? SHARED_MATERIALS.jointHaloActive
                  : SHARED_MATERIALS.jointHalo
              }
            >
              <sphereGeometry args={[0.052, 16, 16]} />
            </mesh>
          </>
        )}
      </group>
    );
  }
);
