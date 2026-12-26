import {
  EPITOME_CLAVICLE_15,
  EPITOME_HUMERUS_27,
  EPITOME_SCAPULA_27,
  EpitomeBone,
} from './epitomeCatalog';

export interface BonePartLandmark {
  id: string;
  ta?: string;
  name: string; // Latin TA2 name
  alias: string; // Indonesian name
  note: string; // Clear anatomical description
  groupName?: string;
  nodeName?: string; // optional specific GLB node (e.g. sternum manubrium vs xiphoid)
  normPos: [number, number, number]; // normalized [0..1] in bone's Box3 (Right-side / Midline orientation: +X medial/left, +Y up, +Z anterior)
  yaw: number; // camera yaw in degrees
  pitch: number; // camera pitch in degrees
}

type RawPart = Omit<BonePartLandmark, 'id'>;

const BONE_PARTS_BY_KEY: Record<string, RawPart[]> = {
  // ================= 1. KEPALA DAN LEHER =================
  frontal: [
    {
      ta: '549',
      name: 'Glabella',
      alias: 'Tonjolan antar-alis',
      note: 'Area halus di garis tengah tulang dahi tepat di antara kedua lengkung alis.',
      normPos: [0.5, 0.25, 0.96],
      yaw: 0,
      pitch: 4,
    },
    {
      ta: '548',
      name: 'Arcus superciliaris',
      alias: 'Lengkung alis',
      note: 'Tebing melengkung di atas rongga mata yang melindungi bola mata dari benturan atas.',
      normPos: [0.3, 0.28, 0.94],
      yaw: -18,
      pitch: 6,
    },
    {
      ta: '551',
      name: 'Margo supraorbitalis',
      alias: 'Tepi atas rongga mata',
      note: 'Batas atas orbita tempat lewatnya pembuluh dan saraf supraorbital.',
      normPos: [0.7, 0.16, 0.88],
      yaw: 20,
      pitch: -4,
    },
    {
      ta: '547',
      name: 'Tuber frontale (Eminentia frontalis)',
      alias: 'Tonjolan dahi',
      note: 'Bagian cembung kanan dan kiri pada sisi atas dahi tempat pusat penulangan awal.',
      normPos: [0.28, 0.62, 0.84],
      yaw: -24,
      pitch: 16,
    },
    {
      ta: '545',
      name: 'Squama frontalis',
      alias: 'Lempeng dahi atas',
      note: 'Bidang luas melengkung yang melindungi lobus frontalis otak dan bertemu tulang ubun-ubun di sutura koronalis.',
      normPos: [0.5, 0.86, 0.45],
      yaw: 0,
      pitch: 42,
    },
  ],

  parietal: [
    {
      ta: '532',
      name: 'Tuber parietale',
      alias: 'Tonjolan ubun-ubun',
      note: 'Titik paling menonjol di sisi lateral tulang ubun-ubun yang membentuk lebar maksimal tengkorak.',
      normPos: [0.18, 0.62, 0.48],
      yaw: -85,
      pitch: 14,
    },
    {
      ta: '528',
      name: 'Margo sagittalis',
      alias: 'Tepi atas tengah (Sutura sagitalis)',
      note: 'Tepi bergerigi di puncak kepala tempat bertemunya tulang ubun-ubun kanan dan kiri.',
      normPos: [0.92, 0.94, 0.52],
      yaw: -25,
      pitch: 65,
    },
    {
      ta: '529',
      name: 'Margo frontalis',
      alias: 'Tepi depan (Sutura koronalis)',
      note: 'Tepi anterior yang bersambung erat dengan tulang dahi (Os frontale).',
      normPos: [0.55, 0.68, 0.94],
      yaw: -38,
      pitch: 18,
    },
    {
      ta: '531',
      name: 'Margo occipitalis',
      alias: 'Tepi belakang (Sutura lambdoidea)',
      note: 'Tepi posterior yang bertemu dengan tulang belakang kepala (Os occipitale).',
      normPos: [0.55, 0.52, 0.08],
      yaw: -145,
      pitch: 12,
    },
    {
      ta: '533',
      name: 'Linea temporalis superior',
      alias: 'Garis pelipis atas',
      note: 'Lengkungan tipis tempat melekatnya fasia otot pengunyahan (m. temporalis).',
      normPos: [0.22, 0.32, 0.55],
      yaw: -90,
      pitch: -5,
    },
  ],

  temporal: [
    {
      ta: '619',
      name: 'Processus mastoideus',
      alias: 'Tonjolan belakang telinga',
      note: 'Tonjolan keras tepat di belakang daun telinga, tempat insersi m. sternocleidomastoideus.',
      normPos: [0.25, 0.18, 0.25],
      yaw: -115,
      pitch: -10,
    },
    {
      ta: '645',
      name: 'Meatus acusticus externus',
      alias: 'Liang telinga luar',
      note: 'Saluran tulang yang mengarah ke gendang telinga dan rongga telinga tengah.',
      normPos: [0.22, 0.35, 0.48],
      yaw: -90,
      pitch: 0,
    },
    {
      ta: '653',
      name: 'Processus zygomaticus',
      alias: 'Taju lengkung pipi',
      note: 'Jembatan tulang ke depan yang membentuk arkus zigomatikus bersama tulang pipi.',
      normPos: [0.25, 0.42, 0.9],
      yaw: -72,
      pitch: 4,
    },
    {
      ta: '650',
      name: 'Pars squamosa',
      alias: 'Lempeng pelipis tipis',
      note: 'Bagian pipih paling tipis di sisi kepala (area pterion); sangat rawan cedera benturan samping.',
      normPos: [0.28, 0.8, 0.56],
      yaw: -85,
      pitch: 12,
    },
  ],

  occipital: [
    {
      ta: '583',
      name: 'Protuberantia occipitalis externa (Inion)',
      alias: 'Benjolan belakang kepala',
      note: 'Tonjolan di garis tengah belakang kepala yang mudah diraba; tempat perlekatan ligamentum nuchae.',
      normPos: [0.5, 0.45, 0.06],
      yaw: 180,
      pitch: 0,
    },
    {
      ta: '586',
      name: 'Linea nuchalis superior',
      alias: 'Garis tengkuk atas',
      note: 'Lengkung horizontal di kanan-kiri inion tempat perlekatan otot trapezius dan otot leher.',
      normPos: [0.25, 0.42, 0.14],
      yaw: 155,
      pitch: -4,
    },
    {
      ta: '566',
      name: 'Foramen magnum',
      alias: 'Lubang besar dasar tengkorak',
      note: 'Lubang besar di dasar tengkorak tempat batang otak bersambung ke sumsum tulang belakang.',
      normPos: [0.5, 0.18, 0.58],
      yaw: 180,
      pitch: -68,
    },
    {
      ta: '574',
      name: 'Condylus occipitalis',
      alias: 'Sendi kepala–leher',
      note: 'Dua tonjolan sendi berbentuk oval di kanan-kiri foramen magnum yang bersendi dengan Atlas (C1) untuk gerakan mengangguk.',
      normPos: [0.35, 0.14, 0.68],
      yaw: 165,
      pitch: -55,
    },
  ],

  mandible: [
    {
      ta: '832',
      name: 'Protuberantia mentalis',
      alias: 'Tonjolan dagu',
      note: 'Bagian segitiga di depan garis tengah rahang bawah yang membentuk kontur dagu.',
      normPos: [0.5, 0.12, 0.96],
      yaw: 0,
      pitch: -6,
    },
    {
      ta: '830',
      name: 'Corpus mandibulae',
      alias: 'Badan rahang bawah',
      note: 'Lengkung horizontal penopang deretan gigi bawah.',
      normPos: [0.25, 0.28, 0.72],
      yaw: -40,
      pitch: -4,
    },
    {
      ta: '849',
      name: 'Angulus mandibulae',
      alias: 'Sudut rahang',
      note: 'Sudut belakang bawah rahang tempat perlekatan otot pengunyah m. masseter.',
      normPos: [0.1, 0.25, 0.28],
      yaw: -78,
      pitch: -6,
    },
    {
      ta: '848',
      name: 'Ramus mandibulae',
      alias: 'Cabang tegak rahang',
      note: 'Bagian vertikal rahang yang menghubungkan badan rahang ke sendi pelipis.',
      normPos: [0.1, 0.58, 0.24],
      yaw: -84,
      pitch: 4,
    },
    {
      ta: '860',
      name: 'Processus condylaris (Caput mandibulae)',
      alias: 'Kepala sendi rahang (TMJ)',
      note: 'Ujung belakang atas yang bersendi dengan tulang pelipis membentuk sendi temporomandibular (TMJ).',
      normPos: [0.12, 0.92, 0.14],
      yaw: -95,
      pitch: 12,
    },
    {
      ta: '858',
      name: 'Processus coronoideus',
      alias: 'Taju pengunyah depan',
      note: 'Tonjolan runcing di depan sendi rahang tempat insersi otot m. temporalis.',
      normPos: [0.14, 0.88, 0.42],
      yaw: -78,
      pitch: 12,
    },
  ],

  maxilla: [
    {
      ta: '749',
      name: 'Processus alveolaris',
      alias: 'Lengkung soket gigi atas',
      note: 'Tepi bawah rahang atas yang menampung akar gigi atas.',
      normPos: [0.5, 0.12, 0.82],
      yaw: -15,
      pitch: -8,
    },
    {
      ta: '726',
      name: 'Foramen infraorbitale',
      alias: 'Lubang saraf bawah mata',
      note: 'Lubang di bawah tepi orbita tempat keluarnya saraf dan pembuluh infraorbital untuk sensasi pipi.',
      normPos: [0.42, 0.55, 0.92],
      yaw: -18,
      pitch: 4,
    },
    {
      ta: '743',
      name: 'Processus frontalis',
      alias: 'Taju dahi rahang atas',
      note: 'Bagian tegak di sisi hidung yang naik bertemu tulang dahi.',
      normPos: [0.78, 0.88, 0.8],
      yaw: -25,
      pitch: 10,
    },
    {
      ta: '745',
      name: 'Processus zygomaticus',
      alias: 'Taju pipi rahang atas',
      note: 'Tonjolan ke lateral yang bersendi kuat dengan tulang pipi.',
      normPos: [0.14, 0.48, 0.65],
      yaw: -52,
      pitch: 0,
    },
  ],

  zygomatic: [
    {
      ta: '820',
      name: 'Facies lateralis',
      alias: 'Permukaan tonjolan pipi',
      note: 'Membentuk kontur tulang pipi yang menonjol di bawah sudut luar mata.',
      normPos: [0.25, 0.48, 0.82],
      yaw: -42,
      pitch: 4,
    },
    {
      ta: '825',
      name: 'Processus frontalis',
      alias: 'Taju tepi luar mata',
      note: 'Membentuk dinding samping rongga mata dan menyatu dengan tulang dahi.',
      normPos: [0.35, 0.9, 0.68],
      yaw: -38,
      pitch: 12,
    },
    {
      ta: '824',
      name: 'Processus temporalis',
      alias: 'Taju lengkung pelipis',
      note: 'Mengarah ke belakang membentuk lengkung zigomatikus bersama tulang pelipis.',
      normPos: [0.18, 0.32, 0.14],
      yaw: -85,
      pitch: 0,
    },
  ],

  // ================= 2. TORAKS =================
  sternum: [
    {
      ta: '1088',
      name: 'Incisura jugularis',
      alias: 'Takik pangkal leher',
      note: 'Cekungan di puncak tulang dada yang mudah diraba tepat di bawah pangkal leher.',
      nodeName: 'manubrium-of-sternum',
      normPos: [0.5, 0.94, 0.62],
      yaw: 0,
      pitch: 18,
    },
    {
      ta: '1086',
      name: 'Manubrium sterni',
      alias: 'Hulu tulang dada',
      note: 'Bagian teratas berbentuk perisai tempat bersendinya tulang selangka dan iga pertama.',
      nodeName: 'manubrium-of-sternum',
      normPos: [0.5, 0.52, 0.88],
      yaw: 0,
      pitch: 6,
    },
    {
      ta: '1090',
      name: 'Angulus sterni (Sudut Louis)',
      alias: 'Sudut dada (Patokan iga ke-2)',
      note: 'Pertemuan manubrium dan badan sternum; patokan klinis penting sejajar tulang rusuk ke-2.',
      nodeName: 'manubrium-of-sternum',
      normPos: [0.5, 0.08, 0.92],
      yaw: -24,
      pitch: 4,
    },
    {
      ta: '1091',
      name: 'Corpus sterni',
      alias: 'Badan tulang dada',
      note: 'Bagian panjang di tengah dada tempat melekatnya kartilago iga ke-2 sampai ke-7.',
      nodeName: 'body-of-sternum',
      normPos: [0.5, 0.52, 0.92],
      yaw: 0,
      pitch: 0,
    },
    {
      ta: '1092',
      name: 'Processus xiphoideus',
      alias: 'Taju pedang (Ulu hati)',
      note: 'Ujung paling bawah tulang dada di daerah ulu hati; hindari tekanan langsung saat kompresi dada.',
      nodeName: 'xiphoid-process',
      normPos: [0.5, 0.42, 0.88],
      yaw: 18,
      pitch: -8,
    },
  ],

  rib: [
    {
      ta: '1065',
      name: 'Caput costae',
      alias: 'Kepala rusuk (Sendi tulang belakang)',
      note: 'Ujung belakang rusuk yang bersendi langsung dengan badan vertebra torakalis.',
      normPos: [0.88, 0.86, 0.12],
      yaw: 165,
      pitch: 12,
    },
    {
      ta: '1069',
      name: 'Tuberculum costae',
      alias: 'Tonjolan sendi belakang rusuk',
      note: 'Bersendi dengan processus transversus vertebra torakalis.',
      normPos: [0.68, 0.82, 0.08],
      yaw: 155,
      pitch: 10,
    },
    {
      ta: '1073',
      name: 'Angulus costae',
      alias: 'Sudut lengkung rusuk',
      note: 'Titik belok paling tajam di sisi belakang-samping rusuk; lokasi tersering patah tulang rusuk.',
      normPos: [0.22, 0.65, 0.15],
      yaw: -135,
      pitch: 6,
    },
    {
      ta: '1072',
      name: 'Corpus costae',
      alias: 'Batang tulang rusuk',
      note: 'Lengkungan utama pelindung paru-paru dan jantung di dinding samping dada.',
      normPos: [0.1, 0.42, 0.55],
      yaw: -72,
      pitch: 4,
    },
    {
      ta: '1074',
      name: 'Ujung anterior (Sambungan kartilago)',
      alias: 'Ujung depan rusuk',
      note: 'Menyambung dengan tulang rawan iga menuju tulang dada agar dada elastis saat bernapas.',
      normPos: [0.42, 0.14, 0.94],
      yaw: -15,
      pitch: 0,
    },
  ],

  // ================= 3. TULANG BELAKANG =================
  atlas: [
    {
      ta: '1008',
      name: 'Arcus anterior atlantis',
      alias: 'Lengkung depan Atlas (C1)',
      note: 'Bagian depan cincin C1 yang bersendi dengan gigi Axis (C2) untuk gerakan menoleh.',
      normPos: [0.5, 0.5, 0.95],
      yaw: 0,
      pitch: 12,
    },
    {
      ta: '1003',
      name: 'Massa lateralis & Facies articularis superior',
      alias: 'Penopang dasar tengkorak',
      note: 'Menerima berat langsung dari condylus occipitalis tengkorak.',
      normPos: [0.22, 0.78, 0.55],
      yaw: -35,
      pitch: 45,
    },
    {
      ta: '1012',
      name: 'Arcus posterior atlantis',
      alias: 'Lengkung belakang Atlas',
      note: 'Melindungi sumsum tulang belakang leher atas; tidak memiliki processus spinosus panjang.',
      normPos: [0.5, 0.5, 0.08],
      yaw: 180,
      pitch: 18,
    },
  ],

  axis: [
    {
      ta: '1016',
      name: 'Dens axis (Processus odontoideus)',
      alias: 'Poros putar leher',
      note: 'Tonjolan tegak seperti pasak tempat Atlas (C1) dan kepala berputar saat menggeleng/menoleh.',
      normPos: [0.5, 0.92, 0.72],
      yaw: 15,
      pitch: 22,
    },
    {
      ta: '1015',
      name: 'Corpus axis',
      alias: 'Badan ruas C2',
      note: 'Menyalurkan beban dari kepala ke ruas leher di bawahnya.',
      normPos: [0.5, 0.3, 0.85],
      yaw: 0,
      pitch: 0,
    },
    {
      ta: '1019',
      name: 'Processus spinosus bifidus',
      alias: 'Taju duri bercabang',
      note: 'Taju belakang bercabang dua yang kuat tempat perlekatan otot penyangga kepala.',
      normPos: [0.5, 0.38, 0.08],
      yaw: 180,
      pitch: 8,
    },
  ],

  vertebra: [
    {
      ta: '962',
      name: 'Corpus vertebrae',
      alias: 'Badan ruas tulang belakang',
      note: 'Bagian silinder padat di depan yang menopang beban tubuh dan dipisahkan oleh diskus intervertebralis.',
      normPos: [0.5, 0.5, 0.86],
      yaw: -25,
      pitch: 8,
    },
    {
      ta: '982',
      name: 'Processus transversus',
      alias: 'Taju sayap samping',
      note: 'Menonjol ke kanan dan kiri sebagai tuas perlekatan otot punggung (dan sendi rusuk pada torakal).',
      normPos: [0.1, 0.55, 0.36],
      yaw: -110,
      pitch: 12,
    },
    {
      ta: '981',
      name: 'Processus spinosus',
      alias: 'Taju duri belakang',
      note: 'Tonjolan ke belakang yang dapat diraba di sepanjang garis tengah punggung.',
      normPos: [0.5, 0.35, 0.06],
      yaw: 180,
      pitch: 6,
    },
    {
      ta: '972',
      name: 'Foramen vertebrale',
      alias: 'Lubang saluran saraf',
      note: 'Saluran pelindung sumsum tulang belakang di antara badan dan lengkung vertebra.',
      normPos: [0.5, 0.68, 0.45],
      yaw: 0,
      pitch: 68,
    },
  ],

  sacrum: [
    {
      ta: '1031',
      name: 'Promontorium',
      alias: 'Tepi depan atas sakrum',
      note: 'Tepi menonjol di puncak sakrum yang bersambung dengan L5 dan membatasi pintu atas panggul.',
      normPos: [0.5, 0.92, 0.82],
      yaw: 0,
      pitch: 18,
    },
    {
      ta: '1035',
      name: 'Facies auricularis',
      alias: 'Sendi sakroiliaka (SI Joint)',
      note: 'Bidang sendi berbentuk daun telinga di sisi samping tempat sakrum bersendi kuat dengan tulang panggul.',
      normPos: [0.1, 0.72, 0.55],
      yaw: -85,
      pitch: 8,
    },
    {
      ta: '1044',
      name: 'Foramina sacralia anteriora',
      alias: 'Lubang saraf panggul depan',
      note: 'Empat pasang lubang tempat keluarnya saraf-saraf pleksus sakralis menuju tungkai.',
      normPos: [0.35, 0.52, 0.78],
      yaw: 0,
      pitch: 0,
    },
    {
      ta: '1046',
      name: 'Crista sacralis mediana',
      alias: 'Punggung tengah sakrum',
      note: 'Deretan tonjolan belakang hasil penyatuan processus spinosus 5 ruas sakrum.',
      normPos: [0.5, 0.56, 0.14],
      yaw: 180,
      pitch: 6,
    },
    {
      ta: '1053',
      name: 'Apex ossis sacri & Os coccygis',
      alias: 'Tulang ekor',
      note: 'Ujung paling bawah tulang belakang tempat perlekatan otot dan ligamen dasar panggul.',
      normPos: [0.5, 0.08, 0.45],
      yaw: 180,
      pitch: -12,
    },
  ],

  // ================= 4. EKSTREMITAS ATAS (NON-BAHU) =================
  radius: [
    {
      ta: '1211',
      name: 'Caput radii',
      alias: 'Kepala tulang pengumpil',
      note: 'Berbentuk cakram di siku yang berputar saat telapak tangan menengadah (supinasi) dan menelungkup (pronasi).',
      normPos: [0.52, 0.96, 0.52],
      yaw: 15,
      pitch: 16,
    },
    {
      ta: '1215',
      name: 'Tuberositas radii',
      alias: 'Tonjolan perlekatan otot biseps',
      note: 'Tonjolan kasar di bawah leher radius tempat insersi tendon m. biceps brachii.',
      normPos: [0.75, 0.84, 0.68],
      yaw: 35,
      pitch: 4,
    },
    {
      ta: '1216',
      name: 'Corpus radii',
      alias: 'Batang tulang pengumpil',
      note: 'Melengkung ringan di sisi ibu jari lengan bawah, tempat membran interosea.',
      normPos: [0.45, 0.5, 0.65],
      yaw: -25,
      pitch: 0,
    },
    {
      ta: '1225',
      name: 'Processus styloideus radii',
      alias: 'Tonjolan pergelangan sisi ibu jari',
      note: 'Ujung runcing di pergelangan sisi lateral; area patah Colles saat jatuh menumpu telapak tangan.',
      normPos: [0.18, 0.06, 0.55],
      yaw: -45,
      pitch: -8,
    },
    {
      ta: '1227',
      name: 'Facies articularis carpalis',
      alias: 'Bidang sendi pergelangan tangan',
      note: 'Bersendi langsung dengan tulang skafoid dan lunatum pergelangan tangan.',
      normPos: [0.52, 0.04, 0.55],
      yaw: 0,
      pitch: -55,
    },
  ],

  ulna: [
    {
      ta: '1230',
      name: 'Olecranon',
      alias: 'Tonjolan ujung siku',
      note: 'Ujung keras di belakang siku tempat insersi otot m. triceps brachii.',
      normPos: [0.5, 0.96, 0.2],
      yaw: 165,
      pitch: 15,
    },
    {
      ta: '1234',
      name: 'Incisura trochlearis',
      alias: 'Cekungan engsel siku',
      note: 'Takik berbentuk huruf C yang mencengkeram trochlea humeri untuk tekuk-lurus siku.',
      normPos: [0.5, 0.9, 0.85],
      yaw: -55,
      pitch: 10,
    },
    {
      ta: '1231',
      name: 'Processus coronoideus',
      alias: 'Taju depan engsel siku',
      note: 'Bibir depan takik siku tempat insersi m. brachialis.',
      normPos: [0.5, 0.84, 0.92],
      yaw: -25,
      pitch: 4,
    },
    {
      ta: '1236',
      name: 'Corpus ulnae',
      alias: 'Batang tulang hasta',
      note: 'Tepi belakangnya lurus dan dapat diraba langsung di bawah kulit sepanjang lengan bawah sisi kelingking.',
      normPos: [0.5, 0.48, 0.42],
      yaw: 155,
      pitch: 0,
    },
    {
      ta: '1245',
      name: 'Caput ulnae & Processus styloideus',
      alias: 'Benjolan pergelangan sisi kelingking',
      note: 'Tonjolan bulat kecil yang mudah terlihat di punggung pergelangan tangan sisi kelingking.',
      normPos: [0.55, 0.05, 0.35],
      yaw: 145,
      pitch: -10,
    },
  ],

  // ================= 5. PANGGUL =================
  hip: [
    {
      ta: '1316',
      name: 'Crista iliaca',
      alias: 'Puncak tulang pinggul',
      note: 'Lengkungan atas tulang panggul tempat bertolak pinggang; patokan sejajar vertebra L4.',
      normPos: [0.35, 0.95, 0.55],
      yaw: -45,
      pitch: 24,
    },
    {
      ta: '1320',
      name: 'Spina iliaca anterior superior (SIAS)',
      alias: 'Tonjolan pinggul depan atas',
      note: 'Tonjolan depan paling mudah diraba di pinggul; tempat perlekatan ligamentum inguinale dan m. sartorius.',
      normPos: [0.12, 0.76, 0.92],
      yaw: -25,
      pitch: 6,
    },
    {
      ta: '1322',
      name: 'Spina iliaca posterior superior (SIPS)',
      alias: 'Tonjolan pinggul belakang (Lesung punggung)',
      note: 'Terletak tepat di bawah lesung kulit punggung bawah; patokan sendi sakroiliaka.',
      normPos: [0.68, 0.78, 0.1],
      yaw: 155,
      pitch: 10,
    },
    {
      ta: '1326',
      name: 'Fossa iliaca',
      alias: 'Cekungan dalam panggul',
      note: 'Permukaan dalam yang halus dan lebar tempat origo m. iliacus.',
      normPos: [0.48, 0.74, 0.65],
      yaw: 22,
      pitch: 14,
    },
    {
      ta: '1299',
      name: 'Acetabulum',
      alias: 'Mangkuk sendi panggul',
      note: 'Rongga dalam berbentuk mangkuk tempat kepala tulang paha (caput femoris) bersendi.',
      normPos: [0.22, 0.42, 0.62],
      yaw: -68,
      pitch: -4,
    },
    {
      ta: '1339',
      name: 'Spina ischiadica',
      alias: 'Taju belakang duduk',
      note: 'Tonjolan tajam di tepi belakang yang memisahkan foramen ischiadicum majus dan minus.',
      normPos: [0.52, 0.34, 0.2],
      yaw: 155,
      pitch: -6,
    },
    {
      ta: '1340',
      name: 'Tuber ischiadicum',
      alias: 'Tulang duduk',
      note: 'Tonjolan tebal paling bawah yang menopang berat tubuh saat kita duduk dan menjadi origo otot hamstring.',
      normPos: [0.42, 0.08, 0.32],
      yaw: 145,
      pitch: -22,
    },
    {
      ta: '1304',
      name: 'Foramen obturatum',
      alias: 'Lubang besar panggul bawah',
      note: 'Lubang besar yang ditutup membran obturatoria untuk meringankan tulang panggul sekaligus tempat otot.',
      normPos: [0.58, 0.22, 0.68],
      yaw: -15,
      pitch: -10,
    },
    {
      ta: '1349',
      name: 'Facies symphysialis (Os pubis)',
      alias: 'Tulang kemaluan depan',
      note: 'Bidang pertemuan tulang panggul kanan dan kiri di garis tengah depan (simfisis pubis).',
      normPos: [0.95, 0.22, 0.88],
      yaw: 15,
      pitch: -6,
    },
  ],

  // ================= 6. EKSTREMITAS BAWAH =================
  femur: [
    {
      ta: '1358',
      name: 'Caput femoris',
      alias: 'Kepala tulang paha',
      note: 'Bola sendi licin yang masuk ke dalam mangkuk acetabulum panggul.',
      normPos: [0.88, 0.96, 0.62],
      yaw: 35,
      pitch: 12,
    },
    {
      ta: '1360',
      name: 'Collum femoris',
      alias: 'Leher tulang paha',
      note: 'Penghubung miring antara kepala dan batang paha; area paling rentan patah pada osteoporosis lansia.',
      normPos: [0.62, 0.91, 0.58],
      yaw: 12,
      pitch: 6,
    },
    {
      ta: '1361',
      name: 'Trochanter major',
      alias: 'Tonjolan luar pangkal paha',
      note: 'Tonjolan besar yang dapat diraba di sisi luar pinggul; tempat insersi otot bokong (gluteus medius & minimus).',
      normPos: [0.16, 0.92, 0.45],
      yaw: -78,
      pitch: 10,
    },
    {
      ta: '1363',
      name: 'Trochanter minor',
      alias: 'Tonjolan dalam pangkal paha',
      note: 'Tonjolan kerucut di sisi dalam belakang tempat insersi otot fleksor panggul utama (m. iliopsoas).',
      normPos: [0.65, 0.83, 0.25],
      yaw: 145,
      pitch: 4,
    },
    {
      ta: '1368',
      name: 'Corpus femoris & Linea aspera',
      alias: 'Batang paha & Riginya di belakang',
      note: 'Batang kokoh tempat melekatnya otot paha depan (quadriceps) dan rigi belakang (linea aspera) untuk otot adduktor.',
      normPos: [0.48, 0.5, 0.22],
      yaw: 170,
      pitch: 0,
    },
    {
      ta: '1374',
      name: 'Condylus medialis femoris',
      alias: 'Bonggol sendi lutut sisi dalam',
      note: 'Permukaan sendi bawah sisi dalam yang bersendi dengan tulang kering di sendi lutut.',
      normPos: [0.76, 0.05, 0.42],
      yaw: 145,
      pitch: -12,
    },
    {
      ta: '1377',
      name: 'Condylus lateralis femoris',
      alias: 'Bonggol sendi lutut sisi luar',
      note: 'Permukaan sendi bawah sisi luar pada sendi lutut.',
      normPos: [0.22, 0.05, 0.42],
      yaw: -145,
      pitch: -12,
    },
    {
      ta: '1381',
      name: 'Facies patellaris',
      alias: 'Alur tempurung lutut',
      note: 'Alur halus di sisi depan bawah paha tempat tempurung lutut (patela) meluncur saat lutut ditekuk.',
      normPos: [0.48, 0.07, 0.92],
      yaw: 0,
      pitch: -8,
    },
  ],

  patella: [
    {
      ta: '1384',
      name: 'Basis patellae',
      alias: 'Tepi atas tempurung lutut',
      note: 'Tepi lebar di bagian atas tempat melekatnya tendon kuat otot paha depan (quadriceps femoris).',
      normPos: [0.5, 0.92, 0.65],
      yaw: 0,
      pitch: 20,
    },
    {
      ta: '1385',
      name: 'Apex patellae',
      alias: 'Ujung bawah tempurung lutut',
      note: 'Ujung meruncing ke bawah tempat melekatnya ligamentum patellae menuju tulang kering.',
      normPos: [0.5, 0.08, 0.65],
      yaw: 0,
      pitch: -16,
    },
    {
      ta: '1386',
      name: 'Facies anterior',
      alias: 'Permukaan depan lutut',
      note: 'Permukaan cembung pelindung depan sendi lutut.',
      normPos: [0.5, 0.52, 0.96],
      yaw: -18,
      pitch: 0,
    },
    {
      ta: '1387',
      name: 'Facies articularis',
      alias: 'Bidang sendi belakang patela',
      note: 'Dilapisi kartilago paling tebal di tubuh untuk meluncur mulus di atas tulang paha.',
      normPos: [0.5, 0.52, 0.1],
      yaw: 175,
      pitch: 0,
    },
  ],

  tibia: [
    {
      ta: '1390',
      name: 'Condylus medialis & lateralis tibiae',
      alias: 'Dataran sendi lutut (Tibial plateau)',
      note: 'Dua bidang sendi lebar di puncak tulang kering tempat meniskus lutut berada.',
      normPos: [0.5, 0.96, 0.52],
      yaw: 0,
      pitch: 32,
    },
    {
      ta: '1397',
      name: 'Tuberositas tibiae',
      alias: 'Benjolan di bawah lutut',
      note: 'Tonjolan depan tepat di bawah lutut tempat insersi ligamentum patellae.',
      normPos: [0.48, 0.86, 0.94],
      yaw: -22,
      pitch: 4,
    },
    {
      ta: '1404',
      name: 'Margo anterior (Tulang kering depan)',
      alias: 'Tepi tajam tulang kering',
      note: 'Tepi keras memanjang di depan betis yang langsung berada di bawah kulit (sering terbentur).',
      normPos: [0.48, 0.5, 0.88],
      yaw: -28,
      pitch: 0,
    },
    {
      ta: '1411',
      name: 'Malleolus medialis',
      alias: 'Mata kaki bagian dalam',
      note: 'Tonjolan kokoh di sisi dalam pergelangan kaki yang menjaga kestabilan sendi engkel.',
      normPos: [0.88, 0.05, 0.55],
      yaw: 48,
      pitch: -10,
    },
  ],

  fibula: [
    {
      ta: '1416',
      name: 'Caput fibulae',
      alias: 'Kepala tulang betis',
      note: 'Teraba di sisi luar bawah lutut; saraf peroneus komunis melintas tepat di bawah lehernya.',
      normPos: [0.5, 0.95, 0.48],
      yaw: -75,
      pitch: 12,
    },
    {
      ta: '1420',
      name: 'Corpus fibulae',
      alias: 'Batang tulang betis',
      note: 'Tulang ramping di sisi luar betis yang berfungsi utama sebagai tempat perlekatan otot tungkai bawah.',
      normPos: [0.5, 0.5, 0.5],
      yaw: -80,
      pitch: 0,
    },
    {
      ta: '1427',
      name: 'Malleolus lateralis',
      alias: 'Mata kaki bagian luar',
      note: 'Tonjolan lebih rendah dan belakang di sisi luar pergelangan kaki; sering cedera saat kaki terkilir.',
      normPos: [0.45, 0.05, 0.45],
      yaw: -85,
      pitch: -10,
    },
  ],

  calcaneus: [
    {
      ta: '1450',
      name: 'Tuber calcanei',
      alias: 'Tonjolan belakang tumit',
      note: 'Bagian besar di belakang tumit tempat melekatnya tendon Achilles yang sangat kuat.',
      normPos: [0.5, 0.52, 0.08],
      yaw: 165,
      pitch: 8,
    },
    {
      ta: '1456',
      name: 'Sustentaculum tali',
      alias: 'Penyangga sisi dalam tumit',
      note: 'Tonjolan seperti rak di sisi dalam tumit yang menyangga tulang talus dan lengkung kaki.',
      normPos: [0.9, 0.65, 0.55],
      yaw: 82,
      pitch: 10,
    },
    {
      ta: '1462',
      name: 'Facies articularis cuboidea',
      alias: 'Bidang sendi depan tumit',
      note: 'Menghubungkan tulang tumit ke tulang kuboid di bagian tengah kaki.',
      normPos: [0.42, 0.45, 0.95],
      yaw: -25,
      pitch: 0,
    },
  ],

  talus: [
    {
      ta: '1439',
      name: 'Trochlea tali',
      alias: 'Katrol sendi pergelangan kaki',
      note: 'Permukaan atas berbentuk kubah yang dijepit tulang kering & betis untuk gerakan jinjit dan angkat kaki.',
      normPos: [0.5, 0.9, 0.45],
      yaw: 0,
      pitch: 42,
    },
    {
      ta: '1434',
      name: 'Caput tali',
      alias: 'Kepala tulang loncat',
      note: 'Menghadap ke depan-dalam untuk bersendi dengan tulang navikular.',
      normPos: [0.65, 0.48, 0.94],
      yaw: 25,
      pitch: 6,
    },
    {
      ta: '1446',
      name: 'Processus posterior tali',
      alias: 'Taju belakang talus',
      note: 'Memiliki alur yang dilewati tendon fleksor ibu jari kaki.',
      normPos: [0.5, 0.42, 0.08],
      yaw: 175,
      pitch: 0,
    },
  ],
};

function mirrorForLeftSide(parts: BonePartLandmark[], isLeft: boolean): BonePartLandmark[] {
  if (!isLeft) return parts;
  return parts.map((p) => ({
    ...p,
    normPos: [Number((1 - p.normPos[0]).toFixed(3)), p.normPos[1], p.normPos[2]],
    yaw: -p.yaw,
  }));
}

export function getLandmarksForBone(bone: EpitomeBone): BonePartLandmark[] {
  const en = bone.en.toLowerCase();
  const isLeft = bone.side === 'Kiri';

  // Full Epitome 69-landmark banks for Scapula, Clavicula, and Humerus (Right & Left!)
  if (en.includes('scapula')) {
    const list: BonePartLandmark[] = EPITOME_SCAPULA_27.map((s) => ({
      id: `${bone.id}-${s.uid}`,
      ta: s.ta,
      name: s.name,
      alias: s.alias,
      note: s.note,
      groupName: s.groupName,
      normPos: s.normPos,
      yaw: s.yaw,
      pitch: s.pitch,
    }));
    return mirrorForLeftSide(list, isLeft);
  }
  if (en.includes('clavicle')) {
    const list: BonePartLandmark[] = EPITOME_CLAVICLE_15.map((s) => ({
      id: `${bone.id}-${s.uid}`,
      ta: s.ta,
      name: s.name,
      alias: s.alias,
      note: s.note,
      groupName: s.groupName,
      normPos: s.normPos,
      yaw: s.yaw,
      pitch: s.pitch,
    }));
    return mirrorForLeftSide(list, isLeft);
  }
  if (en.includes('humerus')) {
    const list: BonePartLandmark[] = EPITOME_HUMERUS_27.map((s) => ({
      id: `${bone.id}-${s.uid}`,
      ta: s.ta,
      name: s.name,
      alias: s.alias,
      note: s.note,
      groupName: s.groupName,
      normPos: s.normPos,
      yaw: s.yaw,
      pitch: s.pitch,
    }));
    return mirrorForLeftSide(list, isLeft);
  }

  let rawKey: string | null = null;
  if (en.includes('frontal')) rawKey = 'frontal';
  else if (en.includes('parietal')) rawKey = 'parietal';
  else if (en.includes('temporal')) rawKey = 'temporal';
  else if (en.includes('occipital')) rawKey = 'occipital';
  else if (en.includes('mandible')) rawKey = 'mandible';
  else if (en.includes('maxilla')) rawKey = 'maxilla';
  else if (en.includes('zygomatic')) rawKey = 'zygomatic';
  else if (en.includes('sternum')) rawKey = 'sternum';
  else if (en.includes('rib')) rawKey = 'rib';
  else if (en === 'atlas') rawKey = 'atlas';
  else if (en === 'axis') rawKey = 'axis';
  else if (en.includes('vertebra')) rawKey = 'vertebra';
  else if (en.includes('sacrum')) rawKey = 'sacrum';
  else if (en.includes('radius')) rawKey = 'radius';
  else if (en.includes('ulna')) rawKey = 'ulna';
  else if (en.includes('hip bone') || en.includes('coxal')) rawKey = 'hip';
  else if (en.includes('femur')) rawKey = 'femur';
  else if (en.includes('patella')) rawKey = 'patella';
  else if (en.includes('tibia')) rawKey = 'tibia';
  else if (en.includes('fibula')) rawKey = 'fibula';
  else if (en.includes('calcaneus')) rawKey = 'calcaneus';
  else if (en.includes('talus')) rawKey = 'talus';

  if (rawKey && BONE_PARTS_BY_KEY[rawKey]) {
    const list: BonePartLandmark[] = BONE_PARTS_BY_KEY[rawKey].map((p, idx) => ({
      ...p,
      id: `${bone.id}-p${idx}`,
    }));
    return mirrorForLeftSide(list, isLeft);
  }

  // Smart anatomical parts fallback for every remaining bone (carpal, tarsal, metacarpal, metatarsal, phalanx, small facial bones)
  if (en.includes('metacarpal') || en.includes('metatarsal') || en.includes('phalanx')) {
    return mirrorForLeftSide(
      [
        {
          id: `${bone.id}-base`,
          name: 'Basis (Pangkal)',
          alias: 'Ujung pangkal sendi',
          note: `Bagian pangkal ${bone.label} yang bersendi dengan tulang di sisi proksimalnya.`,
          normPos: [0.5, 0.85, 0.65],
          yaw: 0,
          pitch: 15,
        },
        {
          id: `${bone.id}-corpus`,
          name: 'Corpus (Batang)',
          alias: 'Bagian tengah tulang',
          note: `Batang utama ${bone.label} yang menyalurkan tenaga genggaman atau tumpuan.`,
          normPos: [0.5, 0.5, 0.72],
          yaw: -25,
          pitch: 0,
        },
        {
          id: `${bone.id}-caput`,
          name: 'Caput (Ujung distal)',
          alias: 'Kepala ujung tulang',
          note: `Ujung distal ${bone.label} yang membentuk sendi ruas jari.`,
          normPos: [0.5, 0.14, 0.65],
          yaw: 15,
          pitch: -12,
        },
      ],
      isLeft
    );
  }

  return mirrorForLeftSide(
    [
      {
        id: `${bone.id}-ant`,
        name: 'Facies anterior / superior',
        alias: 'Sisi depan / atas',
        note: `Permukaan depan atau atas dari ${bone.name} (${bone.label}) pada kelompok ${bone.g}.`,
        normPos: [0.5, 0.65, 0.86],
        yaw: 0,
        pitch: 12,
      },
      {
        id: `${bone.id}-lat`,
        name: 'Facies lateralis / sendi',
        alias: 'Sisi samping & persendian',
        note: `Bidang samping ${bone.name} yang berhubungan dengan tulang tetangga di regio ${bone.g}.`,
        normPos: [0.22, 0.5, 0.52],
        yaw: -65,
        pitch: 6,
      },
      {
        id: `${bone.id}-post`,
        name: 'Facies posterior / inferior',
        alias: 'Sisi belakang / bawah',
        note: `Permukaan belakang atau bawah dari ${bone.name} (${bone.label}).`,
        normPos: [0.5, 0.35, 0.16],
        yaw: 165,
        pitch: -8,
      },
    ],
    isLeft
  );
}
