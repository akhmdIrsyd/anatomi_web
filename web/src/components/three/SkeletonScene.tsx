import React, { useEffect, useMemo, useRef, useState } from 'react';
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

// Singleton PBR materials: compiled once per WebGL context, zero re-allocation on tab switches!
const SHARED_MATERIALS = {
  boneNormal: new THREE.MeshStandardMaterial({
    color: '#dfd8c8',
    roughness: 0.48,
    metalness: 0.04,
  }),
  cartilageNormal: new THREE.MeshStandardMaterial({
    color: '#93b2b0',
    roughness: 0.36,
    metalness: 0.06,
    transparent: true,
    opacity: 0.88,
  }),
  boneHighlight: new THREE.MeshStandardMaterial({
    color: '#38e8ce',
    emissive: '#0e9f8b',
    emissiveIntensity: 0.45,
    roughness: 0.3,
    metalness: 0.08,
  }),
  boneHover: new THREE.MeshStandardMaterial({
    color: '#8cf7e6',
    emissive: '#148f7e',
    emissiveIntensity: 0.28,
    roughness: 0.36,
    metalness: 0.06,
  }),
  boneDimmed: new THREE.MeshStandardMaterial({
    color: '#3b5756',
    roughness: 0.65,
    metalness: 0.02,
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
  }),
  boneXray: new THREE.MeshStandardMaterial({
    color: '#84c9c3',
    emissive: '#164d4a',
    emissiveIntensity: 0.25,
    roughness: 0.28,
    metalness: 0.05,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
  }),
  jointHalo: new THREE.MeshStandardMaterial({
    color: '#c9d8dc',
    emissive: '#38bdf8',
    emissiveIntensity: 0.25,
    transparent: true,
    opacity: 0.42,
    roughness: 0.16,
    metalness: 0.15,
    depthWrite: false,
  }),
  jointHaloActive: new THREE.MeshStandardMaterial({
    color: '#5ef2dc',
    emissive: '#14b8a6',
    emissiveIntensity: 0.65,
    transparent: true,
    opacity: 0.56,
    roughness: 0.14,
    metalness: 0.15,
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

        // Preserve native KHR_mesh_quantization Int16 BufferGeometry untouched!
        mesh.matrixWorld.decompose(pos, quat, scl);
        // Precompute bounding sphere once for ultra-fast Three.js raycasting culling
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
  shoulderJointFocus?: 'all' | 'AC' | 'GH' | 'SC';
  shoulderSoloBone?: 'S' | 'C' | 'H' | null;
  showCartilage?: boolean;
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

export const SkeletonScene: React.FC<SkeletonSceneProps> = React.memo(
  ({
    mode = 'skeleton',
    onlyMeshKey = null,
    shoulderJointFocus = 'all',
    shoulderSoloBone = null,
    showCartilage = true,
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

    // Direct Three.js hover tracking: ZERO React re-renders of 242 meshes on mousemove!
    const hoveredMeshRef = useRef<{ mesh: THREE.Mesh; baseMat: THREE.Material } | null>(null);
    const baseMatMapRef = useRef<Map<string, THREE.Material>>(new Map());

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

    // Trigger clean single-frame repaint whenever visual props change
    useEffect(() => {
      hoveredMeshRef.current = null;
      invalidate();
    }, [
      mode,
      onlyMeshKey,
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
    const activeNodeSet = useMemo(() => new Set(activeBoneNodes), [activeBoneNodes]);

    const visibleBones = useMemo(() => {
      if (!data) return [];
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
    }, [data, mode, onlyMeshKey, shoulderSoloBone]);

    const singleBoneCenter = useMemo<[number, number, number] | null>(() => {
      if (!data || !onlyMeshKey || visibleBones.length === 0) return null;
      const bx = new THREE.Box3();
      for (const b of visibleBones) bx.union(b.box);
      const c = new THREE.Vector3();
      bx.getCenter(c);
      return [c.x, c.y, c.z];
    }, [data, onlyMeshKey, visibleBones]);

    if (!data) {
      return null;
    }

    const [fcx, fcy, fcz] = data.fullCenter;
    const [scx, scy, scz] = data.bounds.shoulder.center;
    const groupPosition: [number, number, number] =
      mode === 'shoulder'
        ? [-fcx - scx, -fcy - scy, -fcz - scz]
        : singleBoneCenter
          ? [-fcx - singleBoneCenter[0], -fcy - singleBoneCenter[1], -fcz - singleBoneCenter[2]]
          : [-fcx, -fcy, -fcz];

    return (
      <group position={groupPosition}>
        {visibleBones.map((bone) => {
          const { meshKey, regionGroup, isCartilage, displayName } = bone.classification;

          if (hiddenSet.has(meshKey)) {
            return null;
          }
          if (!showCartilage && isCartilage) {
            return null;
          }

          const isJointFocused =
            mode === 'shoulder' &&
            ((shoulderJointFocus === 'AC' &&
              (meshKey === 'clavicle_r' || meshKey === 'scapula_r')) ||
              (shoulderJointFocus === 'GH' &&
                (meshKey === 'scapula_r' || meshKey === 'humerus_r')) ||
              (shoulderJointFocus === 'SC' && meshKey === 'clavicle_r'));

          const hasExactNodeSelection = activeNodeSet.size > 0;
          const isHighlighted =
            !onlyMeshKey &&
            (hasExactNodeSelection
              ? activeNodeSet.has(bone.nodeName)
              : activeMeshKey === meshKey ||
                (!activeMeshKey && activeRegionGroup === regionGroup) ||
                isJointFocused);
          const isRegionHovered =
            Boolean(hoveredRegionGroup) && hoveredRegionGroup === regionGroup;
          const isIsolateDimmed =
            (renderMode === 'isolate' &&
              Boolean(hasExactNodeSelection || activeMeshKey || activeRegionGroup) &&
              !isHighlighted) ||
            (mode === 'shoulder' &&
              !shoulderSoloBone &&
              shoulderJointFocus !== 'all' &&
              !isJointFocused);

          let mat: THREE.Material = isCartilage
            ? SHARED_MATERIALS.cartilageNormal
            : SHARED_MATERIALS.boneNormal;
          if (isHighlighted) {
            mat = SHARED_MATERIALS.boneHighlight;
          } else if (isRegionHovered) {
            mat = SHARED_MATERIALS.boneHover;
          } else if (renderMode === 'xray') {
            mat = SHARED_MATERIALS.boneXray;
          } else if (isIsolateDimmed) {
            mat = SHARED_MATERIALS.boneDimmed;
          }

          baseMatMapRef.current.set(bone.nodeName, mat);

          let ex = 0;
          let ey = 0;
          let ez = 0;
          if (mode === 'shoulder' && explodedFactor > 0) {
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

          const handleClick = (e: ThreeEvent<MouseEvent>) => {
            e.stopPropagation();
            onSelectMesh?.(meshKey, regionGroup, bone.nodeName);
          };

          const handlePointerOver = (e: ThreeEvent<PointerEvent>) => {
            e.stopPropagation();
            const targetMesh = e.object as THREE.Mesh;
            if (hoveredMeshRef.current && hoveredMeshRef.current.mesh !== targetMesh) {
              hoveredMeshRef.current.mesh.material = hoveredMeshRef.current.baseMat;
            }
            const baseMat = baseMatMapRef.current.get(bone.nodeName) || mat;
            if (baseMat !== SHARED_MATERIALS.boneHighlight) {
              targetMesh.material = SHARED_MATERIALS.boneHover;
              hoveredMeshRef.current = { mesh: targetMesh, baseMat };
              invalidate();
            } else {
              hoveredMeshRef.current = null;
            }
            const epBone = findEpitomeBoneByNode(bone.nodeName);
            const hoverLabel = epBone
              ? `${epBone.name}${epBone.side ? ` (${epBone.side})` : ''} · ${epBone.label}`
              : displayName;
            document.body.style.cursor = 'pointer';
            onHoverMesh?.(meshKey, regionGroup, hoverLabel);
          };

          const handlePointerOut = (e: ThreeEvent<PointerEvent>) => {
            e.stopPropagation();
            const targetMesh = e.object as THREE.Mesh;
            if (hoveredMeshRef.current && hoveredMeshRef.current.mesh === targetMesh) {
              targetMesh.material = hoveredMeshRef.current.baseMat;
              hoveredMeshRef.current = null;
              invalidate();
            }
            document.body.style.cursor = 'auto';
            onHoverMesh?.(null, null, null);
          };

          return (
            <mesh
              key={bone.nodeName}
              geometry={bone.geometry}
              material={mat}
              position={[bone.position[0] + ex, bone.position[1] + ey, bone.position[2] + ez]}
              quaternion={bone.quaternion}
              scale={bone.scale}
              onClick={handleClick}
              onPointerOver={handlePointerOver}
              onPointerOut={handlePointerOut}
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
              <sphereGeometry args={[0.088, 22, 22]} />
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
              <sphereGeometry args={[0.052, 18, 18]} />
            </mesh>
          </>
        )}
      </group>
    );
  }
);
