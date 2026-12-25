#!/bin/sh
set -e

echo "Waiting for PostgreSQL at db:5432..."
node -e '
const net = require("net");
const maxTries = 40;
let tries = 0;
function check() {
  const sock = net.createConnection({ host: "db", port: 5432 });
  sock.on("connect", () => { sock.end(); process.exit(0); });
  sock.on("error", () => {
    tries++;
    if (tries >= maxTries) {
      console.error("Timed out waiting for PostgreSQL at db:5432");
      process.exit(1);
    }
    setTimeout(check, 1500);
  });
}
check();
'

echo "Syncing PostgreSQL schema with Prisma..."
until npx prisma db push --skip-generate; do
  echo "PostgreSQL still initializing, retrying in 2s..."
  sleep 2
done

echo "Seeding initial anatomical data and demo accounts..."
npx tsx prisma/seed.ts

echo "Starting Anatomica 3D API server..."
exec node dist/index.js
