// Field turunan dan penggabungan nama (join) untuk response.
// Semua angka dihitung dari data saat request, tidak ada yang di-hardcode.
const { db } = require('../data/store')
const { TODAY, REASON_LABELS } = require('../config')

const byId = (list, id) => list.find((x) => x.id === id) || null
const nameOf = (list, id) => byId(list, id)?.name ?? null

// Urutkan tanggal terbaru, lalu id terbesar.
function newestFirst(list) {
  return [...list].sort((a, b) => {
    if (a.date !== b.date) return a.date < b.date ? 1 : -1
    return b.id - a.id
  })
}

const sum = (list, pick) => list.reduce((total, item) => total + pick(item), 0)

const isLowStock = (product) => product.stock <= product.min_stock

function displayStatus(debt) {
  if (debt.status === 'paid') return 'Lunas'
  if (debt.due_date < TODAY) return 'Lewat Tempo'
  return 'Belum Lunas'
}

// Total kasbon belum lunas. Tanpa customerId -> semua pelanggan.
function unpaidTotal(customerId) {
  const rows = db.debts.filter(
    (d) => d.status === 'unpaid' && (customerId === undefined || d.customer_id === customerId)
  )
  return sum(rows, (d) => d.amount)
}

function categoryView(category) {
  return {
    ...category,
    product_count: db.products.filter((p) => p.category_id === category.id).length
  }
}

function productView(product) {
  return {
    id: product.id,
    name: product.name,
    category_id: product.category_id,
    category_name: nameOf(db.categories, product.category_id),
    unit: product.unit,
    price: product.price,
    stock: product.stock,
    min_stock: product.min_stock,
    is_low_stock: isLowStock(product)
  }
}

function customerView(customer) {
  return { ...customer, unpaid_total: unpaidTotal(customer.id) }
}

function stockEntryView(entry) {
  const product = byId(db.products, entry.product_id)
  return {
    ...entry,
    product_name: product?.name ?? null,
    unit: product?.unit ?? null,
    supplier_name: nameOf(db.suppliers, entry.supplier_id),
    subtotal: entry.quantity * entry.buy_price
  }
}

function stockOutView(out) {
  const product = byId(db.products, out.product_id)
  return {
    ...out,
    product_name: product?.name ?? null,
    unit: product?.unit ?? null,
    reason_label: REASON_LABELS[out.reason] ?? out.reason
  }
}

function debtView(debt) {
  const product = byId(db.products, debt.product_id)
  return {
    ...debt,
    customer_name: nameOf(db.customers, debt.customer_id),
    product_name: product?.name ?? null,
    unit: product?.unit ?? null,
    display_status: displayStatus(debt)
  }
}

module.exports = {
  newestFirst,
  sum,
  isLowStock,
  displayStatus,
  unpaidTotal,
  categoryView,
  productView,
  customerView,
  stockEntryView,
  stockOutView,
  debtView
}
