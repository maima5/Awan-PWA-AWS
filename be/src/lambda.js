// Entry point untuk AWS Lambda (di belakang API Gateway)
// Handler di konfigurasi Lambda: src/lambda.handler
//
// Catatan: data disimpan di memori, jadi tiap instance Lambda punya salinan
// datanya sendiri dan data kembali ke seed saat instance baru dibuat (cold start).
const serverless = require('serverless-http')
const app = require('./app')

module.exports.handler = serverless(app)
