# Panduan Sistem Warung Kita

Panduan ini menjelaskan kondisi sistem **saat ini** (Desember 2026): arsitektur, teknologi, alur komunikasi, cara pakai, dan cara deploy.
Detail algoritma dan constraint ada di [`alur-sistem.md`](alur-sistem.md).

**Link aplikasi**

| | URL |
|---|---|
| Aplikasi (frontend) | https://warung-kita-fe.azurewebsites.net |
| API (backend) | https://warung-kita-be.azurewebsites.net |
| Cek status API | https://warung-kita-be.azurewebsites.net/api/health |
| Repository | https://github.com/maima5/Awan-PWA-AWS |

---

## 1. Tentang Aplikasi

**Warung Kita** adalah aplikasi web untuk pemilik warung (Bu Santi) mencatat stok barang, barang masuk dari pemasok, barang keluar, dan kasbon (utang) pelanggan. Sebelumnya semua dicatat manual di buku, sehingga stok sering tidak cocok dan kasbon mudah terlupa.

Aplikasi berbentuk **PWA (Progressive Web App)**: dibuka lewat browser, tapi bisa di-*install* ke HP atau laptop dan dipakai seperti aplikasi biasa.

---

## 2. Arsitektur Sistem & Teknologi

### 01 Frontend (Web / PWA)
- **React 18 + Vite 5** (JavaScript, JSX, CSS)
- **React Router 6** untuk navigasi antarhalaman, **axios** untuk memanggil API, **lucide-react** untuk ikon
- Berbentuk **PWA** lewat `vite-plugin-pwa`: punya manifest, ikon, dan *service worker* sehingga bisa di-install ke HP/laptop
- Mode gelap (night mode) dan tampilan responsif
- Di-deploy di **Azure App Service** (`warung-kita-fe`)

### 02 Web Service (Backend)
- **Node.js + Express 5**, menyediakan **REST API** berformat JSON
- Mengelola 7 entitas: Kategori, Barang, Pemasok, Pelanggan, Barang Masuk, Barang Keluar, Kasbon
- Semua entitas punya operasi **CRUD**
- Di-deploy di **Azure App Service** (`warung-kita-be`), runtime Node 24 LTS
- Dilengkapi 73 test otomatis (`npm test`)

### 03 Data
- Format **JSON** (objek JavaScript), **tanpa database** sesuai ketentuan mata kuliah
- Data awal di-*hardcode* di `be/src/data/seed.js`, lalu disalin ke **memori server** saat server menyala
- Perubahan (tambah/edit/hapus) tersimpan di memori selama server menyala, dan **kembali ke data awal saat server restart**
- Rencana pengembangan: database sungguhan (misalnya Azure Cosmos DB atau Azure Database for MySQL)

### 04 Infrastruktur Cloud (Microsoft Azure)
- Langganan: **Azure for Students** (Telkom University)
- Region: **Indonesia Central**
- **App Service Plan** `warung-kita-plan`: Linux, tier **F1 (Free)**
- Dua Web App dalam satu plan: `warung-kita-fe` (frontend) dan `warung-kita-be` (backend)
- Komunikasi lewat **HTTPS** (HTTPS-only aktif), dengan **CORS** yang hanya mengizinkan domain frontend

```mermaid
flowchart TB
    subgraph Azure ["Microsoft Azure — Resource Group WARUNG-KITA_group (Indonesia Central)"]
      subgraph Plan ["App Service Plan: warung-kita-plan (Linux, F1 Free)"]
        FE["Web App: warung-kita-fe<br/>File hasil build React (PWA)<br/>pm2 serve --spa"]
        BE["Web App: warung-kita-be<br/>Node.js + Express 5<br/>REST API"]
      end
    end
    BE --- MEM[("Data JSON in-memory<br/>dari seed.js")]
```

---

## 3. Alur Komunikasi

```mermaid
flowchart LR
    U["Pemilik Warung<br/>Browser / PWA"]
    FE["Frontend<br/>React + Vite (PWA)<br/>Azure App Service"]
    BE["Web Service<br/>Node.js + Express<br/>Azure App Service"]
    D[("Data JSON<br/>in-memory")]

    U -- "1. HTTPS: buka aplikasi" --> FE
    FE -- "2. Kirim HTML, CSS, JS" --> U
    U -- "3. REST API (HTTPS, JSON)" --> BE
    BE -- "4. Baca / Tulis" --> D
    BE -- "5. Response JSON" --> U
```

Langkahnya:
1. Pemilik warung membuka `warung-kita-fe.azurewebsites.net` (atau ikon aplikasi yang sudah di-install).
2. Server frontend mengirim file HTML, CSS, dan JavaScript hasil build React. Service worker menyimpan file ini supaya aplikasi tetap bisa dibuka saat sinyal jelek.
3. Kode JavaScript **di browser** memanggil REST API backend lewat HTTPS, misalnya `GET /api/dashboard`. Server frontend tidak ikut meneruskan request ini.
4. Backend memvalidasi request, lalu membaca atau mengubah data JSON di memori.
5. Backend membalas JSON `{ success, data, meta }`, dan halaman menampilkannya di dashboard/tabel.

Contoh: **mencatat kasbon**
```
Browser  → POST /api/debts { customer_id: 1, items: [{ product_id: 4, quantity: 2 }] }
Backend  → cek pelanggan ada, cek stok cukup, hitung harga dari harga jual
         → simpan kasbon, kurangi stok, buat catatan Barang Keluar
Backend  → 201 { success: true, data: { id, amount, items, ... } }
Browser  → tampilkan pesan sukses, lonceng notifikasi ikut diperbarui
```

---

## 4. Cara Memakai Aplikasi

### Install sebagai aplikasi (PWA)
- **Laptop (Chrome/Edge):** buka link aplikasi, lalu klik ikon *Install* di address bar.
- **Android (Chrome):** menu ⋮, lalu **Tambahkan ke layar utama / Install app**.
- **iPhone (Safari):** tombol Share, lalu **Add to Home Screen**.

### Menu
| Menu | Fungsi | Aksi |
|---|---|---|
| **Dashboard** | Ringkasan: total barang, pemasok, kasbon belum lunas, kasbon terbaru, stok menipis | Lihat; klik untuk ke halaman terkait |
| **Barang** | Daftar barang, stok, harga jual, stok minimum | Tambah, Edit, Hapus; cari nama; filter kategori & stok menipis |
| **Kategori** | Kelompok barang (Makanan, Minuman, dll.) | Tambah, Edit, Hapus |
| **Pemasok** | Data pemasok barang | Tambah, Edit, Hapus, lihat Riwayat |
| **Pelanggan** | Data pelanggan & total kasbon belum lunas | Tambah, Edit, Hapus, lihat rincian kasbon |
| **Barang Masuk** | Catat stok datang dari pemasok (stok **bertambah**) | Catat (bisa sekaligus membuat barang baru), Edit, Hapus |
| **Barang Keluar** | Catat barang terjual / rusak / kedaluwarsa (stok **berkurang**) | Catat, Edit, Hapus |
| **Kasbon** | Nota utang pelanggan, bisa berisi beberapa barang | Catat, Tandai Lunas, Hapus; filter pelanggan & status |
| **Riwayat Pemasok** | Riwayat barang masuk & total belanja per pemasok | Lihat, pilih pemasok |
| 🔔 **Notifikasi** | Kasbon lewat tempo, jatuh tempo hari ini/besok, stok menipis | Klik untuk membuka halaman terkait |

### Aturan penting
- **Stok tidak bisa diketik langsung.** Stok bertambah lewat Barang Masuk dan berkurang lewat Barang Keluar atau Kasbon.
- Barang keluar dan kasbon **ditolak jika stok tidak cukup**.
- Kasbon otomatis membuat catatan **Barang Keluar** dengan alasan "Kasbon". Baris ini hanya bisa diubah lewat menu Kasbon.
- Jatuh tempo kasbon default **7 hari** setelah tanggal kasbon.
- Tanggal transaksi tidak boleh melebihi hari ini (zona waktu WIB).
- Data yang masih dipakai tidak bisa dihapus. Contohnya kategori yang masih punya barang, atau pelanggan yang masih punya kasbon belum lunas.

---

## 5. Struktur Repository

```
Awan-PWA-AWS/
├── be/                      Backend (Express)
│   ├── src/
│   │   ├── server.js        entry point (npm start)
│   │   ├── app.js           konfigurasi Express, CORS, error handler
│   │   ├── routes/          daftar endpoint /api/...
│   │   ├── controllers/     logika tiap fitur
│   │   ├── services/        aturan bersama & field turunan
│   │   ├── utils/           validasi, tanggal, format response
│   │   └── data/            seed.js (data JSON awal), store.js (data di memori)
│   └── test/api.test.js     test otomatis
├── fe/                      Frontend (React + Vite + PWA)
│   ├── src/
│   │   ├── pages/           halaman per menu
│   │   ├── components/      layout, navbar, notifikasi, komponen UI
│   │   └── services/        pemanggilan API per entitas
│   ├── public/              favicon & ikon PWA
│   ├── vite.config.js       konfigurasi build & PWA
│   └── .env.production      URL backend untuk build production
└── docs/                    dokumentasi
```

---

## 6. Menjalankan di Komputer Sendiri

Butuh **Node.js 20 atau lebih baru**.

```powershell
# Terminal 1 — backend (http://localhost:3000)
cd be
npm install
npm run dev

# Terminal 2 — frontend (http://localhost:5173)
cd fe
npm install
npm run dev
```

Frontend lokal otomatis memakai backend `http://localhost:3000`. Untuk mengubahnya, buat `fe/.env` berisi `VITE_API_URL=...`.
Untuk menjalankan test backend: `cd be` lalu `npm test`.

---

## 7. Deploy ke Azure

Deploy saat ini **manual** lewat Azure CLI, jadi push ke GitHub tidak otomatis memperbarui Azure. Login dulu dengan `az login` (akun student).

**Backend**
```powershell
tar.exe -a -cf be.zip -C be src package.json package-lock.json
az webapp deploy -g WARUNG-KITA_group -n warung-kita-be --src-path be.zip --type zip
```
Azure menjalankan `npm install` sendiri (`SCM_DO_BUILD_DURING_DEPLOYMENT=true`), lalu `npm start`.

**Frontend**
```powershell
cd fe; npm run build; cd ..
tar.exe -a -cf fe.zip -C fe/dist .
az webapp deploy -g WARUNG-KITA_group -n warung-kita-fe --src-path fe.zip --type zip
```
Gunakan `tar.exe` bawaan Windows, bukan `Compress-Archive` (hasilnya bermasalah di server Linux). Jangan commit file `.zip`.

**Konfigurasi yang sudah diset**
| Web App | Setting | Nilai |
|---|---|---|
| `warung-kita-be` | `CORS_ORIGIN` | `https://warung-kita-fe.azurewebsites.net,http://localhost:5173,http://localhost:4173` |
| `warung-kita-be` | `SCM_DO_BUILD_DURING_DEPLOYMENT` | `true` |
| `warung-kita-fe` | Startup command | `pm2 serve /home/site/wwwroot --no-daemon --spa` |
| keduanya | HTTPS Only | aktif |

Jika domain frontend berubah, perbarui `CORS_ORIGIN`. Jika domain backend berubah, perbarui `fe/.env.production` lalu build dan deploy ulang frontend.

---

## 8. Scalability di Azure

Scaling diatur di App Service Plan `warung-kita-plan`, dan berlaku untuk frontend sekaligus backend.

| Jenis | Istilah Azure | Cara (portal) | Cara (CLI) |
|---|---|---|---|
| Vertical naik/turun | Scale up / down | Plan → **Scale up** → pilih tier | `az appservice plan update -g WARUNG-KITA_group -n warung-kita-plan --sku B1` |
| Horizontal tambah/kurang | Scale out / in | Plan → **Scale out** → jumlah instance atau aturan autoscale | `az appservice plan update -g WARUNG-KITA_group -n warung-kita-plan --number-of-workers 2` |

- **F1 (sekarang):** 1 instance, tidak bisa scale out.
- **B1:** maksimal 3 instance, manual.
- **S1 ke atas:** autoscale berdasarkan CPU/memori.
- Tier berbayar memakai kredit Azure for Students. Kembalikan ke F1 setelah selesai.
- **Perhatian:** karena data disimpan di memori, saat backend berjalan di lebih dari 1 instance, tiap instance punya salinan data sendiri. Data bisa terlihat berbeda antar-request.

---

## 9. Batasan Saat Ini

| Batasan | Penjelasan |
|---|---|
| Data tidak permanen | Tersimpan di memori; kembali ke data awal saat server restart |
| Tier Free "tidur" | Setelah ±20 menit tanpa pengunjung server berhenti. Akses berikutnya lebih lambat dan data kembali ke awal. Buka aplikasi sekali sebelum demo |
| Tanpa login | Hanya satu pengguna (Bu Santi) |
| Offline hanya baca | Saat offline, data terakhir masih bisa dilihat dari cache, tapi tambah/ubah data gagal |
| Deploy manual | Belum ada CI/CD (GitHub Actions) |

---

## 10. Perbedaan dengan Rancangan Awal (untuk update slide)

| Bagian | Rancangan awal di slide | Kondisi sekarang |
|---|---|---|
| Frontend | HTML, CSS, JavaScript; di-deploy di Vercel | **React + Vite** (tetap HTML/CSS/JS), PWA; di-deploy di **Azure App Service** |
| Backend | AWS (API Gateway + Lambda, atau EC2) | **Node.js + Express** di **Azure App Service** |
| Data | JSON, data dummy; rencana DynamoDB / RDS | JSON in-memory dari `seed.js`; rencana **Azure Cosmos DB / Azure Database for MySQL** |
| Infrastruktur | Vercel + AWS | **Microsoft Azure** (Azure for Students, Indonesia Central, App Service Plan F1) |
| Alur komunikasi | Frontend Vercel → Web Services AWS → Data JSON | Browser → Frontend Azure (ambil file) → **browser memanggil** Backend Azure lewat REST/HTTPS → Data JSON in-memory |

Alasan pindah ke Azure: tidak bisa membuat akun AWS, sedangkan Azure for Students tersedia lewat email kampus tanpa kartu kredit.
