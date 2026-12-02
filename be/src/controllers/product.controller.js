// Fitur 2: Barang
const { db } = require('../data/store')
const { ok, created } = require('../utils/response')
const { badRequest, conflict } = require('../utils/httpError')
const {
  isBlank,
  toInt,
  nextId,
  findById,
  requireRef,
  requireText,
  requireInt,
  getBody,
  parsePagination,
  paginate
} = require('../utils/validate')
const { productView } = require('../services/views')

// Validasi field yang sama untuk create dan update (tanpa stock).
function validate(body, selfId = null) {
  const name = requireText(body.name, 'name', 'Nama barang')
  const unit = requireText(body.unit, 'unit', 'Satuan')
  const price = requireInt(body.price, 1, 'price', 'Harga jual')
  const min_stock = requireInt(body.min_stock, 0, 'min_stock', 'Stok minimum')
  const category = requireRef(db.categories, body.category_id, 'category_id', 'Kategori')

  const duplicate = db.products.some(
    (p) => p.id !== selfId && p.name.toLowerCase() === name.toLowerCase()
  )
  if (duplicate) throw conflict(`Barang "${name}" sudah ada`, 'name')

  return { name, category_id: category.id, unit, price, min_stock }
}

exports.list = (req, res) => {
  const { page, perPage } = parsePagination(req.query)
  const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : ''
  const categoryId = isBlank(req.query.category_id)
    ? null
    : requireInt(req.query.category_id, 1, 'category_id', 'Kategori')

  const rows = db.products
    .filter((p) => !search || p.name.toLowerCase().includes(search))
    .filter((p) => categoryId === null || p.category_id === categoryId)
    .map(productView)

  const { items, meta } = paginate(rows, page, perPage)
  ok(res, items, meta)
}

exports.detail = (req, res) => {
  ok(res, productView(findById(db.products, req.params.id, 'Barang')))
}

exports.create = (req, res) => {
  const body = getBody(req)
  const data = validate(body)
  const stock = requireInt(body.stock, 0, 'stock', 'Stok awal')

  const product = {
    id: nextId(db.products),
    name: data.name,
    category_id: data.category_id,
    unit: data.unit,
    price: data.price,
    stock,
    min_stock: data.min_stock
  }
  db.products.push(product)
  created(res, productView(product))
}

exports.update = (req, res) => {
  const product = findById(db.products, req.params.id, 'Barang')
  const body = getBody(req)
  const data = validate(body, product.id)

  // Stok hanya boleh berubah lewat transaksi. Nilai yang sama (form kirim ulang) tetap diterima.
  if (!isBlank(body.stock) && toInt(body.stock) !== product.stock) {
    throw badRequest(
      'Stok tidak bisa diubah lewat edit barang. Gunakan menu Barang Masuk atau Barang Keluar',
      'stock'
    )
  }

  Object.assign(product, data)
  ok(res, productView(product))
}

exports.remove = (req, res) => {
  const product = findById(db.products, req.params.id, 'Barang')
  const entries = db.stock_entries.filter((e) => e.product_id === product.id).length
  if (entries > 0) {
    throw conflict(`Hapus atau ubah ${entries} catatan barang masuk barang ini dulu`)
  }
  const unpaid = db.debts.filter((d) => d.product_id === product.id && d.status === 'unpaid').length
  if (unpaid > 0) {
    throw conflict(`Lunasi dulu ${unpaid} kasbon belum lunas untuk barang ini`)
  }

  // Barang keluar & kasbon lunas tetap disimpan sebagai riwayat: simpan nama, lepaskan relasinya
  for (const record of [...db.stock_outs, ...db.debts]) {
    if (record.product_id === product.id) {
      record.product_name = product.name
      record.product_id = null
    }
  }
  db.products.splice(db.products.indexOf(product), 1)
  ok(res, productView(product))
}
