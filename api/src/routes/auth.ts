import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { UserRole } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { signAuthToken } from '../lib/auth';
import { requireAuth } from '../middleware/auth';

const router = Router();

const userSelect = {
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
    select: {
      id: true,
      name: true,
      code: true,
      isActive: true,
    },
  },
  createdAt: true,
};

const registerSchema = z.object({
  email: z.string().email('Format email tidak valid'),
  password: z.string().min(6, 'Password minimal 6 karakter'),
  fullName: z.string().min(2, 'Nama lengkap minimal 2 karakter'),
  role: z.enum(['STUDENT', 'GENERAL']),
  classCode: z.string().optional(),
  identifierNumber: z.string().optional().default(''),
  institution: z.string().optional().default(''),
  cohort: z.string().optional(),
});

const loginSchema = z.object({
  email: z.string().email('Format email tidak valid'),
  password: z.string().min(1, 'Password wajib diisi'),
  classCode: z.string().optional(),
});

router.post('/register', async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Data registrasi tidak valid.' });
    return;
  }

  const { email, password, fullName, role, classCode, identifierNumber, institution, cohort } = parsed.data;
  const normalizedEmail = email.toLowerCase().trim();

  try {
    const existing = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (existing) {
      res.status(409).json({ error: 'Email sudah terdaftar. Silakan masuk menggunakan akun Anda.' });
      return;
    }

    let classroomId: string | null = null;
    if (role === 'STUDENT') {
      const normalizedCode = (classCode || '').trim().toUpperCase();
      if (!normalizedCode) {
        res.status(400).json({ error: 'Mahasiswa wajib memasukkan Kode Kelas dari dosen.' });
        return;
      }

      const classroom = await prisma.classroom.findUnique({ where: { code: normalizedCode } });
      if (!classroom) {
        res.status(404).json({ error: `Kode kelas "${normalizedCode}" tidak ditemukan.` });
        return;
      }
      if (!classroom.isActive) {
        res.status(400).json({ error: `Kelas "${classroom.name}" (${normalizedCode}) sedang tidak aktif.` });
        return;
      }
      classroomId = classroom.id;

      if (!identifierNumber.trim()) {
        res.status(400).json({ error: 'Mahasiswa wajib mengisi NIM.' });
        return;
      }
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: {
        email: normalizedEmail,
        passwordHash,
        fullName: fullName.trim(),
        role: role as UserRole,
        isActive: true,
        identifierNumber:
          role === 'STUDENT'
            ? identifierNumber.trim()
            : identifierNumber.trim() || `UMUM-${Date.now().toString().slice(-4)}`,
        institution: institution.trim() || (role === 'STUDENT' ? 'Mahasiswa' : 'Umum / Mandiri'),
        cohort: cohort?.trim() || (role === 'STUDENT' ? 'Mahasiswa' : 'Peserta Umum'),
        classroomId,
      },
      select: userSelect,
    });

    const token = signAuthToken({
      userId: user.id,
      email: user.email,
      role: user.role,
    });

    res.status(201).json({ token, user });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ error: 'Terjadi kesalahan saat mendaftarkan akun.' });
  }
});

router.post('/login', async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Input tidak valid.' });
    return;
  }

  const normalizedEmail = parsed.data.email.toLowerCase().trim();

  try {
    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
      include: {
        classroom: {
          select: { id: true, name: true, code: true, isActive: true },
        },
      },
    });
    if (!user) {
      res.status(401).json({ error: 'Email atau password salah.' });
      return;
    }

    if (!user.isActive) {
      res.status(403).json({ error: 'Akun Anda sedang dinonaktifkan. Hubungi dosen/admin.' });
      return;
    }

    const valid = await bcrypt.compare(parsed.data.password, user.passwordHash);
    if (!valid) {
      res.status(401).json({ error: 'Email atau password salah.' });
      return;
    }

    let activeClassroom = user.classroom;
    let activeClassroomId = user.classroomId;

    const inputClassCode = (parsed.data.classCode || '').trim().toUpperCase();
    if (inputClassCode) {
      if (user.role !== UserRole.STUDENT) {
        res.status(400).json({ error: 'Kode kelas saat login hanya digunakan untuk akun Mahasiswa.' });
        return;
      }
      const targetClass = await prisma.classroom.findUnique({
        where: { code: inputClassCode },
        select: { id: true, name: true, code: true, isActive: true },
      });
      if (!targetClass) {
        res.status(404).json({ error: `Kode kelas "${inputClassCode}" tidak ditemukan.` });
        return;
      }
      if (!targetClass.isActive) {
        res.status(400).json({ error: `Kelas "${targetClass.name}" (${inputClassCode}) sedang tidak aktif.` });
        return;
      }

      await prisma.user.update({
        where: { id: user.id },
        data: { classroomId: targetClass.id },
      });
      activeClassroom = targetClass;
      activeClassroomId = targetClass.id;
    }

    const token = signAuthToken({
      userId: user.id,
      email: user.email,
      role: user.role,
    });

    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
        isActive: user.isActive,
        identifierNumber: user.identifierNumber,
        institution: user.institution,
        cohort: user.cohort,
        classroomId: activeClassroomId,
        classroom: activeClassroom,
      },
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Terjadi kesalahan saat proses masuk.' });
  }
});

router.get('/me', requireAuth, async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.userId },
      select: userSelect,
    });

    if (!user) {
      res.status(404).json({ error: 'Akun tidak ditemukan.' });
      return;
    }

    res.json({ user });
  } catch (err) {
    console.error('Me error:', err);
    res.status(500).json({ error: 'Gagal memuat profil pengguna.' });
  }
});

export default router;
