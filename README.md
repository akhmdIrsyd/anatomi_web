# Anatomica 3D — Atlas & Praktikum Anatomi 3D (Web, PWA & Desktop)

Aplikasi pembelajaran anatomi manusia interaktif berbasis **Three.js (BodyParts3D CT 242 tulang)**, **React + TypeScript**, **Node.js (Express + Prisma ORM)**, **PostgreSQL 16**, **Docker Compose**, dan **Electron Desktop** — dapat dijalankan **Offline maupun Online**.

## Download Aplikasi Desktop Windows (`.exe`)
Langsung unduh dan jalankan tanpa perlu install Node.js atau Docker:
- **[Download Anatomica-3D-Desktop-Portable.exe (Windows 64-bit)](https://github.com/akhmdIrsyd/anatomi_web/releases/latest/download/Anatomica-3D-Desktop-Portable.exe)**
- Halaman semua rilis: https://github.com/akhmdIrsyd/anatomi_web/releases

> **Catatan Windows SmartScreen**: Saat pertama kali dibuka di Windows, jika muncul peringatan *"Windows protected your PC"*, klik **More info → Run anyway**.

## Fitur Utama
- **Atlas 3D (6 Regio · 199 Entri Tulang)**: Pencarian cepat (`/`), highlight tulang individual, kontrol opasitas **Tulang lain (`0%–100%`)**, kartilago (`K`), cahaya relief, dan **Kompleks Bahu Kanan** (*3 tulang · 2 sendi AC/GH · 69 penanda TA2 · 3 faset manset rotator · 5 jalur otot*).
- **Studio 3D**: Inspeksi spesimen tunggal (*Bahu kanan, Scapula, Clavicula, Humerus, Rangka*), mode *Solid / X-Ray / Isolasi*, kartilago, cahaya relief, dan catatan belajar.
- **Praktikum & OSPE**: 5 mode (*Explore, Identify, Find It, Challenge 15d, OSPE 3 Stasiun*), **8 Kasus Klinis** berrujukan PubMed/StatPearls, serta **Ujian Resmi Kelas** tersimpan ke PostgreSQL.
- **Sistem Peran (Online & Offline)**:
  - **Guest (Offline / Tanpa Akun)**: Akses penuh seluruh fitur 3D, OSPE, dan latihan walau tanpa internet atau server bermasalah (hasil lokal, tidak dikirim ke dokter/dosen).
  - **Mahasiswa (`STUDENT`)**: Pendaftaran wajib NIM + Kode Kelas aktif; nilai ujian kelas tersinkron ke PostgreSQL & rekap Dokter/Dosen.
  - **Dokter / Dosen (`LECTURER`)**: Buat & kelola kelas aktif, akses data akun Mahasiswa & **reset password Mahasiswa**, kelola materi, buat kuis 3D, serta ekspor rekap nilai CSV.
  - **Admin (`ADMIN`)**: Kelola seluruh akun (*Mahasiswa, Dokter/Dosen, Admin*) dan seluruh kelas.

## Akun Demo Siap Pakai (Auto-Seed)
| Peran | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@anatomica.ac.id` | `admin123` |
| **Dokter / Dosen** | `dosen@anatomica.ac.id` | `dosen123` |
| **Mahasiswa (Kelas `ANAT-A`)** | `mahasiswa@anatomica.ac.id` | `mahasiswa123` |
| **Guest (Offline)** | Klik **Masuk sebagai Guest** | *(Tanpa password)* |

## Menjalankan Server Lokal dengan Docker
```bash
docker compose up --build -d
```
- **Web / PWA**: http://localhost:8090
- **Backend API**: http://localhost:4010/api/health
- **PostgreSQL**: `localhost:5435` (database `anatomica_db`)

## Build Aplikasi Desktop Windows Secara Lokal
```powershell
cd web; npm run build
cd ..\desktop; npm run build:win
```
Hasil build tersedia di `desktop/release/Anatomica-3D-Desktop-Portable.exe`.

## Rilis Otomatis `.exe` ke GitHub Releases
Setiap kali membuat dan mendorong tag versi (`v*`), GitHub Actions (`.github/workflows/release-desktop.yml`) otomatis mem-build dan mengunggah `Anatomica-3D-Desktop-Portable.exe` ke GitHub Releases:
```bash
git tag v1.0.1
git push origin v1.0.1
```

## Dokumentasi
Lihat [docs/PRD.md](docs/PRD.md) untuk spesifikasi lengkap produk dan skema database.
