// Fitur 5: Catat barang masuk (+ edit & hapus catatan barang masuk)
const { db } = require('../data/store')
const { ok, created } = require('../utils/response')
const { badRequest, conflict } = require('../utils/httpError')
const {
  isBlank,
  nextId,
  findById,
  requireRef,
  requireInt,
  requireDate,
  getBody,
  parsePagination,
  paginate
} = require('../utils/validate')
const { newestFirst, isLowStock, stockEntryView } = require('../services/views')

exports.list = (req, res) => {
  const { page, perPage } = parsePagination(req.query)
  const rows = newestFirst(db.stock_entries).map(stockEntryView)
  const { items, meta } = paginate(rows, page, perPage)
  ok(res, items, meta)
}

exports.create = (req, res) => {
  const body = getBody(req)

  // 1-3. Validasi semua input (belum ada data yang diubah)
  const product = requireRef(db.products, body.product_id, 'product_id', 'Barang')
  const supplier = requireRef(db.suppliers, body.supplier_id, 'supplier_id', 'Pemasok')
  const quantity = requireInt(body.quantity, 1, 'quantity', 'Jumlah')
  const buy_price = requireInt(body.buy_price, 1, 'buy_price', 'Harga beli')
  const date = requireDate(body.date)

  // 4-5. Ubah data sekaligus. Harga jual (product.price) TIDAK berubah.
  const entry = {
    id: nextId(db.stock_entries),
    product_id: product.id,
    supplier_id: supplier.id,
    quantity,
    buy_price,
    date
  }
  db.stock_entries.push(entry)
  product.stock += quantity

  // 6. Response: entry + stok terbaru
  created(res, {
    ...stockEntryView(entry),
    current_stock: product.stock,
    is_low_stock: isLowStock(product)
  })
}

// ?force=true -> stok yang akan minus dijadikan 0. Kosong = false.
function parseForce(value) {
  if (isBlank(value) || value === 'false' || value === '0') return false
  if (value === 'true' || value === '1') return true
  throw badRequest('Parameter force harus true atau false', 'force')
}

// changes: [{ product, newStock }]. Tolak jika ada stok minus dan tidak dipaksa.
function checkNegativeStock(changes, force) {
  const negatives = changes.filter((c) => c.newStock < 0)
  if (negatives.length === 0 || force) return
  const detail = negatives
    .map((c) => `${c.product.name} (${c.product.stock} → ${c.newStock})`)
    .join(', ')
  throw conflict(`Stok akan menjadi minus: ${detail}`, null, 'NEGATIVE_STOCK')
}

const applyStock = (changes) => {
  for (const c of changes) c.product.stock = Math.max(0, c.newStock)
}

// PUT /api/stock-entries/:id?force=false
exports.update = (req, res) => {
  const entry = findById(db.stock_entries, req.params.id, 'Catatan barang masuk')
  const force = parseForce(req.query.force)
  const body = getBody(req)

  // Validasi semua input (belum ada data yang diubah)
  const newProduct = requireRef(db.products, body.product_id, 'product_id', 'Barang')
  const supplier = requireRef(db.suppliers, body.supplier_id, 'supplier_id', 'Pemasok')
  const quantity = requireInt(body.quantity, 1, 'quantity', 'Jumlah')
  const buy_price = requireInt(body.buy_price, 1, 'buy_price', 'Harga beli')
  const date = isBlank(body.date) ? entry.date : requireDate(body.date) // kosong = tanggal lama
  const oldProduct = findById(db.products, entry.product_id, 'Barang', 'product_id')

  // Hitung stok baru: batalkan jumlah lama, terapkan jumlah baru
  const changes =
    oldProduct === newProduct
      ? [{ product: oldProduct, newStock: oldProduct.stock - entry.quantity + quantity }]
      : [
          { product: oldProduct, newStock: oldProduct.stock - entry.quantity },
          { product: newProduct, newStock: newProduct.stock + quantity }
        ]
  checkNegativeStock(changes, force)

  // Semua lolos: ubah data sekaligus
  applyStock(changes)
  Object.assign(entry, { product_id: newProduct.id, supplier_id: supplier.id, quantity, buy_price, date })

  ok(res, {
    ...stockEntryView(entry),
    current_stock: newProduct.stock,
    is_low_stock: isLowStock(newProduct)
  })
}

// DELETE /api/stock-entries/:id?force=false -> stok barang dikurangi jumlah catatan
exports.remove = (req, res) => {
  const entry = findById(db.stock_entries, req.params.id, 'Catatan barang masuk')
  const force = parseForce(req.query.force)
  const product = findById(db.products, entry.product_id, 'Barang', 'product_id')

  const changes = [{ product, newStock: product.stock - entry.quantity }]
  checkNegativeStock(changes, force)

  const view = stockEntryView(entry)
  applyStock(changes)
  db.stock_entries.splice(db.stock_entries.indexOf(entry), 1)

  ok(res, { ...view, current_stock: product.stock, is_low_stock: isLowStock(product) })
}
