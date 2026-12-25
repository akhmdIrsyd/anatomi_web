import {
  buildOfflineFallbackAtlas,
  enqueueSyncOp,
  getCachedAtlas,
  getCachedQuizzes,
  getCustomServerUrl,
  getLocalProgressMap,
  getSyncQueue,
  removeSyncOp,
  saveLocalProgress,
  setCachedAtlas,
  setCachedQuizzes,
} from './offlineStore';
import { AtlasSummary, PracticumQuizListItem, Region } from '../types/anatomy';

const TOKEN_KEY = 'anatomica_auth_token';

const ENV_API_BASE = (import.meta.env.VITE_API_URL || '/api').trim().replace(/\/+$/, '');

export function getApiBase(): string {
  const custom = getCustomServerUrl();
  if (custom) {
    return custom.endsWith('/api') ? custom : `${custom}/api`;
  }
  return ENV_API_BASE;
}

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

export function isOfflineGuestSession(): boolean {
  return getStoredToken() === 'OFFLINE_LOCAL_SESSION';
}

async function fetchWithTimeout(url: string, init: RequestInit, timeoutMs = 6000): Promise<Response> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    window.clearTimeout(timer);
  }
}

export async function checkServerOnline(): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    // Note: in Electron with local Docker, navigator.onLine might be false when WiFi is off, so still ping localhost if custom/local!
    const base = getApiBase();
    if (!base.startsWith('/api') && !base.includes('localhost') && !base.includes('127.0.0.1')) {
      return false;
    }
  }
  try {
    const res = await fetchWithTimeout(`${getApiBase()}/health`, { method: 'GET' }, 3000);
    return res.ok;
  } catch {
    return false;
  }
}

function isNetworkFailure(err: unknown): boolean {
  if (err instanceof TypeError) return true;
  if (err instanceof DOMException && err.name === 'AbortError') return true;
  if (err instanceof Error && /network|fetch|abort|offline|failed/i.test(err.message)) return true;
  return false;
}

function buildOfflineProgressSummary() {
  const atlas = getCachedAtlas() || buildOfflineFallbackAtlas();
  const localProg = getLocalProgressMap();
  let totalStructures = 0;
  let totalViewed = 0;
  let totalMastered = 0;

  const regionBreakdown = atlas.regions.map((r) => {
    let viewed = 0;
    let mastered = 0;
    for (const s of r.structures) {
      const p = localProg[s.id] || s.userProgress;
      if (p?.status === 'MASTERED') {
        mastered++;
        viewed++;
      } else if (p?.status === 'VIEWED') {
        viewed++;
      }
    }
    totalStructures += r.structures.length;
    totalViewed += viewed;
    totalMastered += mastered;
    return {
      regionId: r.id,
      slug: r.slug,
      nameId: r.nameId,
      nameLatin: r.nameLatin,
      total: r.structures.length,
      viewed,
      mastered,
      percentage: r.structures.length ? Math.round((viewed / r.structures.length) * 100) : 0,
    };
  });

  const bookmarked: Array<{
    structureId: string;
    slug: string;
    nameId: string;
    nameLatin: string;
    regionName: string;
    updatedAt: string;
  }> = [];

  for (const r of atlas.regions) {
    for (const s of r.structures) {
      const p = localProg[s.id] || s.userProgress;
      if (p?.isBookmarked) {
        bookmarked.push({
          structureId: s.id,
          slug: s.slug,
          nameId: s.nameId,
          nameLatin: s.nameLatin,
          regionName: r.nameId,
          updatedAt: p.updatedAt || new Date().toISOString(),
        });
      }
    }
  }

  return {
    overview: {
      totalStructures,
      totalViewed,
      totalMastered,
      completionPercentage: totalStructures ? Math.round((totalViewed / totalStructures) * 100) : 0,
      quizAttemptsCount: 0,
      averageQuizScore: 0,
    },
    regionBreakdown,
    bookmarked,
    recentAttempts: [],
  };
}

export async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const method = (options.method || 'GET').toUpperCase();
  const isGuestOffline = token === 'OFFLINE_LOCAL_SESSION';

  // Local optimistic handling for PUT /progress/:id
  const progressMatch = method === 'PUT' ? path.match(/^\/progress\/([^/]+)$/) : null;
  if (progressMatch && typeof options.body === 'string') {
    try {
      const parsed = JSON.parse(options.body);
      saveLocalProgress(progressMatch[1], parsed);
    } catch {
      // ignore
    }
  }

  // If user explicitly chose Offline Guest mode, serve locally without network errors
  if (isGuestOffline) {
    if (method === 'GET' && path === '/atlas/regions') {
      return (getCachedAtlas() || buildOfflineFallbackAtlas()) as unknown as T;
    }
    if (method === 'GET' && path === '/practicum/quizzes') {
      return { quizzes: getCachedQuizzes() } as unknown as T;
    }
    if (method === 'GET' && path === '/progress/summary') {
      return buildOfflineProgressSummary() as unknown as T;
    }
    if (progressMatch) {
      return { progress: getLocalProgressMap()[progressMatch[1]] } as unknown as T;
    }
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'ngrok-skip-browser-warning': 'true',
    ...(options.headers as Record<string, string> | undefined),
  };

  if (token && !isGuestOffline) {
    headers.Authorization = `Bearer ${token}`;
  }

  try {
    const res = await fetchWithTimeout(
      `${getApiBase()}${path}`,
      { ...options, headers },
      method === 'GET' ? 5500 : 8000
    );

    if (!res.ok) {
      // If proxy returns 502/503/504 (backend unreachable), fall back to offline cache cleanly!
      if (res.status >= 502 && res.status <= 504) {
        throw new TypeError('Server tidak terjangkau (Offline).');
      }
      let message = 'Terjadi kesalahan pada server.';
      try {
        const data = await res.json();
        if (data?.error) message = data.error;
      } catch {
        // ignore json parse error
      }
      throw new Error(message);
    }

    const data = (await res.json()) as T;

    // Cache key GET payloads for offline usage
    if (method === 'GET' && path === '/atlas/regions') {
      setCachedAtlas(data as unknown as { regions: Region[]; summary: AtlasSummary });
    } else if (method === 'GET' && path === '/practicum/quizzes') {
      const payload = data as unknown as { quizzes?: PracticumQuizListItem[] };
      if (payload?.quizzes) setCachedQuizzes(payload.quizzes);
    }

    window.dispatchEvent(new CustomEvent('anatomica:net-status', { detail: { online: true } }));
    return data;
  } catch (err) {
    if (isNetworkFailure(err)) {
      window.dispatchEvent(new CustomEvent('anatomica:net-status', { detail: { online: false } }));

      if (method === 'GET' && path === '/atlas/regions') {
        return (getCachedAtlas() || buildOfflineFallbackAtlas()) as unknown as T;
      }
      if (method === 'GET' && path === '/practicum/quizzes') {
        return { quizzes: getCachedQuizzes() } as unknown as T;
      }
      if (method === 'GET' && path === '/progress/summary') {
        return buildOfflineProgressSummary() as unknown as T;
      }
      if (progressMatch && typeof options.body === 'string') {
        if (!isGuestOffline && token) {
          enqueueSyncOp({ path, method: 'PUT', body: options.body });
        }
        return { progress: getLocalProgressMap()[progressMatch[1]] } as unknown as T;
      }
    }
    throw err;
  }
}

export async function flushOfflineQueue(): Promise<{ synced: number; remaining: number }> {
  const token = getStoredToken();
  if (!token || token === 'OFFLINE_LOCAL_SESSION') {
    return { synced: 0, remaining: getSyncQueue().length };
  }

  const queue = getSyncQueue();
  if (queue.length === 0) return { synced: 0, remaining: 0 };

  let synced = 0;
  for (const op of queue) {
    try {
      const res = await fetchWithTimeout(
        `${getApiBase()}${op.path}`,
        {
          method: op.method,
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: op.body,
        },
        5000
      );
      if (res.ok || (res.status >= 400 && res.status < 500)) {
        removeSyncOp(op.id);
        if (res.ok) synced++;
      } else {
        break;
      }
    } catch {
      break;
    }
  }

  return { synced, remaining: getSyncQueue().length };
}

export async function downloadCsv(path: string, filename: string) {
  const token = getStoredToken();
  const res = await fetch(`${getApiBase()}${path}`, {
    headers: {
      'ngrok-skip-browser-warning': 'true',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  if (!res.ok) {
    throw new Error('Gagal mengunduh file ekspor.');
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
