// Entry point untuk menjalankan backend di lokal atau di Azure App Service (npm start).
// Azure App Service mengisi PORT sendiri; di lokal default 3000.
const app = require('./app')
const { today } = require('./utils/date')

const PORT = process.env.PORT || 3000

app.listen(PORT, () => {
  console.log(`Backend Warung Kita berjalan di http://localhost:${PORT}`)
  console.log(`Data: in-memory dari seed (hilang saat server restart). Hari ini (WIB) = ${today()}`)
})
