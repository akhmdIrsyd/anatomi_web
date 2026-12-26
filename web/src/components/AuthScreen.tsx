import React, { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  KeyRound,
  ShieldCheck,
  Stethoscope,
  Users,
  WifiOff,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const AuthScreen: React.FC = () => {
  const { login, register, enterOfflineMode, isOnline } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');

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
          classCode: classCode.trim().toUpperCase(),
          identifierNumber: identifierNumber.trim(),
          institution: institution.trim() || undefined,
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memproses autentikasi.');
    } finally {
      setSubmitting(false);
    }
  };

  const loginDemo = async (demoRole: 'STUDENT' | 'LECTURER' | 'ADMIN') => {
    setMode('login');
    setError(null);
    const creds = {
      STUDENT: { email: 'mahasiswa@anatomica.ac.id', pass: 'mahasiswa123' },
      LECTURER: { email: 'dosen@anatomica.ac.id', pass: 'dosen123' },
      ADMIN: { email: 'admin@anatomica.ac.id', pass: 'admin123' },
    }[demoRole];
    setEmail(creds.email);
    setPassword(creds.pass);
    setSubmitting(true);
    try {
      await login(creds.email, creds.pass);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal masuk akun demo.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen w-full flex-col lg:flex-row">
      {/* Left Hero Brand Panel */}
      <div className="viewport-radial relative flex flex-col justify-between overflow-hidden px-6 py-8 text-white lg:w-[48%] lg:px-14 lg:py-12">
        <svg
          aria-hidden="true"
          viewBox="0 0 500 500"
          className="pointer-events-none absolute -right-24 -top-24 h-[440px] w-[440px] opacity-20"
        >
          <circle cx="250" cy="250" r="220" fill="none" stroke="#38d9c0" strokeWidth="0.9" />
          <circle
            cx="250"
            cy="250"
            r="160"
            fill="none"
            stroke="#38d9c0"
            strokeWidth="0.7"
            strokeDasharray="4 8"
          />
          <circle cx="250" cy="250" r="95" fill="none" stroke="#38d9c0" strokeWidth="0.6" />
        </svg>

        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyanGlow-400/35 bg-botanical-800/90">
            <Stethoscope className="h-5 w-5 text-cyanGlow-400" />
          </div>
          <div>
            <p className="font-serif text-xl font-semibold tracking-[0.14em] text-white">
              ANATOMICA
            </p>
            <p className="text-[10px] tracking-[0.26em] text-cyanGlow-400/80">
              ATLAS & PRAKTIKUM 3D
            </p>
          </div>
        </div>

        <div className="relative z-10 my-8 max-w-lg lg:my-0">
          <div className="mb-4 flex items-center gap-2.5">
            <span className="h-[1.5px] w-7 bg-gold-500" />
            <span className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-200/90">
              OSTEOLOGI 3D · ONLINE & OFFLINE
            </span>
          </div>
          <h1 className="font-serif text-3xl font-medium leading-tight text-white sm:text-4xl lg:text-[42px]">
            Atlas rangka 3D, kompleks bahu 69 penanda & praktikum OSPE.
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-white/75 sm:text-[15px]">
            Masuk sebagai <strong>Mahasiswa</strong> (dengan kode kelas),{' '}
            <strong>Dokter / Dosen</strong>, atau <strong>Admin</strong> — atau gunakan{' '}
            <strong>Mode Guest</strong> kapan saja walaupun offline atau server sedang bermasalah.
          </p>

          <div className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-white/10 bg-white/5 p-3.5 backdrop-blur-sm">
              <BookOpen className="mb-2 h-4 w-4 text-cyanGlow-400" />
              <p className="text-xs font-semibold text-white">199 Tulang · 69 TA2</p>
              <p className="mt-0.5 text-[11px] text-white/60">
                Atlas 3D, Kompleks Bahu, Studio & OSPE
              </p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 p-3.5 backdrop-blur-sm">
              <Users className="mb-2 h-4 w-4 text-cyanGlow-400" />
              <p className="text-xs font-semibold text-white">Dokter & Admin</p>
              <p className="mt-0.5 text-[11px] text-white/60">
                Kelola kelas, akun mahasiswa & reset password
              </p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 p-3.5 backdrop-blur-sm">
              <ShieldCheck className="mb-2 h-4 w-4 text-cyanGlow-400" />
              <p className="text-xs font-semibold text-white">Mode Guest Offline</p>
              <p className="mt-0.5 text-[11px] text-white/60">
                Semua fitur aktif lokal tanpa kirim ke dosen
              </p>
            </div>
          </div>
        </div>

        <p className="relative z-10 text-xs text-white/45">
          BodyParts3D · DBCLS · PostgreSQL · Three.js · Desktop & PWA
        </p>
      </div>

      {/* Right Auth Form Panel */}
      <div className="flex flex-1 items-center justify-center bg-ivory-100 px-5 py-10 sm:px-10">
        <div className="w-full max-w-md">
          <div className="mb-5 flex rounded-xl border border-ivory-300 bg-ivory-200/70 p-1">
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
              Daftar Mahasiswa
            </button>
          </div>

          <div className="rounded-2xl border border-ivory-300 bg-white p-6 shadow-sm sm:p-7">
            <h2 className="font-serif text-2xl font-semibold text-botanical-900">
              {mode === 'login' ? 'Selamat datang kembali' : 'Daftar Akun Mahasiswa'}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {mode === 'login'
                ? 'Masuk sebagai Mahasiswa, Dokter / Dosen, atau Admin.'
                : 'Masukkan NIM dan Kode Kelas aktif yang diberikan dokter/dosen.'}
            </p>

            {error && (
              <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              {mode === 'register' && (
                <>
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
                      Contoh kelas aktif demo:{' '}
                      <code className="rounded bg-ivory-200 px-1 font-mono text-botanical-900">
                        ANAT-A
                      </code>{' '}
                      atau{' '}
                      <code className="rounded bg-ivory-200 px-1 font-mono text-botanical-900">
                        ANAT-B
                      </code>
                      .
                    </p>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Nama Lengkap
                    </label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Nama lengkap mahasiswa"
                      className="w-full rounded-xl border border-ivory-300 bg-ivory-50/50 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-botanical-700 focus:bg-white"
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-700">
                        NIM (Wajib)
                      </label>
                      <input
                        type="text"
                        required
                        value={identifierNumber}
                        onChange={(e) => setIdentifierNumber(e.target.value)}
                        placeholder="2210211045"
                        className="w-full rounded-xl border border-ivory-300 bg-ivory-50/50 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-botanical-700 focus:bg-white"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-700">
                        Kampus / Prodi
                      </label>
                      <input
                        type="text"
                        value={institution}
                        onChange={(e) => setInstitution(e.target.value)}
                        placeholder="Opsional"
                        className="w-full rounded-xl border border-ivory-300 bg-ivory-50/50 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-botanical-700 focus:bg-white"
                      />
                    </div>
                  </div>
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
                  className="w-full rounded-xl border border-ivory-300 bg-ivory-50/50 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-botanical-700 focus:bg-white"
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
                  className="w-full rounded-xl border border-ivory-300 bg-ivory-50/50 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-botanical-700 focus:bg-white"
                />
              </div>

              {mode === 'login' && (
                <div className="rounded-xl border border-ivory-300 bg-ivory-50/70 p-3">
                  <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-botanical-900">
                    <KeyRound className="h-3.5 w-3.5 text-botanical-700" />
                    <span>Kode Kelas Baru (Opsional · Mahasiswa)</span>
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
                      ? 'Masuk ke Anatomica 3D'
                      : 'Daftar Mahasiswa & Masuk Kelas'}
                </span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            {/* Guest Mode: ALWAYS works offline or even when server has errors */}
            <div className="mt-5 border-t border-ivory-200 pt-4">
              <button
                type="button"
                onClick={enterOfflineMode}
                className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-3 text-left transition ${
                  !isOnline
                    ? 'border-amber-400 bg-amber-50 text-amber-950 hover:bg-amber-100/70'
                    : 'border-botanical-700/25 bg-teal-50/50 text-botanical-950 hover:border-teal-600 hover:bg-teal-50'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <WifiOff className="h-4 w-4 shrink-0 text-teal-700" />
                  <div>
                    <p className="text-xs font-bold">
                      Masuk sebagai Guest {!isOnline ? '(Server Offline)' : '(Offline / Tanpa Akun)'}
                    </p>
                    <p className="text-[10px] text-slate-600">
                      Akses penuh semua fitur 3D, OSPE & latihan — hasil lokal & tidak dikirim ke
                      dokter/dosen
                    </p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-teal-700" />
              </button>

              {/* Quick 1-Click Demo Login (Mahasiswa, Dokter/Dosen, Admin) */}
              <p className="mb-2 mt-4 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Masuk Instan Akun Demo (Online)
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
                  onClick={() => loginDemo('LECTURER')}
                  className="rounded-xl border border-ivory-300 bg-ivory-50 px-2.5 py-2 text-left transition hover:border-gold-500/70 hover:bg-white disabled:opacity-60"
                >
                  <p className="text-xs font-semibold text-botanical-900">Dokter</p>
                  <p className="truncate text-[10px] text-slate-500">Kelas & Mhs</p>
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => loginDemo('ADMIN')}
                  className="rounded-xl border border-ivory-300 bg-ivory-50 px-2.5 py-2 text-left transition hover:border-violet-500/70 hover:bg-white disabled:opacity-60"
                >
                  <p className="text-xs font-semibold text-botanical-900">Admin</p>
                  <p className="truncate text-[10px] text-slate-500">User & Kelas</p>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
