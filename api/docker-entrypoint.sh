#!/bin/sh
set -e

echo "Syncing PostgreSQL schema with Prisma..."
npx prisma db push --skip-generate

echo "Seeding initial anatomical data and demo accounts..."
npx tsx prisma/seed.ts

echo "Starting Anatomica 3D API server..."
exec node dist/index.js
