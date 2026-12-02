// Test API end-to-end. Jalankan: npm test
// Data di-reset ke seed sebelum setiap test.
const { test, describe, before, after, beforeEach } = require('node:test')
const assert = require('node:assert/strict')

const app = require('../src/app')
const { db, reset } = require('../src/data/store')
const { today, daysAgo } = require('../src/utils/date')

let server
let baseUrl

before(async () => {
  server = app.listen(0)
  await new Promise((resolve) => server.once('listening', resolve))
  baseUrl = `http://127.0.0.1:${server.address().port}/api`
})

after(() => server.close())

beforeEach(() => reset())

async function call(method, path, body) {
  const res = await fetch(baseUrl + path, {
    method,
    headers: body === undefined ? {} : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body)
  })
  return { status: res.status, body: await res.json() }
}

const product = (id) => db.products.find((p) => p.id === id)

describe('Skenario uji wajib', () => {
  test('1. Barang keluar melebihi stok -> 409, stok tetap', async () => {
    const before = product(4).stock // Kopi Kapal Api = 4
    const res = await call('POST', '/stock-outs', { product_id: 4, quantity: before + 1, reason: 'sold' })

    assert.equal(res.status, 409)
    assert.equal(res.body.success, false)
    assert.match(res.body.error.message, /Stok tidak cukup/)
    assert.equal(product(4).stock, before)
    assert.equal(db.stock_outs.length, 0)
  })

  test('2. Kasbon valid -> debt + stock_out bertambah, stok berkurang sekali', async () => {
    const debtsBefore = db.debts.length
    const stockBefore = product(3).stock // Mi Instan Goreng = 64, harga 3500

    const res = await call('POST', '/debts', {
      customer_id: 1,
      product_id: 3,
      quantity: 4,
      amount: 1 // harus diabaikan
    })

    assert.equal(res.status, 201)
    assert.equal(res.body.data.amount, 3500 * 4)
    assert.equal(res.body.data.status, 'unpaid')
    assert.equal(res.body.data.date, today())
    assert.equal(res.body.data.due_date, daysAgo(-7))
    assert.equal(res.body.data.current_stock, stockBefore - 4)

    assert.equal(db.debts.length, debtsBefore + 1)
    assert.equal(db.stock_outs.length, 1)
    assert.equal(db.stock_outs[0].reason, 'debt')
    assert.equal(db.stock_outs[0].quantity, 4)
    assert.equal(db.stock_outs[0].debt_id, res.body.data.id)
    assert.equal(product(3).stock, stockBefore - 4)
  })

  test('3. Lunasi kasbon dua kali -> percobaan kedua 409', async () => {
    const first = await call('PATCH', '/debts/1/pay')
    assert.equal(first.status, 200)
    assert.equal(first.body.data.status, 'paid')
    assert.equal(first.body.data.display_status, 'Lunas')
    assert.equal(first.body.data.customer_unpaid_total, 0)

    const second = await call('PATCH', '/debts/1/pay')
    assert.equal(second.status, 409)
    assert.equal(second.body.error.message, 'Kasbon sudah lunas')
  })

  test('4. Hapus kategori yang masih dipakai -> 409', async () => {
    const res = await call('DELETE', '/categories/1')
    assert.equal(res.status, 409)
    assert.equal(db.categories.length, 4)
  })

  test('5. Seed awal: total kasbon belum lunas = 427500', async () => {
    const dash = await call('GET', '/dashboard')
    assert.equal(dash.body.data.total_unpaid, 427500)

    const customers = await call('GET', '/customers')
    assert.equal(customers.body.meta.total_unpaid_all, 427500)
  })
})

describe('Dashboard', () => {
  test('angka dihitung dari seed', async () => {
    const { status, body } = await call('GET', '/dashboard')
    const d = body.data
    assert.equal(status, 200)
    assert.equal(d.total_products, 8)
    assert.equal(d.total_categories, 4)
    assert.equal(d.total_suppliers, 4)
    assert.equal(d.active_suppliers, 4)
    assert.equal(d.debtor_count, 4)
    assert.deepEqual(d.low_stock_products.map((p) => p.id), [2, 4, 7])
    assert.deepEqual(d.recent_debts.map((r) => r.id), [5, 4, 3, 2, 1])
    assert.equal(d.recent_debts[0].customer_name, 'Pak Rudi')
    assert.ok(d.last_updated)
  })

  test('ikut berubah setelah transaksi', async () => {
    await call('PATCH', '/debts/3/pay')
    const { body } = await call('GET', '/dashboard')
    assert.equal(body.data.total_unpaid, 427500 - 78000)
    assert.equal(body.data.debtor_count, 3)
  })
})

describe('Kategori', () => {
  test('list dengan product_count dan meta pagination', async () => {
    const { body } = await call('GET', '/categories')
    assert.equal(body.success, true)
    assert.equal(body.data.find((c) => c.id === 3).product_count, 3)
    assert.deepEqual(body.meta, { page: 1, per_page: 8, total: 4, total_pages: 1 })
  })

  test('nama wajib dan unik (case-insensitive)', async () => {
    assert.equal((await call('POST', '/categories', { name: '  ' })).status, 400)
    const dup = await call('POST', '/categories', { name: 'makanan' })
    assert.equal(dup.status, 409)
    assert.equal(dup.body.error.field, 'name')
  })

  test('create, update (abaikan diri sendiri), delete', async () => {
    const created = await call('POST', '/categories', { name: ' Rokok ' })
    assert.equal(created.status, 201)
    assert.deepEqual(created.body.data, { id: 5, name: 'Rokok', product_count: 0 })

    const same = await call('PUT', '/categories/5', { name: 'ROKOK' })
    assert.equal(same.status, 200)
    assert.equal(same.body.data.name, 'ROKOK')

    assert.equal((await call('DELETE', '/categories/5')).status, 200)
    assert.equal((await call('GET', '/categories/5')).status, 404)
  })
})

describe('Barang', () => {
  test('field turunan, filter search dan category_id', async () => {
    const all = await call('GET', '/products')
    assert.equal(all.body.data.length, 8)
    const minyak = all.body.data.find((p) => p.id === 2)
    assert.equal(minyak.category_name, 'Sembako')
    assert.equal(minyak.is_low_stock, true)

    const search = await call('GET', '/products?search=KOPI')
    assert.deepEqual(search.body.data.map((p) => p.id), [4])

    const cat = await call('GET', '/products?category_id=1')
    assert.deepEqual(cat.body.data.map((p) => p.id), [3, 8])

    const page2 = await call('GET', '/products?page=2&per_page=5')
    assert.deepEqual(page2.body.data.map((p) => p.id), [6, 7, 8])
    assert.equal(page2.body.meta.total_pages, 2)

    assert.equal((await call('GET', '/products?page=0')).status, 400)
  })

  test('validasi create', async () => {
    const base = { name: 'Teh Celup', category_id: 2, unit: 'Kotak', price: 5000, stock: 10, min_stock: 5 }

    const noPrice = await call('POST', '/products', { ...base, price: 0 })
    assert.equal(noPrice.status, 400)
    assert.equal(noPrice.body.error.field, 'price')

    const badCat = await call('POST', '/products', { ...base, category_id: 99 })
    assert.equal(badCat.status, 404)
    assert.equal(badCat.body.error.field, 'category_id')

    const dup = await call('POST', '/products', { ...base, name: 'kopi kapal api' })
    assert.equal(dup.status, 409)

    assert.equal((await call('POST', '/products', { ...base, stock: -1 })).status, 400)
    assert.equal(db.products.length, 8)

    const ok = await call('POST', '/products', base)
    assert.equal(ok.status, 201)
    assert.equal(ok.body.data.id, 9)
    assert.equal(ok.body.data.is_low_stock, false)
  })

  test('stok tidak boleh diubah lewat edit', async () => {
    const body = { name: 'Kopi Kapal Api', category_id: 2, unit: 'Sachet', price: 2500, min_stock: 10 }

    const bad = await call('PUT', '/products/4', { ...body, stock: 100 })
    assert.equal(bad.status, 400)
    assert.equal(bad.body.error.field, 'stock')
    assert.equal(product(4).price, 2000)

    const ok = await call('PUT', '/products/4', { ...body, stock: 4 })
    assert.equal(ok.status, 200)
    assert.equal(ok.body.data.price, 2500)
    assert.equal(ok.body.data.stock, 4)
  })

  test('hapus ditolak jika punya transaksi', async () => {
    assert.equal((await call('DELETE', '/products/8')).status, 200) // Keripik: tanpa transaksi
    assert.equal((await call('DELETE', '/products/1')).status, 409)
    assert.equal((await call('DELETE', '/products/abc')).status, 404)
  })
})

describe('Pemasok & Pelanggan', () => {
  test('validasi nomor telepon', async () => {
    const base = { name: 'Toko Baru', phone: '0812 0000 1111', address: 'Jl. Baru' }
    const letters = await call('POST', '/suppliers', { ...base, phone: '0812-abc' })
    assert.equal(letters.status, 400)
    assert.equal(letters.body.error.field, 'phone')
    assert.equal((await call('POST', '/suppliers', { ...base, phone: '0812 345' })).status, 400)
    assert.equal((await call('POST', '/customers', { ...base, address: '' })).status, 400)

    const ok = await call('POST', '/suppliers', base)
    assert.equal(ok.status, 201)
    assert.equal(ok.body.data.id, 5)
  })

  test('hapus pemasok/pelanggan yang punya relasi -> 409', async () => {
    assert.equal((await call('DELETE', '/suppliers/1')).status, 409)
    assert.equal((await call('DELETE', '/customers/1')).status, 409)
    const created = await call('POST', '/customers', { name: 'Pak Budi', phone: '081234567890', address: 'Jl. A' })
    assert.equal((await call('DELETE', `/customers/${created.body.data.id}`)).status, 200)
  })

  test('pelanggan punya unpaid_total', async () => {
    const { body } = await call('GET', '/customers/5')
    assert.equal(body.data.unpaid_total, 176000)
  })
})

describe('F1. Hapus pelanggan', () => {
  test('Mas Bayu (hanya kasbon lunas) bisa dihapus, riwayat kasbon tetap punya nama', async () => {
    const res = await call('DELETE', '/customers/4')
    assert.equal(res.status, 200)
    assert.equal(db.customers.some((c) => c.id === 4), false)

    const debt = db.debts.find((d) => d.id === 2) // kasbon lunas milik Mas Bayu
    assert.equal(debt.customer_id, null)
    assert.equal(debt.customer_name, 'Mas Bayu')

    const list = await call('GET', '/debts')
    assert.equal(list.body.data.find((d) => d.id === 2).customer_name, 'Mas Bayu')
    const dash = await call('GET', '/dashboard')
    assert.equal(dash.body.data.recent_debts.find((d) => d.id === 2).customer_name, 'Mas Bayu')
  })

  test('Bu Sari (masih ada kasbon unpaid) ditolak, data tidak berubah', async () => {
    const res = await call('DELETE', '/customers/1')
    assert.equal(res.status, 409)
    assert.equal(res.body.error.message, 'Pelanggan masih punya 1 kasbon belum lunas')
    assert.equal(db.customers.length, 5)
    assert.equal(db.debts.find((d) => d.id === 4).customer_id, 1)
  })
})

describe('Barang masuk (F5)', () => {
  test('stok bertambah, harga jual tetap', async () => {
    const res = await call('POST', '/stock-entries', { product_id: 2, supplier_id: 1, quantity: 10, buy_price: 16000 })
    assert.equal(res.status, 201)
    assert.equal(res.body.data.current_stock, 18)
    assert.equal(res.body.data.date, today())
    assert.equal(res.body.data.subtotal, 160000)
    assert.equal(product(2).stock, 18)
    assert.equal(product(2).price, 18500)
  })

  test('input tidak valid -> tidak ada data berubah', async () => {
    const future = await call('POST', '/stock-entries', { product_id: 2, supplier_id: 1, quantity: 10, buy_price: 16000, date: daysAgo(-1) })
    assert.equal(future.status, 400)
    assert.equal(future.body.error.field, 'date')

    const badDate = await call('POST', '/stock-entries', { product_id: 2, supplier_id: 1, quantity: 10, buy_price: 16000, date: '2024-02-30' })
    assert.equal(badDate.status, 400)

    const noSupplier = await call('POST', '/stock-entries', { product_id: 2, supplier_id: 99, quantity: 10, buy_price: 16000 })
    assert.equal(noSupplier.status, 404)

    assert.equal((await call('POST', '/stock-entries', { product_id: 2, supplier_id: 1, quantity: 1.5, buy_price: 16000 })).status, 400)

    assert.equal(product(2).stock, 8)
    assert.equal(db.stock_entries.length, 5)
  })

  test('list urut tanggal terbaru lalu id terbesar', async () => {
    await call('POST', '/stock-entries', { product_id: 1, supplier_id: 2, quantity: 1, buy_price: 65000, date: daysAgo(2) })
    const { body } = await call('GET', '/stock-entries')
    assert.deepEqual(body.data.map((e) => e.id), [5, 6, 4, 3, 2, 1])
    assert.equal(body.data[0].supplier_name, 'CV Sumber Makmur')
  })
})

describe('Barang keluar (F6)', () => {
  test('berhasil mengurangi stok', async () => {
    const res = await call('POST', '/stock-outs', { product_id: 1, quantity: 15, reason: 'damaged' })
    assert.equal(res.status, 201)
    assert.equal(res.body.data.current_stock, 9)
    assert.equal(res.body.data.is_low_stock, true)
    assert.equal(res.body.data.reason_label, 'Rusak')
  })

  test('reason "debt" atau tidak dikenal ditolak', async () => {
    assert.equal((await call('POST', '/stock-outs', { product_id: 1, quantity: 1, reason: 'debt' })).status, 400)
    assert.equal((await call('POST', '/stock-outs', { product_id: 1, quantity: 1, reason: 'hilang' })).status, 400)
    assert.equal(product(1).stock, 24)
  })
})

describe('Kasbon (F7, F8, F10)', () => {
  test('due_date tidak boleh sebelum date', async () => {
    const res = await call('POST', '/debts', { customer_id: 1, product_id: 3, quantity: 1, date: daysAgo(10), due_date: daysAgo(11) })
    assert.equal(res.status, 400)
    assert.equal(res.body.error.field, 'due_date')
    assert.equal(db.debts.length, 5)
  })

  test('kasbon melebihi stok -> 409, tidak ada perubahan', async () => {
    const res = await call('POST', '/debts', { customer_id: 1, product_id: 4, quantity: 5 })
    assert.equal(res.status, 409)
    assert.equal(db.debts.length, 5)
    assert.equal(db.stock_outs.length, 0)
    assert.equal(product(4).stock, 4)
  })

  test('display_status', async () => {
    const { body } = await call('GET', '/debts')
    const status = Object.fromEntries(body.data.map((d) => [d.id, d.display_status]))
    assert.deepEqual(status, { 1: 'Belum Lunas', 2: 'Lunas', 3: 'Lewat Tempo', 4: 'Belum Lunas', 5: 'Belum Lunas' })
  })

  test('lunasi kasbon tidak mengubah stok', async () => {
    const before = db.products.map((p) => p.stock)
    await call('PATCH', '/debts/4/pay')
    assert.deepEqual(db.products.map((p) => p.stock), before)
    assert.equal((await call('PATCH', '/debts/99/pay')).status, 404)
  })

  test('daftar kasbon per pelanggan (hanya unpaid)', async () => {
    const yuni = await call('GET', '/customers/5/debts')
    assert.equal(yuni.body.data.total_unpaid, 176000)
    assert.equal(yuni.body.data.rows.length, 1)
    assert.equal(yuni.body.data.rows[0].product_name, 'Beras Ramos 5 kg')

    const bayu = await call('GET', '/customers/4/debts') // kasbonnya sudah lunas
    assert.equal(bayu.body.data.total_unpaid, 0)
    assert.deepEqual(bayu.body.data.rows, [])

    assert.equal((await call('GET', '/customers/99/debts')).status, 404)
  })
})

describe('Riwayat pemasok (F9)', () => {
  test('per pemasok', async () => {
    const { body } = await call('GET', '/suppliers/1/history')
    assert.deepEqual(body.data.map((r) => r.id), [5, 2])
    assert.equal(body.meta.total_transactions, 2)
    assert.equal(body.meta.total_quantity, 54)
    assert.equal(body.meta.total_spent, 30 * 1500 + 24 * 16200)
    assert.equal(body.meta.supplier.name, 'CV Sumber Makmur')
  })

  test('semua pemasok, ringkasan dari semua rows (bukan per halaman)', async () => {
    const { body } = await call('GET', '/supplier-history?per_page=2')
    assert.equal(body.data.length, 2)
    assert.equal(body.meta.total_transactions, 5)
    assert.equal(body.meta.total_quantity, 20 + 30 + 48 + 10 + 24)

    const filtered = await call('GET', '/supplier-history?supplier_id=3')
    assert.equal(filtered.body.meta.total_transactions, 1)
    assert.equal((await call('GET', '/supplier-history?supplier_id=99')).status, 404)
    assert.equal((await call('GET', '/suppliers/99/history')).status, 404)
  })
})

describe('Umum', () => {
  test('endpoint tidak dikenal -> 404 format error', async () => {
    const res = await call('GET', '/tidak-ada')
    assert.equal(res.status, 404)
    assert.deepEqual(res.body, { success: false, error: { message: 'Endpoint tidak ditemukan', field: null } })
  })

  test('JSON rusak -> 400', async () => {
    const res = await call('POST', '/categories', '{"name": ')
    assert.equal(res.status, 400)
    assert.equal(res.body.error.message, 'Format JSON tidak valid')
  })
})

describe('F2. Tanggal mengikuti hari ini (WIB)', () => {
  test('today() memakai zona Asia/Jakarta, bukan UTC', () => {
    const expected = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit'
    }).format(new Date())
    assert.equal(today(), expected)
    assert.match(today(), /^\d{4}-\d{2}-\d{2}$/)
  })

  test('barang masuk tanggal hari ini berhasil, tanggal besok ditolak', async () => {
    const ok = await call('POST', '/stock-entries', { product_id: 1, supplier_id: 2, quantity: 1, buy_price: 65000, date: today() })
    assert.equal(ok.status, 201)
    assert.equal(ok.body.data.date, today())

    const stockBefore = product(1).stock
    const tomorrow = await call('POST', '/stock-entries', { product_id: 1, supplier_id: 2, quantity: 1, buy_price: 65000, date: daysAgo(-1) })
    assert.equal(tomorrow.status, 400)
    assert.equal(tomorrow.body.error.message, `Tanggal tidak boleh melebihi hari ini (${today()})`)
    assert.equal(product(1).stock, stockBefore)
  })

  test('barang keluar dan kasbon juga menolak tanggal besok', async () => {
    assert.equal((await call('POST', '/stock-outs', { product_id: 1, quantity: 1, reason: 'sold', date: daysAgo(-1) })).status, 400)
    assert.equal((await call('POST', '/debts', { customer_id: 1, product_id: 1, quantity: 1, date: daysAgo(-1) })).status, 400)
  })

  test('seed relatif terhadap hari ini', async () => {
    assert.deepEqual(db.stock_entries.map((e) => e.date), [daysAgo(8), daysAgo(5), daysAgo(3), daysAgo(2), today()])
    const { body } = await call('GET', '/dashboard')
    assert.equal(body.data.today, today())
    assert.equal(body.data.active_suppliers, 4)
    assert.equal(body.data.recent_debts[0].date, today())
  })
})

describe('F3. Dashboard selalu data terbaru', () => {
  test('response API tidak boleh di-cache dan last_updated berubah tiap request', async () => {
    const r1 = await fetch(`${baseUrl}/dashboard`)
    assert.equal(r1.headers.get('cache-control'), 'no-store')
    const b1 = await r1.json()
    await new Promise((r) => setTimeout(r, 15))
    const b2 = await (await fetch(`${baseUrl}/dashboard`)).json()
    assert.notEqual(b1.data.last_updated, b2.data.last_updated)
  })
})

describe('F4. Edit & hapus barang masuk', () => {
  const entry = (id) => db.stock_entries.find((e) => e.id === id)

  test('hapus entry Beras (qty 10): stok 24 -> 14', async () => {
    assert.equal(product(1).stock, 24)
    const res = await call('DELETE', '/stock-entries/4')
    assert.equal(res.status, 200)
    assert.equal(res.body.data.current_stock, 14)
    assert.equal(product(1).stock, 14)
    assert.equal(entry(4), undefined)
  })

  test('hapus entry Minyak (qty 24, stok 8): 409 NEGATIVE_STOCK, dengan force stok jadi 0', async () => {
    const res = await call('DELETE', '/stock-entries/5')
    assert.equal(res.status, 409)
    assert.equal(res.body.error.code, 'NEGATIVE_STOCK')
    assert.match(res.body.error.message, /Stok akan menjadi minus: Minyak Goreng 1 L \(8 → -16\)/)
    assert.equal(product(2).stock, 8)
    assert.ok(entry(5))

    const forced = await call('DELETE', '/stock-entries/5?force=true')
    assert.equal(forced.status, 200)
    assert.equal(product(2).stock, 0)
    assert.equal(entry(5), undefined)
  })

  test('setelah semua entry pemasok dihapus, pemasok bisa dihapus', async () => {
    const blocked = await call('DELETE', '/suppliers/2')
    assert.equal(blocked.status, 409)
    assert.equal(blocked.body.error.message, 'Hapus atau ubah 1 catatan barang masuk pemasok ini dulu')

    assert.equal((await call('DELETE', '/stock-entries/4')).status, 200) // satu-satunya entry Agen Berkah Jaya
    assert.equal((await call('DELETE', '/suppliers/2')).status, 200)
    assert.equal(db.suppliers.some((s) => s.id === 2), false)

    // Pemasok 1 punya 2 entry (Kopi & Minyak) yang membuat stok minus -> perlu force
    assert.equal((await call('DELETE', '/stock-entries/2?force=true')).status, 200)
    assert.equal((await call('DELETE', '/stock-entries/5?force=true')).status, 200)
    assert.equal((await call('DELETE', '/suppliers/1')).status, 200)
  })

  test('edit jumlah pada barang yang sama', async () => {
    const res = await call('PUT', '/stock-entries/4', { product_id: 1, supplier_id: 2, quantity: 5, buy_price: 66000 })
    assert.equal(res.status, 200)
    assert.equal(product(1).stock, 24 - 10 + 5)
    assert.equal(entry(4).buy_price, 66000)
    assert.equal(entry(4).date, daysAgo(2)) // tanggal kosong -> tetap tanggal lama
  })

  test('edit ganti barang: stok lama dikurangi, stok baru ditambah', async () => {
    const res = await call('PUT', '/stock-entries/4', { product_id: 5, supplier_id: 3, quantity: 10, buy_price: 15000, date: daysAgo(1) })
    assert.equal(res.status, 200)
    assert.equal(product(1).stock, 14) // Beras 24 - 10
    assert.equal(product(5).stock, 29) // Gula 19 + 10
    assert.deepEqual(
      { product_id: entry(4).product_id, supplier_id: entry(4).supplier_id, date: entry(4).date },
      { product_id: 5, supplier_id: 3, date: daysAgo(1) }
    )
    assert.equal(res.body.data.supplier_name, 'PT Pangan Nusantara')
  })

  test('edit yang membuat stok minus: 409, force -> 0', async () => {
    const body = { product_id: 2, supplier_id: 1, quantity: 1, buy_price: 16200 }
    const res = await call('PUT', '/stock-entries/5', body)
    assert.equal(res.status, 409)
    assert.equal(res.body.error.code, 'NEGATIVE_STOCK')
    assert.equal(product(2).stock, 8)
    assert.equal(entry(5).quantity, 24)

    const forced = await call('PUT', '/stock-entries/5?force=true', body)
    assert.equal(forced.status, 200)
    assert.equal(product(2).stock, 0)
    assert.equal(entry(5).quantity, 1)
  })

  test('edit tidak valid -> tidak ada data berubah', async () => {
    const before = structuredClone({ entries: db.stock_entries, products: db.products })
    assert.equal((await call('PUT', '/stock-entries/4', { product_id: 1, supplier_id: 2, quantity: 0, buy_price: 1 })).status, 400)
    assert.equal((await call('PUT', '/stock-entries/4', { product_id: 1, supplier_id: 99, quantity: 1, buy_price: 1 })).status, 404)
    assert.equal((await call('PUT', '/stock-entries/4', { product_id: 1, supplier_id: 2, quantity: 1, buy_price: 1, date: daysAgo(-1) })).status, 400)
    assert.equal((await call('PUT', '/stock-entries/4?force=ya', { product_id: 1, supplier_id: 2, quantity: 1, buy_price: 1 })).status, 400)
    assert.equal((await call('PUT', '/stock-entries/99', { product_id: 1, supplier_id: 2, quantity: 1, buy_price: 1 })).status, 404)
    assert.equal((await call('DELETE', '/stock-entries/99')).status, 404)
    assert.deepEqual({ entries: db.stock_entries, products: db.products }, before)
  })

  test('hapus barang: ditolak jika ada barang masuk / kasbon unpaid, riwayat lain tetap punya nama', async () => {
    // Beras: punya entry 4 dan kasbon unpaid (id 1)
    const r1 = await call('DELETE', '/products/1')
    assert.equal(r1.status, 409)
    assert.equal(r1.body.error.message, 'Hapus atau ubah 1 catatan barang masuk barang ini dulu')
    await call('DELETE', '/stock-entries/4')
    const r2 = await call('DELETE', '/products/1')
    assert.equal(r2.status, 409)
    assert.equal(r2.body.error.message, 'Lunasi dulu 1 kasbon belum lunas untuk barang ini')

    // Minyak: entry 5 + kasbon LUNAS (id 2) + barang keluar -> bisa dihapus setelah entry-nya dihapus
    await call('POST', '/stock-outs', { product_id: 2, quantity: 1, reason: 'damaged' })
    await call('DELETE', '/stock-entries/5?force=true')
    const r3 = await call('DELETE', '/products/2')
    assert.equal(r3.status, 200)

    const debt = db.debts.find((d) => d.id === 2)
    assert.deepEqual({ id: debt.product_id, name: debt.product_name }, { id: null, name: 'Minyak Goreng 1 L' })
    const debts = await call('GET', '/debts')
    assert.equal(debts.body.data.find((d) => d.id === 2).product_name, 'Minyak Goreng 1 L')
    const outs = await call('GET', '/stock-outs')
    assert.equal(outs.body.data[0].product_name, 'Minyak Goreng 1 L')
    assert.equal(outs.body.data[0].product_id, null)
  })
})
