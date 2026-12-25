export type ShoulderJointFocus = 'all' | 'AC' | 'GH';

export interface MuscleAttachmentItem {
  id: string;
  number: number;
  boneMeshKey: 'clavicle_r' | 'scapula_r' | 'humerus_r';
  nameLatin: string;
  nameId: string;
  attachmentType: 'Origo (Pangkal)' | 'Insersi (Ujung Tarik)';
  areaLabel: string;
  everydayFunction: string;
}

export interface BoneSegmentGroup {
  boneMeshKey: 'clavicle_r' | 'scapula_r' | 'humerus_r';
  groupName: string;
  items: {
    nameId: string;
    nameLatin: string;
    summary: string;
  }[];
}

export interface ShoulderReferenceView {
  id: string;
  label: string;
  direction: [number, number, number];
}

export const SHOULDER_JOINT_DETAILS: Record<
  ShoulderJointFocus,
  { title: string; subtitle: string; description: string; highlightMeshes: string[] }
> = {
  all: {
    title: 'Kompleks Bahu Kanan (3 Tulang · 2 Sendi)',
    subtitle: 'Clavicula · Scapula · Humerus',
    description:
      'Bahu bukan hanya satu sendi, melainkan kerja sama 3 tulang dan 2 sendi utama agar tangan bisa berputar hampir 360°, mengangkat beban, hingga menggaruk punggung.',
    highlightMeshes: ['clavicle_r', 'scapula_r', 'humerus_r'],
  },
  AC: {
    title: 'Sendi AC (Akromioklavikularis)',
    subtitle: 'Pertemuan Tulang Selangka & Puncak Belikat',
    description:
      'Sendi datar kecil di puncak bahu yang menyambungkan ujung luar tulang selangka (clavicula) dengan atap tulang belikat (akromion). Berperan meneruskan gaya dari lengan ke dada serta menstabilkan saat mengangkat tangan tinggi-tinggi.',
    highlightMeshes: ['clavicle_r', 'scapula_r'],
  },
  GH: {
    title: 'Sendi GH (Glenohumeralis / Sendi Bahu Utama)',
    subtitle: 'Pertemuan Bola Lengan Atas & Mangkuk Belikat',
    description:
      'Sendi peluru paling lentur di seluruh tubuh manusia! Kepala tulang lengan atas (humerus) berbentuk bola yang berputar di mangkuk dangkal tulang belikat (glenoid), dilapisi tulang rawan licin (kartilago) agar gerakan halus tanpa gesekan.',
    highlightMeshes: ['scapula_r', 'humerus_r'],
  },
};

export const SHOULDER_REFERENCE_VIEWS: ShoulderReferenceView[] = [
  { id: 'free', label: 'Bebas (Depan)', direction: [0, 0.05, 1] },
  { id: '01', label: '01 · Depan-Samping Atas', direction: [-0.65, 0.55, 0.65] },
  { id: '02', label: '02 · Belakang-Samping', direction: [-0.72, 0.12, -0.68] },
  { id: '03', label: '03 · Belakang Penuh', direction: [0, 0.08, -1] },
  { id: '04', label: '04 · Belakang Bawah', direction: [-0.25, -0.55, -0.8] },
  { id: '05', label: '05 · Depan Bawah', direction: [-0.35, -0.45, 0.82] },
];

export const SHOULDER_MUSCLE_ATTACHMENTS: MuscleAttachmentItem[] = [
  // 6 Insersi Otot pada Scapula Kanan (seperti Peta Insersi Epitome Anatomica)
  {
    id: 'm-trapezius-scap',
    number: 1,
    boneMeshKey: 'scapula_r',
    nameLatin: 'M. trapezius',
    nameId: 'Otot Pundak Atas (Trapezius)',
    attachmentType: 'Insersi (Ujung Tarik)',
    areaLabel: 'Spina scapulae & Akromion',
    everydayFunction: 'Mengangkat bahu (mengangkat pundak) dan menarik belikat ke belakang agar postur tetap tegak.',
  },
  {
    id: 'm-levator',
    number: 2,
    boneMeshKey: 'scapula_r',
    nameLatin: 'M. levator scapulae',
    nameId: 'Otot Pengangkat Belikat',
    attachmentType: 'Insersi (Ujung Tarik)',
    areaLabel: 'Sudut atas dalam belikat',
    everydayFunction: 'Mengangkat tulang belikat ke atas; otot ini yang paling sering terasa kaku/pegal saat terlalu lama mengetik.',
  },
  {
    id: 'm-rhomb-minor',
    number: 3,
    boneMeshKey: 'scapula_r',
    nameLatin: 'M. rhomboideus minor',
    nameId: 'Otot Penarik Belikat Kecil',
    attachmentType: 'Insersi (Ujung Tarik)',
    areaLabel: 'Tepi dalam atas belikat',
    everydayFunction: 'Menarik tulang belikat mendekat ke tulang punggung saat membusungkan dada.',
  },
  {
    id: 'm-rhomb-major',
    number: 4,
    boneMeshKey: 'scapula_r',
    nameLatin: 'M. rhomboideus major',
    nameId: 'Otot Penarik Belikat Besar',
    attachmentType: 'Insersi (Ujung Tarik)',
    areaLabel: 'Tepi dalam bawah belikat',
    everydayFunction: 'Menjaga tulang belikat tetap menempel rata di punggung dan membantu gerakan menarik barang.',
  },
  {
    id: 'm-serratus',
    number: 5,
    boneMeshKey: 'scapula_r',
    nameLatin: 'M. serratus anterior',
    nameId: 'Otot Pendorong Belikat',
    attachmentType: 'Insersi (Ujung Tarik)',
    areaLabel: 'Tepi dalam sisi depan belikat',
    everydayFunction: 'Mendorong bahu ke depan (seperti saat push-up atau mendorong pintu) dan membantu mengangkat tangan melewati kepala.',
  },
  {
    id: 'm-pec-minor',
    number: 6,
    boneMeshKey: 'scapula_r',
    nameLatin: 'M. pectoralis minor',
    nameId: 'Otot Dada Kecil',
    attachmentType: 'Insersi (Ujung Tarik)',
    areaLabel: 'Tonjolan paruh (Processus coracoideus)',
    everydayFunction: 'Menarik bahu sedikit ke depan-bawah serta membantu mengangkat tulang rusuk saat menarik napas dalam.',
  },

  // 5 Perlekatan Otot pada Clavicula Kanan
  {
    id: 'm-scm',
    number: 7,
    boneMeshKey: 'clavicle_r',
    nameLatin: 'M. sternocleidomastoideus',
    nameId: 'Otot Leher Samping',
    attachmentType: 'Origo (Pangkal)',
    areaLabel: 'Sepertiga dalam atas selangka',
    everydayFunction: 'Membantu menolehkan dan menundukkan kepala ke kanan-kiri.',
  },
  {
    id: 'm-pec-major',
    number: 8,
    boneMeshKey: 'clavicle_r',
    nameLatin: 'M. pectoralis major',
    nameId: 'Otot Dada Besar',
    attachmentType: 'Origo (Pangkal)',
    areaLabel: 'Setengah bagian dalam depan selangka',
    everydayFunction: 'Mengayunkan lengan ke depan dada, memeluk, dan mendorong benda ke depan.',
  },
  {
    id: 'm-deltoid-clav',
    number: 9,
    boneMeshKey: 'clavicle_r',
    nameLatin: 'M. deltoideus (serat depan)',
    nameId: 'Otot Bahu Depan (Deltoid)',
    attachmentType: 'Origo (Pangkal)',
    areaLabel: 'Sepertiga luar depan selangka',
    everydayFunction: 'Mengangkat lengan ke arah depan seperti saat meraih rak tinggi.',
  },
  {
    id: 'm-trapezius-clav',
    number: 10,
    boneMeshKey: 'clavicle_r',
    nameLatin: 'M. trapezius (serat atas)',
    nameId: 'Otot Pundak Atas',
    attachmentType: 'Insersi (Ujung Tarik)',
    areaLabel: 'Sepertiga luar belakang selangka',
    everydayFunction: 'Menyangga berat lengan dan menstabilkan bahu saat membawa tas.',
  },
  {
    id: 'm-subclavius',
    number: 11,
    boneMeshKey: 'clavicle_r',
    nameLatin: 'M. subclavius',
    nameId: 'Otot Bawah Selangka',
    attachmentType: 'Insersi (Ujung Tarik)',
    areaLabel: 'Alur bawah batang selangka',
    everydayFunction: 'Melindungi pembuluh darah besar di bawah selangka dan meredam guncangan bahu.',
  },

  // Otot Rotator Cuff pada Humerus Kanan (Faset Tuberculum Majus & Minus)
  {
    id: 'm-supraspinatus',
    number: 12,
    boneMeshKey: 'humerus_r',
    nameLatin: 'M. supraspinatus',
    nameId: 'Otot Rotator Atas',
    attachmentType: 'Insersi (Ujung Tarik)',
    areaLabel: 'Faset atas Tuberculum majus',
    everydayFunction: 'Memulai gerakan mengangkat lengan ke samping (15° pertama) dan menjaga bola bahu tetap stabil.',
  },
  {
    id: 'm-infraspinatus',
    number: 13,
    boneMeshKey: 'humerus_r',
    nameLatin: 'M. infraspinatus',
    nameId: 'Otot Rotator Belakang',
    attachmentType: 'Insersi (Ujung Tarik)',
    areaLabel: 'Faset tengah Tuberculum majus',
    everydayFunction: 'Memutar lengan ke arah luar, seperti saat mengayun raket atau menyisir rambut.',
  },
  {
    id: 'm-teres-minor',
    number: 14,
    boneMeshKey: 'humerus_r',
    nameLatin: 'M. teres minor',
    nameId: 'Otot Rotator Bawah',
    attachmentType: 'Insersi (Ujung Tarik)',
    areaLabel: 'Faset bawah Tuberculum majus',
    everydayFunction: 'Bekerja sama memutar bahu ke luar dan mencegah sendi bahu bergeser.',
  },
  {
    id: 'm-subscapularis',
    number: 15,
    boneMeshKey: 'humerus_r',
    nameLatin: 'M. subscapularis',
    nameId: 'Otot Rotator Depan',
    attachmentType: 'Insersi (Ujung Tarik)',
    areaLabel: 'Tuberculum minus (sisi depan)',
    everydayFunction: 'Memutar lengan ke arah dalam, seperti saat memasukkan tangan ke saku belakang.',
  },
];

export const BONE_SEGMENTS: BoneSegmentGroup[] = [
  {
    boneMeshKey: 'clavicle_r',
    groupName: 'Medial · Batang · Lateral',
    items: [
      { nameId: 'Ujung Dekat Dada', nameLatin: 'Extremitas sternalis', summary: 'Ujung medial yang tebal dan bersendi dengan tulang dada.' },
      { nameId: 'Lengkung Ganda Batang', nameLatin: 'Corpus claviculae', summary: 'Berbentuk huruf S untuk meredam benturan seperti pegas alami.' },
      { nameId: 'Ujung Puncak Bahu', nameLatin: 'Extremitas acromialis', summary: 'Ujung pipih sisi luar yang membentuk sendi AC bersama belikat.' },
    ],
  },
  {
    boneMeshKey: 'scapula_r',
    groupName: 'Bilah · Prosesus · Sendi',
    items: [
      { nameId: 'Tulang Punggung Belikat', nameLatin: 'Spina scapulae', summary: 'Punggung menonjol di sisi belakang yang membagi area otot atas dan bawah.' },
      { nameId: 'Atap Bahu (Akromion)', nameLatin: 'Acromion', summary: 'Kelanjutan spina yang membentuk puncak keras di bahu.' },
      { nameId: 'Tonjolan Paruh', nameLatin: 'Processus coracoideus', summary: 'Tonjolan mirip paruh burung di depan belikat tempat otot dada & bisep melekat.' },
      { nameId: 'Mangkuk Sendi Bahu', nameLatin: 'Cavitas glenoidalis', summary: 'Permukaan dangkal dilapisi kartilago tempat bola lengan atas berputar.' },
    ],
  },
  {
    boneMeshKey: 'humerus_r',
    groupName: 'Proksimal · Batang · Distal',
    items: [
      { nameId: 'Bola Kepala Lengan', nameLatin: 'Caput humeri', summary: 'Setengah bola halus berlapis kartilago yang masuk ke mangkuk sendi bahu.' },
      { nameId: 'Tonjolan Besar & Kecil', nameLatin: 'Tuberculum majus & minus', summary: 'Titik jangkar 4 otot rotator cuff penstabil bahu.' },
      { nameId: 'Alur Tendon Bisep', nameLatin: 'Sulcus intertubercularis', summary: 'Saluran kecil yang dilalui urat otot bisep lengan atas.' },
      { nameId: 'Engsel Siku Distal', nameLatin: 'Trochlea & Capitulum', summary: 'Bagian bawah humerus yang bertemu dengan tulang lengan bawah membentuk siku.' },
    ],
  },
];

export interface FlashcardItem {
  id: string;
  meshKey: string;
  regionLabel: string;
  titleId: string;
  titleLatin: string;
  prompt: string;
  answer: string;
  healthTip: string;
}

export const FLASHCARD_DECK: FlashcardItem[] = [
  {
    id: 'fc-1',
    meshKey: 'cranium',
    regionLabel: 'Kepala & Leher',
    titleId: 'Tulang Tengkorak',
    titleLatin: 'Cranium',
    prompt: 'Tulang apa yang disorot ini dan apa bagian paling tipisnya yang wajib dilindungi helm?',
    answer: 'Tulang Tengkorak (Cranium). Bagian paling tipisnya berada di area pelipis (Pterion).',
    healthTip: 'Selalu pakai helm saat berkendara karena pelipis adalah titik paling rentan benturan.',
  },
  {
    id: 'fc-2',
    meshKey: 'mandibula',
    regionLabel: 'Kepala & Leher',
    titleId: 'Tulang Rahang Bawah',
    titleLatin: 'Mandibula',
    prompt: 'Apa keunikan tulang wajah yang disorot ini dibandingkan semua tulang kepala lainnya?',
    answer: 'Tulang Rahang Bawah (Mandibula) adalah satu-satunya tulang di kepala yang bisa bergerak bebas!',
    healthTip: 'Hindari kebiasaan mengatupkan gigi terlalu keras saat stres agar sendi rahang tidak pegal.',
  },
  {
    id: 'fc-3',
    meshKey: 'sternum',
    regionLabel: 'Dada (Toraks)',
    titleId: 'Tulang Dada',
    titleLatin: 'Sternum',
    prompt: 'Organ vital apa yang dilindungi tepat di belakang tulang berbentuk dasi ini?',
    answer: 'Tulang Dada (Sternum) melindungi jantung dan menyatukan 7 pasang rusuk bagian atas.',
    healthTip: 'Bagian tengah bawah tulang dada adalah titik penekanan saat pertolongan pertama CPR.',
  },
  {
    id: 'fc-4',
    meshKey: 'ribcage',
    regionLabel: 'Dada (Toraks)',
    titleId: 'Tulang Rusuk (12 Pasang)',
    titleLatin: 'Costae',
    prompt: 'Mengapa sangkar tulang ini bisa ikut mengembang setiap kali kita menarik napas dalam?',
    answer: 'Karena ujung depan tulang rusuk tersambung melalui tulang rawan (kartilago) yang lentur.',
    healthTip: 'Tarik napas dalam secara berkala membantu menjaga kelenturan otot di antara rusuk.',
  },
  {
    id: 'fc-5',
    meshKey: 'lumbar_spine',
    regionLabel: 'Tulang Belakang',
    titleId: 'Tulang Pinggang (5 Ruas)',
    titleLatin: 'Vertebrae lumbales',
    prompt: 'Mengapa 5 ruas tulang belakang bagian bawah ini berukuran paling besar dan tebal?',
    answer: 'Karena menopang sebagian besar berat tubuh bagian atas saat duduk, berdiri, dan mengangkat beban.',
    healthTip: 'Tekuk lutut (bukan punggung) saat mengangkat benda berat agar terhindar dari sakit pinggang.',
  },
  {
    id: 'fc-6',
    meshKey: 'clavicle_r',
    regionLabel: 'Bahu & Lengan',
    titleId: 'Tulang Selangka',
    titleLatin: 'Os clavicula',
    prompt: 'Apa julukan terkenal dari tulang berbentuk huruf S di bawah leher depan ini?',
    answer: 'Tulang Selangka (Clavicula) — tulang yang paling sering patah saat jatuh menumpu tangan/bahu.',
    healthTip: 'Berfungsi sebagai palang penyangga agar bahu tetap lebar dan lengan bebas bergerak.',
  },
  {
    id: 'fc-7',
    meshKey: 'scapula_r',
    regionLabel: 'Bahu & Lengan',
    titleId: 'Tulang Belikat',
    titleLatin: 'Os scapula',
    prompt: 'Bagaimana tulang segitiga di punggung atas ini membantu kita mengangkat tangan tinggi-tinggi?',
    answer: 'Tulang Belikat (Scapula) ikut meluncur dan berputar di dinding punggung setiap lengan diangkat.',
    healthTip: 'Putar bahu ke belakang setiap 1 jam bekerja di depan layar untuk mencegah otot belikat kaku.',
  },
  {
    id: 'fc-8',
    meshKey: 'humerus_r',
    regionLabel: 'Bahu & Lengan',
    titleId: 'Tulang Lengan Atas',
    titleLatin: 'Os humerus',
    prompt: 'Mengapa ujung atas tulang ini berbentuk bulat seperti bola?',
    answer: 'Agar bisa berputar bebas di mangkuk sendi bahu (Sendi GH), menjadikannya sendi paling lentur.',
    healthTip: 'Sensasi kesetrum saat siku terbentur meja berasal dari saraf yang lewat di ujung bawah tulang ini.',
  },
  {
    id: 'fc-9',
    meshKey: 'pelvis',
    regionLabel: 'Panggul',
    titleId: 'Tulang Panggul',
    titleLatin: 'Os coxae (Pelvis)',
    prompt: 'Apa fungsi utama cincin tulang kokoh berbentuk mangkuk ini?',
    answer: 'Menyalurkan berat tubuh bagian atas ke kedua kaki serta melindungi organ perut bagian bawah.',
    healthTip: 'Posisi duduk yang seimbang di kedua sisi pinggul membantu menjaga kesehatan panggul.',
  },
  {
    id: 'fc-10',
    meshKey: 'femur_l',
    regionLabel: 'Tungkai & Kaki',
    titleId: 'Tulang Paha',
    titleLatin: 'Os femur',
    prompt: 'Rekor apa yang dipegang tulang ini di dalam tubuh manusia?',
    answer: 'Tulang Paha (Femur) adalah tulang terpanjang, terberat, dan terkuat di seluruh tubuh manusia!',
    healthTip: 'Jalan kaki rutin dan sinar matahari pagi menjaga kepadatan tulang paha hingga usia tua.',
  },
  {
    id: 'fc-11',
    meshKey: 'patella_l',
    regionLabel: 'Tungkai & Kaki',
    titleId: 'Tempurung Lutut',
    titleLatin: 'Os patella',
    prompt: 'Apa fungsi tulang kecil di depan lutut ini saat kita berjalan atau naik tangga?',
    answer: 'Melindungi sendi lutut sekaligus bertindak seperti katrol yang memperbesar tenaga otot paha.',
    healthTip: 'Menjaga berat badan ideal dan menguatkan otot paha mengurangi tekanan pada tempurung lutut.',
  },
  {
    id: 'fc-12',
    meshKey: 'tibia_l',
    regionLabel: 'Tungkai & Kaki',
    titleId: 'Tulang Kering & Betis',
    titleLatin: 'Os tibia et fibula',
    prompt: 'Mengapa terbentur di bagian depan tungkai bawah terasa sangat perih?',
    answer: 'Karena Tulang Kering (Tibia) berada tepat di bawah kulit tanpa lapisan otot tebal di depannya.',
    healthTip: 'Tibia menopang berat badan utama, sedangkan Fibula di samping luar menstabilkan engkel.',
  },
];

// Friendly Indonesian label generator for ANY of the 242 BodyParts3D bone node IDs
export function describeIndividualBone(nodeId: string): {
  titleId: string;
  sideLabel: string;
  englishName: string;
} {
  const raw = nodeId.toLowerCase();
  const sideLabel = raw.startsWith('right-')
    ? 'Sisi Kanan'
    : raw.startsWith('left-')
      ? 'Sisi Kiri'
      : 'Tengah';

  const base = raw.replace(/^(right|left)-/, '');
  const englishName = base
    .replace(/-/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());

  const dict: Record<string, string> = {
    'frontal-bone': 'Tulang Dahi',
    'parietal-bone': 'Tulang Ubun-ubun',
    'occipital-bone': 'Tulang Belakang Kepala',
    'temporal-bone': 'Tulang Pelipis',
    'sphenoid-bone': 'Tulang Baji (Dasar Tengkorak)',
    'ethmoid-bone': 'Tulang Tapis (Rongga Hidung)',
    'nasal-bone': 'Tulang Hidung',
    'lacrimal-bone': 'Tulang Air Mata',
    'zygomatic-bone': 'Tulang Pipi',
    maxilla: 'Tulang Rahang Atas',
    'palatine-bone': 'Tulang Langit-langit Mulut',
    'inferior-nasal-concha': 'Tulang Konka Hidung',
    vomer: 'Tulang Sekat Hidung',
    mandible: 'Tulang Rahang Bawah',
    'hyoid-bone': 'Tulang Lidah (Hyoid)',
    'atlas-c1': 'Tulang Leher ke-1 (Atlas)',
    'axis-c2': 'Tulang Leher ke-2 (Axis)',
    sacrum: 'Tulang Kelangkang (Sakrum)',
    'manubrium-of-sternum': 'Bagian Atas Tulang Dada (Manubrium)',
    'body-of-sternum': 'Badan Tulang Dada',
    'xiphoid-process': 'Ujung Bawah Tulang Dada (Taju Pedang)',
    clavicle: 'Tulang Selangka',
    scapula: 'Tulang Belikat',
    humerus: 'Tulang Lengan Atas',
    radius: 'Tulang Pengumpil',
    ulna: 'Tulang Hasta',
    'hip-bone': 'Tulang Pinggul (Os Coxae)',
    femur: 'Tulang Paha',
    patella: 'Tempurung Lutut',
    tibia: 'Tulang Kering',
    fibula: 'Tulang Betis',
    talus: 'Tulang Loncat (Pergelangan Kaki)',
    calcaneus: 'Tulang Tumit',
    navicular: 'Tulang Navikular Kaki',
    cuboid: 'Tulang Kuboid Kaki',
  };

  if (dict[base]) {
    return { titleId: dict[base], sideLabel, englishName };
  }
  if (base.includes('cervical-vertebra')) {
    const code = base.match(/c\d+/)?.[0]?.toUpperCase() || '';
    return { titleId: `Ruas Tulang Leher ${code}`, sideLabel, englishName };
  }
  if (base.includes('thoracic-vertebra')) {
    const code = base.match(/t\d+/)?.[0]?.toUpperCase() || '';
    return { titleId: `Ruas Tulang Punggung ${code}`, sideLabel, englishName };
  }
  if (base.includes('lumbar-vertebra')) {
    const code = base.match(/l\d+/)?.[0]?.toUpperCase() || '';
    return { titleId: `Ruas Tulang Pinggang ${code}`, sideLabel, englishName };
  }
  if (base.includes('intervertebral-disc')) {
    const seg = base.replace('intervertebral-disc-', '').toUpperCase();
    return { titleId: `Bantalan Tulang Belakang (${seg})`, sideLabel, englishName };
  }
  if (base.includes('costal-cartilage')) {
    return { titleId: 'Tulang Rawan Rusuk (Kartilago)', sideLabel, englishName };
  }
  if (base.includes('rib')) {
    return { titleId: `Tulang Rusuk (${englishName})`, sideLabel, englishName };
  }
  if (base.includes('metacarpal')) {
    return { titleId: 'Tulang Telapak Tangan', sideLabel, englishName };
  }
  if (base.includes('metatarsal')) {
    return { titleId: 'Tulang Telapak Kaki', sideLabel, englishName };
  }
  if (base.includes('finger') || base.includes('thumb')) {
    return { titleId: 'Tulang Jari Tangan', sideLabel, englishName };
  }
  if (base.includes('toe')) {
    return { titleId: 'Tulang Jari Kaki', sideLabel, englishName };
  }
  if (
    ['scaphoid', 'lunate', 'triquetral', 'pisiform', 'trapezium', 'trapezoid', 'capitate', 'hamate'].includes(base)
  ) {
    return { titleId: `Tulang Pergelangan Tangan (${englishName})`, sideLabel, englishName };
  }
  return { titleId: englishName, sideLabel, englishName };
}
