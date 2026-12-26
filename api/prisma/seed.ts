import { PrismaClient, QuestionType, StudyStatus, UserRole } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding Anatomica 3D (General Public Learning Edition)...');

  const lecturerPassword = await bcrypt.hash('dosen123', 10);
  const studentPassword = await bcrypt.hash('mahasiswa123', 10);
  const adminPassword = await bcrypt.hash('admin123', 10);

  await prisma.user.upsert({
    where: { email: 'admin@anatomica.ac.id' },
    update: {
      fullName: 'Administrator Anatomica',
      role: UserRole.ADMIN,
      institution: 'Admin Sistem',
      cohort: 'Administrator',
      isActive: true,
    },
    create: {
      email: 'admin@anatomica.ac.id',
      passwordHash: adminPassword,
      fullName: 'Administrator Anatomica',
      role: UserRole.ADMIN,
      isActive: true,
      identifierNumber: 'ADM-001',
      institution: 'Admin Sistem',
      cohort: 'Administrator',
    },
  });

  const lecturer = await prisma.user.upsert({
    where: { email: 'dosen@anatomica.ac.id' },
    update: {
      fullName: 'dr. Hendra Wijaya',
      institution: 'Dokter / Dosen Anatomi',
      cohort: 'Pengajar',
      isActive: true,
    },
    create: {
      email: 'dosen@anatomica.ac.id',
      passwordHash: lecturerPassword,
      fullName: 'dr. Hendra Wijaya',
      role: UserRole.LECTURER,
      isActive: true,
      identifierNumber: 'DSN-001',
      institution: 'Dokter / Dosen Anatomi',
      cohort: 'Pengajar',
    },
  });

  // Seed default Classrooms (2 active, 1 inactive archive)
  const classA = await prisma.classroom.upsert({
    where: { code: 'ANAT-A' },
    update: {},
    create: {
      name: 'Anatomi Dasar — Kelas A',
      code: 'ANAT-A',
      description: 'Kelas pengenalan rangka tubuh manusia dan kuis identifikasi 3D dasar.',
      isActive: true,
      createdById: lecturer.id,
    },
  });

  await prisma.classroom.upsert({
    where: { code: 'ANAT-B' },
    update: {},
    create: {
      name: 'Anatomi Terapan — Kelas B',
      code: 'ANAT-B',
      description: 'Kelas lanjutan sendi, postur tubuh, dan kesehatan tulang sehari-hari.',
      isActive: true,
      createdById: lecturer.id,
    },
  });

  await prisma.classroom.upsert({
    where: { code: 'ANAT-2025' },
    update: {},
    create: {
      name: 'Arsip Semester Lalu',
      code: 'ANAT-2025',
      description: 'Kelas arsip nonaktif (tidak muncul untuk pendaftaran baru).',
      isActive: false,
      createdById: lecturer.id,
    },
  });

  const student1 = await prisma.user.upsert({
    where: { email: 'mahasiswa@anatomica.ac.id' },
    update: {
      fullName: 'Alya Rahmawati',
      institution: 'Kelas Anatomi',
      cohort: 'Mahasiswa',
      classroomId: classA.id,
      isActive: true,
    },
    create: {
      email: 'mahasiswa@anatomica.ac.id',
      passwordHash: studentPassword,
      fullName: 'Alya Rahmawati',
      role: UserRole.STUDENT,
      isActive: true,
      identifierNumber: '2210211045',
      institution: 'Kelas Anatomi',
      cohort: 'Mahasiswa',
      classroomId: classA.id,
    },
  });

  const student2 = await prisma.user.upsert({
    where: { email: 'budi.santoso@anatomica.ac.id' },
    update: { institution: 'Kelas Anatomi', cohort: 'Mahasiswa', classroomId: classA.id },
    create: {
      email: 'budi.santoso@anatomica.ac.id',
      passwordHash: studentPassword,
      fullName: 'Budi Santoso',
      role: UserRole.STUDENT,
      isActive: true,
      identifierNumber: '2210211088',
      institution: 'Kelas Anatomi',
      cohort: 'Mahasiswa',
      classroomId: classA.id,
    },
  });

  const student3 = await prisma.user.upsert({
    where: { email: 'nadia.putri@anatomica.ac.id' },
    update: { institution: 'Kelas Anatomi', cohort: 'Mahasiswa', classroomId: classA.id },
    create: {
      email: 'nadia.putri@anatomica.ac.id',
      passwordHash: studentPassword,
      fullName: 'Nadia Putri Lestari',
      role: UserRole.STUDENT,
      isActive: true,
      identifierNumber: '2210211102',
      institution: 'Kelas Anatomi',
      cohort: 'Mahasiswa',
      classroomId: classA.id,
    },
  });

  // Legacy GENERAL role removed; Guest mode runs locally/offline without server accounts.

  const regionSeeds = [
    {
      slug: 'kepala-dan-leher',
      nameId: 'Kepala dan leher',
      nameLatin: 'Caput et collum',
      category: 'RANGKA TUBUH',
      description:
        'Pelindung alami otak, mata, dan telinga, sekaligus penopang kepala agar bisa menoleh, mengangguk, dan berbicara.',
      totalEntriesDisplay: 23,
      sortOrder: 1,
      meshGroupKey: 'region_head_neck',
      cameraPosition: [0, 2.35, 1.85],
      cameraTarget: [0, 2.25, 0],
      calloutPosition: [0, 2.35, 0.14],
      calloutSide: 'left',
    },
    {
      slug: 'toraks',
      nameId: 'Dada (Toraks)',
      nameLatin: 'Thorax',
      category: 'RANGKA TUBUH',
      description:
        'Sangkar tulang dada dan 12 pasang rusuk yang bekerja seperti perisai lentur untuk melindungi jantung dan paru-paru saat kita bernapas.',
      totalEntriesDisplay: 25,
      sortOrder: 2,
      meshGroupKey: 'region_thorax',
      cameraPosition: [0, 1.45, 2.4],
      cameraTarget: [0, 1.4, 0],
      calloutPosition: [0.16, 1.55, 0.2],
      calloutSide: 'right',
    },
    {
      slug: 'tulang-belakang',
      nameId: 'Tulang belakang',
      nameLatin: 'Columna vertebralis',
      category: 'RANGKA TUBUH',
      description:
        'Tiang penyangga utama tubuh yang tersusun dari ruas-ruas tulang fleksibel. Melindungi jalur saraf pusat sekaligus membantu tubuh berdiri tegak dan membungkuk.',
      totalEntriesDisplay: 25,
      sortOrder: 3,
      meshGroupKey: 'region_spine',
      cameraPosition: [1.8, 1.15, 1.9],
      cameraTarget: [0, 1.1, -0.05],
      calloutPosition: [0, 0.95, 0.06],
      calloutSide: 'right',
    },
    {
      slug: 'ekstremitas-atas',
      nameId: 'Bahu & Lengan',
      nameLatin: 'Membrum superius',
      category: 'RANGKA TUBUH',
      description:
        'Rangkaian tulang dari bahu, lengan atas, lengan bawah, hingga jari tangan yang dirancang sangat lentur untuk meraih, mengangkat, dan menulis.',
      totalEntriesDisplay: 64,
      sortOrder: 4,
      meshGroupKey: 'region_upper_limb',
      cameraPosition: [-1.4, 1.25, 2.5],
      cameraTarget: [-0.45, 1.15, 0],
      calloutPosition: [-0.47, 1.28, 0.08],
      calloutSide: 'left',
    },
    {
      slug: 'panggul',
      nameId: 'Panggul',
      nameLatin: 'Pelvis',
      category: 'RANGKA TUBUH',
      description:
        'Cincin tulang kokoh berbentuk mangkuk yang menghubungkan tubuh bagian atas dengan kedua kaki serta menopang organ di perut bagian bawah.',
      totalEntriesDisplay: 2,
      sortOrder: 5,
      meshGroupKey: 'region_pelvis',
      cameraPosition: [0, 0.55, 2.2],
      cameraTarget: [0, 0.45, 0],
      calloutPosition: [-0.24, 0.48, 0.14],
      calloutSide: 'left',
    },
    {
      slug: 'ekstremitas-bawah',
      nameId: 'Tungkai & Kaki',
      nameLatin: 'Membrum inferius',
      category: 'RANGKA TUBUH',
      description:
        'Tulang-tulang paling kuat di tubuh manusia (paha, lutut, tulang kering, dan telapak kaki) yang menopang berat badan saat berdiri, berjalan, dan berlari.',
      totalEntriesDisplay: 60,
      sortOrder: 6,
      meshGroupKey: 'region_lower_limb',
      cameraPosition: [0, -0.55, 3.2],
      cameraTarget: [0, -0.6, 0],
      calloutPosition: [0.22, -0.25, 0.14],
      calloutSide: 'right',
    },
  ];

  const regionsMap: Record<string, string> = {};
  for (const r of regionSeeds) {
    const record = await prisma.region.upsert({
      where: { slug: r.slug },
      update: r,
      create: r,
    });
    regionsMap[r.slug] = record.id;
  }

  const structureSeeds = [
    // 1. Kepala dan leher
    {
      regionSlug: 'kepala-dan-leher',
      slug: 'cranium',
      nameId: 'Tulang Tengkorak',
      nameLatin: 'Cranium',
      boneType: 'Tulang pipih pelindung',
      side: 'Tengah kepala',
      description:
        'Tengkorak berfungsi seperti helm alami yang sangat kuat untuk melindungi otak. Sebenarnya tengkorak tersusun dari beberapa kepingan tulang yang menyatu rapat seperti kepingan puzzle sejak kita bayi.',
      clinicalNotes:
        'Area pelipis (samping kepala) adalah bagian tengkorak yang paling tipis. Karena itu, memakai helm saat berkendara atau bersepeda sangat penting untuk mencegah cedera kepala serius.',
      articulation: 'Terhubung dengan tulang leher paling atas (C1) agar kepala bisa mengangguk dan menoleh.',
      meshKey: 'cranium',
      cameraPosition: [0, 2.38, 1.55],
      cameraTarget: [0, 2.32, 0],
      sortOrder: 1,
      landmarks: [
        {
          nameId: 'Dahi Tengah (Glabella)',
          nameLatin: 'Glabella',
          description: 'Bagian halus di tengah dahi tepat di antara kedua alis.',
          position3d: [0, 2.38, 0.22],
        },
        {
          nameId: 'Pelipis (Pterion)',
          nameLatin: 'Pterion',
          description: 'Titik pertemuan 4 keping tulang di samping kepala yang relatif tipis dan sensitif benturan.',
          position3d: [0.19, 2.35, 0.06],
        },
        {
          nameId: 'Tonjolan Belakang Kepala',
          nameLatin: 'Protuberantia occipitalis',
          description: 'Tonjolan kecil yang bisa diraba di bagian belakang bawah kepala, tempat otot leher menempel.',
          position3d: [0, 2.28, -0.22],
        },
      ],
    },
    {
      regionSlug: 'kepala-dan-leher',
      slug: 'mandibula',
      nameId: 'Tulang Rahang Bawah',
      nameLatin: 'Mandibula',
      boneType: 'Tulang gerak wajah',
      side: 'Wajah bawah',
      description:
        'Satu-satunya tulang di kepala yang dapat bergerak bebas! Rahang bawah membantu kita mengunyah makanan, berbicara, dan membentuk ekspresi wajah.',
      clinicalNotes:
        'Sendi rahang di depan telinga (TMJ) bisa terasa pegal atau berbunyi "klik" jika kita sering mengatupkan gigi terlalu keras saat stres atau mengunyah makanan terlalu keras di satu sisi saja.',
      articulation: 'Bersendi di kiri dan kanan dekat telinga (sendi rahang / TMJ).',
      meshKey: 'mandibula',
      cameraPosition: [0.35, 2.1, 1.45],
      cameraTarget: [0, 2.1, 0.05],
      sortOrder: 2,
      landmarks: [
        {
          nameId: 'Sudut Rahang',
          nameLatin: 'Angulus mandibulae',
          description: 'Lengkungan sudut rahang di bawah telinga tempat otot pengunyah kuat melekat.',
          position3d: [0.13, 2.08, 0.04],
        },
        {
          nameId: 'Ujung Dagu',
          nameLatin: 'Protuberantia mentalis',
          description: 'Bagian depan dagu yang memberi bentuk khas pada wajah manusia.',
          position3d: [0, 2.04, 0.2],
        },
      ],
    },
    {
      regionSlug: 'kepala-dan-leher',
      slug: 'vertebrae-cervicales',
      nameId: 'Tulang Leher (7 Ruas)',
      nameLatin: 'Vertebrae cervicales',
      boneType: 'Ruas tulang leher',
      side: 'Leher',
      description:
        'Terdiri dari 7 ruas tulang kecil yang menopang berat kepala (sekitar 4–5 kg). Dua ruas paling atas dirancang khusus seperti poros agar kepala bisa menoleh ke kiri-kanan dan mengangguk.',
      clinicalNotes:
        'Terlalu lama menunduk melihat layar HP ("text neck") membuat beban pada tulang leher meningkat hingga 3–4 kali lipat. Posisikan layar sejajar mata dan regangkan leher setiap 30 menit.',
      articulation: 'Menghubungkan dasar tengkorak dengan tulang punggung atas.',
      meshKey: 'cervical_spine',
      cameraPosition: [0.9, 1.92, 1.35],
      cameraTarget: [0, 1.92, -0.02],
      sortOrder: 3,
      landmarks: [
        {
          nameId: 'Tonjolan Pangkal Leher (C7)',
          nameLatin: 'Vertebra prominens',
          description: 'Ruas tulang leher paling bawah yang terasa menonjol saat Anda menunduk dan meraba tengkuk.',
          position3d: [0, 1.79, -0.1],
        },
      ],
    },

    // 2. Dada (Toraks)
    {
      regionSlug: 'toraks',
      slug: 'sternum',
      nameId: 'Tulang Dada',
      nameLatin: 'Sternum',
      boneType: 'Tulang pipih',
      side: 'Tengah dada',
      description:
        'Tulang pipih berbentuk seperti dasi di bagian tengah depan dada. Tulang dada menghubungkan tulang-tulang rusuk dari sisi kiri dan kanan serta melindungi jantung tepat di belakangnya.',
      clinicalNotes:
        'Saat melakukan pertolongan pertama pijat jantung (RJP/CPR), penolong menekan tepat di bagian tengah bawah tulang dada ini untuk membantu memompa darah ke seluruh tubuh.',
      articulation: 'Terhubung dengan tulang selangka (atas) dan tulang rusuk 1 sampai 7 lewat tulang rawan lentur.',
      meshKey: 'sternum',
      cameraPosition: [0, 1.48, 1.75],
      cameraTarget: [0, 1.45, 0.15],
      sortOrder: 1,
      landmarks: [
        {
          nameId: 'Cekungan Pangkal Leher',
          nameLatin: 'Incisura jugularis',
          description: 'Cekungan kecil berbentuk huruf U yang mudah diraba tepat di bawah leher depan.',
          position3d: [0, 1.68, 0.21],
        },
        {
          nameId: 'Bagian Tengah Dada',
          nameLatin: 'Corpus sterni',
          description: 'Badan utama tulang dada yang menjadi tameng pelindung langsung di depan jantung.',
          position3d: [0, 1.56, 0.22],
        },
      ],
    },
    {
      regionSlug: 'toraks',
      slug: 'costae',
      nameId: 'Tulang Rusuk (12 Pasang)',
      nameLatin: 'Costae',
      boneType: 'Tulang lengkung',
      side: 'Kiri & kanan dada',
      description:
        'Kita memiliki 12 pasang tulang rusuk (total 24 tulang) yang melengkung dari punggung ke dada. Di bagian depan, rusuk tersambung ke tulang rawan yang elastis agar dada bisa mengembang saat menarik napas dalam.',
      clinicalNotes:
        'Dua pasang rusuk terbawah disebut "rusuk melayang" karena ujung depannya tidak menempel ke tulang dada. Tarik napas dalam secara teratur membantu menjaga kelenturan otot di sela-sela rusuk.',
      articulation: 'Menempel di tulang punggung belakang dan tulang dada depan.',
      meshKey: 'ribcage',
      cameraPosition: [0.95, 1.42, 2.25],
      cameraTarget: [0, 1.38, 0],
      sortOrder: 2,
      landmarks: [
        {
          nameId: 'Lengkungan Bawah Rusuk',
          nameLatin: 'Arcus costalis',
          description: 'Tepi lengkung bawah sangkar dada yang terasa saat kita menarik napas panjang.',
          position3d: [0.22, 1.12, 0.18],
        },
      ],
    },

    // 3. Tulang belakang
    {
      regionSlug: 'tulang-belakang',
      slug: 'vertebrae-thoracicae',
      nameId: 'Tulang Punggung (12 Ruas)',
      nameLatin: 'Vertebrae thoracicae',
      boneType: 'Ruas tulang belakang',
      side: 'Punggung tengah',
      description:
        'Dua belas ruas tulang di bagian punggung tengah tempat ke-12 pasang tulang rusuk menempel. Lengkungan alaminya menjaga keseimbangan dada dan bahu.',
      clinicalNotes:
        'Kebiasaan duduk membungkuk di depan komputer membuat punggung atas kaku dan bahu maju ke depan. Membiasakan bahu rileks ke belakang membantu pernapasan lebih lega.',
      articulation: 'Terhubung dengan tulang rusuk, tulang leher di atas, dan tulang pinggang di bawah.',
      meshKey: 'thoracic_spine',
      cameraPosition: [1.5, 1.42, 1.4],
      cameraTarget: [0, 1.38, -0.14],
      sortOrder: 1,
      landmarks: [
        {
          nameId: 'Deretan Tonjolan Punggung',
          nameLatin: 'Processus spinosus',
          description: 'Tonjolan tulang yang berjejer di garis tengah punggung dan bisa diraba dari luar.',
          position3d: [0, 1.42, -0.22],
        },
      ],
    },
    {
      regionSlug: 'tulang-belakang',
      slug: 'vertebrae-lumbales',
      nameId: 'Tulang Pinggang (5 Ruas)',
      nameLatin: 'Vertebrae lumbales',
      boneType: 'Ruas tulang belakang besar',
      side: 'Punggung bawah',
      description:
        'Lima ruas tulang berukuran paling besar dan tebal di tulang belakang karena bertugas menahan sebagian besar berat tubuh bagian atas saat kita berdiri, duduk, atau mengangkat barang.',
      clinicalNotes:
        'Punggung bawah adalah area paling sering mengalami pegal atau saraf terjepit akibat mengangkat barang sambil membungkuk. Selalu tekuk lutut (bukan punggung!) saat mengangkat benda berat.',
      articulation: 'Menghubungkan punggung tengah dengan tulang kelangkang (sakrum) di panggul.',
      meshKey: 'lumbar_spine',
      cameraPosition: [1.4, 0.9, 1.4],
      cameraTarget: [0, 0.88, -0.06],
      sortOrder: 2,
      landmarks: [
        {
          nameId: 'Bantalan Tulang Pinggang (L4–L5)',
          nameLatin: 'Diskus intervertebralis',
          description: 'Bantalan elastis di antara ruas pinggang yang berfungsi sebagai peredam guncangan alami.',
          position3d: [0, 0.78, -0.14],
        },
      ],
    },
    {
      regionSlug: 'tulang-belakang',
      slug: 'os-sacrum',
      nameId: 'Tulang Kelangkang (Sakrum)',
      nameLatin: 'Os sacrum',
      boneType: 'Tulang segitiga',
      side: 'Panggul belakang',
      description:
        'Tulang berbentuk segitiga terbalik di dasar tulang belakang yang terbentuk dari 5 ruas tulang yang menyatu saat dewasa. Ia menyalurkan beban tubuh dari punggung ke panggul.',
      clinicalNotes:
        'Di ujung paling bawah sakrum terdapat tulang ekor. Duduk terlalu lama di kursi yang keras tanpa bantalan dapat membuat area sekitar tulang ekor terasa nyeri.',
      articulation: 'Menyatu kuat dengan tulang pinggul kanan dan kiri membentuk dinding belakang panggul.',
      meshKey: 'sacrum',
      cameraPosition: [0, 0.52, -1.65],
      cameraTarget: [0, 0.5, -0.08],
      sortOrder: 3,
      landmarks: [
        {
          nameId: 'Pangkal Atas Sakrum',
          nameLatin: 'Promontorium sacri',
          description: 'Bagian atas sakrum yang langsung menerima berat dari tulang pinggang terakhir (L5).',
          position3d: [0, 0.62, -0.02],
        },
      ],
    },

    // 4. Bahu & Lengan (termasuk Kompleks Bahu Kanan)
    {
      regionSlug: 'ekstremitas-atas',
      slug: 'os-clavicula',
      nameId: 'Tulang Selangka',
      nameLatin: 'Os clavicula',
      boneType: 'Tulang panjang lengkung',
      side: 'Kanan & kiri bahu depan',
      description:
        'Tulang melengkung seperti huruf S yang mudah terlihat di bawah leher bagian depan. Fungsinya seperti palang penyangga agar bahu tetap lebar dan lengan bisa bergerak bebas ke segala arah.',
      clinicalNotes:
        'Tulang selangka adalah tulang yang paling sering patah pada manusia, biasanya saat jatuh menumpu dengan bahu atau tangan yang terentang (seperti jatuh dari sepeda).',
      articulation: 'Menghubungkan tulang dada di tengah dengan tulang belikat di ujung bahu.',
      meshKey: 'clavicle_r',
      cameraPosition: [-0.45, 1.82, 1.55],
      cameraTarget: [-0.28, 1.72, 0.08],
      isFeaturedComplex: true,
      sortOrder: 1,
      landmarks: [
        {
          nameId: 'Ujung Dekat Dada',
          nameLatin: 'Extremitas sternalis',
          description: 'Ujung bagian dalam tulang selangka yang menempel ke tulang dada.',
          position3d: [-0.1, 1.7, 0.17],
        },
        {
          nameId: 'Ujung Puncak Bahu',
          nameLatin: 'Extremitas acromialis',
          description: 'Ujung luar tulang selangka yang bertemu dengan puncak tulang belikat.',
          position3d: [-0.42, 1.73, 0.04],
        },
      ],
    },
    {
      regionSlug: 'ekstremitas-atas',
      slug: 'os-scapula',
      nameId: 'Tulang Belikat',
      nameLatin: 'Os scapula',
      boneType: 'Tulang pipih segitiga',
      side: 'Punggung atas kanan & kiri',
      description:
        'Tulang pipih berbentuk segitiga di punggung atas yang ikut meluncur dan berputar setiap kali kita mengangkat tangan tinggi-tinggi atau merentangkan lengan.',
      clinicalNotes:
        'Otot-otot di sekitar tulang belikat sering terasa pegal ("masuk angin" atau kaku bahu) jika terlalu lama mengetik. Menggerakkan bahu memutar ke belakang membantu melemaskannya.',
      articulation: 'Membentuk mangkuk sendi bahu bersama kepala tulang lengan atas dan tulang selangka.',
      meshKey: 'scapula_r',
      cameraPosition: [-0.85, 1.62, -1.65],
      cameraTarget: [-0.34, 1.52, -0.14],
      isFeaturedComplex: true,
      sortOrder: 2,
      landmarks: [
        {
          nameId: 'Puncak Bahu (Akromion)',
          nameLatin: 'Acromion',
          description: 'Atap tulang di bagian paling atas bahu yang biasa kita rasakan saat membawa tas selempang.',
          position3d: [-0.46, 1.72, -0.04],
        },
        {
          nameId: 'Mangkuk Sendi Bahu',
          nameLatin: 'Cavitas glenoidalis',
          description: 'Lekukan dangkal tempat kepala tulang lengan atas berputar bebas.',
          position3d: [-0.46, 1.62, 0],
        },
      ],
    },
    {
      regionSlug: 'ekstremitas-atas',
      slug: 'os-humerus',
      nameId: 'Tulang Lengan Atas',
      nameLatin: 'Os humerus',
      boneType: 'Tulang panjang',
      side: 'Lengan atas kanan & kiri',
      description:
        'Tulang panjang terbesar pada lengan yang menghubungkan bahu dengan siku. Kepala atasnya berbentuk bulat seperti bola sehingga bahu menjadi sendi paling lentur di seluruh tubuh.',
      clinicalNotes:
        'Pernah merasa kesetrum saat siku terbentur meja ("tulang lucu")? Itu bukan tulangnya, melainkan saraf yang lewat tepat di lekukan ujung bawah tulang lengan atas ini!',
      articulation: 'Membentuk sendi bahu di bagian atas dan sendi siku di bagian bawah.',
      meshKey: 'humerus_r',
      cameraPosition: [-1.1, 1.38, 1.7],
      cameraTarget: [-0.49, 1.32, 0],
      isFeaturedComplex: true,
      sortOrder: 3,
      landmarks: [
        {
          nameId: 'Kepala Tulang Lengan',
          nameLatin: 'Caput humeri',
          description: 'Bola halus di ujung atas lengan yang berputar di dalam sendi bahu.',
          position3d: [-0.48, 1.61, 0],
        },
        {
          nameId: 'Tonjolan Otot Bahu',
          nameLatin: 'Tuberculum majus',
          description: 'Titik tempat otot-otot pemutar bahu menempel agar tangan bisa diangkat ke samping.',
          position3d: [-0.54, 1.6, 0.04],
        },
      ],
    },
    {
      regionSlug: 'ekstremitas-atas',
      slug: 'os-radius-ulna',
      nameId: 'Tulang Lengan Bawah (Pengumpil & Hasta)',
      nameLatin: 'Os radius et os ulna',
      boneType: 'Sepasang tulang panjang',
      side: 'Lengan bawah kanan & kiri',
      description:
        'Lengan bawah memiliki 2 tulang sejajar: tulang pengumpil (sisi ibu jari) dan tulang hasta (sisi kelingking). Keduanya bisa saling menyilang sehingga telapak tangan bisa menengadah dan menelungkup!',
      clinicalNotes:
        'Saat kita memutar gagang pintu atau menggunakan obeng, tulang pengumpil berputar melintasi tulang hasta. Gerakan pintar inilah yang membuat tangan manusia sangat terampil.',
      articulation: 'Terhubung dengan sendi siku di atas dan pergelangan tangan di bawah.',
      meshKey: 'forearm_r',
      cameraPosition: [-1.15, 0.85, 1.75],
      cameraTarget: [-0.55, 0.82, 0.04],
      sortOrder: 4,
      landmarks: [
        {
          nameId: 'Ujung Siku (Olekranon)',
          nameLatin: 'Olecranon',
          description: 'Tonjolan keras di bagian belakang siku yang menjadi engsel pelurus lengan.',
          position3d: [-0.51, 1.04, -0.05],
        },
      ],
    },
    {
      regionSlug: 'ekstremitas-atas',
      slug: 'ossa-manus',
      nameId: 'Tulang Tangan & Jari',
      nameLatin: 'Ossa manus',
      boneType: '27 tulang kecil per tangan',
      side: 'Tangan kanan & kiri',
      description:
        'Setiap tangan memiliki 27 tulang (8 di pergelangan, 5 di telapak, dan 14 di jari). Sekitar seperempat dari seluruh tulang tubuh manusia berada di kedua tangan kita!',
      clinicalNotes:
        'Susunan sendi ibu jari yang berhadapan dengan jari lain memungkinkan kita menulis, menjahit, dan menggenggam benda dengan presisi tinggi.',
      articulation: 'Terhubung dengan tulang lengan bawah di pergelangan tangan.',
      meshKey: 'hand_r',
      cameraPosition: [-1.1, 0.35, 1.45],
      cameraTarget: [-0.62, 0.35, 0.06],
      sortOrder: 5,
      landmarks: [
        {
          nameId: 'Tulang Pergelangan Tangan',
          nameLatin: 'Ossa carpi',
          description: 'Delapan tulang kecil yang tersusun dalam dua baris agar pergelangan bisa menekuk lentur.',
          position3d: [-0.61, 0.48, 0.06],
        },
      ],
    },

    // 5. Panggul
    {
      regionSlug: 'panggul',
      slug: 'os-coxae',
      nameId: 'Tulang Panggul (Pinggul)',
      nameLatin: 'Os coxae',
      boneType: 'Tulang cincin kokoh',
      side: 'Kanan & kiri pinggul',
      description:
        'Tulang panggul berbentuk seperti mangkuk besar yang melindungi organ perut bagian bawah serta menjadi titik tumpu saat kita duduk dan berjalan.',
      clinicalNotes:
        'Bentuk panggul wanita secara alami cenderung lebih lebar dan bulat dibandingkan pria agar dapat memberi ruang bagi bayi saat kehamilan dan persalinan.',
      articulation: 'Terhubung dengan tulang kelangkang di belakang dan kepala tulang paha di samping.',
      meshKey: 'pelvis',
      cameraPosition: [0, 0.52, 1.95],
      cameraTarget: [0, 0.46, 0],
      sortOrder: 1,
      landmarks: [
        {
          nameId: 'Tepi Atas Pinggul',
          nameLatin: 'Crista iliaca',
          description: 'Lengkungan tulang pinggul atas tempat tangan kita biasa bertumpu saat berkacak pinggang.',
          position3d: [-0.31, 0.67, 0.05],
        },
        {
          nameId: 'Mangkuk Sendi Panggul',
          nameLatin: 'Acetabulum',
          description: 'Rongga dalam yang mencengkeram erat kepala tulang paha agar langkah kita stabil.',
          position3d: [-0.24, 0.36, 0.06],
        },
      ],
    },

    // 6. Tungkai & Kaki
    {
      regionSlug: 'ekstremitas-bawah',
      slug: 'os-femur',
      nameId: 'Tulang Paha',
      nameLatin: 'Os femur',
      boneType: 'Tulang terpanjang & terkuat',
      side: 'Paha kanan & kiri',
      description:
        'Tulang terpanjang, terberat, dan terkuat di seluruh tubuh manusia! Panjangnya hampir seperempat tinggi badan kita dan sanggup menahan beban berkali-kali lipat saat kita melompat.',
      clinicalNotes:
        'Olahraga jalan kaki, lari ringan, dan asupan kalsium serta vitamin D dari sinar matahari pagi membantu menjaga kepadatan tulang paha hingga usia lanjut.',
      articulation: 'Membentuk sendi panggul di atas dan sendi lutut di bawah.',
      meshKey: 'femur_l',
      cameraPosition: [0.95, -0.1, 2.1],
      cameraTarget: [0.22, -0.15, 0],
      sortOrder: 1,
      landmarks: [
        {
          nameId: 'Tonjolan Samping Pinggul',
          nameLatin: 'Trochanter major',
          description: 'Tonjolan tulang di sisi luar paha atas tempat otot pinggul menempel untuk menjaga keseimbangan.',
          position3d: [0.3, 0.3, 0],
        },
        {
          nameId: 'Leher Tulang Paha',
          nameLatin: 'Collum femoris',
          description: 'Bagian leher miring yang menghubungkan bola sendi panggul ke batang paha.',
          position3d: [0.23, 0.33, 0.02],
        },
      ],
    },
    {
      regionSlug: 'ekstremitas-bawah',
      slug: 'os-patella',
      nameId: 'Tempurung Lutut',
      nameLatin: 'Os patella',
      boneType: 'Tulang kecil pelindung sendi',
      side: 'Lutut kanan & kiri',
      description:
        'Tulang berbentuk segitiga membulat di bagian depan lutut yang berfungsi melindungi sendi lutut dan memperbesar tenaga otot paha saat meluruskan kaki.',
      clinicalNotes:
        'Bayi yang baru lahir memiliki tempurung lutut dari tulang rawan lunak yang baru mengeras menjadi tulang padat saat usia 3–5 tahun!',
      articulation: 'Meluncur halus di depan ujung bawah tulang paha setiap kali lutut ditekuk.',
      meshKey: 'patella_l',
      cameraPosition: [0.55, -0.62, 1.45],
      cameraTarget: [0.19, -0.64, 0.08],
      sortOrder: 2,
      landmarks: [
        {
          nameId: 'Ujung Bawah Tempurung',
          nameLatin: 'Apex patellae',
          description: 'Ujung runcing di bagian bawah tempurung yang terhubung ke urat tendon lutut.',
          position3d: [0.19, -0.69, 0.14],
        },
      ],
    },
    {
      regionSlug: 'ekstremitas-bawah',
      slug: 'os-tibia-fibula',
      nameId: 'Tulang Kering & Betis',
      nameLatin: 'Os tibia et os fibula',
      boneType: 'Sepasang tulang tungkai',
      side: 'Tungkai bawah kanan & kiri',
      description:
        'Tulang kering (di depan-dalam) adalah tiang penopang berat badan utama di bawah lutut, sedangkan tulang betis (di sisi luar) lebih ramping dan membantu menjaga kestabilan pergelangan kaki.',
      clinicalNotes:
        'Tulang kering berada sangat dekat di bawah kulit tanpa lapisan otot tebal di depannya — itulah sebabnya terbentur di bagian depan tulang kering terasa sangat perih!',
      articulation: 'Menghubungkan sendi lutut di bagian atas dengan pergelangan kaki di bawah.',
      meshKey: 'tibia_l',
      cameraPosition: [0.95, -1.15, 2.05],
      cameraTarget: [0.2, -1.18, 0],
      sortOrder: 3,
      landmarks: [
        {
          nameId: 'Mata Kaki Dalam',
          nameLatin: 'Malleolus medialis',
          description: 'Tonjolan mata kaki di sisi dalam yang merupakan ujung bawah tulang kering.',
          position3d: [0.14, -1.62, 0.02],
        },
      ],
    },
    {
      regionSlug: 'ekstremitas-bawah',
      slug: 'ossa-pedis',
      nameId: 'Tulang Telapak & Jari Kaki',
      nameLatin: 'Ossa pedis',
      boneType: '26 tulang kecil per kaki',
      side: 'Kaki kanan & kiri',
      description:
        'Setiap telapak kaki tersusun dari 26 tulang yang membentuk lengkungan elastis seperti pegas. Lengkungan ini meredam hentakan setiap kali kita melangkah atau berlari.',
      clinicalNotes:
        'Memakai sepatu yang pas dengan bantalan tumit yang baik membantu menjaga lengkungan kaki tetap sehat dan mengurangi rasa pegal saat berjalan jauh.',
      articulation: 'Terhubung dengan tulang kering dan betis di sendi pergelangan kaki.',
      meshKey: 'foot_l',
      cameraPosition: [0.85, -1.65, 1.55],
      cameraTarget: [0.2, -1.72, 0.12],
      sortOrder: 4,
      landmarks: [
        {
          nameId: 'Tulang Tumit (Kalkaneus)',
          nameLatin: 'Calcaneus',
          description: 'Tulang terbesar di telapak kaki yang pertama kali menyentuh tanah saat kita berjalan.',
          position3d: [0.19, -1.74, -0.05],
        },
      ],
    },
  ];

  const structuresMap: Record<string, string> = {};
  for (const s of structureSeeds) {
    const regionId = regionsMap[s.regionSlug];
    const structure = await prisma.anatomicalStructure.upsert({
      where: { slug: s.slug },
      update: {
        regionId,
        nameId: s.nameId,
        nameLatin: s.nameLatin,
        boneType: s.boneType,
        side: s.side,
        description: s.description,
        clinicalNotes: s.clinicalNotes,
        articulation: s.articulation,
        meshKey: s.meshKey,
        cameraPosition: s.cameraPosition,
        cameraTarget: s.cameraTarget,
        isFeaturedComplex: Boolean(s.isFeaturedComplex),
        sortOrder: s.sortOrder,
      },
      create: {
        regionId,
        slug: s.slug,
        nameId: s.nameId,
        nameLatin: s.nameLatin,
        boneType: s.boneType,
        side: s.side,
        description: s.description,
        clinicalNotes: s.clinicalNotes,
        articulation: s.articulation,
        meshKey: s.meshKey,
        cameraPosition: s.cameraPosition,
        cameraTarget: s.cameraTarget,
        isFeaturedComplex: Boolean(s.isFeaturedComplex),
        sortOrder: s.sortOrder,
      },
    });
    structuresMap[s.slug] = structure.id;

    // Refresh landmarks to everyday-friendly Indonesian
    await prisma.landmark.deleteMany({ where: { structureId: structure.id } });
    if (s.landmarks.length > 0) {
      await prisma.landmark.createMany({
        data: s.landmarks.map((lm) => ({
          structureId: structure.id,
          nameId: lm.nameId,
          nameLatin: lm.nameLatin,
          description: lm.description,
          position3d: lm.position3d,
        })),
      });
    }
  }

  // Refresh default quizzes to everyday-friendly general learning quizzes (preserve custom quizzes if any)
  const defaultQuizTitles = [
    'Praktikum 1: Osteologi Aksial Dasar',
    'Praktikum 2: Kompleks Bahu & Ekstremitas Atas',
    'Praktikum 3: Pelvis & Ekstremitas Bawah',
    'Kuis 1: Mengenal Rangka Kepala, Dada & Punggung',
    'Kuis 2: Bahu, Lengan & Gerakan Tangan',
    'Kuis 3: Panggul, Kaki & Penopang Tubuh',
  ];

  const existingFriendlyCount = await prisma.practicumQuiz.count({
    where: { title: 'Kuis 1: Mengenal Rangka Kepala, Dada & Punggung' },
  });

  if (existingFriendlyCount === 0) {
    // Clean old medical-jargon default quizzes
    await prisma.practicumQuiz.deleteMany({
      where: { title: { in: defaultQuizTitles } },
    });

    const quiz1 = await prisma.practicumQuiz.create({
      data: {
        title: 'Kuis 1: Mengenal Rangka Kepala, Dada & Punggung',
        description:
          'Uji pemahaman dasar tentang tulang pelindung otak, jantung, paru-paru, dan penopang punggung langsung pada model 3D.',
        regionId: regionsMap['toraks'],
        createdById: lecturer.id,
        durationMinutes: 10,
        isPublished: true,
        questions: {
          create: [
            {
              questionType: QuestionType.IDENTIFY_3D,
              promptText: 'Ketuk tulang dada (Sternum) yang berada di tengah depan dada pada model 3D.',
              targetStructureId: structuresMap['sternum'],
              correctAnswer: 'sternum',
              explanation:
                'Tulang dada berada tepat di tengah dada dan berfungsi melindungi jantung sekaligus menyatukan tulang rusuk kiri dan kanan.',
              sortOrder: 1,
            },
            {
              questionType: QuestionType.IDENTIFY_3D,
              promptText: 'Ketuk bagian Tulang Pinggang (punggung bawah) pada model 3D.',
              targetStructureId: structuresMap['vertebrae-lumbales'],
              correctAnswer: 'lumbar_spine',
              explanation:
                'Lima ruas tulang pinggang berukuran paling besar karena menopang sebagian besar berat tubuh bagian atas.',
              sortOrder: 2,
            },
            {
              questionType: QuestionType.MCQ,
              promptText: 'Satu-satunya tulang di kepala manusia yang dapat bergerak bebas untuk mengunyah dan berbicara adalah?',
              targetStructureId: structuresMap['mandibula'],
              options: ['Tulang Dahi', 'Tulang Rahang Bawah', 'Tulang Pipi', 'Tulang Pelipis'],
              correctAnswer: 'Tulang Rahang Bawah',
              explanation:
                'Tulang rahang bawah (mandibula) terhubung melalui sendi dekat telinga sehingga dapat membuka dan menutup mulut dengan leluasa.',
              sortOrder: 3,
            },
            {
              questionType: QuestionType.MCQ,
              promptText: 'Berapa pasang tulang rusuk yang dimiliki tubuh manusia normal?',
              targetStructureId: structuresMap['costae'],
              options: ['8 pasang', '10 pasang', '12 pasang', '14 pasang'],
              correctAnswer: '12 pasang',
              explanation:
                'Manusia memiliki 12 pasang tulang rusuk (total 24 tulang) yang melindungi jantung dan paru-paru.',
              sortOrder: 4,
            },
          ],
        },
      },
    });

    const quiz2 = await prisma.practicumQuiz.create({
      data: {
        title: 'Kuis 2: Bahu, Lengan & Gerakan Tangan',
        description:
          'Kenali tulang selangka, belikat, dan lengan atas yang membuat bahu menjadi sendi paling lentur di tubuh.',
        regionId: regionsMap['ekstremitas-atas'],
        createdById: lecturer.id,
        durationMinutes: 10,
        isPublished: true,
        questions: {
          create: [
            {
              questionType: QuestionType.IDENTIFY_3D,
              promptText: 'Ketuk Tulang Selangka (di bawah leher depan) pada model 3D.',
              targetStructureId: structuresMap['os-clavicula'],
              correctAnswer: 'clavicle_r',
              explanation:
                'Tulang selangka berbentuk seperti huruf S dan menjaga bahu tetap lebar agar lengan leluasa bergerak.',
              sortOrder: 1,
            },
            {
              questionType: QuestionType.IDENTIFY_3D,
              promptText: 'Ketuk Tulang Lengan Atas (Humerus) pada model 3D.',
              targetStructureId: structuresMap['os-humerus'],
              correctAnswer: 'humerus_r',
              explanation:
                'Tulang lengan atas menghubungkan bahu dan siku dengan ujung atas berbentuk bola.',
              sortOrder: 2,
            },
            {
              questionType: QuestionType.MCQ,
              promptText: 'Tulang manakah yang paling sering mengalami patah saat seseorang jatuh menumpu bahu atau tangan?',
              targetStructureId: structuresMap['os-clavicula'],
              options: ['Tulang Belikat', 'Tulang Selangka', 'Tulang Dada', 'Tulang Leher'],
              correctAnswer: 'Tulang Selangka',
              explanation:
                'Tulang selangka terletak dekat permukaan kulit dan langsung menerima benturan ketika jatuh menumpu bahu atau tangan.',
              sortOrder: 3,
            },
            {
              questionType: QuestionType.IDENTIFY_3D,
              promptText: 'Putar ke belakang dan ketuk Tulang Belikat (berbentuk segitiga di punggung atas).',
              targetStructureId: structuresMap['os-scapula'],
              correctAnswer: 'scapula_r',
              explanation:
                'Tulang belikat berada di punggung atas dan ikut bergerak setiap kali kita mengangkat tangan.',
              sortOrder: 4,
            },
          ],
        },
      },
    });

    await prisma.practicumQuiz.create({
      data: {
        title: 'Kuis 3: Panggul, Kaki & Penopang Tubuh',
        description:
          'Pelajari tulang-tulang paling kuat di tubuh manusia yang menopang kita saat berdiri, berjalan, dan berlari.',
        regionId: regionsMap['ekstremitas-bawah'],
        createdById: lecturer.id,
        durationMinutes: 10,
        isPublished: true,
        questions: {
          create: [
            {
              questionType: QuestionType.IDENTIFY_3D,
              promptText: 'Ketuk Tulang Panggul (Pinggul) pada model 3D.',
              targetStructureId: structuresMap['os-coxae'],
              correctAnswer: 'pelvis',
              explanation:
                'Tulang panggul berbentuk cincin kokoh yang menghubungkan tubuh atas dengan kedua kaki.',
              sortOrder: 1,
            },
            {
              questionType: QuestionType.IDENTIFY_3D,
              promptText: 'Ketuk Tulang Paha (tulang terpanjang di tubuh) pada model 3D.',
              targetStructureId: structuresMap['os-femur'],
              correctAnswer: 'femur_l',
              explanation:
                'Tulang paha (femur) adalah tulang terpanjang dan terkuat pada rangka tubuh manusia.',
              sortOrder: 2,
            },
            {
              questionType: QuestionType.MCQ,
              promptText: 'Apa fungsi utama Tempurung Lutut (Patela) saat kita berjalan atau naik tangga?',
              targetStructureId: structuresMap['os-patella'],
              options: [
                'Melindungi sendi lutut dan menambah daya otot paha',
                'Menghasilkan sel darah merah utama',
                'Menghubungkan tulang panggul ke tulang belakang',
                'Menahan pergelangan kaki agar tidak terkilir',
              ],
              correctAnswer: 'Melindungi sendi lutut dan menambah daya otot paha',
              explanation:
                'Tempurung lutut bekerja seperti pelindung depan sekaligus katrol alami yang memperkuat tenaga otot paha.',
              sortOrder: 3,
            },
          ],
        },
      },
    });

    await prisma.quizAttempt.createMany({
      data: [
        { quizId: quiz1.id, userId: student1.id, score: 3, totalQuestions: 4, percentage: 75, answers: [] },
        { quizId: quiz2.id, userId: student1.id, score: 4, totalQuestions: 4, percentage: 100, answers: [] },
        { quizId: quiz1.id, userId: student2.id, score: 4, totalQuestions: 4, percentage: 100, answers: [] },
        { quizId: quiz2.id, userId: student2.id, score: 3, totalQuestions: 4, percentage: 75, answers: [] },
        { quizId: quiz1.id, userId: student3.id, score: 2, totalQuestions: 4, percentage: 50, answers: [] },
      ],
    });
  }

  const sampleProgress = [
    { userId: student1.id, slug: 'cranium', status: StudyStatus.MASTERED, isBookmarked: true, note: 'Pelipis bagian paling tipis -> wajib pakai helm.' },
    { userId: student1.id, slug: 'sternum', status: StudyStatus.MASTERED, isBookmarked: false, note: 'Melindungi jantung tepat di tengah dada.' },
    { userId: student1.id, slug: 'os-clavicula', status: StudyStatus.MASTERED, isBookmarked: true, note: 'Tulang paling sering patah saat jatuh menumpu tangan.' },
    { userId: student1.id, slug: 'os-femur', status: StudyStatus.VIEWED, isBookmarked: false, note: 'Tulang terpanjang dan terkuat di tubuh.' },
    { userId: student2.id, slug: 'cranium', status: StudyStatus.MASTERED, isBookmarked: false, note: '' },
    { userId: student2.id, slug: 'sternum', status: StudyStatus.MASTERED, isBookmarked: false, note: '' },
    { userId: student3.id, slug: 'cranium', status: StudyStatus.VIEWED, isBookmarked: false, note: '' },
  ];

  for (const sp of sampleProgress) {
    const structureId = structuresMap[sp.slug];
    if (!structureId) continue;
    await prisma.userStudyProgress.upsert({
      where: { userId_structureId: { userId: sp.userId, structureId } },
      update: {},
      create: {
        userId: sp.userId,
        structureId,
        status: sp.status,
        isBookmarked: sp.isBookmarked,
        personalNotes: sp.note,
      },
    });
  }

  console.log('Seed complete.');
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
