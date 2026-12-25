import { Router } from 'express';
import { prisma } from '../lib/prisma';
import { requireAuth } from '../middleware/auth';

const router = Router();

router.use(requireAuth);

router.get('/regions', async (req, res) => {
  try {
    const userId = req.user!.userId;
    const regions = await prisma.region.findMany({
      orderBy: { sortOrder: 'asc' },
      include: {
        structures: {
          orderBy: { sortOrder: 'asc' },
          include: {
            landmarks: true,
            studyProgress: {
              where: { userId },
              take: 1,
            },
          },
        },
      },
    });

    const formatted = regions.map((region) => ({
      ...region,
      structures: region.structures.map((s) => ({
        ...s,
        userProgress: s.studyProgress[0] || null,
        studyProgress: undefined,
      })),
    }));

    const totalEntriesDisplay = regions.reduce((acc, r) => acc + r.totalEntriesDisplay, 0);

    res.json({
      regions: formatted,
      summary: {
        regionCount: regions.length,
        totalEntriesDisplay,
        interactiveStructureCount: formatted.reduce((acc, r) => acc + r.structures.length, 0),
      },
    });
  } catch (err) {
    console.error('Get regions error:', err);
    res.status(500).json({ error: 'Gagal memuat data atlas anatomi.' });
  }
});

router.get('/structures', async (req, res) => {
  try {
    const userId = req.user!.userId;
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const regionSlug = typeof req.query.regionSlug === 'string' ? req.query.regionSlug : undefined;
    const featuredComplex = req.query.featuredComplex === 'true';

    const structures = await prisma.anatomicalStructure.findMany({
      where: {
        ...(regionSlug ? { region: { slug: regionSlug } } : {}),
        ...(featuredComplex ? { isFeaturedComplex: true } : {}),
        ...(q
          ? {
              OR: [
                { nameId: { contains: q, mode: 'insensitive' } },
                { nameLatin: { contains: q, mode: 'insensitive' } },
                { description: { contains: q, mode: 'insensitive' } },
                { region: { nameId: { contains: q, mode: 'insensitive' } } },
                { region: { nameLatin: { contains: q, mode: 'insensitive' } } },
              ],
            }
          : {}),
      },
      orderBy: [{ region: { sortOrder: 'asc' } }, { sortOrder: 'asc' }],
      include: {
        region: {
          select: {
            id: true,
            slug: true,
            nameId: true,
            nameLatin: true,
            meshGroupKey: true,
          },
        },
        landmarks: true,
        studyProgress: {
          where: { userId },
          take: 1,
        },
      },
    });

    res.json({
      structures: structures.map((s) => ({
        ...s,
        userProgress: s.studyProgress[0] || null,
        studyProgress: undefined,
      })),
    });
  } catch (err) {
    console.error('Search structures error:', err);
    res.status(500).json({ error: 'Gagal mencari struktur anatomi.' });
  }
});

router.get('/structures/:idOrSlug', async (req, res) => {
  try {
    const userId = req.user!.userId;
    const { idOrSlug } = req.params;

    const structure = await prisma.anatomicalStructure.findFirst({
      where: {
        OR: [{ id: idOrSlug }, { slug: idOrSlug }, { meshKey: idOrSlug }],
      },
      include: {
        region: true,
        landmarks: true,
        studyProgress: {
          where: { userId },
          take: 1,
        },
      },
    });

    if (!structure) {
      res.status(404).json({ error: 'Struktur anatomi tidak ditemukan.' });
      return;
    }

    res.json({
      structure: {
        ...structure,
        userProgress: structure.studyProgress[0] || null,
        studyProgress: undefined,
      },
    });
  } catch (err) {
    console.error('Get structure detail error:', err);
    res.status(500).json({ error: 'Gagal memuat detail struktur anatomi.' });
  }
});

export default router;
