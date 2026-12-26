import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  Check,
  Copy,
  Download,
  Edit3,
  Eye,
  EyeOff,
  KeyRound,
  Plus,
  Power,
  Save,
  Search,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { ClassroomInfo, Region, UserRole } from '../types/anatomy';
import { apiRequest, downloadCsv } from '../lib/api';
import { useAuth } from '../context/AuthContext';

interface LecturerOverview {
  stats: {
    totalStudents: number;
    totalActiveClasses: number;
    totalClasses: number;
    totalQuizzes: number;
    totalStructures: number;
    totalAttempts: number;
    averageClassScore: number;
  };
  students: {
    id: string;
    fullName: string;
    email: string;
    role: UserRole;
    isActive: boolean;
    identifierNumber: string;
    institution: string;
    classroomId: string | null;
    classroomName: string | null;
    classroomCode: string | null;
    masteredCount: number;
    masteryPercent: number;
    attemptCount: number;
    averageScore: number | null;
    lastAttemptAt: string | null;
  }[];
  classrooms: ClassroomInfo[];
  quizzes: {
    id: string;
    title: string;
    description: string;
    durationMinutes: number;
    isPublished: boolean;
    regionName: string;
    classroomId: string | null;
    classroomCode: string | null;
    classroomName: string | null;
    questionCount: number;
    attemptCount: number;
  }[];
}

interface ManagedUser {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  isActive: boolean;
  identifierNumber: string;
  institution: string;
  classroomId: string | null;
  classroom: ClassroomInfo | null;
  attemptCount: number;
  createdAt: string;
}

interface LecturerViewProps {
  regions: Region[];
  onRefreshAtlas: () => Promise<void>;
}

export const LecturerView: React.FC<LecturerViewProps> = ({ regions, onRefreshAtlas }) => {
  const { user: currentUser } = useAuth();
  const isAdmin = currentUser?.role === 'ADMIN';
  const [subTab, setSubTab] = useState<'overview' | 'classes' | 'users' | 'materials' | 'quizzes'>(
    isAdmin ? 'users' : 'classes'
  );
  const [overview, setOverview] = useState<LecturerOverview | null>(null);
  const [managedUsers, setManagedUsers] = useState<ManagedUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [bannerMsg, setBannerMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Overview filter
  const [classFilterId, setClassFilterId] = useState<string>('ALL');

  // Class create state
  const [clsName, setClsName] = useState('');
  const [clsCode, setClsCode] = useState('');
  const [clsDesc, setClsDesc] = useState('');
  const [clsActive, setClsActive] = useState(true);
  const [creatingClass, setCreatingClass] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // User management state
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState<'ALL' | UserRole>('ALL');
  const [newUserOpen, setNewUserOpen] = useState(false);
  const [nuName, setNuName] = useState('');
  const [nuEmail, setNuEmail] = useState('');
  const [nuPassword, setNuPassword] = useState('');
  const [nuRole, setNuRole] = useState<UserRole>('STUDENT');
  const [nuIdNum, setNuIdNum] = useState('');
  const [nuClassId, setNuClassId] = useState('');
  const [creatingUser, setCreatingUser] = useState(false);

  // Edit user modal state
  const [editingUser, setEditingUser] = useState<ManagedUser | null>(null);
  const [euName, setEuName] = useState('');
  const [euRole, setEuRole] = useState<UserRole>('STUDENT');
  const [euIdNum, setEuIdNum] = useState('');
  const [euClassId, setEuClassId] = useState('');
  const [euActive, setEuActive] = useState(true);
  const [euNewPassword, setEuNewPassword] = useState('');
  const [savingUser, setSavingUser] = useState(false);

  const allStructures = useMemo(() => regions.flatMap((r) => r.structures), [regions]);

  // Material editor state
  const [selectedStructId, setSelectedStructId] = useState<string>(allStructures[0]?.id || '');
  const selectedStruct = allStructures.find((s) => s.id === selectedStructId) || allStructures[0];
  const [editNameId, setEditNameId] = useState('');
  const [editNameLatin, setEditNameLatin] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editArticulation, setEditArticulation] = useState('');
  const [editClinical, setEditClinical] = useState('');
  const [editModelUrl, setEditModelUrl] = useState('');
  const [savingStruct, setSavingStruct] = useState(false);

  // Create Quiz state
  const [quizTitle, setQuizTitle] = useState('');
  const [quizDesc, setQuizDesc] = useState('');
  const [quizRegionId, setQuizRegionId] = useState('');
  const [quizClassroomId, setQuizClassroomId] = useState('');
  const [quizClassFilterId, setQuizClassFilterId] = useState('ALL');
  const [quizDuration, setQuizDuration] = useState(10);
  const [qType, setQType] = useState<'IDENTIFY_3D' | 'MCQ'>('IDENTIFY_3D');
  const [qPrompt, setQPrompt] = useState('');
  const [qTargetStructId, setQTargetStructId] = useState(allStructures[0]?.id || '');
  const [qOptionsRaw, setQOptionsRaw] = useState('Pilihan A, Pilihan B, Pilihan C, Pilihan D');
  const [qCorrectMcq, setQCorrectMcq] = useState('Pilihan A');
  const [qExplanation, setQExplanation] = useState('');
  const [creatingQuiz, setCreatingQuiz] = useState(false);

  const showNotice = (text: string, type: 'ok' | 'err' = 'ok') => {
    setBannerMsg({ type, text });
    window.setTimeout(() => setBannerMsg(null), 4000);
  };

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [ovRes, usrRes] = await Promise.all([
        apiRequest<LecturerOverview>('/lecturer/overview'),
        apiRequest<{ users: ManagedUser[] }>('/lecturer/users'),
      ]);
      setOverview(ovRes);
      setManagedUsers(usrRes.users);
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Gagal memuat data.', 'err');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchAll();
  }, []);

  useEffect(() => {
    if (!selectedStruct) return;
    setEditNameId(selectedStruct.nameId);
    setEditNameLatin(selectedStruct.nameLatin);
    setEditDescription(selectedStruct.description);
    setEditArticulation(selectedStruct.articulation);
    setEditClinical(selectedStruct.clinicalNotes);
    setEditModelUrl(selectedStruct.modelUrl || '');
  }, [selectedStruct]);

  // ===== CLASS HANDLERS =====
  const generateRandomCode = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let suffix = '';
    for (let i = 0; i < 4; i++) suffix += chars[Math.floor(Math.random() * chars.length)];
    setClsCode(`ANAT-${suffix}`);
  };

  const handleCreateClass = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingClass(true);
    try {
      await apiRequest('/lecturer/classes', {
        method: 'POST',
        body: JSON.stringify({
          name: clsName,
          code: clsCode.trim().toUpperCase(),
          description: clsDesc,
          isActive: clsActive,
        }),
      });
      setClsName('');
      setClsCode('');
      setClsDesc('');
      setClsActive(true);
      await fetchAll();
      showNotice('Kelas baru berhasil dibuat.');
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Gagal membuat kelas.', 'err');
    } finally {
      setCreatingClass(false);
    }
  };

  const handleToggleClassActive = async (id: string) => {
    try {
      await apiRequest(`/lecturer/classes/${id}/toggle`, { method: 'PATCH' });
      await fetchAll();
      showNotice('Status aktif kelas diperbarui.');
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Gagal mengubah status kelas.', 'err');
    }
  };

  const handleDeleteClass = async (id: string, name: string) => {
    if (!window.confirm(`Hapus kelas "${name}"? Mahasiswa di dalamnya akan dilepas dari kelas ini.`)) return;
    try {
      await apiRequest(`/lecturer/classes/${id}`, { method: 'DELETE' });
      await fetchAll();
      showNotice(`Kelas "${name}" dihapus.`);
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Gagal menghapus kelas.', 'err');
    }
  };

  const handleCopyCode = (code: string) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopiedCode(code);
    window.setTimeout(() => setCopiedCode(null), 1800);
  };

  // ===== USER HANDLERS =====
  const openEditUser = (u: ManagedUser) => {
    setEditingUser(u);
    setEuName(u.fullName);
    setEuRole(u.role);
    setEuIdNum(u.identifierNumber);
    setEuClassId(u.classroomId || '');
    setEuActive(u.isActive);
    setEuNewPassword('');
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingUser(true);
    try {
      await apiRequest('/lecturer/users', {
        method: 'POST',
        body: JSON.stringify({
          fullName: nuName,
          email: nuEmail,
          password: nuPassword,
          role: nuRole,
          identifierNumber: nuIdNum,
          classroomId: nuRole === 'STUDENT' && nuClassId ? nuClassId : null,
          isActive: true,
        }),
      });
      setNuName('');
      setNuEmail('');
      setNuPassword('');
      setNuIdNum('');
      setNuClassId('');
      setNewUserOpen(false);
      await fetchAll();
      showNotice('Pengguna baru berhasil ditambahkan.');
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Gagal menambah pengguna.', 'err');
    } finally {
      setCreatingUser(false);
    }
  };

  const handleSaveEditUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    setSavingUser(true);
    try {
      await apiRequest(`/lecturer/users/${editingUser.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          fullName: euName,
          role: euRole,
          identifierNumber: euIdNum,
          classroomId: euRole === 'STUDENT' ? euClassId || null : null,
          isActive: euActive,
          ...(euNewPassword.trim() ? { newPassword: euNewPassword.trim() } : {}),
        }),
      });
      setEditingUser(null);
      await fetchAll();
      showNotice('Data pengguna berhasil diperbarui.');
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Gagal memperbarui pengguna.', 'err');
    } finally {
      setSavingUser(false);
    }
  };

  const handleQuickToggleUserActive = async (u: ManagedUser) => {
    try {
      await apiRequest(`/lecturer/users/${u.id}`, {
        method: 'PUT',
        body: JSON.stringify({ isActive: !u.isActive }),
      });
      await fetchAll();
      showNotice(`Akun ${u.fullName} ${!u.isActive ? 'diaktifkan' : 'dinonaktifkan'}.`);
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Gagal mengubah status akun.', 'err');
    }
  };

  const handleDeleteUser = async (u: ManagedUser) => {
    if (!window.confirm(`Hapus akun "${u.fullName}" (${u.email}) secara permanen?`)) return;
    try {
      await apiRequest(`/lecturer/users/${u.id}`, { method: 'DELETE' });
      await fetchAll();
      showNotice(`Akun "${u.fullName}" telah dihapus.`);
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Gagal menghapus akun.', 'err');
    }
  };

  // ===== STRUCTURE & QUIZ HANDLERS =====
  const handleSaveStructure = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStruct) return;
    setSavingStruct(true);
    try {
      await apiRequest(`/lecturer/structures/${selectedStruct.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          nameId: editNameId,
          nameLatin: editNameLatin,
          description: editDescription,
          articulation: editArticulation,
          clinicalNotes: editClinical,
          modelUrl: editModelUrl,
        }),
      });
      await onRefreshAtlas();
      showNotice(`Materi "${editNameId}" berhasil diperbarui.`);
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Gagal memperbarui materi.', 'err');
    } finally {
      setSavingStruct(false);
    }
  };

  const handleCreateQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingQuiz(true);
    try {
      const targetStruct = allStructures.find((s) => s.id === qTargetStructId);
      const options =
        qType === 'MCQ'
          ? qOptionsRaw
              .split(',')
              .map((o) => o.trim())
              .filter(Boolean)
          : undefined;

      await apiRequest('/lecturer/quizzes', {
        method: 'POST',
        body: JSON.stringify({
          title: quizTitle,
          description: quizDesc,
          regionId: quizRegionId || null,
          classroomId: quizClassroomId || null,
          durationMinutes: Number(quizDuration),
          isPublished: true,
          questions: [
            {
              questionType: qType,
              promptText: qPrompt,
              targetStructureId: targetStruct?.id || null,
              options,
              correctAnswer: qType === 'IDENTIFY_3D' ? targetStruct?.meshKey || 'sternum' : qCorrectMcq,
              explanation: qExplanation,
            },
          ],
        }),
      });

      setQuizTitle('');
      setQuizDesc('');
      setQuizClassroomId('');
      setQPrompt('');
      setQExplanation('');
      await fetchAll();
      showNotice('Kuis online kelas berhasil dipublikasikan.');
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Gagal membuat kuis.', 'err');
    } finally {
      setCreatingQuiz(false);
    }
  };

  const handleTogglePublish = async (quizId: string) => {
    await apiRequest(`/lecturer/quizzes/${quizId}/publish`, { method: 'PATCH' });
    await fetchAll();
  };

  const handleDeleteQuiz = async (quizId: string) => {
    await apiRequest(`/lecturer/quizzes/${quizId}`, { method: 'DELETE' });
    await fetchAll();
    showNotice('Paket kuis dihapus.');
  };

  const filteredOverviewStudents = useMemo(() => {
    if (!overview) return [];
    if (classFilterId === 'ALL') return overview.students;
    return overview.students.filter((s) => s.classroomId === classFilterId);
  }, [overview, classFilterId]);

  const selectedFilterClass = useMemo(
    () => overview?.classrooms.find((c) => c.id === classFilterId) || null,
    [overview, classFilterId]
  );

  const filteredOverviewStats = useMemo(() => {
    const count = filteredOverviewStudents.length;
    const withScores = filteredOverviewStudents.filter((s) => s.averageScore !== null);
    const avgScore =
      withScores.length > 0
        ? Math.round(
            withScores.reduce((acc, s) => acc + (s.averageScore || 0), 0) / withScores.length
          )
        : 0;
    const avgMastery =
      count > 0
        ? Math.round(
            filteredOverviewStudents.reduce((acc, s) => acc + s.masteryPercent, 0) / count
          )
        : 0;
    const totalAttempts = filteredOverviewStudents.reduce((acc, s) => acc + s.attemptCount, 0);
    return { count, avgScore, avgMastery, totalAttempts };
  }, [filteredOverviewStudents]);

  const filteredQuizzes = useMemo(() => {
    if (!overview) return [];
    if (quizClassFilterId === 'ALL') return overview.quizzes;
    if (quizClassFilterId === 'GLOBAL') return overview.quizzes.filter((q) => !q.classroomId);
    return overview.quizzes.filter((q) => q.classroomId === quizClassFilterId);
  }, [overview, quizClassFilterId]);

  const handleDownloadProgress = async () => {
    const qs = classFilterId !== 'ALL' ? `?classroomId=${encodeURIComponent(classFilterId)}` : '';
    const slug = selectedFilterClass?.code || 'semua-kelas';
    try {
      await downloadCsv(`/lecturer/export/progress${qs}`, `progres-nilai-${slug}.csv`);
      showNotice(`File progres-nilai-${slug}.csv berhasil diunduh.`);
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Gagal mengunduh file.', 'err');
    }
  };

  const handleDownloadGrades = async () => {
    const qs = classFilterId !== 'ALL' ? `?classroomId=${encodeURIComponent(classFilterId)}` : '';
    const slug = selectedFilterClass?.code || 'semua-kelas';
    try {
      await downloadCsv(`/lecturer/export/grades${qs}`, `rekap-kuis-${slug}.csv`);
      showNotice(`File rekap-kuis-${slug}.csv berhasil diunduh.`);
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Gagal mengunduh file.', 'err');
    }
  };

  const filteredManagedUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return managedUsers.filter((u) => {
      if (userRoleFilter !== 'ALL' && u.role !== userRoleFilter) return false;
      if (!q) return true;
      return (
        u.fullName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.identifierNumber.toLowerCase().includes(q) ||
        (u.classroom?.code || '').toLowerCase().includes(q)
      );
    });
  }, [managedUsers, userSearch, userRoleFilter]);

  const roleBadge = (role: UserRole) => {
    if (role === 'ADMIN') return 'bg-violet-50 text-violet-800 border-violet-200';
    if (role === 'LECTURER') return 'bg-amber-50 text-amber-800 border-amber-200';
    return 'bg-cyan-50 text-botanical-800 border-cyan-200';
  };

  const roleText = (role: UserRole) =>
    role === 'ADMIN' ? 'Admin' : role === 'LECTURER' ? 'Dokter / Dosen' : 'Mahasiswa';

  return (
    <div className="mx-auto w-full max-w-6xl flex-1 px-5 py-7 pb-24 sm:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="mb-1.5 flex items-center gap-2">
            <span className="h-[1.5px] w-5 bg-gold-500" />
            <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold-600">
              {isAdmin ? 'PANEL ADMINISTRATOR' : 'PANEL DOKTER / DOSEN'}
            </span>
          </div>
          <h1 className="font-serif text-3xl font-semibold text-botanical-900 sm:text-4xl">
            {isAdmin ? 'Kelola User, Kelas & Sistem' : 'Kelola Kelas, Akun Mahasiswa & Evaluasi'}
          </h1>
        </div>

        <button
          type="button"
          onClick={handleDownloadProgress}
          className="inline-flex w-fit items-center gap-2 rounded-xl border border-botanical-800 bg-botanical-900 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-botanical-800"
        >
          <Download className="h-4 w-4" />
          <span>
            Unduh Progres & Nilai {selectedFilterClass ? `(${selectedFilterClass.code})` : '(CSV)'}
          </span>
        </button>
      </div>

      {bannerMsg && (
        <div
          className={`mt-4 rounded-xl border px-4 py-3 text-sm font-medium ${
            bannerMsg.type === 'err'
              ? 'border-rose-200 bg-rose-50 text-rose-800'
              : 'border-emerald-200 bg-emerald-50 text-emerald-800'
          }`}
        >
          {bannerMsg.text}
        </div>
      )}

      {/* Sub-tabs */}
      <div className="mt-6 flex flex-wrap gap-2 border-b border-ivory-300 pb-3">
        {(
          [
            { id: 'classes', label: 'Kelola Kelas' },
            { id: 'users', label: isAdmin ? 'Kelola Semua User' : 'Akun Mahasiswa & Reset PW' },
            { id: 'overview', label: 'Progres & Nilai' },
            { id: 'materials', label: 'Materi Tulang' },
            { id: 'quizzes', label: 'Kuis Kelas (Online)' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id)}
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition sm:text-sm ${
              subTab === t.id
                ? 'bg-botanical-900 text-white shadow-xs'
                : 'border border-ivory-300 bg-white text-slate-600 hover:text-botanical-900'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* ================= TAB 1: KELOLA KELAS ================= */}
      {subTab === 'classes' && overview && !loading && (
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          {/* Left: Existing Classes List */}
          <div className="space-y-3 lg:col-span-7">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-xl font-semibold text-botanical-900">
                Daftar Kelas ({overview.stats.totalActiveClasses} aktif / {overview.stats.totalClasses} total)
              </h2>
            </div>

            {overview.classrooms.length === 0 ? (
              <div className="rounded-2xl border border-ivory-300 bg-white p-6 text-center text-sm text-slate-500">
                Belum ada kelas. Buat kelas pertama Anda di formulir sebelah kanan.
              </div>
            ) : (
              overview.classrooms.map((cls) => (
                <div
                  key={cls.id}
                  className={`rounded-2xl border bg-white p-4 transition ${
                    cls.isActive ? 'border-ivory-300' : 'border-ivory-200 bg-ivory-50/80 opacity-80'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            cls.isActive
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-slate-200 text-slate-600'
                          }`}
                        >
                          {cls.isActive ? 'Aktif' : 'Nonaktif'}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopyCode(cls.code)}
                          title="Salin kode kelas"
                          className="inline-flex items-center gap-1 rounded-lg border border-botanical-700/25 bg-botanical-900/5 px-2 py-0.5 font-mono text-xs font-bold text-botanical-900 hover:bg-botanical-900/10"
                        >
                          <span>{cls.code}</span>
                          {copiedCode === cls.code ? (
                            <Check className="h-3 w-3 text-emerald-600" />
                          ) : (
                            <Copy className="h-3 w-3 text-slate-500" />
                          )}
                        </button>
                        <span className="text-xs text-slate-500">
                          {cls.memberCount || 0} mahasiswa
                        </span>
                      </div>

                      <h3 className="mt-2 font-serif text-lg font-semibold text-botanical-900">
                        {cls.name}
                      </h3>
                      {cls.description && (
                        <p className="mt-0.5 text-xs text-slate-600">{cls.description}</p>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleToggleClassActive(cls.id)}
                        className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                          cls.isActive
                            ? 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
                            : 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                        }`}
                      >
                        <Power className="h-3.5 w-3.5" />
                        <span>{cls.isActive ? 'Nonaktifkan' : 'Aktifkan'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteClass(cls.id, cls.name)}
                        title="Hapus kelas"
                        className="rounded-xl border border-rose-200 p-2 text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Right: Create New Class Form */}
          <form
            onSubmit={handleCreateClass}
            className="h-fit space-y-4 rounded-2xl border border-ivory-300 bg-white p-5 lg:col-span-5"
          >
            <div className="flex items-center gap-2">
              <Plus className="h-4 w-4 text-botanical-800" />
              <h2 className="font-serif text-xl font-semibold text-botanical-900">
                Buat Kelas Baru
              </h2>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Nama Kelas</label>
              <input
                type="text"
                required
                value={clsName}
                onChange={(e) => setClsName(e.target.value)}
                placeholder="Misal: Anatomi Dasar — Kelas C"
                className="w-full rounded-xl border border-ivory-300 px-3.5 py-2 text-sm outline-none focus:border-botanical-700"
              />
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-700">Kode Kelas (Unik)</label>
                <button
                  type="button"
                  onClick={generateRandomCode}
                  className="text-[11px] font-semibold text-botanical-700 hover:underline"
                >
                  Acak Kode
                </button>
              </div>
              <input
                type="text"
                required
                value={clsCode}
                onChange={(e) => setClsCode(e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ''))}
                placeholder="ANAT-2026C"
                className="w-full rounded-xl border border-ivory-300 px-3.5 py-2 font-mono text-sm font-semibold uppercase tracking-wider outline-none focus:border-botanical-700"
              />
              <p className="mt-1 text-[11px] text-slate-500">
                Kode ini digunakan mahasiswa saat mendaftar atau bergabung ke kelas.
              </p>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Deskripsi (Opsional)
              </label>
              <textarea
                rows={2}
                value={clsDesc}
                onChange={(e) => setClsDesc(e.target.value)}
                placeholder="Jadwal atau fokus pembelajaran kelas..."
                className="w-full rounded-xl border border-ivory-300 p-3 text-sm outline-none focus:border-botanical-700"
              />
            </div>

            <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-ivory-200 bg-ivory-50 p-3">
              <input
                type="checkbox"
                checked={clsActive}
                onChange={(e) => setClsActive(e.target.checked)}
                className="h-4 w-4 accent-botanical-800"
              />
              <span className="text-xs font-semibold text-botanical-900">
                Tentukan kelas langsung AKTIF (bisa dipilih mahasiswa)
              </span>
            </label>

            <button
              type="submit"
              disabled={creatingClass}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-botanical-900 py-2.5 text-sm font-semibold text-white transition hover:bg-botanical-800 disabled:opacity-60"
            >
              <Plus className="h-4 w-4" />
              <span>{creatingClass ? 'Membuat...' : 'Simpan Kelas Baru'}</span>
            </button>
          </form>
        </div>
      )}

      {/* ================= TAB 2: PENGATURAN USER ================= */}
      {subTab === 'users' && overview && !loading && (
        <div className="mt-6 space-y-4">
          {/* Controls Header */}
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="flex flex-1 flex-wrap items-center gap-2">
              <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="Cari nama, email, NIM, kelas..."
                  className="w-full rounded-xl border border-ivory-300 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-botanical-700"
                />
              </div>

              {isAdmin && (
                <div className="flex flex-wrap gap-1">
                  {(['ALL', 'STUDENT', 'LECTURER', 'ADMIN'] as const).map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setUserRoleFilter(r)}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                        userRoleFilter === r
                          ? 'border-botanical-800 bg-botanical-900 text-white'
                          : 'border-ivory-300 bg-white text-slate-600 hover:text-botanical-900'
                      }`}
                    >
                      {r === 'ALL' ? 'Semua' : roleText(r)}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setNewUserOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-botanical-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-botanical-800"
            >
              <UserPlus className="h-4 w-4" />
              <span>
                {newUserOpen
                  ? 'Tutup Form'
                  : isAdmin
                    ? 'Tambah User Baru'
                    : 'Tambah Mahasiswa'}
              </span>
            </button>
          </div>

          {/* Collapsible Create User Form */}
          {newUserOpen && (
            <form
              onSubmit={handleCreateUser}
              className="grid gap-3 rounded-2xl border border-botanical-700/25 bg-white p-5 sm:grid-cols-3"
            >
              <div className="sm:col-span-3">
                <h3 className="font-serif text-lg font-semibold text-botanical-900">
                  {isAdmin
                    ? 'Tambah Pengguna Baru (Mahasiswa, Dokter/Dosen, atau Admin)'
                    : 'Tambah Akun Mahasiswa Baru'}
                </h3>
              </div>
              <input
                type="text"
                required
                value={nuName}
                onChange={(e) => setNuName(e.target.value)}
                placeholder="Nama Lengkap"
                className="rounded-xl border border-ivory-300 px-3 py-2 text-sm outline-none focus:border-botanical-700"
              />
              <input
                type="email"
                required
                value={nuEmail}
                onChange={(e) => setNuEmail(e.target.value)}
                placeholder="Email"
                className="rounded-xl border border-ivory-300 px-3 py-2 text-sm outline-none focus:border-botanical-700"
              />
              <input
                type="password"
                required
                minLength={6}
                value={nuPassword}
                onChange={(e) => setNuPassword(e.target.value)}
                placeholder="Password (min. 6 karakter)"
                className="rounded-xl border border-ivory-300 px-3 py-2 text-sm outline-none focus:border-botanical-700"
              />
              {isAdmin ? (
                <select
                  value={nuRole}
                  onChange={(e) => setNuRole(e.target.value as UserRole)}
                  className="rounded-xl border border-ivory-300 bg-white px-3 py-2 text-sm outline-none focus:border-botanical-700"
                >
                  <option value="STUDENT">Mahasiswa</option>
                  <option value="LECTURER">Dokter / Dosen</option>
                  <option value="ADMIN">Admin</option>
                </select>
              ) : (
                <div className="flex items-center rounded-xl border border-ivory-200 bg-ivory-50 px-3 py-2 text-sm font-medium text-botanical-900">
                  Peran: Mahasiswa
                </div>
              )}
              <input
                type="text"
                value={nuIdNum}
                onChange={(e) => setNuIdNum(e.target.value)}
                placeholder={nuRole === 'STUDENT' ? 'NIM' : 'ID / Nomor Induk (opsional)'}
                className="rounded-xl border border-ivory-300 px-3 py-2 text-sm outline-none focus:border-botanical-700"
              />
              {nuRole === 'STUDENT' ? (
                <select
                  value={nuClassId}
                  onChange={(e) => setNuClassId(e.target.value)}
                  className="rounded-xl border border-ivory-300 bg-white px-3 py-2 text-sm outline-none focus:border-botanical-700"
                >
                  <option value="">-- Pilih Kelas --</option>
                  {overview.classrooms.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.code} · {c.name} {!c.isActive ? '(Nonaktif)' : ''}
                    </option>
                  ))}
                </select>
              ) : (
                <div />
              )}
              <div className="sm:col-span-3 flex justify-end">
                <button
                  type="submit"
                  disabled={creatingUser}
                  className="rounded-xl bg-botanical-900 px-5 py-2 text-xs font-semibold text-white hover:bg-botanical-800 disabled:opacity-60"
                >
                  {creatingUser ? 'Menyimpan...' : 'Simpan User'}
                </button>
              </div>
            </form>
          )}

          {/* Users Table */}
          <div className="overflow-hidden rounded-2xl border border-ivory-300 bg-white">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-ivory-100 text-xs uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Pengguna</th>
                    <th className="px-4 py-3">Peran</th>
                    <th className="px-4 py-3">Kelas</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ivory-200">
                  {filteredManagedUsers.map((u) => (
                    <tr key={u.id} className="hover:bg-ivory-50/70">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-botanical-900">{u.fullName}</p>
                        <p className="text-xs text-slate-500">
                          {u.email} · <span className="font-mono">{u.identifierNumber}</span>
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${roleBadge(u.role)}`}
                        >
                          {roleText(u.role)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        {u.classroom ? (
                          <span className="rounded-md bg-ivory-200/80 px-2 py-0.5 font-mono font-semibold text-botanical-900">
                            {u.classroom.code}
                          </span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                            u.isActive
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-rose-50 text-rose-700'
                          }`}
                        >
                          {u.isActive ? 'Aktif' : 'Nonaktif'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditUser(u)}
                            title="Edit user / reset password"
                            className="rounded-lg border border-ivory-300 p-1.5 text-slate-600 hover:bg-ivory-100 hover:text-botanical-900"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleQuickToggleUserActive(u)}
                            title={u.isActive ? 'Nonaktifkan akun' : 'Aktifkan akun'}
                            className="rounded-lg border border-ivory-300 p-1.5 text-slate-600 hover:bg-ivory-100"
                          >
                            <Power className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteUser(u)}
                            title="Hapus akun"
                            className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Edit User Modal */}
          {editingUser && (
            <div
              className="fixed inset-0 z-50 flex items-center justify-center bg-botanical-950/60 p-4 backdrop-blur-sm"
              onClick={() => setEditingUser(null)}
            >
              <form
                onSubmit={handleSaveEditUser}
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-md space-y-4 rounded-2xl border border-ivory-300 bg-white p-6 shadow-2xl"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-serif text-xl font-semibold text-botanical-900">
                      Pengaturan User
                    </h3>
                    <p className="text-xs text-slate-500">{editingUser.email}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setEditingUser(null)}
                    className="rounded-full p-1 text-slate-400 hover:bg-ivory-100"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Nama Lengkap</label>
                  <input
                    type="text"
                    required
                    value={euName}
                    onChange={(e) => setEuName(e.target.value)}
                    className="w-full rounded-xl border border-ivory-300 px-3.5 py-2 text-sm outline-none focus:border-botanical-700"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">Peran</label>
                    {isAdmin ? (
                      <select
                        value={euRole}
                        onChange={(e) => setEuRole(e.target.value as UserRole)}
                        className="w-full rounded-xl border border-ivory-300 bg-white px-3 py-2 text-sm outline-none focus:border-botanical-700"
                      >
                        <option value="STUDENT">Mahasiswa</option>
                        <option value="LECTURER">Dokter / Dosen</option>
                        <option value="ADMIN">Admin</option>
                      </select>
                    ) : (
                      <div className="rounded-xl border border-ivory-200 bg-ivory-50 px-3 py-2 text-sm font-medium text-botanical-900">
                        Mahasiswa
                      </div>
                    )}
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">NIM / ID</label>
                    <input
                      type="text"
                      value={euIdNum}
                      onChange={(e) => setEuIdNum(e.target.value)}
                      className="w-full rounded-xl border border-ivory-300 px-3 py-2 text-sm outline-none focus:border-botanical-700"
                    />
                  </div>
                </div>

                {euRole === 'STUDENT' && (
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">Kelas</label>
                    <select
                      value={euClassId}
                      onChange={(e) => setEuClassId(e.target.value)}
                      className="w-full rounded-xl border border-ivory-300 bg-white px-3 py-2 text-sm outline-none focus:border-botanical-700"
                    >
                      <option value="">Tanpa Kelas</option>
                      {overview.classrooms.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.code} · {c.name} {!c.isActive ? '(Nonaktif)' : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label className="mb-1 flex items-center gap-1 text-xs font-semibold text-slate-700">
                    <KeyRound className="h-3.5 w-3.5" />
                    <span>Reset Password (opsional)</span>
                  </label>
                  <input
                    type="password"
                    minLength={6}
                    value={euNewPassword}
                    onChange={(e) => setEuNewPassword(e.target.value)}
                    placeholder="Kosongkan jika tidak ingin mengubah password"
                    className="w-full rounded-xl border border-ivory-300 px-3.5 py-2 text-sm outline-none focus:border-botanical-700"
                  />
                </div>

                <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-ivory-200 bg-ivory-50 p-3">
                  <input
                    type="checkbox"
                    checked={euActive}
                    onChange={(e) => setEuActive(e.target.checked)}
                    className="h-4 w-4 accent-botanical-800"
                  />
                  <span className="text-xs font-semibold text-botanical-900">
                    Akun Aktif (diizinkan masuk ke aplikasi)
                  </span>
                </label>

                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setEditingUser(null)}
                    className="rounded-xl border border-ivory-300 px-4 py-2 text-xs font-semibold text-slate-600"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={savingUser}
                    className="rounded-xl bg-botanical-900 px-5 py-2 text-xs font-semibold text-white hover:bg-botanical-800 disabled:opacity-60"
                  >
                    {savingUser ? 'Menyimpan...' : 'Simpan Perubahan'}
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      )}

      {/* ================= TAB 3: PROGRES & NILAI ================= */}
      {subTab === 'overview' && overview && !loading && (
        <div className="mt-6 space-y-6">
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
            <div className="rounded-2xl border border-ivory-300 bg-white p-4">
              <div className="flex items-center justify-between text-botanical-700">
                <span className="text-xs text-slate-500">
                  {selectedFilterClass ? `Peserta ${selectedFilterClass.code}` : 'Total Peserta'}
                </span>
                <Users className="h-4 w-4" />
              </div>
              <p className="mt-2 font-serif text-3xl font-semibold text-botanical-900">
                {filteredOverviewStats.count}
              </p>
            </div>
            <div className="rounded-2xl border border-ivory-300 bg-white p-4">
              <div className="flex items-center justify-between text-botanical-700">
                <span className="text-xs text-slate-500">Rata-rata Progres</span>
                <BookOpen className="h-4 w-4" />
              </div>
              <p className="mt-2 font-serif text-3xl font-semibold text-botanical-900">
                {filteredOverviewStats.avgMastery}%
              </p>
            </div>
            <div className="rounded-2xl border border-ivory-300 bg-white p-4">
              <div className="flex items-center justify-between text-botanical-700">
                <span className="text-xs text-slate-500">Rata-rata Nilai Kuis</span>
                <Award className="h-4 w-4" />
              </div>
              <p className="mt-2 font-serif text-3xl font-semibold text-botanical-900">
                {filteredOverviewStats.avgScore}%
              </p>
            </div>
            <div className="rounded-2xl border border-ivory-300 bg-white p-4">
              <div className="flex items-center justify-between text-gold-600">
                <span className="text-xs text-slate-500">Pengerjaan Kuis</span>
                <BookOpen className="h-4 w-4" />
              </div>
              <p className="mt-2 font-serif text-3xl font-semibold text-botanical-900">
                {filteredOverviewStats.totalAttempts}
              </p>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-ivory-300 bg-white">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ivory-200 px-5 py-4">
              <div>
                <h2 className="font-serif text-xl font-semibold text-botanical-900">
                  Progres & Nilai Peserta
                </h2>
                <p className="text-xs text-slate-500">
                  Pilih kelas untuk memfilter atau mengunduh rekap khusus kelas tersebut.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={classFilterId}
                  onChange={(e) => setClassFilterId(e.target.value)}
                  className="rounded-xl border border-ivory-300 bg-ivory-50 px-3 py-2 text-xs font-semibold text-botanical-900 outline-none focus:border-botanical-700"
                >
                  <option value="ALL">Semua Kelas Mahasiswa</option>
                  {overview.classrooms.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.code} · {c.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleDownloadProgress}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-botanical-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-botanical-800"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>
                    Unduh Progres {selectedFilterClass ? selectedFilterClass.code : 'Semua'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadGrades}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-ivory-300 bg-white px-3.5 py-2 text-xs font-semibold text-botanical-900 transition hover:bg-ivory-100"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Detail Kuis</span>
                </button>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-ivory-100 text-xs uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Peserta</th>
                    <th className="px-5 py-3">Kelas</th>
                    <th className="px-5 py-3">Progres Jelajah</th>
                    <th className="px-5 py-3">Kuis Kelas</th>
                    <th className="px-5 py-3">Rata-rata</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ivory-200">
                  {filteredOverviewStudents.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-5 py-8 text-center text-xs text-slate-500">
                        Belum ada peserta mahasiswa di kelas ini.
                      </td>
                    </tr>
                  ) : (
                    filteredOverviewStudents.map((s) => (
                      <tr key={s.id} className="hover:bg-ivory-50/70">
                        <td className="px-5 py-3.5">
                          <p className="font-semibold text-botanical-900">{s.fullName}</p>
                          <p className="text-xs text-slate-500">
                            {s.identifierNumber} · {s.email}
                          </p>
                        </td>
                        <td className="px-5 py-3.5 text-xs">
                          {s.classroomCode ? (
                            <span className="rounded-md bg-botanical-900/5 px-2 py-0.5 font-mono font-semibold text-botanical-900">
                              {s.classroomCode}
                            </span>
                          ) : (
                            <span className="rounded-full bg-ivory-200 px-2 py-0.5 font-medium text-slate-600">
                              Tanpa Kelas
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-2">
                            <div className="h-1.5 w-24 overflow-hidden rounded-full bg-ivory-200">
                              <div
                                className="h-full rounded-full bg-botanical-700"
                                style={{ width: `${s.masteryPercent}%` }}
                              />
                            </div>
                            <span className="text-xs font-medium tabular-nums text-slate-700">
                              {s.masteryPercent}%
                            </span>
                          </div>
                        </td>
                        <td className="px-5 py-3.5 text-xs text-slate-600">{s.attemptCount} kali</td>
                        <td className="px-5 py-3.5">
                          {s.averageScore !== null ? (
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                s.averageScore >= 75
                                  ? 'bg-[#EBF5F3] text-[#0F635D]'
                                  : 'bg-ivory-200 text-gold-600'
                              }`}
                            >
                              {s.averageScore}%
                            </span>
                          ) : (
                            <span className="text-xs text-slate-400">Belum ada</span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ================= TAB 4: MATERI TULANG ================= */}
      {subTab === 'materials' && (
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          <div className="rounded-2xl border border-ivory-300 bg-white p-4 lg:col-span-4">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
              Pilih Struktur ({allStructures.length})
            </p>
            <div className="max-h-[520px] divide-y divide-ivory-200 overflow-y-auto">
              {allStructures.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSelectedStructId(s.id)}
                  className={`w-full px-3 py-2.5 text-left transition ${
                    selectedStruct?.id === s.id
                      ? 'rounded-xl bg-botanical-900 text-white'
                      : 'hover:bg-ivory-50'
                  }`}
                >
                  <p className="text-sm font-semibold">{s.nameId}</p>
                  <p
                    className={`text-xs italic ${
                      selectedStruct?.id === s.id ? 'text-white/70' : 'text-slate-500'
                    }`}
                  >
                    {s.nameLatin}
                  </p>
                </button>
              ))}
            </div>
          </div>

          <form
            onSubmit={handleSaveStructure}
            className="space-y-4 rounded-2xl border border-ivory-300 bg-white p-6 lg:col-span-8"
          >
            <h2 className="font-serif text-2xl font-semibold text-botanical-900">
              Edit Penjelasan & Fakta Kesehatan
            </h2>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Nama Struktur (Indonesia)
                </label>
                <input
                  type="text"
                  required
                  value={editNameId}
                  onChange={(e) => setEditNameId(e.target.value)}
                  className="w-full rounded-xl border border-ivory-300 px-3.5 py-2 text-sm outline-none focus:border-botanical-700"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Nama Ilmiah (Latin)
                </label>
                <input
                  type="text"
                  required
                  value={editNameLatin}
                  onChange={(e) => setEditNameLatin(e.target.value)}
                  className="w-full rounded-xl border border-ivory-300 px-3.5 py-2 text-sm italic outline-none focus:border-botanical-700"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Fungsi & Penjelasan Sederhana
              </label>
              <textarea
                rows={3}
                required
                value={editDescription}
                onChange={(e) => setEditDescription(e.target.value)}
                className="w-full rounded-xl border border-ivory-300 p-3 text-sm outline-none focus:border-botanical-700"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Terhubung Dengan
              </label>
              <textarea
                rows={2}
                required
                value={editArticulation}
                onChange={(e) => setEditArticulation(e.target.value)}
                className="w-full rounded-xl border border-ivory-300 p-3 text-sm outline-none focus:border-botanical-700"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Fakta Menarik & Kesehatan Sehari-hari
              </label>
              <textarea
                rows={3}
                required
                value={editClinical}
                onChange={(e) => setEditClinical(e.target.value)}
                className="w-full rounded-xl border border-ivory-300 p-3 text-sm outline-none focus:border-botanical-700"
              />
            </div>

            <button
              type="submit"
              disabled={savingStruct}
              className="inline-flex items-center gap-2 rounded-xl bg-botanical-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-botanical-800 disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              <span>{savingStruct ? 'Menyimpan...' : 'Simpan Perubahan Materi'}</span>
            </button>
          </form>
        </div>
      )}

      {/* ================= TAB 5: KUIS KELAS (ONLINE) ================= */}
      {subTab === 'quizzes' && overview && (
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-serif text-xl font-semibold text-botanical-900">
                Kuis Online Kelas ({filteredQuizzes.length})
              </h2>
              <select
                value={quizClassFilterId}
                onChange={(e) => setQuizClassFilterId(e.target.value)}
                className="rounded-xl border border-ivory-300 bg-white px-3 py-1.5 text-xs font-semibold text-botanical-900 outline-none"
              >
                <option value="ALL">Semua Kuis</option>
                <option value="GLOBAL">Khusus Semua Kelas</option>
                {overview.classrooms.map((c) => (
                  <option key={c.id} value={c.id}>
                    Kelas {c.code}
                  </option>
                ))}
              </select>
            </div>
            {filteredQuizzes.map((q) => (
              <div key={q.id} className="rounded-2xl border border-ivory-300 bg-white p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          q.isPublished
                            ? 'bg-[#EBF5F3] text-[#0F635D]'
                            : 'bg-ivory-200 text-slate-600'
                        }`}
                      >
                        {q.isPublished ? 'Dipublikasikan · Online' : 'Draft'}
                      </span>
                      <span className="rounded-md bg-botanical-900/5 px-2 py-0.5 font-mono text-[10px] font-semibold text-botanical-900">
                        {q.classroomCode ? `Kelas ${q.classroomCode}` : 'Semua Kelas'}
                      </span>
                      <span className="text-xs text-slate-500">{q.regionName}</span>
                    </div>
                    <p className="mt-1.5 font-serif text-lg font-semibold text-botanical-900">
                      {q.title}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-600">{q.description}</p>
                    <p className="mt-2 text-xs text-slate-400">
                      {q.questionCount} soal · {q.durationMinutes} mnt · {q.attemptCount} pengerjaan
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleTogglePublish(q.id)}
                      className="rounded-lg border border-ivory-300 p-2 text-slate-600 hover:bg-ivory-100"
                    >
                      {q.isPublished ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteQuiz(q.id)}
                      className="rounded-lg border border-rose-200 p-2 text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleCreateQuiz}
            className="space-y-4 rounded-2xl border border-ivory-300 bg-white p-5 lg:col-span-6"
          >
            <div className="flex items-center gap-2">
              <Plus className="h-4 w-4 text-botanical-800" />
              <h2 className="font-serif text-xl font-semibold text-botanical-900">
                Buat Kuis Online Kelas Baru
              </h2>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Target Kelas</label>
              <select
                value={quizClassroomId}
                onChange={(e) => setQuizClassroomId(e.target.value)}
                className="w-full rounded-xl border border-ivory-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-botanical-700"
              >
                <option value="">Semua Kelas Aktif</option>
                {overview.classrooms.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} · {c.name} {!c.isActive ? '(Nonaktif)' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Judul Kuis</label>
              <input
                type="text"
                required
                value={quizTitle}
                onChange={(e) => setQuizTitle(e.target.value)}
                placeholder="Misal: Kuis Mengenal Tulang Kaki"
                className="w-full rounded-xl border border-ivory-300 px-3.5 py-2 text-sm outline-none focus:border-botanical-700"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Deskripsi Singkat</label>
              <textarea
                rows={2}
                required
                value={quizDesc}
                onChange={(e) => setQuizDesc(e.target.value)}
                className="w-full rounded-xl border border-ivory-300 p-3 text-sm outline-none focus:border-botanical-700"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Bagian Tubuh</label>
                <select
                  value={quizRegionId}
                  onChange={(e) => setQuizRegionId(e.target.value)}
                  className="w-full rounded-xl border border-ivory-300 bg-white px-3 py-2 text-sm outline-none focus:border-botanical-700"
                >
                  <option value="">Semua Bagian</option>
                  {regions.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.nameId}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Durasi (menit)</label>
                <input
                  type="number"
                  min={3}
                  max={120}
                  value={quizDuration}
                  onChange={(e) => setQuizDuration(Number(e.target.value))}
                  className="w-full rounded-xl border border-ivory-300 px-3 py-2 text-sm outline-none focus:border-botanical-700"
                />
              </div>
            </div>

            <div className="border-t border-ivory-200 pt-3">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setQType('IDENTIFY_3D')}
                  className={`rounded-lg border py-2 text-xs font-semibold ${
                    qType === 'IDENTIFY_3D'
                      ? 'border-botanical-800 bg-botanical-900 text-white'
                      : 'border-ivory-300 text-slate-600'
                  }`}
                >
                  Ketuk Tulang 3D
                </button>
                <button
                  type="button"
                  onClick={() => setQType('MCQ')}
                  className={`rounded-lg border py-2 text-xs font-semibold ${
                    qType === 'MCQ'
                      ? 'border-botanical-800 bg-botanical-900 text-white'
                      : 'border-ivory-300 text-slate-600'
                  }`}
                >
                  Pilihan Ganda
                </button>
              </div>

              <div className="mt-3 space-y-3">
                <input
                  type="text"
                  required
                  value={qPrompt}
                  onChange={(e) => setQPrompt(e.target.value)}
                  placeholder="Tuliskan pertanyaan kuis..."
                  className="w-full rounded-xl border border-ivory-300 px-3.5 py-2 text-sm outline-none focus:border-botanical-700"
                />
                <select
                  value={qTargetStructId}
                  onChange={(e) => setQTargetStructId(e.target.value)}
                  className="w-full rounded-xl border border-ivory-300 bg-white px-3 py-2 text-sm outline-none focus:border-botanical-700"
                >
                  {allStructures.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.nameId} ({s.nameLatin})
                    </option>
                  ))}
                </select>
                {qType === 'MCQ' && (
                  <>
                    <input
                      type="text"
                      required
                      value={qOptionsRaw}
                      onChange={(e) => setQOptionsRaw(e.target.value)}
                      placeholder="Opsi jawaban (pisahkan koma)"
                      className="w-full rounded-xl border border-ivory-300 px-3.5 py-2 text-sm outline-none focus:border-botanical-700"
                    />
                    <input
                      type="text"
                      required
                      value={qCorrectMcq}
                      onChange={(e) => setQCorrectMcq(e.target.value)}
                      placeholder="Kunci jawaban persis"
                      className="w-full rounded-xl border border-ivory-300 px-3.5 py-2 text-sm outline-none focus:border-botanical-700"
                    />
                  </>
                )}
                <textarea
                  rows={2}
                  required
                  value={qExplanation}
                  onChange={(e) => setQExplanation(e.target.value)}
                  placeholder="Penjelasan jawaban..."
                  className="w-full rounded-xl border border-ivory-300 p-3 text-sm outline-none focus:border-botanical-700"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={creatingQuiz}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-botanical-900 py-2.5 text-sm font-semibold text-white transition hover:bg-botanical-800 disabled:opacity-60"
            >
              <Plus className="h-4 w-4" />
              <span>{creatingQuiz ? 'Menyimpan...' : 'Publikasikan Kuis'}</span>
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
