import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { prisma } from './lib/prisma';
import authRoutes from './routes/auth';
import atlasRoutes from './routes/atlas';
import progressRoutes from './routes/progress';
import practicumRoutes from './routes/practicum';
import lecturerRoutes from './routes/lecturer';
import classesRoutes from './routes/classes';

const app = express();
const PORT = Number(process.env.PORT || 4000);

app.use(helmet());
const allowedOrigins = (process.env.CORS_ORIGIN || '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      if (
        allowedOrigins.length === 0 ||
        allowedOrigins.includes('*') ||
        allowedOrigins.includes(origin) ||
        /^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(origin)
      ) {
        return callback(null, true);
      }
      return callback(new Error(`Origin ${origin} tidak diizinkan oleh CORS`));
    },
    credentials: true,
  })
);
app.use(express.json({ limit: '2mb' }));

app.get('/api/health', async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ status: 'ok', service: 'anatomica-api', database: 'connected' });
  } catch {
    res.status(503).json({ status: 'error', database: 'disconnected' });
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/atlas', atlasRoutes);
app.use('/api/progress', progressRoutes);
app.use('/api/practicum', practicumRoutes);
app.use('/api/lecturer', lecturerRoutes);
app.use('/api/classes', classesRoutes);

app.use((_req, res) => {
  res.status(404).json({ error: 'Endpoint tidak ditemukan.' });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Anatomica 3D API listening on port ${PORT}`);
});
