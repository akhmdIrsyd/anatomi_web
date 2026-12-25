# Anatomica 3D — Web Pembelajaran Anatomi Kedokteran Interaktif

Aplikasi web pembelajaran anatomi manusia berbasis **Three.js**, **React + TypeScript**, **Node.js (Express + Prisma ORM)**, **PostgreSQL 16**, dan **Docker Compose**, dirancang untuk **Mahasiswa Kedokteran** dan **Dosen Anatomi**.

## Fitur Utama
- **Autentikasi Multi-Peran (RBAC)**: Login & registrasi terpisah untuk **Mahasiswa** dan **Dosen**.
- **Atlas 3D (Osteologi)**: 6 regio anatomi (*Caput et collum*, *Thorax*, *Columna vertebralis*, *Membrum superius*, *Pelvis*, *Membrum inferius*), pencarian instan (pintasan `/`), preset sudut kamera (*Anterior, Posterior, Lateral, Superior, Inferior*), label callout 3D, kontrol putar 360° & zoom, serta studi khusus **Kompleks Bahu Kanan** dengan *Exploded View*.
- **Studio 3D**: Mode Normal, X-Ray, dan Isolasi struktur, manajemen visibilitas tulang, serta catatan pribadi tersimpan di PostgreSQL.
- **Praktikum 3D**: Kuis identifikasi klik langsung di model 3D + pilihan ganda klinis dengan pembahasan otomatis dan penyimpanan skor.
- **Progres Mahasiswa**: Analitik penguasaan per regio, riwayat praktikum, bookmark, dan catatan studio.
- **Portal Dosen**: Monitoring kelas & nilai mahasiswa, manajemen materi anatomi + URL model `.glb`/`.gltf`, pembuatan paket praktikum, serta ekspor rekap nilai ke CSV.
- **UI/UX Minimalis & Responsif**: Split-screen pada desktop dan layout adaptif dengan navigasi bawah pada mobile.

## Cara Menjalankan dengan Docker

```bash
docker compose up --build -d
```

Setelah container siap:
- **Web Aplikasi**: http://localhost:8090
- **Backend API**: http://localhost:4010/api/health
- **PostgreSQL**: `localhost:5435` (database `anatomica_db`)

## Akun Demo Siap Pakai (Auto-Seed)
| Peran | Email | Password |
| :--- | :--- | :--- |
| **Mahasiswa** | `mahasiswa@anatomica.ac.id` | `mahasiswa123` |
| **Dosen** | `dosen@anatomica.ac.id` | `dosen123` |

## Menghubungkan Frontend Vercel ke API & PostgreSQL Lokal
Container `anatomica_tunnel` (Cloudflare Tunnel) otomatis berjalan bersama Docker Compose dan membuat URL HTTPS publik menuju backend API lokal (port PostgreSQL tetap aman tidak diekspos).

1. Cek URL tunnel aktif:
   ```powershell
   docker logs anatomica_tunnel 2>&1 | Select-String "trycloudflare.com"
   ```
2. Di dashboard **Vercel → Project Settings → Environment Variables**, tambahkan:
   - Key: `VITE_API_URL`
   - Value: `https://<url-tunnel-anda>.trycloudflare.com/api`
3. Lakukan **Redeploy** di Vercel.

## Dokumentasi
Lihat [docs/PRD.md](docs/PRD.md) untuk spesifikasi lengkap produk dan skema database.
