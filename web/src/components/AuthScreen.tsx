import React, { useState } from 'react';
import { ArrowRight, BookOpen, GraduationCap, KeyRound, ShieldCheck, Stethoscope, Users, WifiOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { UserRole } from '../types/anatomy';

export const AuthScreen: React.FC = () => {
  const { login, register, enterOfflineMode, isOnline } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [registerRole, setRegisterRole] = useState<'STUDENT' | 'GENERAL'>('STUDENT');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [classCode, setClassCode] = useState('');
  const [loginClassCode, setLoginClassCode] = useState('');
  const [identifierNumber, setIdentifierNumber] = useState('');
  const [institution, setInstitution] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login(email, password, loginClassCode.trim() || undefined);
      } else {
        await register({
          email,
          password,
          fullName,
          role: registerRole,
          classCode: registerRole === 'STUDENT' ? classCode.trim().toUpperCase() : undefined,
          identifierNumber: identifierNumber.trim() || undefined,
          institution: institution.trim() || undefined,
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memproses autentikasi.');
    } finally {
      setSubmitting(false);
    }
  };

  const loginDemo = async (demoRole: UserRole) => {
    setMode('login');
    setError(null);
    const creds: Record<UserRole, { email: string; pass: string }> = {
      STUDENT: { email: 'mahasiswa@anatomica.ac.id', pass: 'mahasiswa123' },
      GENERAL: { email: 'umum@anatomica.ac.id', pass: 'umum123' },
      LECTURER: { email: 'dosen@anatomica.ac.id', pass: 'dosen123' },
    };
    const { email: demoEmail, pass: demoPass } = creds[demoRole];
    setEmail(demoEmail);
    setPassword(demoPass);
    setSubmitting(true);
    try {
      await login(demoEmail, demoPass);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal masuk akun demo.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen w-full flex-col lg:flex-row">
      {/* Left Hero Brand Panel */}
      <div className="viewport-radial relative flex flex-col justify-between overflow-hidden px-6 py-8 text-white lg:w-[50%] lg:px-14 lg:py-12">
        <svg
          aria-hidden="true"
          viewBox="0 0 500 500"
          className="pointer-events-none absolute -right-24 -top-24 h-[440px] w-[440px] opacity-20"
        >
          <circle cx="250" cy="250" r="220" fill="none" stroke="#38d9c0" strokeWidth="0.9" />
          <circle cx="250" cy="250" r="160" fill="none" stroke="#38d9c0" strokeWidth="0.7" strokeDasharray="4 8" />
          <circle cx="250" cy="250" r="95" fill="none" stroke="#38d9c0" strokeWidth="0.6" />
        </svg>

        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyanGlow-400/35 bg-botanical-800/90">
            <Stethoscope className="h-5 w-5 text-cyanGlow-400" />
          </div>
          <div>
            <p className="font-serif text-xl font-semibold tracking-[0.14em] text-white">ANATOMICA</p>
            <p className="text-[10px] tracking-[0.26em] text-cyanGlow-400/80">BELAJAR TUBUH MANUSIA 3D</p>
          </div>
        </div>

        <div className="relative z-10 my-8 max-w-lg lg:my-0">
          <div className="mb-4 flex items-center gap-2.5">
            <span className="h-[1.5px] w-7 bg-gold-500" />
            <span className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-200/90">
              BELAJAR ANATOMI 3D · MAHASISWA & UMUM
            </span>
          </div>
          <h1 className="font-serif text-3xl font-medium leading-tight text-white sm:text-4xl lg:text-[42px]">
            Kenali rangka tubuh manusia dalam 3D — mudah dipahami siapa saja.
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-white/75 sm:text-[15px]">
            Terbuka untuk <strong>Mahasiswa</strong> (bergabung ke kelas aktif dengan kode kelas dari dosen) maupun <strong>Peserta Umum</strong> yang ingin belajar mandiri menggunakan kerangka CT 3D nyata.
          </p>

          <div className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-white/10 bg-white/5 p-3.5 backdrop-blur-sm">
              <BookOpen className="mb-2 h-4 w-4 text-cyanGlow-400" />
              <p className="text-xs font-semibold text-white">Full 3D Nyata</p>
              <p className="mt-0.5 text-[11px] text-white/60">242 tulang CT + mode X-Ray & Isolasi</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 p-3.5 backdrop-blur-sm">
              <Users className="mb-2 h-4 w-4 text-cyanGlow-400" />
              <p className="text-xs font-semibold text-white">Kelas Aktif & Umum</p>
              <p className="mt-0.5 text-[11px] text-white/60">Mahasiswa pakai kode kelas, umum langsung belajar</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 p-3.5 backdrop-blur-sm">
              <ShieldCheck className="mb-2 h-4 w-4 text-cyanGlow-400" />
              <p className="text-xs font-semibold text-white">Panel Dosen</p>
              <p className="mt-0.5 text-[11px] text-white/60">Kelola kelas aktif, user, materi & kuis</p>
            </div>
          </div>
        </div>

        <p className="relative z-10 text-xs text-white/45">
          BodyParts3D · DBCLS · PostgreSQL · Docker · Three.js
        </p>
      </div>

      {/* Right Auth Form Panel */}
      <div className="flex flex-1 items-center justify-center bg-ivory-100 px-5 py-10 sm:px-10">
        <div className="w-full max-w-md">
          <div className="mb-6 flex rounded-xl border border-ivory-300 bg-ivory-200/70 p-1">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`flex-1 rounded-lg py-2 text-sm font-medium transition ${
                mode === 'login'
                  ? 'bg-white text-botanical-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Masuk
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`flex-1 rounded-lg py-2 text-sm font-medium transition ${
                mode === 'register'
                  ? 'bg-white text-botanical-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Daftar Akun
            </button>
          </div>

          <div className="rounded-2xl border border-ivory-300 bg-white p-6 shadow-sm sm:p-7">
            <h2 className="font-serif text-2xl font-semibold text-botanical-900">
              {mode === 'login' ? 'Selamat datang kembali' : 'Daftar Akun Baru'}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {mode === 'login'
                ? 'Masuk sebagai Mahasiswa, Umum, atau Dosen.'
                : 'Pilih jalur pendaftaran Mahasiswa (dengan kode kelas) atau Umum.'}
            </p>

            {error && (
              <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              {mode === 'register' && (
                <>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
                      Daftar Sebagai
                    </label>
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          setRegisterRole('STUDENT');
                          setError(null);
                        }}
                        className={`rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition ${
                          registerRole === 'STUDENT'
                            ? 'border-botanical-700 bg-botanical-900/5 text-botanical-900 ring-1 ring-botanical-700'
                            : 'border-ivory-300 text-slate-600 hover:bg-ivory-50'
                        }`}
                      >
                        <div className="flex items-center gap-1.5">
                          <GraduationCap className="h-3.5 w-3.5" />
                          <span>Mahasiswa</span>
                        </div>
                        <span className="mt-0.5 block text-[11px] font-normal text-slate-500">
                          Wajib pakai kode kelas
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setRegisterRole('GENERAL');
                          setError(null);
                        }}
                        className={`rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition ${
                          registerRole === 'GENERAL'
                            ? 'border-botanical-700 bg-botanical-900/5 text-botanical-900 ring-1 ring-botanical-700'
                            : 'border-ivory-300 text-slate-600 hover:bg-ivory-50'
                        }`}
                      >
                        <div className="flex items-center gap-1.5">
                          <Users className="h-3.5 w-3.5" />
                          <span>Umum</span>
                        </div>
                        <span className="mt-0.5 block text-[11px] font-normal text-slate-500">
                          Belajar mandiri tanpa kode
                        </span>
                      </button>
                    </div>
                  </div>

                  {registerRole === 'STUDENT' && (
                    <div className="rounded-xl border border-botanical-700/25 bg-botanical-900/[0.03] p-3.5">
                      <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-botanical-900">
                        <KeyRound className="h-3.5 w-3.5 text-botanical-700" />
                        <span>Kode Kelas Aktif (Wajib)</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={classCode}
                        onChange={(e) => setClassCode(e.target.value.toUpperCase())}
                        placeholder="Contoh: ANAT-A"
                        className="w-full rounded-xl border border-ivory-300 bg-white px-3.5 py-2 font-mono text-sm font-semibold uppercase tracking-wider text-botanical-900 outline-none focus:border-botanical-700 focus:ring-2 focus:ring-botanical-700/15"
                      />
                      <p className="mt-1.5 text-[11px] text-slate-500">
                        Masukkan kode kelas aktif yang diberikan dosen (contoh demo: <code className="rounded bg-ivory-200 px-1 font-mono text-botanical-900">ANAT-A</code> atau <code className="rounded bg-ivory-200 px-1 font-mono text-botanical-900">ANAT-B</code>).
                      </p>
                    </div>
                  )}

                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">Nama Lengkap</label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Nama lengkap Anda"
                      className="w-full rounded-xl border border-ivory-300 bg-ivory-50/50 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-botanical-700 focus:bg-white focus:ring-2 focus:ring-botanical-700/15"
                    />
                  </div>

                  {registerRole === 'STUDENT' ? (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-xs font-medium text-slate-700">NIM (Wajib)</label>
                        <input
                          type="text"
                          required
                          value={identifierNumber}
                          onChange={(e) => setIdentifierNumber(e.target.value)}
                          placeholder="2210211045"
                          className="w-full rounded-xl border border-ivory-300 bg-ivory-50/50 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-botanical-700 focus:bg-white focus:ring-2 focus:ring-botanical-700/15"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium text-slate-700">Kampus / Prodi</label>
                        <input
                          type="text"
                          value={institution}
                          onChange={(e) => setInstitution(e.target.value)}
                          placeholder="Opsional"
                          className="w-full rounded-xl border border-ivory-300 bg-ivory-50/50 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-botanical-700 focus:bg-white focus:ring-2 focus:ring-botanical-700/15"
                        />
                      </div>
                    </div>
                  ) : (
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-700">
                        Asal / Komunitas (opsional)
                      </label>
                      <input
                        type="text"
                        value={institution}
                        onChange={(e) => setInstitution(e.target.value)}
                        placeholder="Belajar Mandiri"
                        className="w-full rounded-xl border border-ivory-300 bg-ivory-50/50 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-botanical-700 focus:bg-white focus:ring-2 focus:ring-botanical-700/15"
                      />
                    </div>
                  )}
                </>
              )}

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@email.com"
                  className="w-full rounded-xl border border-ivory-300 bg-ivory-50/50 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-botanical-700 focus:bg-white focus:ring-2 focus:ring-botanical-700/15"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Password</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimal 6 karakter"
                  className="w-full rounded-xl border border-ivory-300 bg-ivory-50/50 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-botanical-700 focus:bg-white focus:ring-2 focus:ring-botanical-700/15"
                />
              </div>

              {mode === 'login' && (
                <div className="rounded-xl border border-ivory-300 bg-ivory-50/70 p-3">
                  <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-botanical-900">
                    <KeyRound className="h-3.5 w-3.5 text-botanical-700" />
                    <span>Kode Kelas Baru (Opsional · Khusus Mahasiswa)</span>
                  </label>
                  <input
                    type="text"
                    value={loginClassCode}
                    onChange={(e) =>
                      setLoginClassCode(e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ''))
                    }
                    placeholder="Contoh: ANAT-B (kosongkan jika tetap di kelas lama)"
                    className="w-full rounded-lg border border-ivory-300 bg-white px-3 py-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-botanical-900 outline-none focus:border-botanical-700"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-botanical-900 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-botanical-800 disabled:opacity-60"
              >
                <span>
                  {submitting
                    ? 'Memproses...'
                    : mode === 'login'
                      ? 'Mulai Jelajah 3D'
                      : registerRole === 'STUDENT'
                        ? 'Daftar Mahasiswa & Masuk Kelas'
                        : 'Daftar Umum & Mulai Belajar'}
                </span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            {/* Quick 1-Click Demo Login (3 Roles: Mahasiswa, Umum, Dosen) */}
            <div className="mt-6 border-t border-ivory-200 pt-4">
              <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Masuk Instan 1-Klik (Akun Demo)
              </p>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => loginDemo('STUDENT')}
                  className="rounded-xl border border-ivory-300 bg-ivory-50 px-2.5 py-2 text-left transition hover:border-botanical-600/60 hover:bg-white disabled:opacity-60"
                >
                  <p className="text-xs font-semibold text-botanical-900">Mahasiswa</p>
                  <p className="truncate text-[10px] text-slate-500">Kelas ANAT-A</p>
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => loginDemo('GENERAL')}
                  className="rounded-xl border border-ivory-300 bg-ivory-50 px-2.5 py-2 text-left transition hover:border-botanical-600/60 hover:bg-white disabled:opacity-60"
                >
                  <p className="text-xs font-semibold text-botanical-900">Umum</p>
                  <p className="truncate text-[10px] text-slate-500">Belajar Mandiri</p>
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => loginDemo('LECTURER')}
                  className="rounded-xl border border-ivory-300 bg-ivory-50 px-2.5 py-2 text-left transition hover:border-gold-500/70 hover:bg-white disabled:opacity-60"
                >
                  <p className="text-xs font-semibold text-botanical-900">Dosen</p>
                  <p className="truncate text-[10px] text-slate-500">Kelola Kelas</p>
                </button>
              </div>

              {/* Offline Mode Entry (100% Full 3D, 199 Bones, 69 Landmarks, 5 Modes & 8 Clinical Cases!) */}
              <button
                type="button"
                onClick={enterOfflineMode}
                className={`mt-3 flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left transition ${
                  !isOnline
                    ? 'border-amber-400 bg-amber-50 text-amber-950 hover:bg-amber-100/70'
                    : 'border-ivory-300 bg-white text-botanical-900 hover:border-teal-600'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <WifiOff className="h-4 w-4 shrink-0 text-teal-700" />
                  <div>
                    <p className="text-xs font-semibold">
                      Masuk Mode Offline {!isOnline ? '(Server Tidak Terjangkau)' : '(Tanpa Internet)'}
                    </p>
                    <p className="text-[10px] text-slate-500">
                      Atlas 3D (199 tulang), Kompleks Bahu (69 penanda), OSPE & Kasus Klinis tetap penuh
                    </p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-teal-700" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
