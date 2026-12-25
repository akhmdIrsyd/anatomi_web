import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { User } from '../types/anatomy';
import {
  apiRequest,
  checkServerOnline,
  flushOfflineQueue,
  getStoredToken,
  isOfflineGuestSession,
  setStoredToken,
} from '../lib/api';
import {
  getCachedUser,
  getSyncQueue,
  OFFLINE_GUEST_USER,
  setCachedUser,
} from '../lib/offlineStore';

interface RegisterPayload {
  email: string;
  password: string;
  fullName: string;
  role: 'STUDENT' | 'GENERAL';
  classCode?: string;
  identifierNumber?: string;
  institution?: string;
  cohort?: string;
}

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  isOnline: boolean;
  isOfflineGuest: boolean;
  pendingSyncCount: number;
  syncing: boolean;
  login: (email: string, password: string, classCode?: string) => Promise<void>;
  register: (payload: RegisterPayload) => Promise<void>;
  enterOfflineMode: () => void;
  selectClassroom: (classroomId: string) => Promise<void>;
  joinClassByCode: (classCode: string) => Promise<void>;
  refreshUser: () => Promise<void>;
  syncNow: () => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isOnline, setIsOnline] = useState(true);
  const [pendingSyncCount, setPendingSyncCount] = useState(() => getSyncQueue().length);
  const [syncing, setSyncing] = useState(false);

  const refreshUser = useCallback(async () => {
    const res = await apiRequest<{ user: User }>('/auth/me');
    setUser(res.user);
    setCachedUser(res.user);
    setIsOnline(true);
  }, []);

  const syncNow = useCallback(async () => {
    setSyncing(true);
    try {
      const ok = await checkServerOnline();
      setIsOnline(ok);
      if (ok) {
        await flushOfflineQueue();
        setPendingSyncCount(getSyncQueue().length);
        if (getStoredToken() && !isOfflineGuestSession()) {
          await refreshUser().catch(() => {});
        }
      }
    } finally {
      setSyncing(false);
    }
  }, [refreshUser]);

  // Initial session hydration (supports Offline Auto-Resume!)
  useEffect(() => {
    const token = getStoredToken();
    const cached = getCachedUser();

    if (!token) {
      setLoading(false);
      void checkServerOnline().then(setIsOnline);
      return;
    }

    if (token === 'OFFLINE_LOCAL_SESSION') {
      setUser(cached || OFFLINE_GUEST_USER);
      setLoading(false);
      void checkServerOnline().then(setIsOnline);
      return;
    }

    refreshUser()
      .then(() => {
        void flushOfflineQueue().then(() => setPendingSyncCount(getSyncQueue().length));
      })
      .catch((err) => {
        const isAuthRejected =
          err instanceof Error &&
          /sesi|token|tidak valid|login ulang|nonaktif|unauthorized/i.test(err.message);
        if (isAuthRejected) {
          setStoredToken(null);
          setCachedUser(null);
          setUser(null);
        } else if (cached) {
          // Network/server unreachable -> seamlessly continue in Offline Mode with cached profile!
          setUser(cached);
          setIsOnline(false);
        } else {
          setIsOnline(false);
        }
      })
      .finally(() => setLoading(false));
  }, [refreshUser]);

  // Listen to browser online/offline & sync queue events + periodic reconnect check
  useEffect(() => {
    const onNetStatus = (e: Event) => {
      const detail = (e as CustomEvent<{ online: boolean }>).detail;
      if (typeof detail?.online === 'boolean') setIsOnline(detail.online);
    };
    const onSyncChange = () => setPendingSyncCount(getSyncQueue().length);
    const onOnline = () => void syncNow();
    const onOffline = () => setIsOnline(false);

    window.addEventListener('anatomica:net-status', onNetStatus);
    window.addEventListener('anatomica:sync-change', onSyncChange);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    const interval = window.setInterval(() => {
      if (!isOnline || getSyncQueue().length > 0) {
        void syncNow();
      }
    }, 25000);

    return () => {
      window.removeEventListener('anatomica:net-status', onNetStatus);
      window.removeEventListener('anatomica:sync-change', onSyncChange);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.clearInterval(interval);
    };
  }, [isOnline, syncNow]);

  const login = async (email: string, password: string, classCode?: string) => {
    const res = await apiRequest<{ token: string; user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        email,
        password,
        ...(classCode?.trim() ? { classCode: classCode.trim().toUpperCase() } : {}),
      }),
    });
    setStoredToken(res.token);
    setCachedUser(res.user);
    setUser(res.user);
    setIsOnline(true);
    void flushOfflineQueue().then(() => setPendingSyncCount(getSyncQueue().length));
  };

  const register = async (payload: RegisterPayload) => {
    const res = await apiRequest<{ token: string; user: User }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setStoredToken(res.token);
    setCachedUser(res.user);
    setUser(res.user);
    setIsOnline(true);
  };

  const enterOfflineMode = () => {
    setStoredToken('OFFLINE_LOCAL_SESSION');
    setCachedUser(OFFLINE_GUEST_USER);
    setUser(OFFLINE_GUEST_USER);
  };

  const selectClassroom = async (classroomId: string) => {
    const res = await apiRequest<{ user: User }>('/classes/select', {
      method: 'PUT',
      body: JSON.stringify({ classroomId }),
    });
    setUser(res.user);
    setCachedUser(res.user);
  };

  const joinClassByCode = async (classCode: string) => {
    const res = await apiRequest<{ user: User }>('/classes/select', {
      method: 'PUT',
      body: JSON.stringify({ classCode: classCode.trim().toUpperCase() }),
    });
    setUser(res.user);
    setCachedUser(res.user);
  };

  const logout = () => {
    setStoredToken(null);
    setCachedUser(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isOnline,
        isOfflineGuest: isOfflineGuestSession(),
        pendingSyncCount,
        syncing,
        login,
        register,
        enterOfflineMode,
        selectClassroom,
        joinClassByCode,
        refreshUser,
        syncNow,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
