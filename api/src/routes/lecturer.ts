import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { QuestionType, UserRole } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { requireAuth, requireRole } from '../middleware/auth';

const router = Router();

router.use(requireAuth, requireRole(UserRole.LECTURER, UserRole.ADMIN));

router.get('/overview', async (req, res) => {
  try {
    const isAdmin = req.user!.role === UserRole.ADMIN;
    const userId = req.user!.userId;

    const [learners, quizzes, attempts, structuresCount, classrooms] = await Promise.all([
      prisma.user.findMany({
        where: isAdmin
          ? { role: UserRole.STUDENT }
          : {
              role: UserRole.STUDENT,
              OR: [
                { classroom: { createdById: userId } },
                { enrollments: { some: { classroom: { createdById: userId } } } },
              ],
            },
        orderBy: { fullName: 'asc' },
        select: {
          id: true,
          fullName: true,
          email: true,
          role: true,
          isActive: true,
          identifierNumber: true,
          institution: true,
          cohort: true,
          classroomId: true,
          classroom: { select: { id: true, name: true, code: true, isActive: true } },
          enrollments: { select: { classroomId: true } },
          createdAt: true,
          studyProgress: {
            select: { status: true },
          },
          quizAttempts: {
            orderBy: { completedAt: 'desc' },
            include: {
              quiz: { select: { title: true } },
            },
          },
        },
      }),
      prisma.practicumQuiz.findMany({
        where: isAdmin ? {} : { createdById: userId },
        orderBy: { createdAt: 'desc' },
        include: {
          region: { select: { nameId: true } },
          classroom: { select: { id: true, name: true, code: true } },
          targetClassrooms: {
            include: { classroom: { select: { id: true, name: true, code: true, isActive: true } } },
          },
          createdBy: { select: { id: true, fullName: true } },
          _count: { select: { questions: true, attempts: true } },
        },
      }),
      prisma.quizAttempt.findMany({
        where: isAdmin ? {} : { quiz: { createdById: userId } },
        orderBy: { completedAt: 'desc' },
        take: 30,
        include: {
          user: { select: { fullName: true, identifierNumber: true } },
          quiz: { select: { title: true } },
        },
      }),
      prisma.anatomicalStructure.count(),
      prisma.classroom.findMany({
        where: isAdmin ? {} : { createdById: userId },
        orderBy: { createdAt: 'desc' },
        include: {
          createdBy: { select: { id: true, fullName: true } },
          _count: { select: { members: true, enrollments: true, quizzes: true } },
        },
      }),
    ]);

    const averageClassScore =
      attempts.length > 0
        ? Math.round(attempts.reduce((acc, a) => acc + a.percentage, 0) / attempts.length)
        : 0;

    const studentSummaries = learners.map((s) => {
      const mastered = s.studyProgress.filter((p) => p.status === 'MASTERED').length;
      const avgScore =
        s.quizAttempts.length > 0
          ? Math.round(s.quizAttempts.reduce((acc, a) => acc + a.percentage, 0) / s.quizAttempts.length)
          : null;

      return {
        id: s.id,
        fullName: s.fullName,
        email: s.email,
        role: s.role,
        isActive: s.isActive,
        identifierNumber: s.identifierNumber,
        institution: s.institution,
        cohort: s.cohort,
        classroomId: s.classroomId,
        classroomName: s.classroom?.name || null,
        classroomCode: s.classroom?.code || null,
        masteredCount: mastered,
        masteryPercent: structuresCount > 0 ? Math.round((mastered / structuresCount) * 100) : 0,
        attemptCount: s.quizAttempts.length,
        averageScore: avgScore,
        lastAttemptAt: s.quizAttempts[0]?.completedAt || null,
      };
    });

    res.json({
      stats: {
        totalStudents: learners.length,
        totalActiveClasses: classrooms.filter((c) => c.isActive).length,
        totalClasses: classrooms.length,
        totalQuizzes: quizzes.length,
        totalStructures: structuresCount,
        totalAttempts: attempts.length,
        averageClassScore,
      },
      students: studentSummaries,
      classrooms: classrooms.map((c) => ({
        id: c.id,
        name: c.name,
        code: c.code,
        description: c.description,
        isActive: c.isActive,
        createdById: c.createdById,
        lecturerName: c.createdBy.fullName,
        memberCount: Math.max(c._count.enrollments, c._count.members),
        quizCount: c._count.quizzes,
        createdAt: c.createdAt,
      })),
      quizzes: quizzes.map((q) => {
        const mappedTargets =
          q.targetClassrooms.length > 0
            ? q.targetClassrooms.map((tc) => ({
                id: tc.classroom.id,
                code: tc.classroom.code,
                name: tc.classroom.name,
              }))
            : q.classroom
              ? [{ id: q.classroom.id, code: q.classroom.code, name: q.classroom.name }]
              : [];
        return {
          id: q.id,
          title: q.title,
          description: q.description,
          durationMinutes: q.durationMinutes,
          isPublished: q.isPublished,
          regionName: q.region?.nameId || 'Semua Bagian',
          classroomId: q.classroomId,
          classroomCode: q.classroom?.code || null,
          classroomName: q.classroom?.name || null,
          targetClassrooms: mappedTargets,
          createdById: q.createdById,
          createdByName: q.createdBy.fullName,
          questionCount: q._count.questions,
          attemptCount: q._count.attempts,
          createdAt: q.createdAt,
        };
      }),
      recentAttempts: attempts,
    });
  } catch (err) {
    console.error('Lecturer overview error:', err);
    res.status(500).json({ error: 'Gagal memuat dashboard dosen.' });
  }
});

// ================= CLASSROOM MANAGEMENT (ADMIN: ALL | DOSEN: OWN CLASSES ONLY) =================

const createClassSchema = z.object({
  name: z.string().min(3, 'Nama kelas minimal 3 karakter'),
  code: z
    .string()
    .min(3, 'Kode kelas minimal 3 karakter')
    .max(24, 'Kode kelas maksimal 24 karakter')
    .regex(/^[A-Za-z0-9_-]+$/, 'Kode kelas hanya boleh huruf, angka, tanda hubung (-), atau garis bawah (_)'),
  description: z.string().optional().default(''),
  isActive: z.boolean().optional().default(true),
});

router.get('/classes', async (req, res) => {
  try {
    const isAdmin = req.user!.role === UserRole.ADMIN;
    const classrooms = await prisma.classroom.findMany({
      where: isAdmin ? {} : { createdById: req.user!.userId },
      orderBy: { createdAt: 'desc' },
      include: {
        createdBy: { select: { fullName: true } },
        _count: { select: { members: true, enrollments: true, quizzes: true } },
      },
    });
    res.json({
      classrooms: classrooms.map((c) => ({
        id: c.id,
        name: c.name,
        code: c.code,
        description: c.description,
        isActive: c.isActive,
        createdById: c.createdById,
        lecturerName: c.createdBy.fullName,
        memberCount: Math.max(c._count.enrollments, c._count.members),
        quizCount: c._count.quizzes,
        createdAt: c.createdAt,
      })),
    });
  } catch (err) {
    console.error('Get classes error:', err);
    res.status(500).json({ error: 'Gagal memuat daftar kelas.' });
  }
});

router.post('/classes', async (req, res) => {
  const parsed = createClassSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Data kelas tidak valid.' });
    return;
  }

  const normalizedCode = parsed.data.code.trim().toUpperCase();
  try {
    const existing = await prisma.classroom.findUnique({ where: { code: normalizedCode } });
    if (existing) {
      res.status(409).json({ error: `Kode kelas "${normalizedCode}" sudah digunakan.` });
      return;
    }

    const classroom = await prisma.classroom.create({
      data: {
        name: parsed.data.name.trim(),
        code: normalizedCode,
        description: parsed.data.description.trim(),
        isActive: parsed.data.isActive,
        createdById: req.user!.userId,
      },
    });

    res.status(201).json({ classroom });
  } catch (err) {
    console.error('Create class error:', err);
    res.status(500).json({ error: 'Gagal membuat kelas baru.' });
  }
});

router.put('/classes/:id', async (req, res) => {
  const parsed = createClassSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Data kelas tidak valid.' });
    return;
  }

  const isAdmin = req.user!.role === UserRole.ADMIN;
  const normalizedCode = parsed.data.code.trim().toUpperCase();

  try {
    const existing = await prisma.classroom.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      res.status(404).json({ error: 'Kelas tidak ditemukan.' });
      return;
    }
    if (!isAdmin && existing.createdById !== req.user!.userId) {
      res.status(403).json({ error: 'Anda hanya dapat mengubah kelas yang Anda buat sendiri.' });
      return;
    }

    if (normalizedCode !== existing.code) {
      const dup = await prisma.classroom.findUnique({ where: { code: normalizedCode } });
      if (dup) {
        res.status(409).json({ error: `Kode kelas "${normalizedCode}" sudah digunakan.` });
        return;
      }
    }

    const updated = await prisma.classroom.update({
      where: { id: existing.id },
      data: {
        name: parsed.data.name.trim(),
        code: normalizedCode,
        description: parsed.data.description.trim(),
        isActive: parsed.data.isActive,
      },
    });

    res.json({ classroom: updated });
  } catch (err) {
    console.error('Update class error:', err);
    res.status(500).json({ error: 'Gagal memperbarui kelas.' });
  }
});

router.get('/classes/:id/members', async (req, res) => {
  const isAdmin = req.user!.role === UserRole.ADMIN;
  try {
    const [classroom, structuresCount] = await Promise.all([
      prisma.classroom.findUnique({
        where: { id: req.params.id },
        include: {
          createdBy: { select: { fullName: true } },
          members: {
            where: { role: UserRole.STUDENT },
            orderBy: { fullName: 'asc' },
            select: {
              id: true,
              fullName: true,
              email: true,
              identifierNumber: true,
              isActive: true,
              createdAt: true,
              studyProgress: { select: { status: true } },
              quizAttempts: { select: { percentage: true, completedAt: true } },
            },
          },
          enrollments: {
            where: { user: { role: UserRole.STUDENT } },
            orderBy: { joinedAt: 'desc' },
            include: {
              user: {
                select: {
                  id: true,
                  fullName: true,
                  email: true,
                  identifierNumber: true,
                  isActive: true,
                  createdAt: true,
                  studyProgress: { select: { status: true } },
                  quizAttempts: { select: { percentage: true, completedAt: true } },
                },
              },
            },
          },
        },
      }),
      prisma.anatomicalStructure.count(),
    ]);

    if (!classroom) {
      res.status(404).json({ error: 'Kelas tidak ditemukan.' });
      return;
    }
    if (!isAdmin && classroom.createdById !== req.user!.userId) {
      res.status(403).json({ error: 'Anda hanya dapat melihat detail kelas yang Anda buat sendiri.' });
      return;
    }

    // Merge enrolled students + legacy direct classroomId members without duplicates
    const studentMap = new Map<string, (typeof classroom.members)[number]>();
    for (const e of classroom.enrollments) studentMap.set(e.user.id, e.user);
    for (const m of classroom.members) studentMap.set(m.id, m);

    const members = Array.from(studentMap.values())
      .sort((a, b) => a.fullName.localeCompare(b.fullName))
      .map((m) => {
        const mastered = m.studyProgress.filter((p) => p.status === 'MASTERED').length;
        const avgScore =
          m.quizAttempts.length > 0
            ? Math.round(
                m.quizAttempts.reduce((acc, a) => acc + a.percentage, 0) / m.quizAttempts.length
              )
            : null;
        return {
          id: m.id,
          fullName: m.fullName,
          email: m.email,
          identifierNumber: m.identifierNumber,
          isActive: m.isActive,
          masteryPercent: structuresCount > 0 ? Math.round((mastered / structuresCount) * 100) : 0,
          attemptCount: m.quizAttempts.length,
          averageScore: avgScore,
          createdAt: m.createdAt,
        };
      });

    res.json({
      classroom: {
        id: classroom.id,
        name: classroom.name,
        code: classroom.code,
        description: classroom.description,
        isActive: classroom.isActive,
        lecturerName: classroom.createdBy.fullName,
      },
      members,
    });
  } catch (err) {
    console.error('Get class members error:', err);
    res.status(500).json({ error: 'Gagal memuat peserta kelas.' });
  }
});

router.delete('/classes/:id/members/:studentId', async (req, res) => {
  const isAdmin = req.user!.role === UserRole.ADMIN;
  try {
    const classroom = await prisma.classroom.findUnique({ where: { id: req.params.id } });
    if (!classroom) {
      res.status(404).json({ error: 'Kelas tidak ditemukan.' });
      return;
    }
    if (!isAdmin && classroom.createdById !== req.user!.userId) {
      res.status(403).json({ error: 'Anda hanya dapat mengeluarkan peserta dari kelas yang Anda buat.' });
      return;
    }

    const student = await prisma.user.findUnique({ where: { id: req.params.studentId } });
    if (!student) {
      res.status(404).json({ error: 'Mahasiswa tidak ditemukan.' });
      return;
    }

    // Remove enrollment in this class
    await prisma.classroomEnrollment.deleteMany({
      where: { userId: student.id, classroomId: classroom.id },
    });

    // If kicked class was their active default class, switch default to another active enrolled class (or null)
    if (student.classroomId === classroom.id) {
      const nextEnrollment = await prisma.classroomEnrollment.findFirst({
        where: { userId: student.id, classroom: { isActive: true } },
        orderBy: { joinedAt: 'desc' },
      });
      await prisma.user.update({
        where: { id: student.id },
        data: { classroomId: nextEnrollment?.classroomId || null },
      });
    }

    res.json({ kicked: true, studentName: student.fullName });
  } catch (err) {
    console.error('Kick class member error:', err);
    res.status(500).json({ error: 'Gagal mengeluarkan mahasiswa dari kelas.' });
  }
});

router.patch('/classes/:id/toggle', async (req, res) => {
  const isAdmin = req.user!.role === UserRole.ADMIN;
  try {
    const existing = await prisma.classroom.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      res.status(404).json({ error: 'Kelas tidak ditemukan.' });
      return;
    }
    if (!isAdmin && existing.createdById !== req.user!.userId) {
      res.status(403).json({ error: 'Anda hanya dapat mengubah status kelas yang Anda buat.' });
      return;
    }

    const updated = await prisma.classroom.update({
      where: { id: existing.id },
      data: { isActive: !existing.isActive },
    });

    res.json({ classroom: updated });
  } catch (err) {
    console.error('Toggle class error:', err);
    res.status(500).json({ error: 'Gagal mengubah status kelas.' });
  }
});

router.delete('/classes/:id', async (req, res) => {
  const isAdmin = req.user!.role === UserRole.ADMIN;
  try {
    const existing = await prisma.classroom.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      res.status(404).json({ error: 'Kelas tidak ditemukan.' });
      return;
    }
    if (!isAdmin && existing.createdById !== req.user!.userId) {
      res.status(403).json({ error: 'Anda hanya dapat menghapus kelas yang Anda buat.' });
      return;
    }

    await prisma.classroom.delete({ where: { id: existing.id } });
    res.json({ deleted: true });
  } catch (err) {
    console.error('Delete class error:', err);
    res.status(500).json({ error: 'Gagal menghapus kelas.' });
  }
});

// ================= USER MANAGEMENT =================
// ADMIN: manages all users (STUDENT, LECTURER, ADMIN)
// LECTURER (Dokter/Dosen): accesses STUDENT accounts and can reset student passwords / manage student class & status

router.get('/users', async (req, res) => {
  try {
    const isAdmin = req.user!.role === UserRole.ADMIN;
    const users = await prisma.user.findMany({
      where: isAdmin ? {} : { role: UserRole.STUDENT },
      orderBy: [{ role: 'asc' }, { createdAt: 'desc' }],
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        isActive: true,
        identifierNumber: true,
        institution: true,
        cohort: true,
        classroomId: true,
        classroom: { select: { id: true, name: true, code: true, isActive: true } },
        createdAt: true,
        _count: { select: { quizAttempts: true } },
      },
    });

    res.json({
      users: users.map((u) => ({
        ...u,
        attemptCount: u._count.quizAttempts,
        _count: undefined,
      })),
    });
  } catch (err) {
    console.error('List users error:', err);
    res.status(500).json({ error: 'Gagal memuat daftar pengguna.' });
  }
});

const createUserSchema = z.object({
  email: z.string().email('Format email tidak valid'),
  password: z.string().min(6, 'Password minimal 6 karakter'),
  fullName: z.string().min(2, 'Nama lengkap minimal 2 karakter'),
  role: z.enum(['STUDENT', 'LECTURER', 'ADMIN']),
  identifierNumber: z.string().optional().default(''),
  institution: z.string().optional().default(''),
  classroomId: z.string().nullable().optional(),
  isActive: z.boolean().optional().default(true),
});

router.post('/users', async (req, res) => {
  const parsed = createUserSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Data pengguna tidak valid.' });
    return;
  }

  const isAdmin = req.user!.role === UserRole.ADMIN;
  if (!isAdmin && parsed.data.role !== 'STUDENT') {
    res.status(403).json({ error: 'Dokter/Dosen hanya dapat menambahkan akun Mahasiswa. Hubungi Admin untuk akun Dosen/Admin.' });
    return;
  }

  const normalizedEmail = parsed.data.email.toLowerCase().trim();
  try {
    const existing = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (existing) {
      res.status(409).json({ error: 'Email sudah terdaftar.' });
      return;
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, 10);
    const user = await prisma.user.create({
      data: {
        email: normalizedEmail,
        passwordHash,
        fullName: parsed.data.fullName.trim(),
        role: parsed.data.role as UserRole,
        isActive: parsed.data.isActive,
        identifierNumber: parsed.data.identifierNumber.trim() || `${parsed.data.role}-${Date.now().toString().slice(-4)}`,
        institution:
          parsed.data.institution.trim() ||
          (parsed.data.role === 'ADMIN'
            ? 'Admin Sistem'
            : parsed.data.role === 'LECTURER'
              ? 'Dokter / Dosen Anatomi'
              : 'Mahasiswa'),
        classroomId: parsed.data.role === 'STUDENT' ? parsed.data.classroomId || null : null,
      },
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        isActive: true,
        identifierNumber: true,
        institution: true,
        classroomId: true,
        classroom: { select: { id: true, name: true, code: true, isActive: true } },
        createdAt: true,
      },
    });

    res.status(201).json({ user });
  } catch (err) {
    console.error('Create user error:', err);
    res.status(500).json({ error: 'Gagal menambahkan pengguna.' });
  }
});

const updateUserSchema = z.object({
  fullName: z.string().min(2).optional(),
  role: z.enum(['STUDENT', 'LECTURER', 'ADMIN']).optional(),
  identifierNumber: z.string().optional(),
  institution: z.string().optional(),
  classroomId: z.string().nullable().optional(),
  isActive: z.boolean().optional(),
  newPassword: z.string().min(6).optional().or(z.literal('')),
});

router.put('/users/:id', async (req, res) => {
  const parsed = updateUserSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Data perubahan user tidak valid.' });
    return;
  }

  const isAdmin = req.user!.role === UserRole.ADMIN;

  try {
    const target = await prisma.user.findUnique({ where: { id: req.params.id } });
    if (!target) {
      res.status(404).json({ error: 'Pengguna tidak ditemukan.' });
      return;
    }

    if (!isAdmin && target.role !== UserRole.STUDENT) {
      res.status(403).json({ error: 'Dokter/Dosen hanya dapat mengelola dan mereset password akun Mahasiswa.' });
      return;
    }
    if (!isAdmin && parsed.data.role && parsed.data.role !== 'STUDENT') {
      res.status(403).json({ error: 'Hanya Admin yang dapat mengubah peran menjadi Dosen atau Admin.' });
      return;
    }

    if (req.params.id === req.user!.userId && parsed.data.isActive === false) {
      res.status(400).json({ error: 'Anda tidak dapat menonaktifkan akun Anda sendiri.' });
      return;
    }
    if (req.params.id === req.user!.userId && parsed.data.role && parsed.data.role !== req.user!.role) {
      res.status(400).json({ error: 'Anda tidak dapat mengubah peran akun Anda sendiri.' });
      return;
    }

    const updateData: Record<string, unknown> = {};
    if (parsed.data.fullName !== undefined) updateData.fullName = parsed.data.fullName.trim();
    if (isAdmin && parsed.data.role !== undefined) updateData.role = parsed.data.role as UserRole;
    if (parsed.data.identifierNumber !== undefined) updateData.identifierNumber = parsed.data.identifierNumber.trim();
    if (parsed.data.institution !== undefined) updateData.institution = parsed.data.institution.trim();
    if (parsed.data.classroomId !== undefined) updateData.classroomId = parsed.data.classroomId || null;
    if (parsed.data.isActive !== undefined) updateData.isActive = parsed.data.isActive;
    if (parsed.data.newPassword && parsed.data.newPassword.length >= 6) {
      updateData.passwordHash = await bcrypt.hash(parsed.data.newPassword, 10);
    }

    const user = await prisma.user.update({
      where: { id: req.params.id },
      data: updateData,
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        isActive: true,
        identifierNumber: true,
        institution: true,
        classroomId: true,
        classroom: { select: { id: true, name: true, code: true, isActive: true } },
        createdAt: true,
      },
    });

    res.json({ user });
  } catch (err) {
    console.error('Update user error:', err);
    res.status(500).json({ error: 'Gagal memperbarui data pengguna.' });
  }
});

router.delete('/users/:id', async (req, res) => {
  if (req.params.id === req.user!.userId) {
    res.status(400).json({ error: 'Anda tidak dapat menghapus akun Anda sendiri.' });
    return;
  }

  try {
    const target = await prisma.user.findUnique({ where: { id: req.params.id } });
    if (!target) {
      res.status(404).json({ error: 'Pengguna tidak ditemukan.' });
      return;
    }
    if (req.user!.role !== UserRole.ADMIN && target.role !== UserRole.STUDENT) {
      res.status(403).json({ error: 'Hanya Admin yang dapat menghapus akun Dosen atau Admin.' });
      return;
    }

    await prisma.user.delete({ where: { id: req.params.id } });
    res.json({ deleted: true });
  } catch (err) {
    console.error('Delete user error:', err);
    res.status(500).json({ error: 'Gagal menghapus pengguna.' });
  }
});

// ================= STRUCTURE & QUIZ MANAGEMENT =================

const updateStructureSchema = z.object({
  nameId: z.string().min(2),
  nameLatin: z.string().min(2),
  boneType: z.string().min(2).optional(),
  description: z.string().min(5),
  clinicalNotes: z.string().min(3),
  articulation: z.string().min(3),
  modelUrl: z.string().url().optional().or(z.literal('')).nullable(),
});

router.put('/structures/:id', async (req, res) => {
  const parsed = updateStructureSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Data materi tidak valid.' });
    return;
  }

  try {
    const updated = await prisma.anatomicalStructure.update({
      where: { id: req.params.id },
      data: {
        nameId: parsed.data.nameId.trim(),
        nameLatin: parsed.data.nameLatin.trim(),
        ...(parsed.data.boneType ? { boneType: parsed.data.boneType.trim() } : {}),
        description: parsed.data.description.trim(),
        clinicalNotes: parsed.data.clinicalNotes.trim(),
        articulation: parsed.data.articulation.trim(),
        modelUrl: parsed.data.modelUrl ? parsed.data.modelUrl.trim() : null,
      },
      include: { region: true, landmarks: true },
    });

    res.json({ structure: updated });
  } catch (err) {
    console.error('Update structure error:', err);
    res.status(500).json({ error: 'Gagal memperbarui materi anatomi.' });
  }
});

const createQuizSchema = z.object({
  title: z.string().min(3, 'Judul kuis minimal 3 karakter'),
  description: z.string().min(5, 'Deskripsi minimal 5 karakter'),
  regionId: z.string().optional().nullable(),
  classroomId: z.string().optional().nullable(),
  classroomIds: z.array(z.string()).optional(),
  durationMinutes: z.number().int().min(3).max(120).default(15),
  isPublished: z.boolean().default(true),
  questions: z
    .array(
      z.object({
        questionType: z.enum(['IDENTIFY_3D', 'MCQ']),
        promptText: z.string().min(5),
        targetStructureId: z.string().optional().nullable(),
        options: z.array(z.string()).optional(),
        correctAnswer: z.string().min(1),
        explanation: z.string().min(3),
      })
    )
    .min(1, 'Minimal tambahkan 1 soal'),
});

router.post('/quizzes', async (req, res) => {
  const parsed = createQuizSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Data kuis tidak valid.' });
    return;
  }

  const isAdmin = req.user!.role === UserRole.ADMIN;
  const uniqueClassroomIds = Array.from(
    new Set(
      (parsed.data.classroomIds ?? (parsed.data.classroomId ? [parsed.data.classroomId] : [])).filter(
        Boolean
      )
    )
  );

  try {
    if (uniqueClassroomIds.length > 0) {
      const foundClasses = await prisma.classroom.findMany({
        where: { id: { in: uniqueClassroomIds } },
        select: { id: true, createdById: true },
      });
      if (foundClasses.length !== uniqueClassroomIds.length) {
        res.status(404).json({ error: 'Salah satu kelas target tidak ditemukan.' });
        return;
      }
      if (!isAdmin && foundClasses.some((c) => c.createdById !== req.user!.userId)) {
        res.status(403).json({ error: 'Dosen hanya dapat memilih kelas yang Anda buat sendiri.' });
        return;
      }
    }

    const quiz = await prisma.practicumQuiz.create({
      data: {
        title: parsed.data.title.trim(),
        description: parsed.data.description.trim(),
        regionId: parsed.data.regionId || null,
        classroomId: uniqueClassroomIds.length === 1 ? uniqueClassroomIds[0] : null,
        createdById: req.user!.userId,
        durationMinutes: parsed.data.durationMinutes,
        isPublished: parsed.data.isPublished,
        ...(uniqueClassroomIds.length > 0
          ? {
              targetClassrooms: {
                create: uniqueClassroomIds.map((cid) => ({ classroomId: cid })),
              },
            }
          : {}),
        questions: {
          create: parsed.data.questions.map((q, index) => ({
            questionType: q.questionType as QuestionType,
            promptText: q.promptText.trim(),
            targetStructureId: q.targetStructureId || null,
            options: q.questionType === 'MCQ' ? q.options || [] : undefined,
            correctAnswer: q.correctAnswer.trim(),
            explanation: q.explanation.trim(),
            sortOrder: index + 1,
          })),
        },
      },
      include: {
        _count: { select: { questions: true } },
      },
    });

    res.status(201).json({ quiz });
  } catch (err) {
    console.error('Create quiz error:', err);
    res.status(500).json({ error: 'Gagal membuat paket kuis.' });
  }
});

router.get('/quizzes/:id', async (req, res) => {
  const isAdmin = req.user!.role === UserRole.ADMIN;
  try {
    const quiz = await prisma.practicumQuiz.findUnique({
      where: { id: req.params.id },
      include: {
        targetClassrooms: { select: { classroomId: true } },
        questions: {
          orderBy: { sortOrder: 'asc' },
        },
      },
    });
    if (!quiz) {
      res.status(404).json({ error: 'Kuis tidak ditemukan.' });
      return;
    }
    if (!isAdmin && quiz.createdById !== req.user!.userId) {
      res.status(403).json({ error: 'Anda hanya dapat melihat kuis yang Anda buat sendiri.' });
      return;
    }
    const classroomIds =
      quiz.targetClassrooms.length > 0
        ? quiz.targetClassrooms.map((t) => t.classroomId)
        : quiz.classroomId
          ? [quiz.classroomId]
          : [];
    res.json({ quiz: { ...quiz, classroomIds } });
  } catch (err) {
    console.error('Get lecturer quiz detail error:', err);
    res.status(500).json({ error: 'Gagal memuat detail kuis.' });
  }
});

router.put('/quizzes/:id', async (req, res) => {
  const parsed = createQuizSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Data kuis tidak valid.' });
    return;
  }

  const isAdmin = req.user!.role === UserRole.ADMIN;
  const uniqueClassroomIds = Array.from(
    new Set(
      (parsed.data.classroomIds ?? (parsed.data.classroomId ? [parsed.data.classroomId] : [])).filter(
        Boolean
      )
    )
  );

  try {
    const existing = await prisma.practicumQuiz.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      res.status(404).json({ error: 'Kuis tidak ditemukan.' });
      return;
    }
    if (!isAdmin && existing.createdById !== req.user!.userId) {
      res.status(403).json({ error: 'Anda hanya dapat mengubah kuis yang Anda buat sendiri.' });
      return;
    }
    if (uniqueClassroomIds.length > 0) {
      const foundClasses = await prisma.classroom.findMany({
        where: { id: { in: uniqueClassroomIds } },
        select: { id: true, createdById: true },
      });
      if (foundClasses.length !== uniqueClassroomIds.length) {
        res.status(404).json({ error: 'Salah satu kelas target tidak ditemukan.' });
        return;
      }
      if (!isAdmin && foundClasses.some((c) => c.createdById !== req.user!.userId)) {
        res.status(403).json({ error: 'Dosen hanya dapat menempatkan kuis di kelas yang Anda buat sendiri.' });
        return;
      }
    }

    const updated = await prisma.$transaction(async (tx) => {
      await tx.quizQuestion.deleteMany({ where: { quizId: existing.id } });
      await tx.quizClassroom.deleteMany({ where: { quizId: existing.id } });
      return tx.practicumQuiz.update({
        where: { id: existing.id },
        data: {
          title: parsed.data.title.trim(),
          description: parsed.data.description.trim(),
          regionId: parsed.data.regionId || null,
          classroomId: uniqueClassroomIds.length === 1 ? uniqueClassroomIds[0] : null,
          durationMinutes: parsed.data.durationMinutes,
          isPublished: parsed.data.isPublished,
          ...(uniqueClassroomIds.length > 0
            ? {
                targetClassrooms: {
                  create: uniqueClassroomIds.map((cid) => ({ classroomId: cid })),
                },
              }
            : {}),
          questions: {
            create: parsed.data.questions.map((q, index) => ({
              questionType: q.questionType as QuestionType,
              promptText: q.promptText.trim(),
              targetStructureId: q.targetStructureId || null,
              options: q.questionType === 'MCQ' ? q.options || [] : undefined,
              correctAnswer: q.correctAnswer.trim(),
              explanation: q.explanation.trim(),
              sortOrder: index + 1,
            })),
          },
        },
        include: {
          _count: { select: { questions: true } },
        },
      });
    });

    res.json({ quiz: updated });
  } catch (err) {
    console.error('Update quiz error:', err);
    res.status(500).json({ error: 'Gagal memperbarui paket kuis.' });
  }
});

router.patch('/quizzes/:id/publish', async (req, res) => {
  const isAdmin = req.user!.role === UserRole.ADMIN;
  try {
    const existing = await prisma.practicumQuiz.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      res.status(404).json({ error: 'Kuis tidak ditemukan.' });
      return;
    }
    if (!isAdmin && existing.createdById !== req.user!.userId) {
      res.status(403).json({ error: 'Anda hanya dapat mengubah publikasi kuis yang Anda buat.' });
      return;
    }

    const updated = await prisma.practicumQuiz.update({
      where: { id: existing.id },
      data: { isPublished: !existing.isPublished },
    });

    res.json({ quiz: updated });
  } catch (err) {
    console.error('Toggle publish quiz error:', err);
    res.status(500).json({ error: 'Gagal mengubah status publikasi.' });
  }
});

router.delete('/quizzes/:id', async (req, res) => {
  const isAdmin = req.user!.role === UserRole.ADMIN;
  try {
    const existing = await prisma.practicumQuiz.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      res.status(404).json({ error: 'Kuis tidak ditemukan.' });
      return;
    }
    if (!isAdmin && existing.createdById !== req.user!.userId) {
      res.status(403).json({ error: 'Anda hanya dapat menghapus kuis yang Anda buat sendiri.' });
      return;
    }

    await prisma.practicumQuiz.delete({ where: { id: existing.id } });
    res.json({ deleted: true });
  } catch (err) {
    console.error('Delete quiz error:', err);
    res.status(500).json({ error: 'Gagal menghapus kuis.' });
  }
});

const escapeCsvCell = (v: string | number | null | undefined) => {
  const str = String(v ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

router.get('/export/progress', async (req, res) => {
  const isAdmin = req.user!.role === UserRole.ADMIN;
  const userId = req.user!.userId;
  try {
    const rawClassId = typeof req.query.classroomId === 'string' ? req.query.classroomId.trim() : '';
    const filterByClass = rawClassId && rawClassId !== 'ALL';

    const classroom = filterByClass
      ? await prisma.classroom.findUnique({
          where: { id: rawClassId },
          select: { id: true, code: true, name: true, createdById: true },
        })
      : null;

    if (filterByClass && !isAdmin && classroom && classroom.createdById !== userId) {
      res.status(403).json({ error: 'Anda hanya dapat mengunduh data dari kelas yang Anda buat.' });
      return;
    }

    const [structuresCount, learners] = await Promise.all([
      prisma.anatomicalStructure.count(),
      prisma.user.findMany({
        where: {
          role: UserRole.STUDENT,
          ...(filterByClass
            ? { classroomId: rawClassId }
            : isAdmin
              ? {}
              : { classroom: { createdById: userId } }),
        },
        orderBy: [{ classroom: { code: 'asc' } }, { fullName: 'asc' }],
        select: {
          fullName: true,
          email: true,
          identifierNumber: true,
          isActive: true,
          classroom: { select: { name: true, code: true } },
          studyProgress: { select: { status: true } },
          quizAttempts: {
            orderBy: { completedAt: 'desc' },
            select: { percentage: true, completedAt: true },
          },
        },
      }),
    ]);

    const header = [
      'NIM',
      'Nama Lengkap',
      'Email',
      'Kode Kelas',
      'Nama Kelas',
      'Status Akun',
      'Struktur Dikuasai',
      'Total Struktur',
      'Progres Jelajah (%)',
      'Jumlah Kuis Kelas',
      'Rata-rata Nilai (%)',
      'Pengerjaan Terakhir',
    ];

    const rows = learners.map((s) => {
      const mastered = s.studyProgress.filter((p) => p.status === 'MASTERED').length;
      const masteryPct = structuresCount > 0 ? Math.round((mastered / structuresCount) * 100) : 0;
      const avgScore =
        s.quizAttempts.length > 0
          ? Math.round(
              s.quizAttempts.reduce((acc, a) => acc + a.percentage, 0) / s.quizAttempts.length
            )
          : '';
      const lastDate = s.quizAttempts[0]?.completedAt
        ? s.quizAttempts[0].completedAt.toISOString()
        : '';

      return [
        escapeCsvCell(s.identifierNumber),
        escapeCsvCell(s.fullName),
        escapeCsvCell(s.email),
        escapeCsvCell(s.classroom?.code || '-'),
        escapeCsvCell(s.classroom?.name || 'Tanpa Kelas'),
        escapeCsvCell(s.isActive ? 'Aktif' : 'Nonaktif'),
        mastered,
        structuresCount,
        masteryPct,
        s.quizAttempts.length,
        avgScore,
        escapeCsvCell(lastDate),
      ];
    });

    const slug = classroom?.code ? classroom.code.replace(/[^A-Za-z0-9_-]/g, '') : 'semua-kelas';
    const csv = '\uFEFF' + [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="progres-nilai-${slug}.csv"`);
    res.send(csv);
  } catch (err) {
    console.error('Export progress error:', err);
    res.status(500).json({ error: 'Gagal mengekspor data progres & nilai.' });
  }
});

router.get('/export/grades', async (req, res) => {
  const isAdmin = req.user!.role === UserRole.ADMIN;
  const userId = req.user!.userId;
  try {
    const rawClassId = typeof req.query.classroomId === 'string' ? req.query.classroomId.trim() : '';
    const filterByClass = rawClassId && rawClassId !== 'ALL';

    const classroom = filterByClass
      ? await prisma.classroom.findUnique({
          where: { id: rawClassId },
          select: { id: true, code: true, createdById: true },
        })
      : null;

    if (filterByClass && !isAdmin && classroom && classroom.createdById !== userId) {
      res.status(403).json({ error: 'Anda hanya dapat mengunduh nilai dari kelas yang Anda buat.' });
      return;
    }

    const attempts = await prisma.quizAttempt.findMany({
      where: filterByClass
        ? { user: { classroomId: rawClassId }, ...(isAdmin ? {} : { quiz: { createdById: userId } }) }
        : isAdmin
          ? undefined
          : { quiz: { createdById: userId } },
      orderBy: { completedAt: 'desc' },
      include: {
        user: {
          select: {
            fullName: true,
            identifierNumber: true,
            email: true,
            role: true,
            classroom: { select: { name: true, code: true } },
          },
        },
        quiz: { select: { title: true } },
      },
    });

    const header = [
      'NIM/ID',
      'Nama',
      'Kode Kelas',
      'Nama Kelas',
      'Email',
      'Kuis Online Kelas',
      'Skor',
      'Total Soal',
      'Nilai (%)',
      'Tanggal',
    ];
    const rows = attempts.map((a) => [
      escapeCsvCell(a.user.identifierNumber),
      escapeCsvCell(a.user.fullName),
      escapeCsvCell(a.user.classroom?.code || '-'),
      escapeCsvCell(a.user.classroom?.name || 'Tanpa Kelas'),
      escapeCsvCell(a.user.email),
      escapeCsvCell(a.quiz.title),
      a.score,
      a.totalQuestions,
      a.percentage,
      escapeCsvCell(a.completedAt.toISOString()),
    ]);

    const slug = classroom?.code ? classroom.code.replace(/[^A-Za-z0-9_-]/g, '') : 'semua-kelas';
    const csv = '\uFEFF' + [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="rekap-kuis-${slug}.csv"`);
    res.send(csv);
  } catch (err) {
    console.error('Export grades error:', err);
    res.status(500).json({ error: 'Gagal mengekspor data nilai.' });
  }
});

export default router;
