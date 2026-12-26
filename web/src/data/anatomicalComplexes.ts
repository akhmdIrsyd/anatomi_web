import {
  EPITOME_CLAVICLE_15,
  EPITOME_HUMERUS_27,
  EPITOME_SCAPULA_27,
  EPITOME_SHOULDER_COPY,
} from './epitomeCatalog';
import { BonePartLandmark, getLandmarksForBone } from './allRegionsLandmarks';
import { EPITOME_BONES } from './epitomeCatalog';

export type ComplexId = 'shoulder' | 'skull' | 'thorax' | 'elbow' | 'pelvis' | 'knee';

export interface ComplexBoneItem {
  key: string;
  label: string;
  latinName: string;
  nodes: string[];
  explodeVec: [number, number, number]; // direction in world units at factor=1
}

export interface ComplexJointItem {
  id: string;
  shortLabel: string;
  title: string;
  description: string;
  highlightNodes: string[];
  boneKeys: string[]; // bones participating in this joint
  viewDirection?: [number, number, number];
}

export interface ComplexMusclePath {
  muscle: string;
  summary: string;
  targetLandmarkId: string;
}

export interface ComplexLandmark extends BonePartLandmark {
  boneKey: string;
  nodeName: string;
}

export interface AnatomicalComplex {
  id: ComplexId;
  title: string;
  latinTitle: string;
  subtitle: string;
  overviewTitle: string;
  overviewDesc: string;
  bones: ComplexBoneItem[];
  joints: ComplexJointItem[];
  musclePaths: ComplexMusclePath[];
  landmarks: ComplexLandmark[];
}

function landmarksFromCatalogBone(
  boneId: string,
  boneKey: string,
  overrideNode?: string
): ComplexLandmark[] {
  const b = EPITOME_BONES.find((x) => x.id === boneId);
  if (!b) return [];
  const list = getLandmarksForBone(b);
  return list.map((p) => ({
    ...p,
    boneKey,
    nodeName: p.nodeName || overrideNode || b.nodes[0] || '',
  }));
}

// 1. KOMPLEKS BAHU KANAN (69 Penanda TA2 Epitome)
const shoulderLandmarks: ComplexLandmark[] = [
  ...EPITOME_SCAPULA_27.map((s) => ({
    id: s.uid,
    ta: s.ta,
    name: s.name,
    alias: s.alias,
    note: s.note,
    groupName: s.groupName,
    boneKey: 'scapula',
    nodeName: 'right-scapula',
    normPos: s.normPos,
    yaw: s.yaw,
    pitch: s.pitch,
  })),
  ...EPITOME_CLAVICLE_15.map((s) => ({
    id: s.uid,
    ta: s.ta,
    name: s.name,
    alias: s.alias,
    note: s.note,
    groupName: s.groupName,
    boneKey: 'clavicle',
    nodeName: 'right-clavicle',
    normPos: s.normPos,
    yaw: s.yaw,
    pitch: s.pitch,
  })),
  ...EPITOME_HUMERUS_27.map((s) => ({
    id: s.uid,
    ta: s.ta,
    name: s.name,
    alias: s.alias,
    note: s.note,
    groupName: s.groupName,
    boneKey: 'humerus',
    nodeName: 'right-humerus',
    normPos: s.normPos,
    yaw: s.yaw,
    pitch: s.pitch,
  })),
];

// 2. KOMPLEKS TENGKORAK & RAHANG
const skullLandmarks: ComplexLandmark[] = [
  ...landmarksFromCatalogBone('FMA52734', 'frontal', 'frontal-bone'),
  ...landmarksFromCatalogBone('FMA52788', 'parietal', 'right-parietal-bone'),
  ...landmarksFromCatalogBone('FMA52738', 'temporal', 'right-temporal-bone'),
  ...landmarksFromCatalogBone('FMA52735', 'occipital', 'occipital-bone'),
  ...landmarksFromCatalogBone('FMA52748', 'mandible', 'mandible'),
  ...landmarksFromCatalogBone('FMA53649', 'face', 'right-maxilla'),
];

// 3. KOMPLEKS SANGKAR DADA (TORAKS)
const thoraxRibRightNodes = [
  'right-first-rib',
  'right-second-rib',
  'right-third-rib',
  'right-fourth-rib',
  'right-fifth-rib',
  'right-sixth-rib',
  'right-seventh-rib',
  'right-eighth-rib',
  'right-ninth-rib',
  'right-tenth-rib',
  'right-eleventh-rib',
  'right-twelfth-rib',
  'right-first-costal-cartilage',
  'right-second-costal-cartilage',
  'right-third-costal-cartilage',
  'right-fourth-costal-cartilage',
  'right-fifth-costal-cartilage',
  'right-sixth-costal-cartilage',
  'right-seventh-costal-cartilage',
  'right-lower-costal-cartilages',
];
const thoraxRibLeftNodes = thoraxRibRightNodes.map((n) => n.replace(/^right-/, 'left-'));

const thoraxLandmarks: ComplexLandmark[] = [
  ...landmarksFromCatalogBone('FMA7485', 'sternum'),
  ...landmarksFromCatalogBone('FMA7579', 'ribs_r', 'right-first-rib').map((l, i) => ({
    ...l,
    id: `thorax-r1-${i}`,
    name: `${l.name} (Iga I)`,
  })),
  ...landmarksFromCatalogBone('FMA7585', 'ribs_r', 'right-seventh-rib').map((l, i) => ({
    ...l,
    id: `thorax-r7-${i}`,
    name: `${l.name} (Iga VII)`,
  })),
];

// 4. KOMPLEKS SIKU & LENGAN BAWAH KANAN
const elbowLandmarks: ComplexLandmark[] = [
  ...EPITOME_HUMERUS_27.filter((s) => s.group === 2).map((s) => ({
    id: `elbow-${s.uid}`,
    ta: s.ta,
    name: s.name,
    alias: s.alias,
    note: s.note,
    groupName: 'Humerus Distal',
    boneKey: 'humerus',
    nodeName: 'right-humerus',
    normPos: s.normPos,
    yaw: s.yaw,
    pitch: s.pitch,
  })),
  ...landmarksFromCatalogBone('FMA23464', 'radius', 'right-radius'),
  ...landmarksFromCatalogBone('FMA23467', 'ulna', 'right-ulna'),
];

// 5. KOMPLEKS PANGGUL & SENDI PINGGUL KANAN
const pelvisLandmarks: ComplexLandmark[] = [
  ...landmarksFromCatalogBone('FMA16587', 'hip_r', 'right-hip-bone'),
  ...landmarksFromCatalogBone('FMA16202', 'sacrum', 'sacrum'),
  ...landmarksFromCatalogBone('FMA24474', 'femur_r', 'right-femur').slice(0, 5),
];

// 6. KOMPLEKS LUTUT & ENGKEL KAKI KANAN
const kneeLandmarks: ComplexLandmark[] = [
  ...landmarksFromCatalogBone('FMA24474', 'femur', 'right-femur').slice(4),
  ...landmarksFromCatalogBone('FMA24486', 'patella', 'right-patella'),
  ...landmarksFromCatalogBone('FMA24477', 'tibia', 'right-tibia'),
  ...landmarksFromCatalogBone('FMA24480', 'fibula', 'right-fibula'),
  ...landmarksFromCatalogBone('FMA24497', 'foot', 'right-talus'),
  ...landmarksFromCatalogBone('FMA24498', 'foot', 'right-calcaneus'),
];

export const ANATOMICAL_COMPLEXES: AnatomicalComplex[] = [
  {
    id: 'shoulder',
    title: 'Kompleks bahu kanan',
    latinTitle: 'Cingulum pectorale & Art. humeri',
    subtitle: '3 tulang · 3 sendi · 69 penanda TA2',
    overviewTitle: EPITOME_SHOULDER_COPY.all.title,
    overviewDesc: EPITOME_SHOULDER_COPY.all.description,
    bones: [
      {
        key: 'clavicle',
        label: 'Clavicula dextra',
        latinName: '15 penanda TA2',
        nodes: ['right-clavicle'],
        explodeVec: [0.02, 0.22, 0.12],
      },
      {
        key: 'scapula',
        label: 'Scapula dextra',
        latinName: '27 penanda TA2',
        nodes: ['right-scapula'],
        explodeVec: [0.12, -0.04, -0.2],
      },
      {
        key: 'humerus',
        label: 'Humerus dexter',
        latinName: '27 penanda TA2',
        nodes: ['right-humerus'],
        explodeVec: [-0.26, -0.1, 0.03],
      },
    ],
    joints: [
      {
        id: 'AC',
        shortLabel: 'AC',
        title: EPITOME_SHOULDER_COPY.AC.title,
        description: EPITOME_SHOULDER_COPY.AC.description,
        highlightNodes: ['right-clavicle', 'right-scapula'],
        boneKeys: ['clavicle', 'scapula'],
        viewDirection: [-0.25, 0.85, 0.45],
      },
      {
        id: 'GH',
        shortLabel: 'GH',
        title: EPITOME_SHOULDER_COPY.GH.title,
        description: EPITOME_SHOULDER_COPY.GH.description,
        highlightNodes: ['right-scapula', 'right-humerus'],
        boneKeys: ['scapula', 'humerus'],
        viewDirection: [-0.88, 0.14, 0.42],
      },
      {
        id: 'SC',
        shortLabel: 'SC',
        title: EPITOME_SHOULDER_COPY.SC.title,
        description: EPITOME_SHOULDER_COPY.SC.description,
        highlightNodes: ['right-clavicle'],
        boneKeys: ['clavicle'],
        viewDirection: [0.35, 0.12, 0.92],
      },
    ],
    musclePaths: [
      { muscle: 'M. subscapularis', summary: 'Fossa subscapularis → Tuberculum minus', targetLandmarkId: 'S-1145' },
      { muscle: 'M. supraspinatus', summary: 'Fossa supraspinata → Tuberculum majus', targetLandmarkId: 'S-1150' },
      { muscle: 'M. infraspinatus', summary: 'Fossa infraspinata → Tuberculum majus', targetLandmarkId: 'S-1151' },
      { muscle: 'M. pectoralis major', summary: 'Clavicula → Crista tuberculi majoris', targetLandmarkId: 'C-ORI-02' },
      { muscle: 'M. deltoideus', summary: 'Clavicula/Acromion → Tuberositas deltoidea', targetLandmarkId: 'C-ORI-03' },
    ],
    landmarks: shoulderLandmarks,
  },

  {
    id: 'skull',
    title: 'Kompleks tengkorak & rahang',
    latinTitle: 'Cranium & Art. temporomandibularis',
    subtitle: '6 kelompok tulang · TMJ & Sutura · 28 penanda',
    overviewTitle: 'Pelindung otak & sendi rahang (TMJ)',
    overviewDesc:
      'Tengkorak menyatukan kubah kranium melalui sutura erat, sementara rahang bawah bergerak bebas pada sendi temporomandibular (TMJ).',
    bones: [
      {
        key: 'frontal',
        label: 'Os frontale',
        latinName: 'Tulang dahi',
        nodes: ['frontal-bone'],
        explodeVec: [0, 0.14, 0.22],
      },
      {
        key: 'parietal',
        label: 'Ossa parietalia',
        latinName: 'Ubun-ubun kanan & kiri',
        nodes: ['right-parietal-bone', 'left-parietal-bone'],
        explodeVec: [0, 0.24, -0.08],
      },
      {
        key: 'temporal',
        label: 'Ossa temporalia',
        latinName: 'Pelipis kanan & kiri',
        nodes: ['right-temporal-bone', 'left-temporal-bone'],
        explodeVec: [-0.08, -0.02, -0.04],
      },
      {
        key: 'occipital',
        label: 'Os occipitale',
        latinName: 'Belakang kepala',
        nodes: ['occipital-bone'],
        explodeVec: [0, 0.05, -0.26],
      },
      {
        key: 'face',
        label: 'Tulang wajah (Maksila & Pipi)',
        latinName: 'Maxilla, Zygomaticum & Nasale',
        nodes: [
          'right-maxilla',
          'left-maxilla',
          'right-zygomatic-bone',
          'left-zygomatic-bone',
          'right-nasal-bone',
          'left-nasal-bone',
        ],
        explodeVec: [0, -0.04, 0.2],
      },
      {
        key: 'mandible',
        label: 'Mandibula',
        latinName: 'Rahang bawah',
        nodes: ['mandible'],
        explodeVec: [0, -0.22, 0.14],
      },
    ],
    joints: [
      {
        id: 'TMJ',
        shortLabel: 'Sendi TMJ',
        title: 'Articulatio temporomandibularis (TMJ)',
        description:
          'Processus condylaris mandibulae bersendi dengan fossa mandibularis tulang pelipis — satu-satunya sendi sinovial bergerak bebas di kepala.',
        highlightNodes: ['mandible', 'right-temporal-bone', 'left-temporal-bone'],
        boneKeys: ['mandible', 'temporal'],
        viewDirection: [-0.88, 0.08, 0.45],
      },
      {
        id: 'CALVARIA',
        shortLabel: 'Sutura',
        title: 'Sutura kranialis (Koronalis, Sagitalis, Lambdoidea)',
        description:
          'Sambungan fibrosa bergerigi yang mengunci tulang dahi, ubun-ubun, dan belakang kepala membentuk kubah pelindung otak.',
        highlightNodes: ['frontal-bone', 'right-parietal-bone', 'left-parietal-bone', 'occipital-bone'],
        boneKeys: ['frontal', 'parietal', 'occipital'],
        viewDirection: [-0.45, 0.72, 0.52],
      },
    ],
    musclePaths: [
      { muscle: 'M. temporalis', summary: 'Linea temporalis → Processus coronoideus', targetLandmarkId: 'FMA52748-p5' },
      { muscle: 'M. masseter', summary: 'Arkus zigomatikus → Angulus mandibulae', targetLandmarkId: 'FMA52748-p2' },
      { muscle: 'M. sternocleidomastoideus', summary: 'Sternum/Clavicula → Processus mastoideus', targetLandmarkId: 'FMA52738-p0' },
    ],
    landmarks: skullLandmarks,
  },

  {
    id: 'thorax',
    title: 'Kompleks sangkar dada',
    latinTitle: 'Cavea thoracis & Sternum',
    subtitle: 'Sternum & 24 Rusuk · 2 sendi · 15 penanda',
    overviewTitle: 'Pelindung jantung, paru & mekanisme napas',
    overviewDesc:
      'Sternum di depan terhubung dengan 12 pasang tulang rusuk melalui tulang rawan iga yang elastis sehingga rongga dada dapat mengembang saat bernapas.',
    bones: [
      {
        key: 'sternum',
        label: 'Sternum',
        latinName: 'Manubrium, Corpus & Xiphoideus',
        nodes: ['manubrium-of-sternum', 'body-of-sternum', 'xiphoid-process'],
        explodeVec: [0, 0.04, 0.3],
      },
      {
        key: 'ribs_r',
        label: 'Costae dextrae (I–XII)',
        latinName: '12 Rusuk kanan + kartilago',
        nodes: thoraxRibRightNodes,
        explodeVec: [-0.26, 0, 0],
      },
      {
        key: 'ribs_l',
        label: 'Costae sinistrae (I–XII)',
        latinName: '12 Rusuk kiri + kartilago',
        nodes: thoraxRibLeftNodes,
        explodeVec: [0.26, 0, 0],
      },
    ],
    joints: [
      {
        id: 'STERNOCOSTAL',
        shortLabel: 'Sternokostal',
        title: 'Articulationes sternocostales',
        description:
          'Sambungan kartilago iga I–VII dengan tepi lateral sternum; memungkinkan gerakan naik-turun sangkar dada saat inspirasi.',
        highlightNodes: ['manubrium-of-sternum', 'body-of-sternum', 'right-first-costal-cartilage', 'left-first-costal-cartilage'],
        boneKeys: ['sternum'],
        viewDirection: [0, 0.1, 0.99],
      },
      {
        id: 'COSTAL_ARCH',
        shortLabel: 'Lengkung Iga',
        title: 'Arcus costalis & Iga sejati/palsu',
        description:
          'Iga I–VII menempel langsung ke sternum, iga VIII–X menyatu ke kartilago di atasnya, sedangkan iga XI–XII melayang.',
        highlightNodes: [...thoraxRibRightNodes, ...thoraxRibLeftNodes],
        boneKeys: ['ribs_r', 'ribs_l'],
        viewDirection: [-0.65, 0.12, 0.75],
      },
    ],
    musclePaths: [
      { muscle: 'M. pectoralis major', summary: 'Sternum & kartilago iga → Humerus', targetLandmarkId: 'FMA7485-p3' },
      { muscle: 'M. rectus abdominis', summary: 'Processus xiphoideus & iga V–VII → Pubis', targetLandmarkId: 'FMA7485-p4' },
    ],
    landmarks: thoraxLandmarks,
  },

  {
    id: 'elbow',
    title: 'Kompleks siku & lengan bawah',
    latinTitle: 'Articulatio cubiti',
    subtitle: '3 tulang · 3 sendi · 20 penanda TA2',
    overviewTitle: 'Engsel siku & poros putar telapak tangan',
    overviewDesc:
      'Humerus distal bersendi dengan ulna untuk gerakan tekuk-lurus (fleksi–ekstensi), sedangkan kepala radius berputar untuk pronasi–supinasi.',
    bones: [
      {
        key: 'humerus',
        label: 'Humerus dexter',
        latinName: 'Lengan atas (distal)',
        nodes: ['right-humerus'],
        explodeVec: [0, 0.24, 0],
      },
      {
        key: 'radius',
        label: 'Radius dexter',
        latinName: 'Tulang pengumpil (sisi ibu jari)',
        nodes: ['right-radius'],
        explodeVec: [-0.18, -0.14, 0.06],
      },
      {
        key: 'ulna',
        label: 'Ulna dextra',
        latinName: 'Tulang hasta (sisi kelingking)',
        nodes: ['right-ulna'],
        explodeVec: [0.16, -0.14, -0.06],
      },
    ],
    joints: [
      {
        id: 'HUMEROULNAR',
        shortLabel: 'Humeroulnar',
        title: 'Articulatio humeroulnaris',
        description:
          'Trochlea humeri masuk ke dalam incisura trochlearis ulnae, membentuk sendi engsel utama untuk menekuk dan meluruskan siku.',
        highlightNodes: ['right-humerus', 'right-ulna'],
        boneKeys: ['humerus', 'ulna'],
        viewDirection: [0.45, 0.08, 0.88],
      },
      {
        id: 'HUMERORADIAL',
        shortLabel: 'Humeroradial',
        title: 'Articulatio humeroradialis',
        description:
          'Capitulum humeri bersendi dengan cekungan caput radii, ikut menekuk sekaligus berputar bebas.',
        highlightNodes: ['right-humerus', 'right-radius'],
        boneKeys: ['humerus', 'radius'],
        viewDirection: [-0.72, 0.1, 0.68],
      },
      {
        id: 'RADIOULNAR',
        shortLabel: 'Radioulnar',
        title: 'Articulatio radioulnaris proximalis',
        description:
          'Kepala radius berputar di dalam ligamentum anulare pada takik ulna sehingga telapak tangan dapat menengadah dan menelungkup.',
        highlightNodes: ['right-radius', 'right-ulna'],
        boneKeys: ['radius', 'ulna'],
        viewDirection: [-0.35, 0.18, 0.92],
      },
    ],
    musclePaths: [
      { muscle: 'M. biceps brachii', summary: 'Scapula → Tuberositas radii', targetLandmarkId: 'FMA23464-p1' },
      { muscle: 'M. triceps brachii', summary: 'Scapula/Humerus → Olecranon ulnae', targetLandmarkId: 'FMA23467-p0' },
      { muscle: 'M. brachialis', summary: 'Humerus anterior → Processus coronoideus', targetLandmarkId: 'FMA23467-p2' },
    ],
    landmarks: elbowLandmarks,
  },

  {
    id: 'pelvis',
    title: 'Kompleks panggul & pinggul',
    latinTitle: 'Pelvis & Articulatio coxae',
    subtitle: '4 tulang · 2 sendi · 19 penanda TA2',
    overviewTitle: 'Cincin panggul & sendi bola-mangkuk pinggul',
    overviewDesc:
      'Cincin panggul menyalurkan seluruh beban tulang belakang melalui sendi sakroiliaka menuju kepala tulang paha di dalam mangkuk acetabulum.',
    bones: [
      {
        key: 'sacrum',
        label: 'Os sacrum & Coccyx',
        latinName: 'Tulang kelangkang & ekor',
        nodes: ['sacrum', 'coccyx'],
        explodeVec: [0, 0.14, -0.24],
      },
      {
        key: 'hip_r',
        label: 'Os coxae dextrum',
        latinName: 'Panggul kanan',
        nodes: ['right-hip-bone'],
        explodeVec: [-0.2, 0.04, 0.06],
      },
      {
        key: 'hip_l',
        label: 'Os coxae sinistrum',
        latinName: 'Panggul kiri',
        nodes: ['left-hip-bone'],
        explodeVec: [0.2, 0.04, 0.06],
      },
      {
        key: 'femur_r',
        label: 'Femur dextrum',
        latinName: 'Tulang paha kanan',
        nodes: ['right-femur'],
        explodeVec: [-0.26, -0.18, 0.06],
      },
    ],
    joints: [
      {
        id: 'HIP',
        shortLabel: 'Sendi Pinggul',
        title: 'Articulatio coxae (Koksofemoral)',
        description:
          'Caput femoris berbentuk bola masuk dalam ke acetabulum, memberi stabilitas tinggi sekaligus jangkauan gerak luas untuk berjalan dan berlari.',
        highlightNodes: ['right-hip-bone', 'right-femur'],
        boneKeys: ['hip_r', 'femur_r'],
        viewDirection: [-0.7, 0.08, 0.7],
      },
      {
        id: 'SI',
        shortLabel: 'Sakroiliaka',
        title: 'Articulatio sacroiliaca (SI Joint)',
        description:
          'Pertemuan facies auricularis sakrum dengan tulang ilium yang diperkuat ligamen tebal untuk menyalurkan berat tubuh atas.',
        highlightNodes: ['sacrum', 'right-hip-bone', 'left-hip-bone'],
        boneKeys: ['sacrum', 'hip_r', 'hip_l'],
        viewDirection: [-0.25, 0.2, -0.95],
      },
    ],
    musclePaths: [
      { muscle: 'M. iliopsoas', summary: 'Fossa iliaca → Trochanter minor femoris', targetLandmarkId: 'FMA24474-p3' },
      { muscle: 'M. gluteus medius', summary: 'Ilium luar → Trochanter major femoris', targetLandmarkId: 'FMA24474-p2' },
      { muscle: 'Otot Hamstring', summary: 'Tuber ischiadicum → Tibia/Fibula', targetLandmarkId: 'FMA16587-p6' },
    ],
    landmarks: pelvisLandmarks,
  },

  {
    id: 'knee',
    title: 'Kompleks lutut & engkel kanan',
    latinTitle: 'Articulatio genus & Talocruralis',
    subtitle: '6 tulang · 3 sendi · 24 penanda TA2',
    overviewTitle: 'Penopang utama berdiri, berjalan & melompat',
    overviewDesc:
      'Sendi lutut menggabungkan femur, patela, dan tibia, lalu menyalurkan beban ke pergelangan kaki melalui penjepit malleolus dan tulang talus–kalkaneus.',
    bones: [
      {
        key: 'femur',
        label: 'Femur dextrum',
        latinName: 'Tulang paha',
        nodes: ['right-femur'],
        explodeVec: [0, 0.26, 0],
      },
      {
        key: 'patella',
        label: 'Patella dextra',
        latinName: 'Tempurung lutut',
        nodes: ['right-patella'],
        explodeVec: [0, 0.08, 0.28],
      },
      {
        key: 'tibia',
        label: 'Tibia dextra',
        latinName: 'Tulang kering',
        nodes: ['right-tibia'],
        explodeVec: [0.06, -0.14, 0],
      },
      {
        key: 'fibula',
        label: 'Fibula dextra',
        latinName: 'Tulang betis',
        nodes: ['right-fibula'],
        explodeVec: [-0.18, -0.14, -0.04],
      },
      {
        key: 'foot',
        label: 'Talus & Calcaneus',
        latinName: 'Tulang loncat & tumit',
        nodes: ['right-talus', 'right-calcaneus'],
        explodeVec: [0, -0.34, 0.06],
      },
    ],
    joints: [
      {
        id: 'TIBIOFEMORAL',
        shortLabel: 'Lutut',
        title: 'Articulatio tibiofemoralis',
        description:
          'Condylus medialis & lateralis femoris bertumpu pada dataran sendi tibia dengan bantalan meniskus dan ligamen cruciatum.',
        highlightNodes: ['right-femur', 'right-tibia'],
        boneKeys: ['femur', 'tibia'],
        viewDirection: [-0.45, 0.12, 0.88],
      },
      {
        id: 'PATELLOFEMORAL',
        shortLabel: 'Patela',
        title: 'Articulatio patellofemoralis',
        description:
          'Patela meluncur di dalam alur facies patellaris femoris seperti katrol yang memperbesar daya otot paha depan.',
        highlightNodes: ['right-femur', 'right-patella'],
        boneKeys: ['femur', 'patella'],
        viewDirection: [-0.25, 0.08, 0.96],
      },
      {
        id: 'ANKLE',
        shortLabel: 'Engkel',
        title: 'Articulatio talocruralis (Pergelangan kaki)',
        description:
          'Malleolus medialis tibia dan malleolus lateralis fibula menjepit trochlea tali untuk gerakan dorsofleksi dan plantarfleksi.',
        highlightNodes: ['right-tibia', 'right-fibula', 'right-talus', 'right-calcaneus'],
        boneKeys: ['tibia', 'fibula', 'foot'],
        viewDirection: [-0.72, -0.08, 0.68],
      },
    ],
    musclePaths: [
      { muscle: 'M. quadriceps femoris', summary: 'Femur → Patella → Tuberositas tibiae', targetLandmarkId: 'FMA24477-p1' },
      { muscle: 'Tendon Achilles (Triceps surae)', summary: 'Femur/Tibia → Tuber calcanei', targetLandmarkId: 'FMA24498-p0' },
    ],
    landmarks: kneeLandmarks,
  },
];

export function getComplexById(id: ComplexId): AnatomicalComplex {
  return ANATOMICAL_COMPLEXES.find((c) => c.id === id) || ANATOMICAL_COMPLEXES[0];
}
