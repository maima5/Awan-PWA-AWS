// Fitur 7: Catat kasbon, Fitur 8: Lunasi kasbon
const { db } = require('../data/store')
const { DEBT_DUE_DAYS } = require('../config')
const { ok, created } = require('../utils/response')
const { badRequest, conflict } = require('../utils/httpError')
const { addDays } = require('../utils/date')
const {
  nextId,
  findById,
  requireRef,
  requireInt,
  requireDate,
  optionalDate,
  getBody,
  parsePagination,
  paginate
} = require('../utils/validate')
const { newestFirst, isLowStock, unpaidTotal, debtView } = require('../services/views')

exports.list = (req, res) => {
  const { page, perPage } = parsePagination(req.query)
  const rows = newestFirst(db.debts).map(debtView)
  const { items, meta } = paginate(rows, page, perPage)
  ok(res, items, meta)
}

exports.create = (req, res) => {
  const body = getBody(req)

  // 1-4. Validasi input
  const customer = requireRef(db.customers, body.customer_id, 'customer_id', 'Pelanggan')
  const product = requireRef(db.products, body.product_id, 'product_id', 'Barang')
  const quantity = requireInt(body.quantity, 1, 'quantity', 'Jumlah')
  const date = requireDate(body.date)
  const due_date = optionalDate(body.due_date, 'due_date', 'Jatuh tempo') || addDays(date, DEBT_DUE_DAYS)
  if (due_date < date) {
    throw badRequest('Jatuh tempo tidak boleh sebelum tanggal kasbon', 'due_date')
  }

  // 5. Aturan bisnis: stok harus cukup
  if (quantity > product.stock) {
    throw conflict(`Stok tidak cukup. Sisa stok ${product.name}: ${product.stock} ${product.unit}`, 'quantity')
  }

  // 6. amount selalu dihitung server (amount dari client diabaikan)
  const amount = product.price * quantity

  // 7. Ubah data sekaligus: debt + stock_out + stok berkurang SATU kali
  const debt = {
    id: nextId(db.debts),
    customer_id: customer.id,
    product_id: product.id,
    quantity,
    amount,
    date,
    due_date,
    status: 'unpaid'
  }
  const stockOut = {
    id: nextId(db.stock_outs),
    product_id: product.id,
    quantity,
    reason: 'debt',
    date,
    debt_id: debt.id
  }
  db.debts.push(debt)
  db.stock_outs.push(stockOut)
  product.stock -= quantity

  // 8. Response: debt + stok terbaru
  created(res, {
    ...debtView(debt),
    stock_out_id: stockOut.id,
    current_stock: product.stock,
    is_low_stock: isLowStock(product)
  })
}

// PATCH /api/debts/:id/pay
exports.pay = (req, res) => {
  const debt = findById(db.debts, req.params.id, 'Kasbon')
  if (debt.status === 'paid') throw conflict('Kasbon sudah lunas')

  debt.status = 'paid' // stok TIDAK berubah

  ok(res, {
    ...debtView(debt),
    customer_unpaid_total: unpaidTotal(debt.customer_id)
  })
}
