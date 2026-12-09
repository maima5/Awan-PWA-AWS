# Warung Kita: Alur Sistem, Logika Algoritma & Constraint

Dokumen review untuk tim. Semua isi diambil dari kode di `be/src` dan `fe/src` (bukan dari rencana).
Bagian terakhir, **Temuan untuk direview**, berisi hal-hal yang perlu diputuskan tim.

---

## 1. Gambaran Arsitektur

```mermaid
flowchart LR
    U[Bu Santi<br/>Pemilik Warung] --> FE
    subgraph Browser
      FE[Frontend React + Vite<br/>PWA]
      SW[Service Worker<br/>Workbox]
    end
    FE -- HTTP JSON via axios<br/>VITE_API_URL --> SW
    SW -- NetworkFirst untuk /api/* --> BE
    subgraph Backend [Backend Node.js + Express 5]
      R[routes/index.js] --> C[controllers/*]
      C --> V[utils/validate.js<br/>services/productRules.js]
      C --> S[(data/store.js<br/>objek db in-memory)]
      C --> VW[services/views.js<br/>field turunan + join nama]
    end
    SEED[data/seed.js<br/>data hardcoded] -- reset saat start --> S
```

| Lapisan | File | Tugas |
|---|---|---|
| Entry point | `be/src/server.js` | `app.listen(PORT)` untuk lokal / Azure App Service |
| App | `be/src/app.js` | CORS, `express.json()`, header `Cache-Control: no-store` untuk `/api`, 404, error handler |
| Routing | `be/src/routes/index.js` | Peta endpoint. Fungsi `crud()` mendaftarkan 5 endpoint standar |
| Controller | `be/src/controllers/*.js` | Algoritma tiap fitur |
| Validasi | `be/src/utils/validate.js` | Helper yang **melempar error** jika input salah |
| View | `be/src/services/views.js` | Field turunan (`is_low_stock`, `subtotal`, `display_status`, nama hasil join) |
| Penyimpanan | `be/src/data/store.js` | Objek `db` di memori, diisi dari `seed.js` lewat `reset()` |

**Tidak ada database.** Data awal di-hardcode di `seed.js`, disalin ke memori saat server start, dan semua perubahan hilang saat server restart.

---

## 2. Entitas & Relasi

```mermaid
erDiagram
    CATEGORY ||--o{ PRODUCT : "category_id"
    PRODUCT ||--o{ STOCK_ENTRY : "product_id"
    SUPPLIER ||--o{ STOCK_ENTRY : "supplier_id"
    PRODUCT ||--o{ STOCK_OUT : "product_id (null jika barang dihapus)"
    CUSTOMER ||--o{ DEBT : "customer_id (null jika pelanggan dihapus)"
    DEBT ||--|{ DEBT_ITEM : "items[] (embedded)"
    PRODUCT ||--o{ DEBT_ITEM : "product_id (null jika barang dihapus)"
    DEBT ||--o{ STOCK_OUT : "debt_id (reason = debt)"
```

| Entitas | Field | Catatan |
|---|---|---|
| `categories` | id, name | |
| `products` | id, name, category_id, unit, price, stock, min_stock | `stock` hanya berubah lewat transaksi |
| `suppliers` | id, name, phone, address | |
| `customers` | id, name, phone, address | |
| `stock_entries` (Barang Masuk) | id, product_id, supplier_id, quantity, buy_price, date | `subtotal = quantity × buy_price` (dihitung) |
| `stock_outs` (Barang Keluar) | id, product_id, quantity, reason, date, debt_id, product_name? | `reason ∈ {sold, damaged, expired, debt}` |
| `debts` (Kasbon) | id, customer_id, date, due_date, status, amount, items[], customer_name? | `status ∈ {unpaid, paid}` |
| `debts.items[]` | product_id, product_name, unit, price, quantity, subtotal | **Salinan** saat kasbon dicatat |

### Matriks CRUD (endpoint di bawah `/api`)

| Entitas | Create | Read | Update | Delete |
|---|---|---|---|---|
| Kategori | `POST /categories` | `GET /categories`, `/categories/:id` | `PUT /categories/:id` | `DELETE /categories/:id` |
| Barang | `POST /products` | `GET /products`, `/products/:id` | `PUT /products/:id` | `DELETE /products/:id` |
| Pemasok | `POST /suppliers` | `GET /suppliers`, `/suppliers/:id`, `/suppliers/:id/history`, `/supplier-history` | `PUT /suppliers/:id` | `DELETE /suppliers/:id` |
| Pelanggan | `POST /customers` | `GET /customers`, `/customers/:id`, `/customers/:id/debts` | `PUT /customers/:id` | `DELETE /customers/:id` |
| Barang Masuk | `POST /stock-entries` | `GET /stock-entries` | `PUT /stock-entries/:id` | `DELETE /stock-entries/:id` |
| Barang Keluar | `POST /stock-outs` | `GET /stock-outs` | `PUT /stock-outs/:id` | `DELETE /stock-outs/:id` |
| Kasbon | `POST /debts` | `GET /debts` | `PATCH /debts/:id/pay` (hanya lunasi) | `DELETE /debts/:id` |

Endpoint baca gabungan: `GET /dashboard`, `GET /notifications`, `GET /health`.

---

## 3. Pola Algoritma Umum (berlaku di semua endpoint tulis)

Setiap controller mengikuti pola **validasi dulu, baru ubah data**:

```mermaid
flowchart TD
    A[Request masuk] --> B[express.json parse body]
    B -- JSON rusak --> E400[400 Format JSON tidak valid]
    B --> C[Cari record dari :id<br/>findById]
    C -- tidak ada / id bukan angka --> E404[404 ... tidak ditemukan]
    C --> D[Validasi SEMUA field<br/>requireText / requireInt / requireRef / requireDate]
    D -- gagal --> E4xx[throw HttpError 400/404]
    D --> F[Cek aturan bisnis<br/>stok cukup, tidak dipakai, tidak duplikat]
    F -- gagal --> E409[throw HttpError 409]
    F --> G[Ubah db sekaligus<br/>push / Object.assign / splice / stock ±]
    G --> H[Response sukses<br/>data + field turunan dari views.js]
    E400 & E404 & E4xx & E409 --> X[errorHandler → JSON gagal]
```

**Kenapa ini aman:** semua handler bersifat sinkron (tidak ada `await`) dan Node.js berjalan di satu thread. Jadi satu request selalu selesai penuh sebelum request lain diproses, dan tidak ada kondisi di mana data sudah setengah berubah lalu gagal.

### Format response

```jsonc
// sukses
{ "success": true, "data": { ... }, "meta": { "page": 1, "per_page": 8, "total": 20, "total_pages": 3 } }
// gagal
{ "success": false, "error": { "message": "...", "field": "quantity", "code": "NEGATIVE_STOCK", "items": [ ... ] } }
```

| Status | Arti | Contoh |
|---|---|---|
| 400 | Input tidak valid | field kosong, bukan bilangan bulat, tanggal di masa depan |
| 404 | Data tidak ditemukan | id tidak ada, `product_id` merujuk barang yang tidak ada |
| 409 | Bentrok dengan aturan bisnis | stok tidak cukup, nama duplikat, data masih dipakai |
| 413 | Body terlalu besar | dari `express.json()` |
| 500 | Error tak terduga | dicatat ke console |

Kode mesin (`error.code`) yang ditangani khusus oleh frontend:

| Code | Dipakai di | Arti |
|---|---|---|
| `NEGATIVE_STOCK` | edit/hapus Barang Masuk | stok akan minus; frontend menawarkan ulang dengan `?force=true` |
| `ITEM_ERRORS` | buat Kasbon | kesalahan per baris barang di `error.items` |
| `DEBT_LINKED` | edit/hapus Barang Keluar | baris milik kasbon, harus diubah lewat menu Kasbon |

### Aturan validasi umum (`utils/validate.js`)

| Helper | Aturan |
|---|---|
| `isBlank` | `undefined`, `null`, atau string kosong/spasi saja |
| `toInt` | angka atau string angka bulat (boleh negatif) dalam batas *safe integer*; selain itu `NaN` (jadi `"1.5"` dan `"abc"` ditolak) |
| `requireText` | wajib string, di-*trim*, tidak boleh kosong |
| `requireInt(v, min)` | wajib bilangan bulat dan `≥ min` |
| `requireRef` | kosong → 400 "wajib dipilih"; bukan angka → 400; tidak ada → 404 |
| `requireDate` | kosong → **hari ini (WIB)**; wajib `YYYY-MM-DD` dan tanggalnya benar-benar ada (tolak `2024-02-30`); **tidak boleh melebihi hari ini** |
| `optionalDate` | kosong → `null`; format sama, boleh di masa depan (untuk jatuh tempo) |
| `requirePhone` | hanya angka dan spasi, 9–15 digit; spasi ganda dirapikan |
| `getBody` | body harus objek JSON (bukan array) |
| `parsePagination` | `page ≥ 1` (default 1), `1 ≤ per_page ≤ 100` (default 8) |
| `nextId` | `max(id) + 1`, atau 1 jika kosong |

"Hari ini" selalu dihitung per request di zona **Asia/Jakarta** (`utils/date.js`), bukan UTC. Tanggal disimpan sebagai string `YYYY-MM-DD` sehingga perbandingan string = perbandingan kronologis.

---

## 4. Algoritma per Fitur

### 4.1 Kategori (`category.controller.js`)

| Aksi | Algoritma | Constraint |
|---|---|---|
| List | `categories.map(categoryView)` lalu paginate | `product_count` dihitung saat request |
| Create | validasi → `{ id: nextId, name }` → push | nama wajib; **nama unik** (tanpa beda huruf besar/kecil) → 409 |
| Update | findById → validasi (abaikan dirinya sendiri saat cek duplikat) → assign | sama dengan create |
| Delete | findById → hitung barang yang memakai kategori → splice | **ditolak (409) jika masih dipakai ≥ 1 barang** |

### 4.2 Barang (`product.controller.js`, `services/productRules.js`)

| Aksi | Algoritma | Constraint |
|---|---|---|
| List | filter `search` (nama mengandung, case-insensitive) → filter `category_id` → filter `low_stock=true` → paginate | `category_id` harus bilangan bulat ≥ 1 |
| Create | `validateProduct` → `buildProduct` (**stock = 0**) → push | nama, satuan wajib; `price ≥ 1`; `min_stock ≥ 0`; kategori harus ada; **nama unik** → 409. Field `stock` dari client **diabaikan** |
| Update | findById → `validateProduct(body, selfId)` → cek `stock` → assign | jika body mengirim `stock` **berbeda** dari stok sekarang → 400 (stok hanya berubah lewat transaksi) |
| Delete | lihat diagram di bawah | |

```mermaid
flowchart TD
    A[DELETE /products/:id] --> B{Ada Barang Masuk<br/>untuk barang ini?}
    B -- ya --> X1[409 Hapus/ubah catatan barang masuk dulu]
    B -- tidak --> C{Ada kasbon UNPAID<br/>berisi barang ini?}
    C -- ya --> X2[409 Lunasi dulu kasbon]
    C -- tidak --> D[Barang Keluar terkait:<br/>simpan product_name, product_id = null]
    D --> E[Item kasbon terkait:<br/>product_id = null<br/>nama/harga sudah tersalin]
    E --> F[splice barang] --> G[200]
```

**Stok menipis:** `isLowStock(p) = p.stock <= p.min_stock`.

### 4.3 Pemasok (`supplier.controller.js`)

| Aksi | Algoritma | Constraint |
|---|---|---|
| Create / Update | validasi → push / assign | nama & alamat wajib; telepon 9–15 digit. **Tidak ada cek nama duplikat** |
| Delete | hitung Barang Masuk dari pemasok ini → splice | **ditolak (409) jika masih punya Barang Masuk** |
| Riwayat (`/suppliers/:id/history`, `/supplier-history?supplier_id=`) | filter Barang Masuk per pemasok (atau semua) → urut terbaru → `stockEntryView` → paginate | ringkasan `total_transactions`, `total_quantity`, `total_spent = Σ quantity × buy_price` dihitung dari **semua baris**, bukan hanya halaman yang tampil |

### 4.4 Pelanggan (`customer.controller.js`)

| Aksi | Algoritma | Constraint |
|---|---|---|
| List | `customerView` menambah `unpaid_total`; meta menambah `total_unpaid_all` | |
| Create / Update | validasi → push / assign | sama seperti pemasok; tidak ada cek duplikat |
| Delete | cek kasbon unpaid → salin `customer_name` ke kasbon lunas, `customer_id = null` → splice | **ditolak (409) jika masih punya kasbon belum lunas**. Kasbon lunas tetap jadi riwayat |
| Kasbon per pelanggan (`/customers/:id/debts`) | filter kasbon unpaid milik pelanggan, urut terbaru | `total_unpaid = Σ amount` |

### 4.5 Barang Masuk (`stockEntry.controller.js`)

**Create**: `POST /stock-entries` dengan body `{ product_id | new_product, supplier_id, quantity, buy_price, date? }`

```mermaid
flowchart TD
    A[POST /stock-entries] --> B{new_product diisi?}
    B -- ya --> C[validateProduct new_product<br/>error field diberi awalan new_product.]
    B -- tidak --> D[requireRef product_id]
    C & D --> E[requireRef supplier_id<br/>quantity ≥ 1, buy_price ≥ 1<br/>requireDate]
    E -- ada yang gagal --> X[4xx — barang baru TIDAK dibuat]
    E --> F{barang baru?}
    F -- ya --> G[buildProduct stock = 0 → push]
    F -- tidak --> H[pakai barang lama]
    G & H --> I[push entry]
    I --> J[product.stock += quantity<br/>harga jual TIDAK berubah]
    J --> K[201 + stock_before, current_stock, is_low_stock]
```

**Update**: `PUT /stock-entries/:id?force=`

```
validasi product_id, supplier_id, quantity ≥ 1, buy_price ≥ 1, date (kosong = tanggal lama)
jika barang sama:
    stokBaru = stok − qtyLama + qtyBaru
jika barang berbeda:
    stokBarangLama = stokLama − qtyLama
    stokBarangBaru = stokBaru + qtyBaru
jika ada stok < 0:
    force = false → 409 NEGATIVE_STOCK (tidak ada yang berubah)
    force = true  → stok minus dijadikan 0
terapkan stok, assign field entry
```

**Delete**: `DELETE /stock-entries/:id?force=`

```
stokBaru = stok − qty
jika stokBaru < 0: force=false → 409 NEGATIVE_STOCK; force=true → stok = 0
hapus entry
```

`force` hanya menerima `true/1/false/0/kosong`; nilai lain → 400.
Alur di frontend: kirim tanpa `force`. Jika balasan `NEGATIVE_STOCK`, tampilkan peringatan merah (`NegativeStockWarning.jsx`). Jika pengguna setuju, kirim ulang dengan `force=true`.

### 4.6 Barang Keluar (`stockOut.controller.js`)

| Aksi | Algoritma | Constraint |
|---|---|---|
| List | urut terbaru → `stockOutView` (nama barang, satuan, `reason_label`) → paginate | |
| Create | validasi → cek stok → push record (`debt_id = null`) → `stock −= quantity` | `quantity ≥ 1`; `reason ∈ {sold, damaged, expired}` (`debt` ditolak, karena hanya dibuat otomatis oleh Kasbon); **`quantity > stock` → 409** (tidak ada mode paksa) |
| Update | lihat pseudocode | baris kasbon → 409 `DEBT_LINKED` |
| Delete | `stock += quantity` → splice | baris kasbon → 409 `DEBT_LINKED`; barang sudah dihapus → catatan tetap dihapus tanpa mengubah stok |

```
Update PUT /stock-outs/:id
record = cari; jika record.debt_id ≠ null → 409 DEBT_LINKED
validasi product_id, quantity ≥ 1, reason, date (kosong = tanggal lama)
tersedia = stokBarangBaru + (barang sama ? qtyLama : 0)
jika quantity > tersedia → 409 "Stok tidak cukup"
barangLama.stock += qtyLama      (dilewati jika barang lama sudah dihapus)
barangBaru.stock −= quantity
assign field record
```

### 4.7 Kasbon (`debt.controller.js`)

**Create**: `POST /debts` dengan body `{ customer_id, items: [{ product_id, quantity }], date?, due_date? }`

```mermaid
flowchart TD
    A[POST /debts] --> B[requireRef customer_id]
    B --> C[date = requireDate]
    C --> D[due_date = optionalDate atau date + 7 hari]
    D --> E{due_date < date?}
    E -- ya --> X0[400]
    E -- tidak --> F[collectItems]
    F --> F1{items array, 1..20 baris?}
    F1 -- tidak --> X1[400]
    F1 -- ya --> F2[Per baris: cek objek, product_id, barang ada, quantity ≥ 1<br/>KUMPULKAN semua error, jangan berhenti di error pertama]
    F2 --> F3[Gabungkan baris dengan product_id sama<br/>quantity dijumlah]
    F3 --> F4[Cek stok SETELAH digabung]
    F4 --> F5{ada error?}
    F5 -- ya, semua soal stok --> X2[409 ITEM_ERRORS + error.items]
    F5 -- ya, ada yang lain --> X3[400 ITEM_ERRORS + error.items]
    F5 -- tidak --> G[Hitung di SERVER:<br/>price = harga jual saat ini<br/>subtotal = price × qty<br/>amount = Σ subtotal]
    G --> H[push debt status = unpaid<br/>items menyalin nama, satuan, harga]
    H --> I[Per barang: push stock_out reason = debt, debt_id<br/>product.stock −= qty]
    I --> J[201 + stock_out_ids + stok terbaru tiap barang]
```

Constraint penting:
- Harga dan total yang dikirim client **diabaikan**; server selalu menghitung ulang dari harga jual saat ini.
- Item menyimpan **salinan** nama, satuan, dan harga. Jika barang diubah atau dihapus nanti, nota lama tidak berubah.
- Maksimal 20 baris per nota (`MAX_DEBT_ITEMS`).
- Jatuh tempo default = tanggal kasbon + 7 hari (`DEBT_DUE_DAYS`).

**Lunasi**: `PATCH /debts/:id/pay`. Jika sudah `paid` → 409. Jika belum, `status = 'paid'`. **Stok tidak berubah.**

**Hapus (batalkan nota)**: `DELETE /debts/:id`
```
untuk setiap stock_out dengan debt_id = kasbon ini:
    jika barangnya masih ada: stock += quantity
    hapus stock_out
hapus kasbon
```

**Status tampilan** (`displayStatus`):
```
paid                    → "Lunas"
unpaid dan due < hari ini → "Lewat Tempo"
selain itu              → "Belum Lunas"
```

### 4.8 Dashboard (`GET /dashboard`)

Semua angka dihitung saat request, dengan satu nilai `now` untuk seluruh request.

| Field | Rumus |
|---|---|
| `total_products`, `total_categories`, `total_suppliers` | jumlah baris |
| `active_suppliers` | pemasok yang punya Barang Masuk dengan `now − 29 hari ≤ date ≤ now` |
| `total_unpaid` | Σ `amount` kasbon unpaid |
| `debtor_count` | jumlah `customer_id` unik di kasbon unpaid |
| `recent_debts` | 5 kasbon terbaru (urut tanggal, lalu id) |
| `low_stock_products` | barang dengan `stock ≤ min_stock` |

### 4.9 Notifikasi lonceng (`GET /notifications`)

```
unpaid   = kasbon unpaid, urut due_date naik, lalu id
overdue  = unpaid dengan due_date < hari ini       → "lewat tempo N hari"
due_soon = unpaid dengan due_date = hari ini / besok
low_stock = barang stock ≤ min_stock, urut stok naik  → "Stok habis" jika 0
hasil    = overdue + due_soon + low_stock (urutan tetap)
```

---

## 5. Invarian Stok

Stok **hanya** berubah lewat transaksi. Ringkasan efek tiap aksi:

| Aksi | Efek pada `product.stock` | Bisa ditolak karena stok? |
|---|---|---|
| Tambah barang | `= 0` | – |
| Edit barang | tidak berubah (kirim `stock` berbeda → 400) | – |
| Barang Masuk: tambah | `+ qty` | – |
| Barang Masuk: edit | `− qtyLama + qtyBaru` (bisa ke dua barang) | ya, 409 `NEGATIVE_STOCK`, atau `force` → 0 |
| Barang Masuk: hapus | `− qty` | ya, 409 `NEGATIVE_STOCK`, atau `force` → 0 |
| Barang Keluar: tambah | `− qty` | ya, 409 (tanpa mode paksa) |
| Barang Keluar: edit | `+ qtyLama` di barang lama, `− qtyBaru` di barang baru | ya, 409 |
| Barang Keluar: hapus | `+ qty` | – |
| Kasbon: tambah | `− qty` per barang (+ buat Barang Keluar `debt`) | ya, 409 `ITEM_ERRORS` |
| Kasbon: lunasi | tidak berubah | – |
| Kasbon: hapus | `+ qty` per Barang Keluar miliknya | – |

Tanpa `force`, stok **tidak pernah negatif**.
Stok di `seed.js` adalah angka final; Barang Masuk di seed **tidak** dijumlahkan ulang ke stok.

---

## 6. Alur Frontend

```mermaid
sequenceDiagram
    participant U as Pengguna
    participant P as Halaman (React)
    participant A as services/api.js (axios)
    participant SW as Service Worker
    participant B as Backend

    U->>P: buka /barang-keluar
    P->>A: getStockOuts({page})
    A->>SW: GET {VITE_API_URL}/api/stock-outs
    SW->>B: NetworkFirst (timeout 5 dtk)
    B-->>SW: { success, data, meta }
    SW-->>A: response (disimpan di api-cache 24 jam)
    A-->>P: unwrap → { data, meta }
    U->>P: simpan form
    P->>A: POST/PUT/DELETE
    A-->>P: sukses → dispatch event DATA_CHANGED
    Note over P: Notifications.jsx mendengar DATA_CHANGED<br/>→ lonceng di-refresh tanpa reload
```

- Semua request lewat satu instance axios (`services/api.js`). Interceptor **menolak** response yang tidak berbentuk `{ success, ... }`; biasanya penyebabnya `VITE_API_URL` salah.
- Error ditampilkan per field memakai `error.field` dari backend.
- **PWA**: `vite-plugin-pwa` membuat manifest dan service worker (`registerType: autoUpdate`). GET `/api/*` memakai **NetworkFirst**: coba jaringan dulu, dan jika offline atau lewat 5 detik, pakai cache (maks. 50 entri, 24 jam).
- `OfflineBanner.jsx` muncul saat `navigator.onLine = false`.
- Routing memakai `BrowserRouter`. Karena itu hosting butuh *fallback* ke `index.html`. Di Azure App Service ini diatur oleh startup command `pm2 serve /home/site/wwwroot --no-daemon --spa`; di Vercel oleh `fe/vercel.json`.

### Deployment Azure

| Komponen | Resource | URL |
|---|---|---|
| Resource group | `WARUNG-KITA_group` | |
| App Service Plan | `warung-kita-plan` (Linux, **F1 Free**, Indonesia Central) | |
| Backend | Web App `warung-kita-be` (Node 24 LTS, `npm start`) | https://warung-kita-be.azurewebsites.net |
| Frontend | Web App `warung-kita-fe` (Node 24 LTS, `pm2 serve … --spa`) | https://warung-kita-fe.azurewebsites.net |

Environment variable backend: `CORS_ORIGIN`, `SCM_DO_BUILD_DURING_DEPLOYMENT=true`.
Frontend membaca URL backend dari `fe/.env.production` saat build.
Static Web Apps tidak dipakai karena tidak tersedia di region yang diizinkan langganan Azure for Students kampus.

---

## 7. Fitur yang Melibatkan ≥ 2 Entitas

| Fitur | Deskripsi | Entitas terlibat |
|---|---|---|
| Catat Kasbon | Satu nota berisi banyak barang. Stok berkurang dan Barang Keluar dibuat otomatis | Customer, Product, Debt, Stock Out |
| Hapus Kasbon | Membatalkan nota, mengembalikan stok, menghapus Barang Keluar terkait | Debt, Stock Out, Product, Customer |
| Barang Masuk (+ barang baru) | Mencatat stok datang dari pemasok, bisa sekaligus membuat barang baru | Stock Entry, Product, Supplier, Category |
| Barang Keluar | Mengurangi stok dengan alasan terjual/rusak/kedaluwarsa | Stock Out, Product |
| Riwayat Pemasok | Riwayat & total belanja per pemasok | Supplier, Stock Entry, Product |
| Dashboard | Ringkasan stok, kasbon, pemasok aktif | Semua entitas |
| Notifikasi | Kasbon lewat/dekat tempo + stok menipis | Debt, Customer, Product |
| Hapus Barang / Pelanggan | Ditolak jika masih dipakai; riwayat tetap menyimpan nama | Product/Customer, Stock Entry, Stock Out, Debt |

---

## 8. Temuan untuk Direview

Hal-hal ini bukan error yang membuat aplikasi crash. Ini perilaku yang **perlu diputuskan tim**: dibiarkan (dan dijelaskan di laporan) atau diperbaiki.

| # | Temuan | Dampak | Opsi |
|---|---|---|---|
| 1 | **Data in-memory** | Semua perubahan hilang saat server restart. Di Azure App Service F1, server tidur kalau tidak dipakai → data kembali ke seed. Di Vercel/Lambda, tiap instance punya salinan data sendiri | Sesuai aturan "tanpa database". Jelaskan di laporan; pakai tier B1 + Always On saat demo |
| 2 | **Kasbon di seed tidak punya Barang Keluar** (`stock_outs: []`) | Halaman Barang Keluar kosong padahal ada 5 kasbon. Menghapus kasbon seed **tidak** mengembalikan stok, sedangkan kasbon baru mengembalikan stok | Tambahkan baris `stock_outs` dengan `reason: 'debt'` di seed untuk kasbon 1–5 |
| 3 | **Kasbon tidak bisa diedit** (barang, jumlah, pelanggan, jatuh tempo) | Update hanya "lunasi". Salah input harus dihapus lalu dibuat ulang | Tambah `PUT /debts/:id` atau jelaskan "lunasi" sebagai operasi Update |
| 4 | **Lunasi tidak bisa dibatalkan** | Salah klik "Lunas" tidak bisa dikoreksi | Tambah endpoint batal lunas, atau konfirmasi di UI |
| 5 | **Menghapus kasbon yang sudah LUNAS juga mengembalikan stok** | Barang yang sudah diambil dan dibayar seolah kembali ke rak | Tolak hapus kasbon `paid`, atau hapus tanpa mengembalikan stok |
| 6 | **`force=true` membuat stok = 0** saat edit/hapus Barang Masuk | Stok tidak lagi cocok dengan riwayat transaksi | Sudah ada peringatan di UI; pastikan ini memang disengaja |
| 7 | **Nama pemasok & pelanggan boleh duplikat** | Kategori dan barang dicek unik, pemasok dan pelanggan tidak | Tambah cek duplikat jika perlu konsisten |
| 8 | **Barang tidak bisa dihapus selama masih punya Barang Masuk** | Untuk menghapus barang, semua catatan Barang Masuk-nya harus dihapus dulu (dan itu mengurangi stok) | Sengaja, demi menjaga riwayat; jelaskan di laporan |
| 9 | **ID dipakai ulang** (`nextId = max + 1`) | Jika baris dengan id terbesar dihapus, data baru mendapat id yang sama | Kecil; bisa pakai counter per tabel |
| 10 | **Tanggal kasbon & jatuh tempo boleh di masa lalu** | Kasbon baru bisa langsung "Lewat Tempo" | Sengaja (untuk mencatat kasbon lama) atau batasi |
| 11 | **Tidak ada login** | Pengguna "Bu Santi" ditulis langsung di UI | Di luar cakupan tugas; sebutkan sebagai batasan |
| 12 | **Offline hanya bisa membaca** | Saat offline, data GET diambil dari cache (bisa basi s/d 24 jam); simpan/ubah gagal | Sebutkan sebagai batasan PWA, atau tambah antrian sinkronisasi |
| 13 | **Halaman di luar jangkauan** (`page > total_pages`) | Mengembalikan daftar kosong, bukan error | Biasanya tidak masalah |

---

*Sumber: `be/src/**`, `fe/src/**`, `fe/vite.config.js`. Test otomatis: `cd be && npm test` (73 test).*
