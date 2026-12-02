// Penyimpanan in-memory. Semua controller membaca/mengubah objek `db` ini.
// Tidak ada penulisan ke file atau database.
const buildSeed = require('./seed')

const db = {}

// Kembalikan data ke kondisi seed (dipakai saat start dan di test).
// Tanggal seed dihitung relatif terhadap hari ini saat reset dipanggil.
function reset() {
  for (const key of Object.keys(db)) delete db[key]
  Object.assign(db, buildSeed())
}

reset()

module.exports = { db, reset }
