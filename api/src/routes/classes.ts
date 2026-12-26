import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { requireAuth } from '../middleware/auth';

const router = Router();

const userWithClassroomSelect = {
  id: true,
  email: true,
  fullName: true,
  role: true,
  isActive: true,
  identifierNumber: true,
  institution: true,
  cohort: true,
  classroomId: true,
  classroom: {
    select: { id: true, name: true, code: true, isActive: true },
  },
};

// Authenticated student: list ONLY classrooms this user has joined (via shared code or registration)
router.get('/my', requireAuth, async (req, res) => {
  try {
    const userId = req.user!.userId;
    const me = await prisma.user.findUnique({
      where: { id: userId },
      select: { classroomId: true },
    });

    // Ensure legacy single classroomId is mirrored in enrollments table
    if (me?.classroomId) {
      await prisma.classroomEnrollment.upsert({
        where: { userId_classroomId: { userId, classroomId: me.classroomId } },
        create: { userId, classroomId: me.classroomId },
        update: {},
      });
    }

    const enrollments = await prisma.classroomEnrollment.findMany({
      where: { userId },
      orderBy: [{ classroom: { isActive: 'desc' } }, { joinedAt: 'desc' }],
      include: {
        classroom: {
          select: {
            id: true,
            name: true,
            code: true,
            description: true,
            isActive: true,
            createdBy: { select: { fullName: true } },
            _count: { select: { enrollments: true } },
          },
        },
      },
    });

    res.json({
      defaultClassroomId: me?.classroomId || null,
      classrooms: enrollments.map((e) => ({
        id: e.classroom.id,
        name: e.classroom.name,
        code: e.classroom.code,
        description: e.classroom.description,
        isActive: e.classroom.isActive,
        lecturerName: e.classroom.createdBy.fullName,
        memberCount: e.classroom._count.enrollments,
        isDefault: e.classroom.id === me?.classroomId,
        joinedAt: e.joinedAt,
      })),
    });
  } catch (err) {
    console.error('List my classes error:', err);
    res.status(500).json({ error: 'Gagal memuat daftar kelas Anda.' });
  }
});

// Keep /active for compatibility (returns active classes joined by student if authenticated, else active classes)
router.get('/active', async (_req, res) => {
  try {
    const classrooms = await prisma.classroom.findMany({
      where: { isActive: true },
      orderBy: [{ createdAt: 'desc' }],
      select: {
        id: true,
        name: true,
        code: true,
        description: true,
        isActive: true,
        createdBy: { select: { fullName: true } },
        _count: { select: { enrollments: true } },
      },
    });

    res.json({
      classrooms: classrooms.map((c) => ({
        id: c.id,
        name: c.name,
        code: c.code,
        description: c.description,
        isActive: c.isActive,
        lecturerName: c.createdBy.fullName,
        memberCount: c._count.enrollments,
      })),
    });
  } catch (err) {
    console.error('List active classes error:', err);
    res.status(500).json({ error: 'Gagal memuat daftar kelas aktif.' });
  }
});

const selectClassSchema = z.object({
  classroomId: z.string().optional(),
  classCode: z.string().optional(),
});

// Join a classroom by shared code (adds enrollment + sets as active default),
// OR switch active default classroom among classes the student has already joined!
router.put('/select', requireAuth, async (req, res) => {
  const parsed = selectClassSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Pilihan kelas tidak valid.' });
    return;
  }

  const userId = req.user!.userId;
  const { classroomId, classCode } = parsed.data;
  if (!classroomId && !classCode) {
    res.status(400).json({ error: 'Pilih kelas atau masukkan kode kelas yang dibagikan dosen.' });
    return;
  }

  try {
    // Backfill current default class into enrollments first so switching never loses old class!
    const currentMe = await prisma.user.findUnique({
      where: { id: userId },
      select: { classroomId: true },
    });
    if (currentMe?.classroomId) {
      await prisma.classroomEnrollment.upsert({
        where: { userId_classroomId: { userId, classroomId: currentMe.classroomId } },
        create: { userId, classroomId: currentMe.classroomId },
        update: {},
      });
    }

    if (classCode) {
      // Join via shared code!
      const normalizedCode = classCode.trim().toUpperCase();
      const classroom = await prisma.classroom.findUnique({ where: { code: normalizedCode } });
      if (!classroom) {
        res.status(404).json({ error: `Kode kelas "${normalizedCode}" tidak ditemukan.` });
        return;
      }
      if (!classroom.isActive) {
        res.status(400).json({ error: `Kelas "${classroom.name}" (${normalizedCode}) sedang tidak aktif.` });
        return;
      }

      await prisma.classroomEnrollment.upsert({
        where: { userId_classroomId: { userId, classroomId: classroom.id } },
        create: { userId, classroomId: classroom.id },
        update: {},
      });

      const updatedUser = await prisma.user.update({
        where: { id: userId },
        data: { classroomId: classroom.id },
        select: userWithClassroomSelect,
      });

      res.json({ user: updatedUser, joined: true });
      return;
    }

    // Switching active default classroom by classroomId: student MUST already be enrolled in that class!
    const classroom = await prisma.classroom.findUnique({ where: { id: classroomId! } });
    if (!classroom) {
      res.status(404).json({ error: 'Kelas tidak ditemukan.' });
      return;
    }
    if (!classroom.isActive) {
      res.status(400).json({ error: `Kelas "${classroom.name}" sedang tidak aktif.` });
      return;
    }

    const enrolled = await prisma.classroomEnrollment.findUnique({
      where: { userId_classroomId: { userId, classroomId: classroom.id } },
    });
    if (!enrolled) {
      res.status(403).json({
        error: 'Anda belum tergabung di kelas ini. Masukkan kode kelas yang dibagikan dosen terlebih dahulu.',
      });
      return;
    }

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: { classroomId: classroom.id },
      select: userWithClassroomSelect,
    });

    res.json({ user: updatedUser });
  } catch (err) {
    console.error('Select/join class error:', err);
    res.status(500).json({ error: 'Gagal memilih kelas.' });
  }
});

export default router;
