import React, { createContext, useContext, useEffect, useState } from 'react';
import { User } from '../types/anatomy';
import { apiRequest, getStoredToken, setStoredToken } from '../lib/api';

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
  login: (email: string, password: string, classCode?: string) => Promise<void>;
  register: (payload: RegisterPayload) => Promise<void>;
  selectClassroom: (classroomId: string) => Promise<void>;
  joinClassByCode: (classCode: string) => Promise<void>;
  refreshUser: () => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = async () => {
    const res = await apiRequest<{ user: User }>('/auth/me');
    setUser(res.user);
  };

  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setLoading(false);
      return;
    }

    refreshUser()
      .catch(() => {
        setStoredToken(null);
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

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
    setUser(res.user);
  };

  const register = async (payload: RegisterPayload) => {
    const res = await apiRequest<{ token: string; user: User }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setStoredToken(res.token);
    setUser(res.user);
  };

  const selectClassroom = async (classroomId: string) => {
    const res = await apiRequest<{ user: User }>('/classes/select', {
      method: 'PUT',
      body: JSON.stringify({ classroomId }),
    });
    setUser(res.user);
  };

  const joinClassByCode = async (classCode: string) => {
    const res = await apiRequest<{ user: User }>('/classes/select', {
      method: 'PUT',
      body: JSON.stringify({ classCode: classCode.trim().toUpperCase() }),
    });
    setUser(res.user);
  };

  const logout = () => {
    setStoredToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{ user, loading, login, register, selectClassroom, joinClassByCode, refreshUser, logout }}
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
