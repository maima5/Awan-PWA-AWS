// Fitur 5: Catat barang masuk
const { db } = require('../data/store')
const { ok, created } = require('../utils/response')
const { nextId, requireRef, requireInt, requireDate, getBody, parsePagination, paginate } = require('../utils/validate')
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
