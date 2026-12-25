import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { requireAuth } from '../middleware/auth';

const router = Router();

// Public & authenticated: list all currently ACTIVE classrooms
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
        _count: { select: { members: true } },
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
        memberCount: c._count.members,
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

// Student selects/switches to an ACTIVE classroom
router.put('/select', requireAuth, async (req, res) => {
  const parsed = selectClassSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Pilihan kelas tidak valid.' });
    return;
  }

  const { classroomId, classCode } = parsed.data;
  if (!classroomId && !classCode) {
    res.status(400).json({ error: 'Pilih kelas atau masukkan kode kelas.' });
    return;
  }

  try {
    const classroom = classroomId
      ? await prisma.classroom.findUnique({ where: { id: classroomId } })
      : await prisma.classroom.findUnique({ where: { code: classCode!.trim().toUpperCase() } });

    if (!classroom) {
      res.status(404).json({ error: 'Kelas tidak ditemukan.' });
      return;
    }

    if (!classroom.isActive) {
      res.status(400).json({ error: `Kelas "${classroom.name}" sedang tidak aktif.` });
      return;
    }

    const updatedUser = await prisma.user.update({
      where: { id: req.user!.userId },
      data: { classroomId: classroom.id },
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
        classroom: {
          select: { id: true, name: true, code: true, isActive: true },
        },
      },
    });

    res.json({ user: updatedUser });
  } catch (err) {
    console.error('Select class error:', err);
    res.status(500).json({ error: 'Gagal memilih kelas.' });
  }
});

export default router;
