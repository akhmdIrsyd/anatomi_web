# Product Requirements Document (PRD)
## Web Pembelajaran Anatomi Manusia 3D untuk Mahasiswa Kedokteran (**Anatomica 3D**)

> [!NOTE]
> Dokumen ini disusun sebagai acuan utama sebelum tahap pengembangan dimulai. Desain visual, struktur navigasi, dan pola interaksi merujuk langsung pada tampilan referensi **Epitome Anatomica** dengan pengembangan sistem autentikasi multi-peran (**Mahasiswa & Dosen**), penyimpanan **PostgreSQL**, visualisasi **Three.js**, dan deployment berbasis **Docker**.

---

## 1. Ringkasan Eksekutif & Visi Produk

### 1.1 Latar Belakang
Mahasiswa kedokteran membutuhkan media belajar anatomi yang memungkinkan eksplorasi struktur tubuh secara spasial (3D), bukan sekadar hafalan gambar 2D. Di sisi lain, dosen anatomi memerlukan sarana terpusat untuk mengelola materi ajar, menyusun praktikum identifikasi struktur (mirip ujian identifikasi/OSCE), dan memantau progres belajar mahasiswa.

### 1.2 Tujuan Produk
Membangun aplikasi web edukasi anatomi manusia berbasis **Three.js** yang:
1. **Imersif & Akurat**: Menampilkan model anatomi 3D interaktif per regio (Osteologi: 6 regio utama + studi kompleks sendi) dengan terminologi Bahasa Indonesia dan Latin (*Terminologia Anatomica*).
2. **Multi-Peran (RBAC)**: Menyediakan login terpisah dan fitur khusus untuk **Mahasiswa** dan **Dosen**.
3. **Minimalis, Profesional & Responsif**: Menghadirkan estetika medis modern (kontras tinggi, tenang, tidak melelahkan mata) yang nyaman digunakan di **browser desktop** maupun **layar mobile**.
4. **Siap Jalankan (Containerized)**: Seluruh layanan (Frontend, Backend API, dan Database **PostgreSQL**) dikemas dengan **Docker Compose** agar mudah dijalankan dan di-deploy di berbagai lingkungan.

---

## 2. Referensi Visual & Arah UI/UX

![Referensi Desain Epitome Anatomica](C:/Users/senti/.gemini/antigravity/brain/c65c4b91-5f5c-4731-8222-2d5341477553/.user_uploaded/media_1798178307567_43998cea.jpg)

### 2.1 Sistem Desain (*Design System*)
- **Palet Warna**:
  - **Viewport 3D & Header (Dark Botanical Teal)**: `#0A2222` hingga `#113433` dengan gradien radial halus dan aksen grid/kompas anatomis yang sangat tipis agar fokus tetap pada model 3D.
  - **Panel Materi & Katalog (Warm Ivory / Alabaster)**: `#FAF9F5` dengan kartu `#FFFFFF` dan border halus `#E6E4DD` untuk keterbacaan teks medis jangka panjang.
  - **Aksen Aktif 3D**: Cyan/Teal bercahaya (`#2DD4BF` / `#14B8A6`) untuk sorotan tulang/regio terpilih dan pin target.
  - **Aksen Editorial**: Gold/Bronze lembut (`#B58D3D`) untuk indikator kategori (*eyebrow* seperti `— OSTEOLOGI`).
- **Tipografi**:
  - **Judul Anatomi & Heading**: Serif editorial (*Playfair Display* atau *Newsreader*) untuk kesan atlas kedokteran klasik yang elegan.
  - **UI, Pencarian, Label & Deskripsi**: Sans-serif bersih (*Plus Jakarta Sans* atau *Inter*) dengan dukungan *italic* jelas untuk istilah Latin (contoh: *Caput et collum*, *Membrum superius*).
- **Responsivitas Desktop vs Mobile**:
  - **Desktop (`>= 1024px`)**: Tata letak *split-screen* (~58% Viewport 3D di kiri, ~42% Panel Atlas/Materi di kanan) seperti gambar referensi.
  - **Mobile & Tablet (`< 1024px`)**:
    - Viewport 3D berada di bagian atas layar (45–52% tinggi layar) dengan tombol *expand fullscreen* 1-ketuk.
    - Panel katalog & materi tampil sebagai panel gulir (*scrollable sheet*) di bagian bawah dengan pencarian cepat dan daftar regio yang mudah disentuh ibu jari (*touch target* minimal 44px).
    - Navigasi modul utama menggunakan *bottom navigation bar* yang ringkas di mobile.

---

## 3. Persona Pengguna & Hak Akses (RBAC)

| Fitur / Hak Akses | Mahasiswa (`student`) | Dosen (`lecturer`) |
| :--- | :---: | :---: |
| Login / Register (NIM / NIDN & Email) | Ya | Ya |
| Eksplorasi **Atlas 3D** & Pencarian Struktur | Ya | Ya |
| Eksplorasi **Studio 3D** (Isolasi, X-Ray, Catatan Pribadi) | Ya | Ya |
| Mengerjakan **Praktikum / Kuis Identifikasi 3D** | Ya | Pratinjau / Uji Coba |
| Melihat **Progres Belajar Pribadi** & Bookmark | Ya | - |
| **Manajemen Materi Anatomi** (Tambah/Edit Struktur, Catatan Klinis, Penanda 3D) | - | Ya |
| **Manajemen Praktikum & Bank Soal** (Buat Kuis, Publish/Unpublish) | - | Ya |
| **Dashboard Monitoring Kelas** (Nilai, Progres Mahasiswa, Ekspor CSV) | - | Ya |

---

## 4. Fitur & Kebutuhan Fungsional

### 4.1 Autentikasi & Manajemen Akun
- **Halaman Login Minimalis**: Split layout (visual siluet anatomi 3D halus + form login bersih).
- **Pilihan Peran saat Registrasi**: Mahasiswa (input Nama, Email, NIM, Institusi/Angkatan, Password) atau Dosen (input Nama, Email, NIDN/NIP, Institusi, Password).
- **Keamanan**: Password di-hash menggunakan `bcrypt`, autentikasi berbasis **JWT** (`HttpOnly` cookie / Bearer token), serta middleware validasi role pada seluruh endpoint API.
- **Akun Demo Bawaan (*Seed*)**:
  - Dosen: `dosen@anatomica.ac.id`
  - Mahasiswa: `mahasiswa@anatomica.ac.id`

### 4.2 Modul 1 — Atlas 3D (Tampilan Utama)
Mengadopsi alur kerja gambar referensi secara langsung:
- **Top Navbar**: Logo & versi aplikasi, tab navigasi (`Atlas 3D`, `Studio 3D`, `Praktikum`, `Progres`, dan tab `Panel Dosen` khusus role dosen), badge institusi/profil pengguna, tombol bantuan pintasan keyboard (`?`), dan tombol mode layar penuh.
- **Viewport 3D Interaktif (Three.js)**:
  - **Preset Kamera**: Dropdown sudut pandang (`Anterior`, `Posterior`, `Lateral Kanan`, `Lateral Kiri`, `Superior`, `Inferior`) dengan animasi kamera halus (*smooth interpolation*).
  - **Toggle Label**: Menampilkan/menyembunyikan pin target dan *callout leader line* untuk tiap regio/tulang.
  - **Interaksi Klik & Hover**: Hover memberi pratinjau nama struktur; klik menyorot struktur dengan warna cyan/teal, memfokuskan kamera, dan membuka detailnya di panel kanan.
  - **Kontrol Bawah Mengambang**: Tombol `Putar 360°` (auto-rotate play/pause), kontrol zoom (`-`, indikator skala `1x`, `+`), dan tombol *Reset View*.
- **Panel Katalog & Detail (Sisi Kanan / Bawah di Mobile)**:
  - **Header Kategori**: Eyebrow `OSTEOLOGI`, judul `Atlas tulang`, serta ringkasan jumlah regio & entri (misal: `6 regio · 199 entri` / jumlah entri terdata di DB).
  - **Pencarian Instan**: Input pencarian nama Indonesia/Latin dengan pintasan keyboard `/`.
  - **Daftar 6 Regio Utama** (masing-masing dengan ikon anatomis, nama Indonesia, nama Latin *italic*, jumlah struktur, dan chevron drill-down):
    1. Kepala dan leher (*Caput et collum*)
    2. Toraks (*Thorax*)
    3. Tulang belakang (*Columna vertebralis*)
    4. Ekstremitas atas (*Membrum superius*)
    5. Panggul (*Pelvis*)
    6. Ekstremitas bawah (*Membrum inferius*)
  - **Kartu Sorotan Bawah (*Featured Complex*)**: Contoh `Kompleks bahu kanan` (*3 tulang · 2 sendi · penanda anatomis*) yang langsung membuka tampilan close-up interaktif Clavicula, Scapula, dan Humerus beserta *landmarks*.
  - **Tampilan Detail Struktur (Drill-down)**: Saat regio atau tulang diklik, panel menampilkan daftar tulang dalam regio tersebut, lalu detail medis: Nama Indonesia & Latin, Deskripsi Anatomis, Artikulasi/Sendi, Penanda (*Landmarks*) yang bisa diklik untuk mengarahkan kamera 3D, Catatan Klinis, tombol *Bookmark*, dan tombol *Tandai Dipelajari*.

### 4.3 Modul 2 — Studio 3D (Mode Diseksi & Inspeksi)
- **Mode Visualisasi**:
  - *Normal* (tulang solid dengan pencahayaan anatomis realistis).
  - *X-Ray / Translusen* (untuk melihat relasi struktur yang bertumpuk).
  - *Isolasi* (menampilkan hanya tulang/regio yang dipilih dan meredupkan/menyembunyikan bagian lain).
- **Kontrol Lapisan / Visibilitas**: Sembunyikan (*Hide*), tampilkan ulang (*Show All*), dan *Exploded View* (merenggangkan tulang pada kompleks tertentu untuk melihat permukaan sendi).
- **Catatan Pribadi Mahasiswa**: Mahasiswa dapat menulis catatan belajar pada struktur tertentu yang otomatis tersimpan di PostgreSQL.

### 4.4 Modul 3 — Praktikum (Kuis & Identifikasi 3D)
Dirancang menyerupai ujian praktikum anatomi (Identifikasi / *Spot Test*):
- **Daftar Paket Praktikum**: Dibuat oleh dosen atau paket latihan bawaan per regio.
- **2 Tipe Soal**:
  1. **Identifikasi 3D (*Pin & Click*)**: Sistem menyorot struktur 3D (atau meminta mahasiswa mengklik struktur tertentu langsung pada model 3D, misal: *"Klik tulang Os clavicula pada model 3D"*).
  2. **Pilihan Ganda Klinis**: Pertanyaan anatomi klinis dengan tampilan 3D pendukung.
- **Hasil & Pembahasan**: Skor langsung dihitung, menampilkan jawaban benar/salah lengkap dengan penjelasan medis, serta tercatat permanen ke tabel `quiz_attempts`.

### 4.5 Modul 4 — Progres (Khusus Mahasiswa)
- Ringkasan progres keseluruhan (% struktur dikuasai, total praktikum selesai, rata-rata nilai).
- Grafik penguasaan per regio (6 regio Osteologi) agar mahasiswa tahu bagian mana yang masih lemah.
- Daftar *Bookmark* struktur untuk review cepat sebelum ujian.
- Riwayat pengerjaan praktikum beserta detail skor.

### 4.6 Modul 5 — Panel Dosen (Khusus Dosen)
- **Ringkasan Kelas**: Jumlah mahasiswa aktif, rata-rata skor praktikum, dan regio dengan tingkat kesalahan tertinggi.
- **Kelola Materi Anatomi**: Form tambah/edit struktur anatomi (Nama Indonesia, Latin, Deskripsi, Catatan Klinis, Artikulasi, Daftar *Landmarks*). Perubahan langsung tampil di Atlas 3D mahasiswa.
- **Kelola Praktikum & Soal**: Buat paket praktikum baru, tambah soal identifikasi 3D atau pilihan ganda, atur durasi, dan ubah status publikasi (*Draft* / *Published*).
- **Rekap Nilai Mahasiswa**: Tabel progres & nilai seluruh mahasiswa dengan filter per praktikum dan fitur **Ekspor CSV**.

---

## 5. Strategi Aset & Implementasi Three.js

> [!IMPORTANT]
> Salah satu tantangan utama web anatomi 3D adalah ketersediaan aset 3D medis yang ringan di web sekaligus langsung berjalan tanpa ketergantungan link eksternal yang bisa rusak.

Untuk menjamin aplikasi **100% langsung berjalan mulus di Docker sejak pertama kali dinyalakan** sekaligus siap dikembangkan ke dataset medis resolusi tinggi:
1. **Model Kerangka 3D Artikulasi Bawaan (Procedural + Sculpted Geometry di Three.js)**:
   - Membangun kerangka manusia 3D lengkap dan proporsional yang terdiri dari grup mesh terpisah untuk seluruh **6 regio utama** (Kranium & Mandibula, Ribcage & Sternum, Kolumna Vertebralis per segmen servikal/torakal/lumbal/sakrum, Ekstremitas Atas kiri/kanan termasuk Clavicula-Scapula-Humerus-Radius-Ulna-Manus, Pelvis kiri/kanan, dan Ekstremitas Bawah termasuk Femur-Patella-Tibia-Fibula-Pedis) + mode detail **Kompleks Bahu Kanan**.
   - Setiap tulang memiliki `mesh_key` unik yang terhubung langsung ke baris data di PostgreSQL sehingga *raycasting* (hover, klik, highlight, isolasi, dan soal identifikasi 3D) bekerja presisi.
2. **Dukungan Model `.glb` / `.gltf` Eksternal (*Drop-in Ready*)**:
   - Arsitektur *renderer* Three.js disiapkan agar dapat memuat berkas `.glb` (seperti aset berlisensi terbuka dari *BodyParts3D / DBCLS* atau *Z-Anatomy*) per struktur/regio jika institusi ingin mengganti mesh prosedural dengan model hasil pemindaian medis di kemudian hari.
3. **Optimasi Performa Web & Mobile**:
   - Pembatasan *device pixel ratio* (`dpr={[1, 2]}`), pencahayaan PBR hemat GPU (*hemisphere + directional rim light*), *OrbitControls* ramah sentuhan (1 jari putar, 2 jari zoom/pan), dan manajemen memori geometri saat berpindah tab.

---

## 6. Arsitektur Sistem & Skema Database (PostgreSQL)

### 6.1 Arsitektur Container (Docker Compose)

```mermaid
flowchart LR
    User["Browser Desktop / Mobile"] --> Nginx["web: React + Three.js (Nginx)"]
    Nginx -->|"/api/*"| API["api: Node.js + Express + TypeScript"]
    API -->|"Prisma ORM"| DB[("db: PostgreSQL 16")]
```

### 6.2 Tech Stack
- **Frontend (`web`)**: React 18 + TypeScript + Vite + Tailwind CSS + **Three.js** (`three`, `@react-three/fiber`, `@react-three/drei`) + Lucide Icons + Nginx (reverse proxy & static serving).
- **Backend (`api`)**: Node.js 20 + Express + TypeScript + Prisma ORM + Zod (validasi input) + `bcryptjs` + `jsonwebtoken`.
- **Database (`db`)**: PostgreSQL 16 (`postgres:16-alpine`) dengan *persistent volume*.
- **Orkestrasi**: `docker-compose.yml` dengan *healthcheck*, migrasi Prisma otomatis, dan *idempotent database seeding* saat startup.

### 6.3 Entity-Relationship Diagram (PostgreSQL)

```mermaid
erDiagram
    users ||--o{ user_study_progress : tracks
    users ||--o{ practicum_quizzes : creates
    users ||--o{ quiz_attempts : submits
    regions ||--o{ anatomical_structures : contains
    regions ||--o{ practicum_quizzes : focuses_on
    anatomical_structures ||--o{ landmarks : has
    anatomical_structures ||--o{ user_study_progress : referenced_in
    anatomical_structures ||--o{ quiz_questions : targets
    practicum_quizzes ||--o{ quiz_questions : includes
    practicum_quizzes ||--o{ quiz_attempts : recorded_in

    users {
        uuid id PK
        string email UK
        string password_hash
        string full_name
        string role
        string identifier_number
        string institution
        timestamp created_at
    }

    regions {
        uuid id PK
        string slug UK
        string name_id
        string name_latin
        string category
        text description
        int total_entries_display
        int sort_order
        string mesh_group_key
    }

    anatomical_structures {
        uuid id PK
        uuid region_id FK
        string slug UK
        string name_id
        string name_latin
        string side
        text description
        text clinical_notes
        text articulation
        string mesh_key UK
        jsonb camera_position
        jsonb camera_target
        boolean is_featured_complex
    }

    landmarks {
        uuid id PK
        uuid structure_id FK
        string name_id
        string name_latin
        text description
        jsonb position_3d
    }

    user_study_progress {
        uuid id PK
        uuid user_id FK
        uuid structure_id FK
        string status
        boolean is_bookmarked
        text personal_notes
        timestamp updated_at
    }

    practicum_quizzes {
        uuid id PK
        string title
        text description
        uuid region_id FK
        uuid created_by FK
        int duration_minutes
        boolean is_published
        timestamp created_at
    }

    quiz_questions {
        uuid id PK
        uuid quiz_id FK
        string question_type
        text prompt_text
        uuid target_structure_id FK
        jsonb options
        string correct_answer
        text explanation
        int sort_order
    }

    quiz_attempts {
        uuid id PK
        uuid quiz_id FK
        uuid user_id FK
        int score
        int total_questions
        jsonb answers
        timestamp completed_at
    }
```

---

## 7. Kebutuhan Non-Fungsional

1. **Performa**:
   - Waktu muat awal (*First Contentful Paint*) < 2,5 detik di jaringan standar.
   - Interaksi rotasi & zoom model 3D stabil di **60 FPS** pada desktop dan minimal **30–60 FPS** pada perangkat mobile modern.
2. **Aksesibilitas & Keterbacaan**:
   - Rasio kontras warna memenuhi standar **WCAG 2.1 AA**.
   - Mendukung pintasan keyboard (`/` untuk pencarian, `Esc` untuk tutup panel/reset seleksi, `Space` untuk putar/henti 360°).
3. **Keandalan & Portabilitas**:
   - Seluruh stack dapat dijalankan dengan satu perintah `docker compose up --build`.
   - Data mahasiswa, nilai praktikum, dan materi dari dosen tersimpan aman di volume PostgreSQL.

---

## 8. Tahapan Implementasi (Roadmap)

1. **Tahap 1 — Fondasi Proyek, Docker & Database PostgreSQL**:
   - Setup struktur monorepo (`web/`, `api/`, `docker-compose.yml`).
   - Implementasi skema Prisma PostgreSQL + script *seed* (6 regio Osteologi, puluhan struktur tulang inti beserta *landmarks* & Kompleks Bahu Kanan, paket praktikum bawaan, serta akun demo Mahasiswa & Dosen).
2. **Tahap 2 — Backend API & Autentikasi RBAC**:
   - Endpoint Auth (Register, Login, Me, Logout), Atlas & Struktur, Studio Notes, Praktikum & Penilaian, Progres Mahasiswa, serta CRUD & Rekap Nilai khusus Dosen.
3. **Tahap 3 — Engine 3D Interaktif (Three.js) & UI Atlas 3D**:
   - Membangun viewport 3D gelap bergaya Epitome Anatomica dengan kerangka 3D 6 regio + Kompleks Bahu Kanan, preset kamera, *callout labels*, highlight aktif, dan kontrol putar/zoom/reset.
   - Membangun panel kanan minimalis, pencarian `/`, drill-down regio, detail medis, serta layout responsif mobile.
4. **Tahap 4 — Modul Studio 3D, Praktikum, Progres & Panel Dosen**:
   - Implementasi mode X-Ray/Isolasi/Exploded + catatan pribadi di Studio 3D.
   - Implementasi kuis identifikasi 3D langsung pada kanvas & pilihan ganda di Praktikum.
   - Implementasi dashboard Progres Mahasiswa dan Portal Manajemen Dosen (+ ekspor CSV).
5. **Tahap 5 — Pengujian & Verifikasi Docker**:
   - Uji build & jalankan via `docker compose up --build`.
   - Verifikasi alur login Mahasiswa & Dosen, responsivitas desktop & mobile, serta persistensi database PostgreSQL.

---

## 9. Kriteria Penerimaan (*Acceptance Criteria*)

- [ ] Aplikasi berjalan penuh melalui `docker compose up --build` dengan PostgreSQL aktif dan data *seed* terisi otomatis.
- [ ] Mahasiswa dan Dosen dapat mendaftar/login dengan pemisahan hak akses yang benar.
- [ ] Tampilan **Atlas 3D** sesuai estetika referensi (viewport gelap dengan kompas, panel katalog terang, pencarian `/`, 6 regio Osteologi, dan kartu sorotan Kompleks Bahu Kanan).
- [ ] Model 3D Three.js dapat diputar 360°, diperbesar/diperkecil, diubah sudut kamera (*Anterior/Posterior/Lateral/Superior/Inferior*), ditampilkan labelnya, dan diklik untuk menyorot tulang.
- [ ] Modul **Studio 3D**, **Praktikum (Identifikasi 3D + PG)**, **Progres**, dan **Panel Dosen** berfungsi penuh dan tersimpan di PostgreSQL.
- [ ] Tampilan rapi, mudah dibaca, dan nyaman dioperasikan baik di layar Desktop maupun Mobile.
