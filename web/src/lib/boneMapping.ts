export interface BoneClassification {
  meshKey: string;
  regionGroup: string;
  isCartilage: boolean;
  isRightShoulder: boolean;
  displayName: string;
}

const CRANIUM_IDS = new Set([
  'frontal-bone',
  'right-parietal-bone',
  'left-parietal-bone',
  'occipital-bone',
  'right-temporal-bone',
  'left-temporal-bone',
  'sphenoid-bone',
  'ethmoid-bone',
  'right-nasal-bone',
  'right-lacrimal-bone',
  'right-zygomatic-bone',
  'right-maxilla',
  'right-palatine-bone',
  'right-inferior-nasal-concha',
  'left-nasal-bone',
  'left-lacrimal-bone',
  'left-zygomatic-bone',
  'left-maxilla',
  'left-palatine-bone',
  'left-inferior-nasal-concha',
  'vomer',
]);

export function formatBoneDisplayName(nodeId: string): string {
  const clean = nodeId
    .replace(/^right-/, 'Dextra · ')
    .replace(/^left-/, 'Sinistra · ')
    .replace(/-/g, ' ');
  return clean.replace(/\b\w/g, (c) => c.toUpperCase());
}

export function classifyBodyPartsNode(nodeName: string): BoneClassification {
  const id = nodeName.toLowerCase();
  const displayName = formatBoneDisplayName(id);
  const isCartilage = id.includes('cartilage') || id.includes('intervertebral-disc');

  if (CRANIUM_IDS.has(id)) {
    return { meshKey: 'cranium', regionGroup: 'region_head_neck', isCartilage, isRightShoulder: false, displayName };
  }
  if (id === 'mandible') {
    return { meshKey: 'mandibula', regionGroup: 'region_head_neck', isCartilage, isRightShoulder: false, displayName };
  }
  if (
    id === 'hyoid-bone' ||
    id === 'atlas-c1' ||
    id === 'axis-c2' ||
    id.includes('cervical') ||
    id.startsWith('intervertebral-disc-c')
  ) {
    return { meshKey: 'cervical_spine', regionGroup: 'region_head_neck', isCartilage, isRightShoulder: false, displayName };
  }
  if (id === 'manubrium-of-sternum' || id === 'body-of-sternum' || id === 'xiphoid-process') {
    return { meshKey: 'sternum', regionGroup: 'region_thorax', isCartilage, isRightShoulder: false, displayName };
  }
  if (id.includes('rib') || id.includes('costal-cartilage')) {
    return { meshKey: 'ribcage', regionGroup: 'region_thorax', isCartilage, isRightShoulder: false, displayName };
  }
  if (id.includes('thoracic') || id.startsWith('intervertebral-disc-t')) {
    return { meshKey: 'thoracic_spine', regionGroup: 'region_spine', isCartilage, isRightShoulder: false, displayName };
  }
  if (id.includes('lumbar') || id.startsWith('intervertebral-disc-l')) {
    return { meshKey: 'lumbar_spine', regionGroup: 'region_spine', isCartilage, isRightShoulder: false, displayName };
  }
  if (id === 'sacrum') {
    return { meshKey: 'sacrum', regionGroup: 'region_spine', isCartilage, isRightShoulder: false, displayName };
  }
  if (id.includes('clavicle')) {
    return {
      meshKey: 'clavicle_r',
      regionGroup: 'region_upper_limb',
      isCartilage,
      isRightShoulder: id === 'right-clavicle',
      displayName,
    };
  }
  if (id.includes('scapula')) {
    return {
      meshKey: 'scapula_r',
      regionGroup: 'region_upper_limb',
      isCartilage,
      isRightShoulder: id === 'right-scapula',
      displayName,
    };
  }
  if (id.includes('humerus')) {
    return {
      meshKey: 'humerus_r',
      regionGroup: 'region_upper_limb',
      isCartilage,
      isRightShoulder: id === 'right-humerus',
      displayName,
    };
  }
  if (id.includes('radius') || id.includes('ulna')) {
    return { meshKey: 'forearm_r', regionGroup: 'region_upper_limb', isCartilage, isRightShoulder: false, displayName };
  }
  if (
    id.includes('scaphoid') ||
    id.includes('lunate') ||
    id.includes('triquetral') ||
    id.includes('pisiform') ||
    id.includes('trapezium') ||
    id.includes('trapezoid') ||
    id.includes('capitate') ||
    id.includes('hamate') ||
    id.includes('metacarpal') ||
    id.includes('thumb') ||
    id.includes('finger')
  ) {
    return { meshKey: 'hand_r', regionGroup: 'region_upper_limb', isCartilage, isRightShoulder: false, displayName };
  }
  if (id.includes('hip-bone')) {
    return { meshKey: 'pelvis', regionGroup: 'region_pelvis', isCartilage, isRightShoulder: false, displayName };
  }
  if (id.includes('femur')) {
    return { meshKey: 'femur_l', regionGroup: 'region_lower_limb', isCartilage, isRightShoulder: false, displayName };
  }
  if (id.includes('patella')) {
    return { meshKey: 'patella_l', regionGroup: 'region_lower_limb', isCartilage, isRightShoulder: false, displayName };
  }
  if (id.includes('tibia') || id.includes('fibula')) {
    return { meshKey: 'tibia_l', regionGroup: 'region_lower_limb', isCartilage, isRightShoulder: false, displayName };
  }
  if (
    id.includes('talus') ||
    id.includes('calcaneus') ||
    id.includes('navicular') ||
    id.includes('cuboid') ||
    id.includes('cuneiform') ||
    id.includes('metatarsal') ||
    id.includes('toe') ||
    id.includes('foot')
  ) {
    return { meshKey: 'foot_l', regionGroup: 'region_lower_limb', isCartilage, isRightShoulder: false, displayName };
  }

  return { meshKey: 'thoracic_spine', regionGroup: 'region_spine', isCartilage, isRightShoulder: false, displayName };
}
