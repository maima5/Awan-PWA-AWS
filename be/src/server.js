// Entry point untuk menjalankan backend di lokal atau di EC2 / Elastic Beanstalk
const app = require('./app')
const { today } = require('./utils/date')

const PORT = process.env.PORT || 3000

app.listen(PORT, () => {
  console.log(`Backend Warung Kita berjalan di http://localhost:${PORT}`)
  console.log(`Data: in-memory dari seed (hilang saat server restart). Hari ini (WIB) = ${today()}`)
})
