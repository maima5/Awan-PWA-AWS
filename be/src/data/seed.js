// Data awal (hardcoded). TIDAK ada database: data ini disalin ke memori saat server
// start, dan semua perubahan hilang ketika server restart.
//
// Catatan seed:
// - Stok produk sudah final. stock_entries TIDAK diterapkan ulang ke stok.
// - amount pada debts mengikuti mockup (product_id & quantity hanya contoh),
//   jadi tidak dihitung ulang. Kasbon BARU selalu dihitung price * quantity.
// - Tanggal relatif terhadap hari ini: daysAgo(n) = hari ini dikurangi n hari
//   (n negatif = hari mendatang). Dihitung ulang setiap buildSeed() dipanggil.
const { daysAgo } = require('../utils/date')

module.exports = function buildSeed() {
  return {
    categories: [
      { id: 1, name: 'Makanan' },
      { id: 2, name: 'Minuman' },
      { id: 3, name: 'Sembako' },
      { id: 4, name: 'Kebersihan' }
    ],
    products: [
      { id: 1, name: 'Beras Ramos 5 kg', category_id: 3, unit: 'Karung', price: 72000, stock: 24, min_stock: 10 },
      { id: 2, name: 'Minyak Goreng 1 L', category_id: 3, unit: 'Pouch', price: 18500, stock: 8, min_stock: 10 },
      { id: 3, name: 'Mi Instan Goreng', category_id: 1, unit: 'Bungkus', price: 3500, stock: 64, min_stock: 20 },
      { id: 4, name: 'Kopi Kapal Api', category_id: 2, unit: 'Sachet', price: 2000, stock: 4, min_stock: 10 },
      { id: 5, name: 'Gula Pasir 1 kg', category_id: 3, unit: 'Bungkus', price: 17000, stock: 19, min_stock: 10 },
      { id: 6, name: 'Susu UHT Cokelat', category_id: 2, unit: 'Kotak', price: 6500, stock: 31, min_stock: 12 },
      { id: 7, name: 'Sabun Mandi Lifebuoy', category_id: 4, unit: 'Batang', price: 5500, stock: 6, min_stock: 8 },
      { id: 8, name: 'Keripik Singkong', category_id: 1, unit: 'Bungkus', price: 8000, stock: 18, min_stock: 8 }
    ],
    suppliers: [
      { id: 1, name: 'CV Sumber Makmur', phone: '0812 3344 5566', address: 'Pasar Induk Blok A-12, Jakarta' },
      { id: 2, name: 'Agen Berkah Jaya', phone: '0813 7788 9900', address: 'Jl. Dewi Sartika No. 18, Ciputat' },
      { id: 3, name: 'PT Pangan Nusantara', phone: '0821 4567 8901', address: 'Jl. Ahmad Yani No. 45, Bekasi Barat' },
      { id: 4, name: 'Toko Grosir Mandiri', phone: '0857 1122 3344', address: 'Pasar Kemiri Blok C-05, Depok' }
    ],
    customers: [
      { id: 1, name: 'Bu Sari', phone: '0812 9087 6655', address: 'Jl. Melati RT 03/RW 05' },
      { id: 2, name: 'Pak Rudi', phone: '0813 2244 6688', address: 'Kampung Sawah No. 14' },
      { id: 3, name: 'Mbak Dewi', phone: '0852 7788 1133', address: 'Jl. Mawar Dalam No. 7' },
      { id: 4, name: 'Mas Bayu', phone: '0878 3322 1199', address: 'Perumahan Asri Blok B2' },
      { id: 5, name: 'Bu Yuni', phone: '0819 4433 2211', address: 'Jl. Kenanga No. 26' }
    ],
    stock_entries: [
      { id: 1, product_id: 5, supplier_id: 4, quantity: 20, buy_price: 14800, date: daysAgo(8) },
      { id: 2, product_id: 4, supplier_id: 1, quantity: 30, buy_price: 1500, date: daysAgo(5) },
      { id: 3, product_id: 3, supplier_id: 3, quantity: 48, buy_price: 2800, date: daysAgo(3) },
      { id: 4, product_id: 1, supplier_id: 2, quantity: 10, buy_price: 65000, date: daysAgo(2) },
      { id: 5, product_id: 2, supplier_id: 1, quantity: 24, buy_price: 16200, date: daysAgo(0) }
    ],
    stock_outs: [],
    debts: [
      { id: 1, customer_id: 5, product_id: 1, quantity: 2, amount: 176000, date: daysAgo(18), due_date: daysAgo(-10), status: 'unpaid' },
      { id: 2, customer_id: 4, product_id: 2, quantity: 5, amount: 92500, date: daysAgo(16), due_date: daysAgo(9), status: 'paid' },
      { id: 3, customer_id: 3, product_id: 6, quantity: 12, amount: 78000, date: daysAgo(10), due_date: daysAgo(3), status: 'unpaid' },
      { id: 4, customer_id: 1, product_id: 5, quantity: 7, amount: 125000, date: daysAgo(4), due_date: daysAgo(-3), status: 'unpaid' },
      { id: 5, customer_id: 2, product_id: 3, quantity: 14, amount: 48500, date: daysAgo(0), due_date: daysAgo(-7), status: 'unpaid' }
    ]
  }
}
