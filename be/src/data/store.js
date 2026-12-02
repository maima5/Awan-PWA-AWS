// Penyimpanan in-memory. Semua controller membaca/mengubah objek `db` ini.
// Tidak ada penulisan ke file atau database.
const seed = require('./seed')

const db = {}

// Kembalikan data ke kondisi seed (dipakai saat start dan di test).
function reset() {
  for (const key of Object.keys(db)) delete db[key]
  Object.assign(db, structuredClone(seed))
}

reset()

module.exports = { db, reset }
