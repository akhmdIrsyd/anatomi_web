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
  UserMinus,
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
    targetClassrooms?: { id: string; code: string; name: string }[];
    createdByName?: string;
    questionCount: number;
    attemptCount: number;
  }[];
}

interface ClassMemberItem {
  id: string;
  fullName: string;
  email: string;
  identifierNumber: string;
  isActive: boolean;
  masteryPercent: number;
  attemptCount: number;
  averageScore: number | null;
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

interface QuizQuestionDraft {
  uid: string;
  questionType: 'IDENTIFY_3D' | 'MCQ';
  promptText: string;
  targetStructureId: string;
  options: string[];
  correctOptionIdx: number;
  explanation: string;
}

const createBlankQuestion = (defaultStructureId: string): QuizQuestionDraft => ({
  uid: `q-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
  questionType: 'IDENTIFY_3D',
  promptText: '',
  targetStructureId: defaultStructureId,
  options: ['', '', '', ''],
  correctOptionIdx: 0,
  explanation: '',
});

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

  // Class create / edit / detail & kick state
  const [editingClassId, setEditingClassId] = useState<string | null>(null);
  const [clsName, setClsName] = useState('');
  const [clsCode, setClsCode] = useState('');
  const [clsDesc, setClsDesc] = useState('');
  const [clsActive, setClsActive] = useState(true);
  const [creatingClass, setCreatingClass] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const [detailClass, setDetailClass] = useState<ClassroomInfo | null>(null);
  const [classMembers, setClassMembers] = useState<ClassMemberItem[]>([]);
  const [loadingMembers, setLoadingMembers] = useState(false);
  const [kickingMemberId, setKickingMemberId] = useState<string | null>(null);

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

  // Create / Edit Multi-Question Quiz state
  const [editingQuizId, setEditingQuizId] = useState<string | null>(null);
  const [loadingEditQuiz, setLoadingEditQuiz] = useState(false);
  const [quizTitle, setQuizTitle] = useState('');
  const [quizDesc, setQuizDesc] = useState('');
  const [quizRegionId, setQuizRegionId] = useState('');
  const [quizClassroomIds, setQuizClassroomIds] = useState<string[]>([]);
  const [quizClassFilterId, setQuizClassFilterId] = useState('ALL');
  const [quizDuration, setQuizDuration] = useState(15);
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestionDraft[]>(() => [
    createBlankQuestion(allStructures[0]?.id || ''),
  ]);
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

  // ===== CLASS HANDLERS (CREATE, EDIT, DETAIL, KICK, TOGGLE, DELETE) =====
  const generateRandomCode = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let suffix = '';
    for (let i = 0; i < 4; i++) suffix += chars[Math.floor(Math.random() * chars.length)];
    setClsCode(`ANAT-${suffix}`);
  };

  const resetClassForm = () => {
    setEditingClassId(null);
    setClsName('');
    setClsCode('');
    setClsDesc('');
    setClsActive(true);
  };

  const handleStartEditClass = (cls: ClassroomInfo) => {
    setEditingClassId(cls.id);
    setClsName(cls.name);
    setClsCode(cls.code);
    setClsDesc(cls.description || '');
    setClsActive(cls.isActive);
  };

  const handleSaveClass = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingClass(true);
    try {
      const payload = {
        name: clsName,
        code: clsCode.trim().toUpperCase(),
        description: clsDesc,
        isActive: clsActive,
      };
      if (editingClassId) {
        await apiRequest(`/lecturer/classes/${editingClassId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        showNotice(`Kelas "${clsName}" berhasil diperbarui.`);
      } else {
        await apiRequest('/lecturer/classes', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        showNotice('Kelas baru berhasil dibuat.');
      }
      resetClassForm();
      await fetchAll();
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Gagal menyimpan kelas.', 'err');
    } finally {
      setCreatingClass(false);
    }
  };

  const handleOpenClassDetail = async (cls: ClassroomInfo) => {
    setDetailClass(cls);
    setLoadingMembers(true);
    try {
      const res = await apiRequest<{ members: ClassMemberItem[] }>(
        `/lecturer/classes/${cls.id}/members`
      );
      setClassMembers(res.members || []);
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Gagal memuat peserta kelas.', 'err');
      setDetailClass(null);
    } finally {
      setLoadingMembers(false);
    }
  };

  const handleKickMember = async (member: ClassMemberItem) => {
    if (!detailClass) return;
    if (
      !window.confirm(
        `Keluarkan (kick) "${member.fullName}" dari kelas ${detailClass.code}? Akun mahasiswa tetap ada namun dilepas dari kelas ini.`
      )
    ) {
      return;
    }
    setKickingMemberId(member.id);
    try {
      await apiRequest(`/lecturer/classes/${detailClass.id}/members/${member.id}`, {
        method: 'DELETE',
      });
      setClassMembers((prev) => prev.filter((m) => m.id !== member.id));
      await fetchAll();
      showNotice(`${member.fullName} berhasil dikeluarkan dari kelas ${detailClass.code}.`);
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Gagal mengeluarkan mahasiswa.', 'err');
    } finally {
      setKickingMemberId(null);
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

  const resetQuizForm = () => {
    setEditingQuizId(null);
    setQuizTitle('');
    setQuizDesc('');
    setQuizRegionId('');
    setQuizClassroomIds([]);
    setQuizDuration(15);
    setQuizQuestions([createBlankQuestion(allStructures[0]?.id || '')]);
  };

  const toggleQuizClassroom = (classId: string) => {
    setQuizClassroomIds((prev) =>
      prev.includes(classId) ? prev.filter((id) => id !== classId) : [...prev, classId]
    );
  };

  const addQuestionDraft = () => {
    setQuizQuestions((prev) => [...prev, createBlankQuestion(allStructures[0]?.id || '')]);
  };

  const updateQuestionDraft = (uid: string, patch: Partial<QuizQuestionDraft>) => {
    setQuizQuestions((prev) => prev.map((q) => (q.uid === uid ? { ...q, ...patch } : q)));
  };

  const removeQuestionDraft = (uid: string) => {
    setQuizQuestions((prev) => (prev.length <= 1 ? prev : prev.filter((q) => q.uid !== uid)));
  };

  const handleEditQuiz = async (quizId: string) => {
    setLoadingEditQuiz(true);
    try {
      const res = await apiRequest<{
        quiz: {
          id: string;
          title: string;
          description: string;
          regionId: string | null;
          classroomId: string | null;
          classroomIds?: string[];
          durationMinutes: number;
          questions: Array<{
            id: string;
            questionType: 'IDENTIFY_3D' | 'MCQ';
            promptText: string;
            targetStructureId: string | null;
            options: string[] | null;
            correctAnswer: string;
            explanation: string;
          }>;
        };
      }>(`/lecturer/quizzes/${quizId}`);
      const qz = res.quiz;
      setEditingQuizId(qz.id);
      setQuizTitle(qz.title);
      setQuizDesc(qz.description);
      setQuizRegionId(qz.regionId || '');
      setQuizClassroomIds(
        qz.classroomIds && qz.classroomIds.length > 0
          ? qz.classroomIds
          : qz.classroomId
            ? [qz.classroomId]
            : []
      );
      setQuizDuration(qz.durationMinutes);
      setQuizQuestions(
        qz.questions.length > 0
          ? qz.questions.map((item) => {
              const opts =
                Array.isArray(item.options) && item.options.length >= 2
                  ? [...item.options]
                  : ['', '', '', ''];
              while (opts.length < 4) opts.push('');
              const matchIdx = opts.findIndex(
                (o) => o.trim().toLowerCase() === item.correctAnswer.trim().toLowerCase()
              );
              return {
                uid: item.id,
                questionType: item.questionType,
                promptText: item.promptText,
                targetStructureId: item.targetStructureId || allStructures[0]?.id || '',
                options: opts,
                correctOptionIdx: matchIdx >= 0 ? matchIdx : 0,
                explanation: item.explanation,
              };
            })
          : [createBlankQuestion(allStructures[0]?.id || '')]
      );
      showNotice(`Mode edit aktif untuk "${qz.title}".`);
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Gagal memuat detail kuis.', 'err');
    } finally {
      setLoadingEditQuiz(false);
    }
  };

  const handleSaveQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    if (quizQuestions.length === 0) {
      showNotice('Minimal tambahkan 1 soal.', 'err');
      return;
    }

    const formattedQuestions = [];
    for (let i = 0; i < quizQuestions.length; i++) {
      const q = quizQuestions[i];
      const targetStruct = allStructures.find((s) => s.id === q.targetStructureId);

      if (q.questionType === 'MCQ') {
        const cleanOpts = q.options.map((o) => o.trim()).filter(Boolean);
        if (cleanOpts.length < 2) {
          showNotice(`Soal #${i + 1}: isi minimal 2 opsi pilihan ganda.`, 'err');
          return;
        }
        const chosenAnswer = (q.options[q.correctOptionIdx] || '').trim() || cleanOpts[0];
        formattedQuestions.push({
          questionType: 'MCQ' as const,
          promptText: q.promptText.trim(),
          targetStructureId: targetStruct?.id || null,
          options: cleanOpts,
          correctAnswer: chosenAnswer,
          explanation: q.explanation.trim(),
        });
      } else {
        formattedQuestions.push({
          questionType: 'IDENTIFY_3D' as const,
          promptText: q.promptText.trim(),
          targetStructureId: targetStruct?.id || null,
          correctAnswer: targetStruct?.meshKey || 'sternum',
          explanation: q.explanation.trim(),
        });
      }
    }

    setCreatingQuiz(true);
    try {
      const payload = {
        title: quizTitle,
        description: quizDesc,
        regionId: quizRegionId || null,
        classroomIds: quizClassroomIds,
        durationMinutes: Number(quizDuration),
        isPublished: true,
        questions: formattedQuestions,
      };

      if (editingQuizId) {
        await apiRequest(`/lecturer/quizzes/${editingQuizId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        showNotice(`Kuis "${quizTitle}" (${formattedQuestions.length} soal) berhasil diperbarui.`);
      } else {
        await apiRequest('/lecturer/quizzes', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        showNotice(`Kuis "${quizTitle}" (${formattedQuestions.length} soal) berhasil dipublikasikan.`);
      }

      resetQuizForm();
      await fetchAll();
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Gagal menyimpan kuis.', 'err');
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
    if (quizClassFilterId === 'GLOBAL') {
      return overview.quizzes.filter(
        (q) => (!q.targetClassrooms || q.targetClassrooms.length === 0) && !q.classroomId
      );
    }
    return overview.quizzes.filter(
      (q) =>
        q.classroomId === quizClassFilterId ||
        Boolean(q.targetClassrooms?.some((tc) => tc.id === quizClassFilterId))
    );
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
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-serif text-xl font-semibold text-botanical-900">
                  Daftar Kelas ({overview.stats.totalActiveClasses} aktif / {overview.stats.totalClasses} total)
                </h2>
                <p className="text-xs text-slate-500">
                  {isAdmin
                    ? 'Admin dapat melihat, mengubah, menghapus, dan mengeluarkan peserta dari semua kelas.'
                    : 'Anda mengelola kelas yang Anda buat sendiri — klik Detail untuk melihat peserta atau kick.'}
                </p>
              </div>
            </div>

            {overview.classrooms.length === 0 ? (
              <div className="rounded-2xl border border-ivory-300 bg-white p-6 text-center text-sm text-slate-500">
                Belum ada kelas yang Anda buat. Buat kelas pertama Anda di formulir sebelah kanan.
              </div>
            ) : (
              overview.classrooms.map((cls) => (
                <div
                  key={cls.id}
                  className={`rounded-2xl border bg-white p-4 transition ${
                    editingClassId === cls.id
                      ? 'border-botanical-700 ring-2 ring-botanical-700/15'
                      : cls.isActive
                        ? 'border-ivory-300'
                        : 'border-ivory-200 bg-ivory-50/80 opacity-85'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            cls.isActive
                              ? 'bg-[#EBF5F3] text-[#0F635D]'
                              : 'bg-ivory-200 text-slate-600'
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
                            <Check className="h-3 w-3 text-[#0F635D]" />
                          ) : (
                            <Copy className="h-3 w-3 text-slate-500" />
                          )}
                        </button>
                        <span className="text-xs font-medium text-slate-600">
                          {cls.memberCount || 0} mahasiswa
                        </span>
                        {isAdmin && cls.lecturerName && (
                          <span className="text-[11px] text-slate-400">
                            · Pembuat: {cls.lecturerName}
                          </span>
                        )}
                      </div>

                      <h3 className="mt-2 font-serif text-lg font-semibold text-botanical-900">
                        {cls.name}
                      </h3>
                      {cls.description && (
                        <p className="mt-0.5 text-xs text-slate-600">{cls.description}</p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleOpenClassDetail(cls)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-botanical-700/30 bg-[#EBF5F3] px-3 py-1.5 text-xs font-semibold text-[#0F635D] transition hover:bg-[#d8ede9]"
                      >
                        <Users className="h-3.5 w-3.5" />
                        <span>Detail ({cls.memberCount || 0})</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleStartEditClass(cls)}
                        title="Edit nama, kode & deskripsi kelas"
                        className="rounded-xl border border-ivory-300 bg-white p-2 text-slate-600 hover:bg-ivory-100 hover:text-botanical-900"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleClassActive(cls.id)}
                        title={cls.isActive ? 'Nonaktifkan kelas' : 'Aktifkan kelas'}
                        className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition ${
                          cls.isActive
                            ? 'border-ivory-300 bg-ivory-100 text-botanical-900 hover:bg-ivory-200'
                            : 'border-[#0F635D]/30 bg-[#EBF5F3] text-[#0F635D]'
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

          {/* Right: Create / Edit Class Form */}
          <form
            onSubmit={handleSaveClass}
            className="h-fit space-y-4 rounded-2xl border border-ivory-300 bg-white p-5 lg:col-span-5"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {editingClassId ? (
                  <Edit3 className="h-4 w-4 text-botanical-800" />
                ) : (
                  <Plus className="h-4 w-4 text-botanical-800" />
                )}
                <h2 className="font-serif text-xl font-semibold text-botanical-900">
                  {editingClassId ? 'Edit Kelas' : 'Buat Kelas Baru'}
                </h2>
              </div>
              {editingClassId && (
                <button
                  type="button"
                  onClick={resetClassForm}
                  className="inline-flex items-center gap-1 rounded-lg border border-ivory-300 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-ivory-100"
                >
                  <X className="h-3.5 w-3.5" /> Batal
                </button>
              )}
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
                Status kelas AKTIF (bisa dipilih & dimasuki mahasiswa)
              </span>
            </label>

            <button
              type="submit"
              disabled={creatingClass}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-botanical-900 py-2.5 text-sm font-semibold text-white transition hover:bg-botanical-800 disabled:opacity-60"
            >
              {editingClassId ? <Save className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
              <span>
                {creatingClass
                  ? 'Menyimpan...'
                  : editingClassId
                    ? 'Simpan Perubahan Kelas'
                    : 'Simpan Kelas Baru'}
              </span>
            </button>
          </form>

          {/* Class Detail & Members Modal (with Kick button!) */}
          {detailClass && (
            <div
              className="fixed inset-0 z-50 flex items-center justify-center bg-botanical-950/60 p-4 backdrop-blur-sm"
              onClick={() => setDetailClass(null)}
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="flex max-h-[82vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-ivory-300 bg-white shadow-2xl"
              >
                <div className="flex items-start justify-between gap-3 border-b border-ivory-200 px-6 py-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-md bg-botanical-900/5 px-2 py-0.5 font-mono text-xs font-bold text-botanical-900">
                        {detailClass.code}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          detailClass.isActive
                            ? 'bg-[#EBF5F3] text-[#0F635D]'
                            : 'bg-ivory-200 text-slate-600'
                        }`}
                      >
                        {detailClass.isActive ? 'Aktif' : 'Nonaktif'}
                      </span>
                    </div>
                    <h3 className="mt-1 font-serif text-xl font-semibold text-botanical-900">
                      {detailClass.name}
                    </h3>
                    <p className="text-xs text-slate-500">
                      Daftar peserta mahasiswa di kelas ini ({classMembers.length} orang)
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDetailClass(null)}
                    className="rounded-full p-1.5 text-slate-400 hover:bg-ivory-100 hover:text-botanical-900"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto p-5">
                  {loadingMembers ? (
                    <p className="py-10 text-center text-xs text-slate-500">
                      Memuat daftar mahasiswa...
                    </p>
                  ) : classMembers.length === 0 ? (
                    <div className="rounded-2xl border border-ivory-200 bg-ivory-50 p-8 text-center text-xs text-slate-500">
                      Belum ada mahasiswa yang tergabung di kelas <b>{detailClass.code}</b>. Bagikan
                      kode kelas agar mahasiswa dapat bergabung.
                    </div>
                  ) : (
                    <div className="divide-y divide-ivory-200 overflow-hidden rounded-2xl border border-ivory-300">
                      {classMembers.map((m) => (
                        <div
                          key={m.id}
                          className="flex flex-wrap items-center justify-between gap-3 bg-white px-4 py-3 hover:bg-ivory-50/70"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold text-botanical-900">
                              {m.fullName}
                            </p>
                            <p className="truncate text-xs text-slate-500">
                              <span className="font-mono">{m.identifierNumber}</span> · {m.email}
                            </p>
                            <div className="mt-1 flex flex-wrap items-center gap-3 text-[11px] text-slate-600">
                              <span>Progres: <b>{m.masteryPercent}%</b></span>
                              <span>Kuis: <b>{m.attemptCount}×</b></span>
                              <span>
                                Rata-rata:{' '}
                                <b>{m.averageScore !== null ? `${m.averageScore}%` : '—'}</b>
                              </span>
                            </div>
                          </div>

                          <button
                            type="button"
                            disabled={kickingMemberId === m.id}
                            onClick={() => handleKickMember(m)}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-50"
                          >
                            <UserMinus className="h-3.5 w-3.5" />
                            <span>{kickingMemberId === m.id ? 'Mengeluarkan...' : 'Kick'}</span>
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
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
                <option value="GLOBAL">
                  {isAdmin ? 'Khusus Semua Kelas' : 'Semua Kelas yang Saya Buat'}
                </option>
                {overview.classrooms.map((c) => (
                  <option key={c.id} value={c.id}>
                    Kelas {c.code}
                  </option>
                ))}
              </select>
            </div>
            <p className="text-xs text-slate-500">
              {isAdmin
                ? 'Admin dapat melihat dan mengelola seluruh kuis dari semua kelas.'
                : 'Hanya menampilkan kuis yang Anda buat untuk kelas Anda sendiri.'}
            </p>
            {filteredQuizzes.length === 0 ? (
              <div className="rounded-2xl border border-ivory-300 bg-white p-6 text-center text-xs text-slate-500">
                Belum ada kuis yang Anda buat. Buat kuis dengan 1 judul dan banyak soal di formulir
                sebelah kanan.
              </div>
            ) : (
              filteredQuizzes.map((q) => (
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
                        {q.targetClassrooms && q.targetClassrooms.length > 0 ? (
                          q.targetClassrooms.map((tc) => (
                            <span
                              key={tc.id}
                              className="rounded-md bg-botanical-900/5 px-2 py-0.5 font-mono text-[10px] font-semibold text-botanical-900"
                            >
                              {tc.code}
                            </span>
                          ))
                        ) : (
                          <span className="rounded-md bg-botanical-900/5 px-2 py-0.5 font-mono text-[10px] font-semibold text-botanical-900">
                            {q.classroomCode
                              ? `Kelas ${q.classroomCode}`
                              : isAdmin
                                ? 'Semua Kelas'
                                : 'Semua Kelas Saya'}
                          </span>
                        )}
                        <span className="text-xs text-slate-500">{q.regionName}</span>
                      </div>
                      <p className="mt-1.5 font-serif text-lg font-semibold text-botanical-900">
                        {q.title}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-600">{q.description}</p>
                      <p className="mt-2 text-xs text-slate-400">
                        {q.questionCount} soal · {q.durationMinutes} mnt · {q.attemptCount} pengerjaan
                        {isAdmin && q.createdByName ? ` · Pembuat: ${q.createdByName}` : ''}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={loadingEditQuiz}
                        onClick={() => handleEditQuiz(q.id)}
                        title="Edit judul & tambah/ubah soal"
                        className="rounded-lg border border-ivory-300 p-2 text-slate-600 hover:bg-ivory-100 hover:text-botanical-900"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleTogglePublish(q.id)}
                        title={q.isPublished ? 'Jadikan draft' : 'Publikasikan'}
                        className="rounded-lg border border-ivory-300 p-2 text-slate-600 hover:bg-ivory-100"
                      >
                        {q.isPublished ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteQuiz(q.id)}
                        title="Hapus kuis"
                        className="rounded-lg border border-rose-200 p-2 text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          <form
            onSubmit={handleSaveQuiz}
            className="space-y-4 rounded-2xl border border-ivory-300 bg-white p-5 lg:col-span-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {editingQuizId ? (
                  <Edit3 className="h-4 w-4 text-botanical-800" />
                ) : (
                  <Plus className="h-4 w-4 text-botanical-800" />
                )}
                <h2 className="font-serif text-xl font-semibold text-botanical-900">
                  {editingQuizId ? 'Edit Kuis Online Kelas' : 'Buat Kuis Online Kelas'}
                </h2>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="rounded-full bg-[#EBF5F3] px-2.5 py-0.5 text-[10px] font-bold text-[#0F635D]">
                  1 Judul · Multi-Soal
                </span>
                {editingQuizId && (
                  <button
                    type="button"
                    onClick={resetQuizForm}
                    className="inline-flex items-center gap-1 rounded-lg border border-ivory-300 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-ivory-100"
                  >
                    <X className="h-3.5 w-3.5" /> Batal
                  </button>
                )}
              </div>
            </div>

            {!isAdmin && overview.classrooms.length === 0 ? (
              <div className="rounded-xl border border-ivory-300 border-l-[3px] border-l-gold-500 bg-ivory-50 p-4 text-xs text-botanical-900">
                <p className="font-bold">Buat Kelas Terlebih Dahulu</p>
                <p className="mt-1 text-slate-600">
                  Dosen hanya dapat membuat kuis di kelas yang Anda buat sendiri. Silakan buat kelas
                  terlebih dahulu di tab <b>Kelola Kelas</b>.
                </p>
                <button
                  type="button"
                  onClick={() => setSubTab('classes')}
                  className="mt-2.5 rounded-lg bg-botanical-900 px-3 py-1.5 text-xs font-semibold text-white"
                >
                  Buka Kelola Kelas →
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-700">
                    Target Kelas Aktif Kuis (bisa pilih lebih dari 1)
                  </label>
                  <span className="text-[11px] font-medium text-[#0F635D]">
                    {quizClassroomIds.length === 0
                      ? isAdmin
                        ? 'Semua Kelas Aktif'
                        : 'Semua Kelas Saya'
                      : `${quizClassroomIds.length} kelas dipilih`}
                  </span>
                </div>

                <div className="rounded-xl border border-ivory-300 bg-ivory-50/70 p-2.5 space-y-2">
                  <button
                    type="button"
                    onClick={() => setQuizClassroomIds([])}
                    className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left text-xs font-semibold transition ${
                      quizClassroomIds.length === 0
                        ? 'border-[#0F635D] bg-[#EBF5F3] text-[#0F635D]'
                        : 'border-ivory-300 bg-white text-slate-600 hover:border-botanical-700'
                    }`}
                  >
                    <span>{isAdmin ? 'Semua Kelas Aktif' : 'Semua Kelas yang Saya Buat'}</span>
                    {quizClassroomIds.length === 0 && <Check className="h-3.5 w-3.5" />}
                  </button>

                  <div className="flex flex-wrap gap-1.5">
                    {overview.classrooms.map((c) => {
                      const selected = quizClassroomIds.includes(c.id);
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => toggleQuizClassroom(c.id)}
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                            selected
                              ? 'border-botanical-900 bg-botanical-900 text-white'
                              : 'border-ivory-300 bg-white text-botanical-900 hover:border-botanical-700'
                          }`}
                        >
                          {selected && <Check className="h-3 w-3 text-cyanGlow-400" />}
                          <span className="font-mono">{c.code}</span>
                          <span
                            className={`max-w-[140px] truncate font-normal ${
                              selected ? 'text-white/80' : 'text-slate-500'
                            }`}
                          >
                            · {c.name}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Judul Kuis</label>
              <input
                type="text"
                required
                value={quizTitle}
                onChange={(e) => setQuizTitle(e.target.value)}
                placeholder="Misal: Kuis Osteologi Ekstremitas Bawah"
                className="w-full rounded-xl border border-ivory-300 px-3.5 py-2 text-sm outline-none focus:border-botanical-700"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Deskripsi Singkat
              </label>
              <textarea
                rows={2}
                required
                value={quizDesc}
                onChange={(e) => setQuizDesc(e.target.value)}
                placeholder="Cakupan materi atau petunjuk singkat pengerjaan..."
                className="w-full rounded-xl border border-ivory-300 p-3 text-sm outline-none focus:border-botanical-700"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Bagian Tubuh
                </label>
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
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Durasi (menit)
                </label>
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

            {/* DYNAMIC MULTI-QUESTION BUILDER */}
            <div className="space-y-3 border-t border-ivory-200 pt-4">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold uppercase tracking-wider text-botanical-900">
                  Daftar Soal ({quizQuestions.length} soal)
                </p>
                <button
                  type="button"
                  onClick={addQuestionDraft}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#EBF5F3] px-2.5 py-1 text-xs font-semibold text-[#0F635D] transition hover:bg-[#d8ede9]"
                >
                  <Plus className="h-3.5 w-3.5" /> Tambah Soal
                </button>
              </div>

              {quizQuestions.map((q, qIdx) => (
                <div
                  key={q.uid}
                  className="space-y-3 rounded-2xl border border-ivory-300 bg-ivory-50/70 p-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-botanical-900">
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-botanical-950 text-[10px] text-white">
                        {qIdx + 1}
                      </span>
                      Soal #{qIdx + 1}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <div className="flex rounded-lg border border-ivory-300 bg-white p-0.5">
                        <button
                          type="button"
                          onClick={() => updateQuestionDraft(q.uid, { questionType: 'IDENTIFY_3D' })}
                          className={`rounded-md px-2 py-1 text-[11px] font-semibold transition ${
                            q.questionType === 'IDENTIFY_3D'
                              ? 'bg-botanical-950 text-white'
                              : 'text-slate-600'
                          }`}
                        >
                          Ketuk 3D
                        </button>
                        <button
                          type="button"
                          onClick={() => updateQuestionDraft(q.uid, { questionType: 'MCQ' })}
                          className={`rounded-md px-2 py-1 text-[11px] font-semibold transition ${
                            q.questionType === 'MCQ'
                              ? 'bg-botanical-950 text-white'
                              : 'text-slate-600'
                          }`}
                        >
                          Pilihan Ganda
                        </button>
                      </div>
                      {quizQuestions.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeQuestionDraft(q.uid)}
                          title="Hapus soal ini"
                          className="rounded-lg border border-rose-200 bg-white p-1.5 text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <input
                    type="text"
                    required
                    minLength={5}
                    value={q.promptText}
                    onChange={(e) => updateQuestionDraft(q.uid, { promptText: e.target.value })}
                    placeholder={
                      q.questionType === 'IDENTIFY_3D'
                        ? 'Contoh: Ketuk tulang paha (Femur) pada model 3D'
                        : 'Tuliskan pertanyaan pilihan ganda...'
                    }
                    className="w-full rounded-xl border border-ivory-300 bg-white px-3 py-2 text-xs text-botanical-950 outline-none focus:border-botanical-700 sm:text-sm"
                  />

                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-slate-600">
                      {q.questionType === 'IDENTIFY_3D'
                        ? 'Kunci Jawaban Tulang 3D'
                        : 'Sorotan Tulang 3D saat Soal Tampil'}
                    </label>
                    <select
                      value={q.targetStructureId}
                      onChange={(e) =>
                        updateQuestionDraft(q.uid, { targetStructureId: e.target.value })
                      }
                      className="w-full rounded-xl border border-ivory-300 bg-white px-3 py-2 text-xs outline-none focus:border-botanical-700 sm:text-sm"
                    >
                      {allStructures.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.nameId} ({s.nameLatin})
                        </option>
                      ))}
                    </select>
                  </div>

                  {q.questionType === 'MCQ' && (
                    <div className="space-y-1.5">
                      <p className="text-[11px] font-medium text-slate-600">
                        Opsi Jawaban (pilih bulatan kiri untuk menandai kunci jawaban benar):
                      </p>
                      {q.options.map((optVal, optIdx) => {
                        const letter = String.fromCharCode(65 + optIdx);
                        const isCorrect = q.correctOptionIdx === optIdx;
                        return (
                          <div key={optIdx} className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                updateQuestionDraft(q.uid, { correctOptionIdx: optIdx })
                              }
                              title="Tandai sebagai kunci jawaban benar"
                              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-[11px] font-bold transition ${
                                isCorrect
                                  ? 'border-[#0F635D] bg-[#0F635D] text-white'
                                  : 'border-ivory-300 bg-white text-slate-500 hover:border-botanical-700'
                              }`}
                            >
                              {letter}
                            </button>
                            <input
                              type="text"
                              required={optIdx < 2}
                              value={optVal}
                              onChange={(e) => {
                                const nextOpts = [...q.options];
                                nextOpts[optIdx] = e.target.value;
                                updateQuestionDraft(q.uid, { options: nextOpts });
                              }}
                              placeholder={`Pilihan ${letter}${optIdx >= 2 ? ' (opsional)' : ''}`}
                              className={`flex-1 rounded-xl border bg-white px-3 py-1.5 text-xs outline-none focus:border-botanical-700 ${
                                isCorrect ? 'border-[#0F635D]/50 bg-[#EBF5F3]/30' : 'border-ivory-300'
                              }`}
                            />
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <textarea
                    rows={2}
                    required
                    minLength={3}
                    value={q.explanation}
                    onChange={(e) => updateQuestionDraft(q.uid, { explanation: e.target.value })}
                    placeholder="Penjelasan singkat jawaban (tampil setelah mahasiswa selesai mengerjakan)..."
                    className="w-full rounded-xl border border-ivory-300 bg-white p-2.5 text-xs outline-none focus:border-botanical-700"
                  />
                </div>
              ))}

              <button
                type="button"
                onClick={addQuestionDraft}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-botanical-700/40 bg-ivory-50 py-2.5 text-xs font-semibold text-botanical-900 transition hover:border-botanical-800 hover:bg-[#EBF5F3]/60"
              >
                <Plus className="h-4 w-4" />
                <span>Tambah Soal Berikutnya (Soal #{quizQuestions.length + 1})</span>
              </button>
            </div>

            <button
              type="submit"
              disabled={creatingQuiz}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-botanical-900 py-2.5 text-sm font-semibold text-white transition hover:bg-botanical-800 disabled:opacity-60"
            >
              {editingQuizId ? <Save className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
              <span>
                {creatingQuiz
                  ? 'Menyimpan...'
                  : editingQuizId
                    ? `Simpan Perubahan (${quizQuestions.length} Soal)`
                    : `Publikasikan Kuis (${quizQuestions.length} Soal)`}
              </span>
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
