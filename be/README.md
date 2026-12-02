# ⚙️ Backend Warung Kita: REST API

REST API sistem manajemen stok warung **Warung Kita** (pengguna: Bu Santi, pemilik). Dibangun dengan **Node.js + Express 5** dan bisa dijalankan di lokal, EC2 / Elastic Beanstalk, atau AWS Lambda + API Gateway.

## 📌 Aturan Utama

- **Tanpa database.** Semua data di-hardcode di `src/data/seed.js` lalu disalin ke memori saat server start. Perubahan **hilang saat server restart**.
- **Tanpa login.** Hanya ada satu pengguna.
- Uang berupa integer rupiah. Tanggal berformat `YYYY-MM-DD`.
- "Hari ini" = tanggal sekarang zona **Asia/Jakarta** (`today()` di `src/utils/date.js`), dihitung per request. Tanggal seed relatif terhadap hari ini (`daysAgo(n)`).
- Setiap request **memvalidasi semua input dulu**. Jika ada yang gagal, tidak ada data yang diubah.

## 🚀 Cara Menjalankan

```powershell
cd be
npm install
copy .env.example .env   # opsional, nilai default sudah cukup
npm run dev              # development (auto-restart)
npm start                # production
npm test                 # jalankan semua test API
```

Server berjalan di http://localhost:3000. Cek: http://localhost:3000/api/health

## 📦 Format Response

```jsonc
// sukses
{ "success": true, "data": { ... }, "meta": { ... } | null }
// gagal
{ "success": false, "error": { "message": "Stok tidak cukup ...", "field": "quantity" } }
// gagal dengan kode khusus (saat ini hanya NEGATIVE_STOCK)
{ "success": false, "error": { "message": "Stok akan menjadi minus: ...", "field": null, "code": "NEGATIVE_STOCK" } }
```

| Kode | Arti |
|---|---|
| 200 | OK |
| 201 | Data berhasil dibuat |
| 400 | Input tidak valid (field kosong, format salah, tanggal melebihi hari ini, dll.) |
| 404 | Data / endpoint tidak ditemukan |
| 409 | Konflik aturan bisnis (stok tidak cukup, nama duplikat, kasbon sudah lunas, data masih dipakai) |

Endpoint list mendukung `?page=` (default 1) dan `?per_page=` (default 8, maks 100). Meta pagination: `{ page, per_page, total, total_pages }`.

## 🔌 Daftar Endpoint

| Method | Endpoint | Keterangan |
|---|---|---|
| GET | `/api/health` | Cek status server |
| GET | `/api/dashboard` | Ringkasan dashboard |
| GET, POST | `/api/categories` | List / tambah kategori |
| GET, PUT, DELETE | `/api/categories/:id` | Detail / ubah / hapus kategori |
| GET, POST | `/api/products?search=&category_id=&page=` | List / tambah barang |
| GET, PUT, DELETE | `/api/products/:id` | Detail / ubah / hapus barang |
| GET, POST | `/api/suppliers?page=` | List / tambah pemasok |
| GET, PUT, DELETE | `/api/suppliers/:id` | Detail / ubah / hapus pemasok |
| GET | `/api/suppliers/:id/history` | Riwayat barang masuk satu pemasok |
| GET | `/api/supplier-history?supplier_id=` | Riwayat barang masuk (kosong = semua pemasok) |
| GET, POST | `/api/customers?page=` | List / tambah pelanggan |
| GET, PUT, DELETE | `/api/customers/:id` | Detail / ubah / hapus pelanggan |
| GET | `/api/customers/:id/debts` | Kasbon belum lunas milik pelanggan |
| GET, POST | `/api/stock-entries?page=` | List / catat barang masuk |
| PUT, DELETE | `/api/stock-entries/:id?force=` | Ubah / hapus catatan barang masuk (stok ikut disesuaikan) |
| GET, POST | `/api/stock-outs?page=` | List / catat barang keluar |
| GET, POST | `/api/debts?page=` | List / catat kasbon |
| PATCH | `/api/debts/:id/pay` | Lunasi kasbon |

### Body request

| Endpoint | Body |
|---|---|
| `POST/PUT /categories` | `{ "name" }` |
| `POST /products` | `{ "name", "category_id", "unit", "price", "stock", "min_stock" }` |
| `PUT /products/:id` | sama seperti POST, tapi `stock` tidak boleh diubah (boleh dikirim dengan nilai yang sama) |
| `POST/PUT /suppliers`, `/customers` | `{ "name", "phone", "address" }` (phone: angka & spasi, 9-15 digit) |
| `POST /stock-entries` | `{ "product_id", "supplier_id", "quantity", "buy_price", "date"? }` |
| `PUT /stock-entries/:id` | sama seperti POST; `date` kosong = tanggal lama |
| `POST /stock-outs` | `{ "product_id", "quantity", "reason", "date"? }`, reason: `sold` / `damaged` / `expired` |
| `POST /debts` | `{ "customer_id", "product_id", "quantity", "date"?, "due_date"? }` |

`date` kosong = hari ini, dan tidak boleh melebihi hari ini. `due_date` kosong = `date + 7 hari`.

### Field turunan pada response

| Data | Field tambahan |
|---|---|
| Kategori | `product_count` |
| Barang | `category_name`, `is_low_stock` (`stock <= min_stock`) |
| Pelanggan | `unpaid_total`; list punya `meta.total_unpaid_all` |
| Barang masuk | `product_name`, `unit`, `supplier_name`, `subtotal` |
| Barang keluar | `product_name`, `unit`, `reason_label`, `debt_id` (terisi jika dari kasbon) |
| Kasbon | `customer_name`, `product_name`, `unit`, `display_status` (`Lunas` / `Lewat Tempo` / `Belum Lunas`) |
| Hasil POST transaksi | `current_stock`, `is_low_stock` |
| Hasil PATCH pay | `customer_unpaid_total` |

## 🔁 Aturan Bisnis Penting

- **Barang masuk** menambah stok. Harga jual tidak berubah.
- **Barang keluar** ditolak (409) jika jumlah melebihi stok. Alasan `debt` hanya dibuat sistem lewat kasbon.
- **Kasbon** menghitung `amount = price * quantity` di server (amount dari client diabaikan), lalu sekaligus membuat debt, membuat stock_out (`reason: "debt"`), dan mengurangi stok **satu kali**.
- **Lunasi kasbon** hanya mengubah status ke `paid` (stok tidak berubah). Lunasi dua kali menghasilkan 409.
- **Edit / hapus barang masuk** menyesuaikan stok (jumlah lama dibatalkan). Jika stok akan minus, ditolak 409 `NEGATIVE_STOCK`; kirim ulang dengan `?force=true` agar stok dijadikan 0.
- **Hapus** ditolak (409) jika data masih dipakai:
  - kategori yang masih punya barang;
  - barang yang masih punya catatan barang masuk atau kasbon **belum lunas** (barang keluar & kasbon lunas tetap disimpan dengan `product_name`);
  - pemasok yang masih punya catatan barang masuk (hapus/ubah catatannya dulu);
  - pelanggan yang masih punya kasbon **belum lunas** (kasbon lunas tetap disimpan dengan `customer_name`).
- API membalas header `Cache-Control: no-store` agar data selalu terbaru.

## 🗂️ Struktur Folder

```
be/
├── src/
│   ├── config/index.js       # zona waktu, pagination, alasan barang keluar
│   ├── data/
│   │   ├── seed.js           # Data hardcoded (pengganti database)
│   │   └── store.js          # Salinan data di memori + reset()
│   ├── utils/                # Validasi, pagination, format response, HttpError
│   ├── services/views.js     # Field turunan, join nama, display_status, total kasbon
│   ├── controllers/          # Logika tiap fitur
│   ├── routes/index.js       # Peta semua endpoint
│   ├── middleware/errorHandler.js
│   ├── app.js                # Setup Express
│   ├── server.js             # Entry point lokal / EC2
│   └── lambda.js             # Entry point AWS Lambda
└── test/api.test.js          # Skenario uji (node:test)
```

## ☁️ Catatan Deploy

- **EC2 / Elastic Beanstalk**: `npm install --omit=dev`, lalu `npm start`. Satu proses berarti satu salinan data, jadi data konsisten sampai server restart.
- **AWS Lambda**: handler `src/lambda.handler`. Tiap instance Lambda punya salinan data sendiri dan kembali ke seed saat cold start, jadi perubahan data bisa terlihat tidak konsisten antar-request.
- Tambahkan domain frontend ke `CORS_ORIGIN` di `.env`.
