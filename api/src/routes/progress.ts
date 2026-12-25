import { Router } from 'express';
import { z } from 'zod';
import { StudyStatus } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { requireAuth } from '../middleware/auth';

const router = Router();

router.use(requireAuth);

const upsertProgressSchema = z.object({
  status: z.enum(['UNSEEN', 'VIEWED', 'MASTERED']).optional(),
  isBookmarked: z.boolean().optional(),
  personalNotes: z.string().max(5000).optional(),
});

router.put('/:structureId', async (req, res) => {
  const parsed = upsertProgressSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Data progres tidak valid.' });
    return;
  }

  const userId = req.user!.userId;
  const { structureId } = req.params;

  try {
    const structure = await prisma.anatomicalStructure.findUnique({ where: { id: structureId } });
    if (!structure) {
      res.status(404).json({ error: 'Struktur anatomi tidak ditemukan.' });
      return;
    }

    const existing = await prisma.userStudyProgress.findUnique({
      where: { userId_structureId: { userId, structureId } },
    });

    const progress = await prisma.userStudyProgress.upsert({
      where: { userId_structureId: { userId, structureId } },
      update: {
        ...(parsed.data.status !== undefined ? { status: parsed.data.status as StudyStatus } : {}),
        ...(parsed.data.isBookmarked !== undefined ? { isBookmarked: parsed.data.isBookmarked } : {}),
        ...(parsed.data.personalNotes !== undefined ? { personalNotes: parsed.data.personalNotes } : {}),
      },
      create: {
        userId,
        structureId,
        status: (parsed.data.status as StudyStatus) || StudyStatus.VIEWED,
        isBookmarked: parsed.data.isBookmarked ?? false,
        personalNotes: parsed.data.personalNotes ?? (existing?.personalNotes || ''),
      },
    });

    res.json({ progress });
  } catch (err) {
    console.error('Update progress error:', err);
    res.status(500).json({ error: 'Gagal menyimpan progres belajar.' });
  }
});

router.get('/summary', async (req, res) => {
  try {
    const userId = req.user!.userId;

    const [regions, progressRows, attempts] = await Promise.all([
      prisma.region.findMany({
        orderBy: { sortOrder: 'asc' },
        include: {
          structures: {
            select: { id: true, nameId: true, nameLatin: true, slug: true, meshKey: true },
          },
        },
      }),
      prisma.userStudyProgress.findMany({
        where: { userId },
        include: {
          structure: {
            select: {
              id: true,
              slug: true,
              nameId: true,
              nameLatin: true,
              meshKey: true,
              region: { select: { slug: true, nameId: true, nameLatin: true } },
            },
          },
        },
        orderBy: { updatedAt: 'desc' },
      }),
      prisma.quizAttempt.findMany({
        where: { userId },
        orderBy: { completedAt: 'desc' },
        include: {
          quiz: {
            select: {
              id: true,
              title: true,
              region: { select: { nameId: true } },
            },
          },
        },
      }),
    ]);

    const progressByStructureId = new Map(progressRows.map((p) => [p.structureId, p]));

    let totalStructures = 0;
    let totalViewed = 0;
    let totalMastered = 0;

    const regionBreakdown = regions.map((r) => {
      const count = r.structures.length;
      let viewed = 0;
      let mastered = 0;
      for (const s of r.structures) {
        const p = progressByStructureId.get(s.id);
        if (p?.status === 'MASTERED') {
          mastered += 1;
          viewed += 1;
        } else if (p?.status === 'VIEWED') {
          viewed += 1;
        }
      }
      totalStructures += count;
      totalViewed += viewed;
      totalMastered += mastered;

      return {
        id: r.id,
        slug: r.slug,
        nameId: r.nameId,
        nameLatin: r.nameLatin,
        totalStructures: count,
        viewedCount: viewed,
        masteredCount: mastered,
        masteryPercent: count > 0 ? Math.round((mastered / count) * 100) : 0,
      };
    });

    const bookmarks = progressRows.filter((p) => p.isBookmarked);
    const notes = progressRows.filter((p) => p.personalNotes.trim().length > 0);
    const averageScore =
      attempts.length > 0
        ? Math.round(attempts.reduce((acc, a) => acc + a.percentage, 0) / attempts.length)
        : 0;

    res.json({
      overview: {
        totalStructures,
        viewedStructures: totalViewed,
        masteredStructures: totalMastered,
        masteryPercent: totalStructures > 0 ? Math.round((totalMastered / totalStructures) * 100) : 0,
        completedQuizzes: attempts.length,
        averageQuizScore: averageScore,
        bookmarkCount: bookmarks.length,
      },
      regionBreakdown,
      bookmarks,
      notes,
      recentAttempts: attempts,
    });
  } catch (err) {
    console.error('Get progress summary error:', err);
    res.status(500).json({ error: 'Gagal memuat ringkasan progres.' });
  }
});

export default router;
