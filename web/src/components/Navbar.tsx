import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Box,
  Check,
  ChevronDown,
  Compass,
  GraduationCap,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  Maximize,
  Minimize,
  RefreshCw,
} from 'lucide-react';
import { ClassroomInfo, User } from '../types/anatomy';
import { apiRequest } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { getCustomServerUrl, setCustomServerUrl } from '../lib/offlineStore';

export type ActiveTab = 'atlas' | 'studio' | 'practicum' | 'progress' | 'lecturer';

interface NavbarProps {
  user: User;
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  onOpenHelp: () => void;
  onLogout: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  user,
  activeTab,
  onTabChange,
  onOpenHelp,
  onLogout,
}) => {
  const {
    selectClassroom,
    joinClassByCode,
    isOnline,
    isOfflineGuest,
    pendingSyncCount,
    syncing,
    syncNow,
  } = useAuth();
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [netMenuOpen, setNetMenuOpen] = useState(false);
  const [serverInput, setServerInput] = useState(() => getCustomServerUrl());
  const [classMenuOpen, setClassMenuOpen] = useState(false);
  const [activeClasses, setActiveClasses] = useState<ClassroomInfo[]>([]);
  const [loadingClasses, setLoadingClasses] = useState(false);
  const [switchingClass, setSwitchingClass] = useState(false);
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [joinCodeError, setJoinCodeError] = useState<string | null>(null);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement
        .requestFullscreen?.()
        .then(() => setIsFullscreen(true))
        .catch(() => {});
    } else {
      document
        .exitFullscreen?.()
        .then(() => setIsFullscreen(false))
        .catch(() => {});
    }
  };

  const openClassPicker = async () => {
    const nextOpen = !classMenuOpen;
    setClassMenuOpen(nextOpen);
    if (nextOpen) {
      setLoadingClasses(true);
      try {
        const res = await apiRequest<{ classrooms: ClassroomInfo[] }>('/classes/active');
        setActiveClasses(res.classrooms);
      } finally {
        setLoadingClasses(false);
      }
    }
  };

  useEffect(() => {
    if (!classMenuOpen) return;
    const closeOnEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setClassMenuOpen(false);
    };
    window.addEventListener('keydown', closeOnEsc);
    return () => window.removeEventListener('keydown', closeOnEsc);
  }, [classMenuOpen]);

  const handleSelectClass = async (classroomId: string) => {
    setSwitchingClass(true);
    setJoinCodeError(null);
    try {
      await selectClassroom(classroomId);
      setClassMenuOpen(false);
    } catch (err) {
      setJoinCodeError(err instanceof Error ? err.message : 'Gagal pindah kelas.');
    } finally {
      setSwitchingClass(false);
    }
  };

  const handleJoinByCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinCodeInput.trim()) return;
    setSwitchingClass(true);
    setJoinCodeError(null);
    try {
      await joinClassByCode(joinCodeInput.trim().toUpperCase());
      setJoinCodeInput('');
      setClassMenuOpen(false);
    } catch (err) {
      setJoinCodeError(err instanceof Error ? err.message : 'Kode kelas tidak valid.');
    } finally {
      setSwitchingClass(false);
    }
  };

  const roleLabel =
    user.role === 'ADMIN'
      ? 'Admin'
      : user.role === 'LECTURER'
        ? 'Dokter / Dosen'
        : user.role === 'STUDENT'
          ? 'Mahasiswa'
          : 'Guest';

  const isStaff = user.role === 'LECTURER' || user.role === 'ADMIN';
  const showProgressTab = !isStaff && !isOfflineGuest && isOnline && user.role !== 'GUEST';

  const navItems: { id: ActiveTab; label: string; icon: React.ReactNode }[] = [
    { id: 'atlas', label: 'Atlas 3D', icon: <Compass className="h-4 w-4" /> },
    { id: 'studio', label: 'Studio 3D', icon: <Box className="h-4 w-4" /> },
    { id: 'practicum', label: 'Praktikum', icon: <GraduationCap className="h-4 w-4" /> },
    ...(isStaff
      ? [
          {
            id: 'lecturer' as ActiveTab,
            label: user.role === 'ADMIN' ? 'Panel Admin' : 'Panel Dokter',
            icon: <LayoutDashboard className="h-4 w-4" />,
          },
        ]
      : showProgressTab
        ? [{ id: 'progress' as ActiveTab, label: 'Progres', icon: <BarChart3 className="h-4 w-4" /> }]
        : []),
  ];

  return (
    <header className="sticky top-0 z-40 flex h-14 w-full max-w-[100vw] items-center justify-between gap-2 overflow-visible border-b border-white/10 bg-botanical-900 px-3 text-white shadow-sm sm:h-16 sm:px-6">
      {/* Left Brand */}
      <div className="flex min-w-0 shrink items-center gap-2">
        <button
          type="button"
          onClick={() => onTabChange('atlas')}
          className="flex min-w-0 items-center gap-2 text-left focus:outline-none"
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-cyanGlow-400/30 bg-botanical-800 shadow-inner sm:h-9 sm:w-9">
            <svg viewBox="0 0 32 32" className="h-4 w-4 sm:h-5 sm:w-5" fill="none">
              <path
                d="M16 4C10.5 4 7 8 7 13C7 16.5 8.7 19.2 10.8 20.8L11.4 25C11.6 26.2 12.6 27 13.8 27H18.2C19.4 27 20.4 26.2 20.6 25L21.2 20.8C23.3 19.2 25 16.5 25 13C25 8 21.5 4 16 4Z"
                fill="#38D9C0"
                fillOpacity="0.22"
                stroke="#38D9C0"
                strokeWidth="1.6"
              />
              <circle cx="12.5" cy="13.5" r="1.8" fill="#38D9C0" />
              <circle cx="19.5" cy="13.5" r="1.8" fill="#38D9C0" />
              <path d="M13 22.5H19" stroke="#38D9C0" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="truncate font-serif text-sm font-semibold tracking-[0.11em] text-white sm:text-lg sm:tracking-[0.14em]">
                ANATOMICA
              </span>
              <span className="hidden rounded-md border border-white/15 bg-white/5 px-1.5 py-0.5 text-[10px] font-medium tracking-wider text-white/70 sm:inline-block">
                v1.0 3D
              </span>
            </div>
            <p className="hidden text-[9px] tracking-[0.26em] text-cyanGlow-400/80 sm:block">
              BELAJAR TUBUH 3D
            </p>
          </div>
        </button>
      </div>

      {/* Center Navigation Tabs (Desktop) */}
      <nav className="hidden h-full items-center gap-1 lg:flex" aria-label="Navigasi utama">
        {navItems.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onTabChange(item.id)}
              className={`relative flex h-full items-center gap-2 px-4 text-sm font-medium transition ${
                isActive ? 'text-white' : 'text-white/65 hover:text-white/95'
              }`}
            >
              <span className={isActive ? 'text-cyanGlow-400' : 'text-white/55'}>{item.icon}</span>
              <span>{item.label}</span>
              {isActive && (
                <span className="absolute bottom-0 left-3 right-3 h-[2.5px] rounded-t-full bg-cyanGlow-400" />
              )}
            </button>
          );
        })}
      </nav>

      {/* Right User, Student Active Class Picker & Utility Actions */}
      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
        {/* Mahasiswa Active Class Switcher (1-click pick any active class!) */}
        {user.role === 'STUDENT' && (
          <div className="relative">
            <button
              type="button"
              onClick={openClassPicker}
              className="flex items-center gap-1 rounded-lg border border-cyanGlow-400/35 bg-botanical-800/90 px-2 py-1 text-[11px] font-medium text-white transition hover:border-cyanGlow-400/70 sm:gap-1.5 sm:rounded-xl sm:px-2.5 sm:py-1.5 sm:text-xs"
            >
              <BookOpen className="h-3 w-3 shrink-0 text-cyanGlow-400 sm:h-3.5 sm:w-3.5" />
              <span className="max-w-[74px] truncate sm:max-w-[140px]">
                {user.classroom ? `${user.classroom.code}` : 'Kelas'}
              </span>
              <ChevronDown className="h-3 w-3 shrink-0 text-white/60 sm:h-3.5 sm:w-3.5" />
            </button>

            {classMenuOpen && (
              <div className="fixed left-3 right-3 top-16 z-50 rounded-2xl border border-white/15 bg-botanical-950/95 p-3.5 text-white shadow-2xl backdrop-blur-xl sm:absolute sm:left-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-80">
                <p className="text-[10px] font-semibold uppercase tracking-widest text-cyanGlow-400">
                  MASUK KELAS DENGAN KODE
                </p>
                <form onSubmit={handleJoinByCode} className="mt-1.5 flex gap-1.5">
                  <input
                    type="text"
                    value={joinCodeInput}
                    onChange={(e) => {
                      setJoinCodeInput(e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ''));
                      setJoinCodeError(null);
                    }}
                    placeholder="Kode kelas (mis. ANAT-B)"
                    className="min-w-0 flex-1 rounded-lg border border-white/15 bg-white/10 px-2.5 py-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-white placeholder:text-white/40 outline-none focus:border-cyanGlow-400"
                  />
                  <button
                    type="submit"
                    disabled={switchingClass || !joinCodeInput.trim()}
                    className="rounded-lg bg-cyanGlow-400 px-3 py-1.5 text-xs font-bold text-botanical-950 transition hover:bg-cyanGlow-500 disabled:opacity-50"
                  >
                    Masuk
                  </button>
                </form>
                {joinCodeError && (
                  <p className="mt-1.5 text-[11px] text-rose-300">{joinCodeError}</p>
                )}

                <p className="mt-3.5 text-[10px] font-semibold uppercase tracking-widest text-white/60">
                  ATAU PILIH KELAS AKTIF
                </p>

                <div className="mt-2 max-h-56 space-y-1.5 overflow-y-auto">
                  {loadingClasses ? (
                    <p className="py-4 text-center text-xs text-white/60">Memuat kelas aktif...</p>
                  ) : activeClasses.length === 0 ? (
                    <p className="py-4 text-center text-xs text-white/60">
                      Belum ada kelas yang diaktifkan oleh dosen.
                    </p>
                  ) : (
                    activeClasses.map((cls) => {
                      const isCurrent = user.classroomId === cls.id;
                      return (
                        <button
                          key={cls.id}
                          type="button"
                          disabled={switchingClass}
                          onClick={() => handleSelectClass(cls.id)}
                          className={`flex w-full items-start justify-between gap-2 rounded-xl border p-2.5 text-left transition ${
                            isCurrent
                              ? 'border-cyanGlow-400/60 bg-cyanGlow-400/15'
                              : 'border-white/10 bg-white/5 hover:border-white/25 hover:bg-white/10'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="rounded bg-white/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-cyanGlow-400">
                                {cls.code}
                              </span>
                              <p className="truncate text-xs font-semibold text-white">
                                {cls.name}
                              </p>
                            </div>
                            {cls.description && (
                              <p className="mt-1 line-clamp-2 text-[11px] text-white/60">
                                {cls.description}
                              </p>
                            )}
                          </div>
                          {isCurrent && <Check className="mt-0.5 h-4 w-4 shrink-0 text-cyanGlow-400" />}
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        <div className="hidden items-center gap-2 text-right md:flex">
          <div>
            <p className="text-xs font-semibold leading-tight text-white/95">{user.fullName}</p>
            <p className="text-[11px] leading-tight text-white/55">
              {user.role === 'GUEST' ? (
                <span>Akses Offline · Lokal</span>
              ) : (
                <>
                  {user.role === 'STUDENT' && user.classroom
                    ? user.classroom.code
                    : user.institution}{' '}
                  ·{' '}
                  <span
                    className={
                      user.role === 'ADMIN'
                        ? 'text-violet-300'
                        : user.role === 'LECTURER'
                          ? 'text-amber-300'
                          : 'text-cyanGlow-400'
                    }
                  >
                    {roleLabel}
                  </span>
                </>
              )}
            </p>
          </div>
        </div>

        {user.role !== 'STUDENT' && (
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold md:hidden ${
              user.role === 'ADMIN'
                ? 'bg-violet-400/20 text-violet-200'
                : user.role === 'LECTURER'
                  ? 'bg-amber-400/20 text-amber-200'
                  : 'bg-white/15 text-white/85'
            }`}
          >
            {roleLabel}
          </span>
        )}

        {/* Compact Online / Offline + Sync Status Pill */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setNetMenuOpen((p) => !p)}
            title={
              isOfflineGuest
                ? 'Mode Offline — klik untuk sinkron / atur server'
                : isOnline
                  ? 'Terhubung Online ke Server & PostgreSQL'
                  : 'Mode Offline — perubahan disimpan lokal'
            }
            className={`flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-[11px] font-medium transition sm:h-8 ${
              isOnline && !isOfflineGuest
                ? 'border-white/12 bg-white/5 text-emerald-300 hover:bg-white/10'
                : 'border-white/15 bg-white/5 text-amber-200/90 hover:bg-white/10'
            }`}
          >
            {syncing ? (
              <RefreshCw className="h-3 w-3 animate-spin" />
            ) : (
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  isOnline && !isOfflineGuest ? 'bg-emerald-400' : 'bg-amber-300'
                }`}
              />
            )}
            <span className="hidden sm:inline">
              {isOfflineGuest ? 'Offline' : isOnline ? 'Online' : 'Offline'}
            </span>
            {pendingSyncCount > 0 && (
              <span className="rounded-full bg-amber-300 px-1 text-[9px] font-bold text-botanical-950">
                {pendingSyncCount}
              </span>
            )}
          </button>

          {netMenuOpen && (
            <div className="fixed left-3 right-3 top-14 z-50 rounded-2xl border border-white/15 bg-botanical-900 p-3.5 text-left shadow-2xl sm:absolute sm:left-auto sm:right-0 sm:top-10 sm:w-72">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-white">
                  {isOfflineGuest
                    ? 'Mode Belajar Offline'
                    : isOnline
                      ? 'Terhubung ke Server'
                      : 'Sedang Offline'}
                </span>
                <button
                  type="button"
                  disabled={syncing}
                  onClick={() => void syncNow()}
                  className="inline-flex items-center gap-1 rounded-lg bg-cyanGlow-400/20 px-2 py-1 text-[10px] font-semibold text-cyanGlow-400 hover:bg-cyanGlow-400/30 disabled:opacity-50"
                >
                  <RefreshCw className={`h-3 w-3 ${syncing ? 'animate-spin' : ''}`} />
                  Sinkronkan
                </button>
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-white/65">
                {pendingSyncCount > 0
                  ? `${pendingSyncCount} perubahan catatan/progres menunggu sinkron ke PostgreSQL.`
                  : 'Model 3D, 199 tulang, 69 penanda bahu & OSPE aktif penuh baik offline maupun online.'}
              </p>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setCustomServerUrl(serverInput);
                  void syncNow();
                  setNetMenuOpen(false);
                }}
                className="mt-3 space-y-1.5 border-t border-white/10 pt-2.5"
              >
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-white/55">
                  Alamat Server Online (Opsional)
                </label>
                <input
                  type="url"
                  value={serverInput}
                  onChange={(e) => setServerInput(e.target.value)}
                  placeholder="Default otomatis (atau http://localhost:4010)"
                  className="w-full rounded-lg border border-white/15 bg-botanical-950/80 px-2.5 py-1.5 text-[11px] text-white outline-none focus:border-cyanGlow-400"
                />
                <div className="flex gap-1.5">
                  <button
                    type="submit"
                    className="flex-1 rounded-lg bg-cyanGlow-400 py-1.5 text-[11px] font-bold text-botanical-950"
                  >
                    Simpan & Cek
                  </button>
                  {serverInput && (
                    <button
                      type="button"
                      onClick={() => {
                        setServerInput('');
                        setCustomServerUrl('');
                        void syncNow();
                        setNetMenuOpen(false);
                      }}
                      className="rounded-lg border border-white/15 px-2.5 py-1.5 text-[11px] text-white/75"
                    >
                      Reset
                    </button>
                  )}
                </div>
              </form>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onOpenHelp}
          title="Panduan & pintasan keyboard"
          className="flex h-7 w-7 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white/80 transition hover:border-cyanGlow-400/50 hover:text-white sm:h-8 sm:w-8"
        >
          <HelpCircle className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
        </button>

        <button
          type="button"
          onClick={toggleFullscreen}
          title="Mode layar penuh"
          className="hidden h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-white/80 transition hover:border-cyanGlow-400/50 hover:text-white sm:flex"
        >
          {isFullscreen ? <Minimize className="h-4 w-4" /> : <Maximize className="h-4 w-4" />}
        </button>

        <button
          type="button"
          onClick={onLogout}
          title="Keluar akun"
          className="flex h-7 w-7 items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-white/5 text-xs font-medium text-white/80 transition hover:border-rose-400/50 hover:bg-rose-500/15 hover:text-rose-200 sm:h-8 sm:w-auto sm:px-2.5"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Keluar</span>
        </button>
      </div>
    </header>
  );
};
