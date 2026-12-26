import { Request, Response, NextFunction } from 'express';
import { UserRole } from '@prisma/client';
import { verifyAuthToken, AuthTokenPayload } from '../lib/auth';
import { prisma } from '../lib/prisma';

declare global {
  namespace Express {
    interface Request {
      user?: AuthTokenPayload;
    }
  }
}

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Sesi tidak valid. Silakan masuk terlebih dahulu.' });
    return;
  }

  const token = header.slice(7).trim();
  try {
    const payload = verifyAuthToken(token);
    const dbUser = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: { id: true, email: true, role: true, isActive: true },
    });

    if (!dbUser) {
      res.status(401).json({ error: 'Akun tidak ditemukan.' });
      return;
    }
    if (!dbUser.isActive) {
      res.status(403).json({ error: 'Akun Anda sedang dinonaktifkan oleh dosen.' });
      return;
    }

    req.user = {
      userId: dbUser.id,
      email: dbUser.email,
      role: dbUser.role,
    };
    next();
  } catch {
    res.status(401).json({ error: 'Token kadaluarsa atau tidak valid. Silakan masuk kembali.' });
  }
}

export function requireRole(...roles: UserRole[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      res.status(401).json({ error: 'Autentikasi diperlukan.' });
      return;
    }
    if (!roles.includes(req.user.role)) {
      res.status(403).json({ error: 'Anda tidak memiliki izin akses untuk fitur ini.' });
      return;
    }
    next();
  };
}
