import { AtlasSummary, PracticumQuizListItem, Region, User } from '../types/anatomy';
import { EPITOME_REGIONS } from '../data/epitomeCatalog';

const KEYS = {
  user: 'anatomica_cached_user',
  atlas: 'anatomica_cached_atlas',
  quizzes: 'anatomica_cached_quizzes',
  progressMap: 'anatomica_local_progress_map',
  syncQueue: 'anatomica_offline_sync_queue',
  serverUrl: 'anatomica_custom_server_url',
};

export interface OfflineSyncOp {
  id: string;
  path: string;
  method: 'PUT' | 'POST';
  body: string;
  createdAt: string;
}

export interface LocalProgressEntry {
  status: 'UNSEEN' | 'VIEWED' | 'MASTERED';
  isBookmarked: boolean;
  personalNotes: string;
  updatedAt: string;
}

export const OFFLINE_GUEST_USER: User = {
  id: 'offline-guest',
  email: 'guest@anatomica.local',
  fullName: 'Tamu (Guest)',
  role: 'GUEST',
  isActive: true,
  identifierNumber: 'GUEST',
  institution: 'Mode Guest (Offline & Online)',
  cohort: 'Latihan Lokal · Tidak Dikirim ke Dosen',
};

export function getCustomServerUrl(): string {
  try {
    return localStorage.getItem(KEYS.serverUrl) || '';
  } catch {
    return '';
  }
}

export function setCustomServerUrl(url: string) {
  try {
    const clean = url.trim().replace(/\/+$/, '');
    if (clean) localStorage.setItem(KEYS.serverUrl, clean);
    else localStorage.removeItem(KEYS.serverUrl);
  } catch {
    // ignore
  }
}

export function getCachedUser(): User | null {
  try {
    const raw = localStorage.getItem(KEYS.user);
    return raw ? (JSON.parse(raw) as User) : null;
  } catch {
    return null;
  }
}

export function setCachedUser(user: User | null) {
  try {
    if (user) localStorage.setItem(KEYS.user, JSON.stringify(user));
    else localStorage.removeItem(KEYS.user);
  } catch {
    // ignore
  }
}

export function getCachedAtlas(): { regions: Region[]; summary: AtlasSummary } | null {
  try {
    const raw = localStorage.getItem(KEYS.atlas);
    return raw ? (JSON.parse(raw) as { regions: Region[]; summary: AtlasSummary }) : null;
  } catch {
    return null;
  }
}

export function setCachedAtlas(data: { regions: Region[]; summary: AtlasSummary }) {
  try {
    localStorage.setItem(KEYS.atlas, JSON.stringify(data));
  } catch {
    // ignore
  }
}

export function getCachedQuizzes(): PracticumQuizListItem[] {
  try {
    const raw = localStorage.getItem(KEYS.quizzes);
    return raw ? (JSON.parse(raw) as PracticumQuizListItem[]) : [];
  } catch {
    return [];
  }
}

export function setCachedQuizzes(quizzes: PracticumQuizListItem[]) {
  try {
    localStorage.setItem(KEYS.quizzes, JSON.stringify(quizzes));
  } catch {
    // ignore
  }
}

export function getLocalProgressMap(): Record<string, LocalProgressEntry> {
  try {
    const raw = localStorage.getItem(KEYS.progressMap);
    return raw ? (JSON.parse(raw) as Record<string, LocalProgressEntry>) : {};
  } catch {
    return {};
  }
}

export function saveLocalProgress(
  structureId: string,
  patch: Partial<Pick<LocalProgressEntry, 'status' | 'isBookmarked' | 'personalNotes'>>
): LocalProgressEntry {
  const map = getLocalProgressMap();
  const prev = map[structureId] || {
    status: 'VIEWED' as const,
    isBookmarked: false,
    personalNotes: '',
    updatedAt: new Date().toISOString(),
  };
  const next: LocalProgressEntry = {
    status: patch.status ?? prev.status,
    isBookmarked: patch.isBookmarked ?? prev.isBookmarked,
    personalNotes: patch.personalNotes ?? prev.personalNotes,
    updatedAt: new Date().toISOString(),
  };
  map[structureId] = next;
  try {
    localStorage.setItem(KEYS.progressMap, JSON.stringify(map));
  } catch {
    // ignore
  }
  return next;
}

export function getSyncQueue(): OfflineSyncOp[] {
  try {
    const raw = localStorage.getItem(KEYS.syncQueue);
    return raw ? (JSON.parse(raw) as OfflineSyncOp[]) : [];
  } catch {
    return [];
  }
}

export function enqueueSyncOp(op: Omit<OfflineSyncOp, 'id' | 'createdAt'>) {
  const queue = getSyncQueue();
  // Deduplicate repeated PUTs to the same /progress/:id path
  const filtered =
    op.method === 'PUT' ? queue.filter((q) => !(q.method === 'PUT' && q.path === op.path)) : queue;
  filtered.push({
    ...op,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    createdAt: new Date().toISOString(),
  });
  try {
    localStorage.setItem(KEYS.syncQueue, JSON.stringify(filtered));
  } catch {
    // ignore
  }
  window.dispatchEvent(new CustomEvent('anatomica:sync-change'));
}

export function removeSyncOp(id: string) {
  const next = getSyncQueue().filter((q) => q.id !== id);
  try {
    localStorage.setItem(KEYS.syncQueue, JSON.stringify(next));
  } catch {
    // ignore
  }
  window.dispatchEvent(new CustomEvent('anatomica:sync-change'));
}

// Built-in fallback Atlas payload when launching 100% offline for the very first time
export function buildOfflineFallbackAtlas(): { regions: Region[]; summary: AtlasSummary } {
  const meshGroupKeys = [
    'region_head_neck',
    'region_thorax',
    'region_spine',
    'region_upper_limb',
    'region_pelvis',
    'region_lower_limb',
  ];
  const slugs = [
    'kepala-dan-leher',
    'toraks',
    'tulang-belakang',
    'ekstremitas-atas',
    'panggul',
    'ekstremitas-bawah',
  ];
  const sides: ('left' | 'right')[] = ['left', 'right', 'right', 'left', 'left', 'right'];

  const localProg = getLocalProgressMap();

  const starterStructures: Record<
    number,
    Array<{ id: string; slug: string; nameId: string; nameLatin: string; meshKey: string; desc: string }>
  > = {
    0: [
      {
        id: 'offline-cranium',
        slug: 'cranium',
        nameId: 'Tengkorak (Neurokranium)',
        nameLatin: 'Neurocranium',
        meshKey: 'skull_cranium',
        desc: 'Pelindung utama otak yang tersusun dari tulang dahi, ubun-ubun, pelipis, belakang kepala, baji, dan tapis.',
      },
      {
        id: 'offline-mandible',
        slug: 'mandibula',
        nameId: 'Rahang Bawah',
        nameLatin: 'Mandibula',
        meshKey: 'mandible',
        desc: 'Satu-satunya tulang tengkorak yang dapat bergerak bebas untuk mengunyah dan berbicara.',
      },
    ],
    1: [
      {
        id: 'offline-sternum',
        slug: 'sternum',
        nameId: 'Tulang Dada',
        nameLatin: 'Sternum',
        meshKey: 'sternum',
        desc: 'Tulang pipih di garis tengah depan dada yang melindungi jantung dan menyatukan rusuk sejati.',
      },
      {
        id: 'offline-ribs',
        slug: 'costae',
        nameId: 'Tulang Rusuk (12 Pasang)',
        nameLatin: 'Costae',
        meshKey: 'ribs',
        desc: 'Membentuk sangkar pelindung paru-paru dan jantung serta mengembang saat bernapas.',
      },
    ],
    2: [
      {
        id: 'offline-spine',
        slug: 'vertebrae-lumbales',
        nameId: 'Tulang Belakang',
        nameLatin: 'Columna vertebralis',
        meshKey: 'lumbar_spine',
        desc: 'Penopang utama sumbu tubuh dan pelindung sumsum tulang belakang.',
      },
    ],
    3: [
      {
        id: 'offline-clavicle',
        slug: 'os-clavicula',
        nameId: 'Tulang Selangka',
        nameLatin: 'Clavicula',
        meshKey: 'clavicle_r',
        desc: 'Berbentuk huruf S, menghubungkan sternum dan acromion scapulae untuk menjaga lebar bahu.',
      },
      {
        id: 'offline-scapula',
        slug: 'os-scapula',
        nameId: 'Tulang Belikat',
        nameLatin: 'Scapula',
        meshKey: 'scapula_r',
        desc: 'Tulang pipih segitiga di punggung atas dengan fossa glenoidea dan spina scapulae.',
      },
      {
        id: 'offline-humerus',
        slug: 'os-humerus',
        nameId: 'Tulang Lengan Atas',
        nameLatin: 'Humerus',
        meshKey: 'humerus_r',
        desc: 'Menghubungkan sendi bahu (glenohumeral) dan sendi siku, tempat perlekatan otot manset rotator.',
      },
    ],
    4: [
      {
        id: 'offline-pelvis',
        slug: 'os-coxae',
        nameId: 'Tulang Panggul',
        nameLatin: 'Os coxae',
        meshKey: 'pelvis_coxae',
        desc: 'Cincin kokoh penyalur beban tubuh atas ke kedua tungkai bawah.',
      },
    ],
    5: [
      {
        id: 'offline-femur',
        slug: 'os-femur',
        nameId: 'Tulang Paha',
        nameLatin: 'Femur',
        meshKey: 'femur_r',
        desc: 'Tulang terpanjang dan terkuat pada tubuh manusia.',
      },
      {
        id: 'offline-tibia',
        slug: 'os-tibia',
        nameId: 'Tulang Kering',
        nameLatin: 'Tibia',
        meshKey: 'tibia_r',
        desc: 'Tulang utama penahan berat badan di tungkai bawah.',
      },
    ],
  };

  const regions: Region[] = EPITOME_REGIONS.map((ep, idx) => ({
    id: `offline-region-${idx}`,
    slug: slugs[idx],
    nameId: ep.name,
    nameLatin: ep.latinName,
    category: 'Osteologi',
    description: `${ep.name} (${ep.latinName}) — ${ep.boneCount} entri tulang.`,
    totalEntriesDisplay: ep.boneCount,
    sortOrder: idx + 1,
    meshGroupKey: meshGroupKeys[idx],
    cameraPosition: [0, 0.2, 5.5],
    cameraTarget: [0, 0, 0],
    calloutPosition: [0, 0, 0],
    calloutSide: sides[idx],
    structures: (starterStructures[idx] || []).map((st, sIdx) => {
      const lp = localProg[st.id];
      return {
        id: st.id,
        regionId: `offline-region-${idx}`,
        slug: st.slug,
        nameId: st.nameId,
        nameLatin: st.nameLatin,
        boneType: 'Osteologi',
        side: 'Mediana / Bilateral',
        description: st.desc,
        clinicalNotes: 'Tersedia penuh dalam mode offline. Sinkronkan saat online untuk catatan kelas dosen.',
        articulation: 'Lihat detail 3D & penanda TA2 pada panel.',
        meshKey: st.meshKey,
        cameraPosition: [0, 0.2, 3.2],
        cameraTarget: [0, 0, 0],
        isFeaturedComplex: idx === 3,
        sortOrder: sIdx + 1,
        landmarks: [],
        userProgress: lp
          ? {
              id: `lp-${st.id}`,
              userId: 'offline-guest',
              structureId: st.id,
              status: lp.status,
              isBookmarked: lp.isBookmarked,
              personalNotes: lp.personalNotes,
              updatedAt: lp.updatedAt,
            }
          : null,
      };
    }),
  }));

  return {
    regions,
    summary: {
      regionCount: 6,
      totalEntriesDisplay: 199,
      interactiveStructureCount: regions.reduce((acc, r) => acc + r.structures.length, 0),
    },
  };
}
