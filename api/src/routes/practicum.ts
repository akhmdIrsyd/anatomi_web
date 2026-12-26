import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { requireAuth } from '../middleware/auth';

const router = Router();

router.use(requireAuth);

router.get('/quizzes', async (req, res) => {
  try {
    const userId = req.user!.userId;
    const isStaff = req.user!.role === 'LECTURER' || req.user!.role === 'ADMIN';

    let studentClassroomId: string | null = null;
    let studentClassOwnerId: string | null = null;
    if (!isStaff) {
      const me = await prisma.user.findUnique({
        where: { id: userId },
        select: {
          classroomId: true,
          classroom: { select: { id: true, createdById: true } },
        },
      });
      studentClassroomId = me?.classroomId || null;
      studentClassOwnerId = me?.classroom?.createdById || null;
    }

    const quizzes = await prisma.practicumQuiz.findMany({
      where: isStaff
        ? {}
        : {
            isPublished: true,
            OR: studentClassroomId
              ? [
                  { targetClassrooms: { some: { classroomId: studentClassroomId } } },
                  { classroomId: studentClassroomId },
                  ...(studentClassOwnerId
                    ? [
                        {
                          classroomId: null,
                          targetClassrooms: { none: {} },
                          createdById: studentClassOwnerId,
                        },
                      ]
                    : []),
                  {
                    classroomId: null,
                    targetClassrooms: { none: {} },
                    createdBy: { role: 'ADMIN' },
                  },
                ]
              : [
                  {
                    classroomId: null,
                    targetClassrooms: { none: {} },
                    createdBy: { role: 'ADMIN' },
                  },
                ],
          },
      orderBy: { createdAt: 'asc' },
      include: {
        region: { select: { id: true, slug: true, nameId: true, nameLatin: true } },
        classroom: { select: { id: true, name: true, code: true } },
        targetClassrooms: {
          include: { classroom: { select: { id: true, name: true, code: true } } },
        },
        createdBy: { select: { fullName: true } },
        _count: { select: { questions: true, attempts: true } },
        attempts: {
          where: { userId },
          orderBy: { percentage: 'desc' },
          take: 1,
        },
      },
    });

    res.json({
      quizzes: quizzes.map((q) => {
        const matchedClass = studentClassroomId
          ? q.targetClassrooms.find((t) => t.classroomId === studentClassroomId)?.classroom ||
            q.classroom
          : q.classroom || q.targetClassrooms[0]?.classroom || null;
        return {
          id: q.id,
          title: q.title,
          description: q.description,
          durationMinutes: q.durationMinutes,
          isPublished: q.isPublished,
          region: q.region,
          classroom: matchedClass,
          createdBy: q.createdBy.fullName,
          questionCount: q._count.questions,
          totalAttempts: q._count.attempts,
          bestAttempt: q.attempts[0] || null,
          createdAt: q.createdAt,
        };
      }),
    });
  } catch (err) {
    console.error('Get quizzes error:', err);
    res.status(500).json({ error: 'Gagal memuat daftar praktikum.' });
  }
});

router.get('/quizzes/:id', async (req, res) => {
  try {
    const isStaff = req.user!.role === 'LECTURER' || req.user!.role === 'ADMIN';
    const quiz = await prisma.practicumQuiz.findUnique({
      where: { id: req.params.id },
      include: {
        region: { select: { id: true, slug: true, nameId: true, nameLatin: true } },
        createdBy: { select: { fullName: true } },
        questions: {
          orderBy: { sortOrder: 'asc' },
          include: {
            targetStructure: {
              select: {
                id: true,
                slug: true,
                nameId: true,
                nameLatin: true,
                meshKey: true,
                cameraPosition: true,
                cameraTarget: true,
              },
            },
          },
        },
      },
    });

    if (!quiz || (!quiz.isPublished && !isStaff)) {
      res.status(404).json({ error: 'Praktikum tidak ditemukan.' });
      return;
    }

    // Do not expose correctAnswer before submission for students
    const questions = quiz.questions.map((q) => ({
      id: q.id,
      questionType: q.questionType,
      promptText: q.promptText,
      options: q.options,
      sortOrder: q.sortOrder,
      hintCameraPosition: q.questionType === 'MCQ' ? q.targetStructure?.cameraPosition : null,
      hintCameraTarget: q.questionType === 'MCQ' ? q.targetStructure?.cameraTarget : null,
      highlightMeshKey: q.questionType === 'MCQ' ? q.targetStructure?.meshKey : null,
    }));

    res.json({
      quiz: {
        id: quiz.id,
        title: quiz.title,
        description: quiz.description,
        durationMinutes: quiz.durationMinutes,
        region: quiz.region,
        createdBy: quiz.createdBy.fullName,
        questions,
      },
    });
  } catch (err) {
    console.error('Get quiz detail error:', err);
    res.status(500).json({ error: 'Gagal memuat soal praktikum.' });
  }
});

const submitSchema = z.object({
  answers: z.array(
    z.object({
      questionId: z.string(),
      answer: z.string(),
    })
  ),
});

router.post('/quizzes/:id/submit', async (req, res) => {
  const parsed = submitSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Format jawaban tidak valid.' });
    return;
  }

  try {
    const userId = req.user!.userId;
    const quiz = await prisma.practicumQuiz.findUnique({
      where: { id: req.params.id },
      include: {
        questions: {
          orderBy: { sortOrder: 'asc' },
          include: {
            targetStructure: {
              select: { id: true, nameId: true, nameLatin: true, meshKey: true },
            },
          },
        },
      },
    });

    if (!quiz) {
      res.status(404).json({ error: 'Praktikum tidak ditemukan.' });
      return;
    }

    const answerMap = new Map(parsed.data.answers.map((a) => [a.questionId, a.answer.trim()]));

    let score = 0;
    const results = quiz.questions.map((q) => {
      const submitted = answerMap.get(q.id) || '';
      const isCorrect = submitted.toLowerCase() === q.correctAnswer.trim().toLowerCase();
      if (isCorrect) score += 1;

      return {
        questionId: q.id,
        questionType: q.questionType,
        promptText: q.promptText,
        submittedAnswer: submitted,
        correctAnswer: q.correctAnswer,
        targetStructureName: q.targetStructure
          ? `${q.targetStructure.nameId} (${q.targetStructure.nameLatin})`
          : null,
        isCorrect,
        explanation: q.explanation,
      };
    });

    const totalQuestions = quiz.questions.length;
    const percentage = totalQuestions > 0 ? Math.round((score / totalQuestions) * 100) : 0;

    const attempt = await prisma.quizAttempt.create({
      data: {
        quizId: quiz.id,
        userId,
        score,
        totalQuestions,
        percentage,
        answers: results,
      },
    });

    res.status(201).json({
      attempt: {
        id: attempt.id,
        score,
        totalQuestions,
        percentage,
        completedAt: attempt.completedAt,
      },
      results,
    });
  } catch (err) {
    console.error('Submit quiz error:', err);
    res.status(500).json({ error: 'Gagal menyimpan hasil praktikum.' });
  }
});

export default router;
