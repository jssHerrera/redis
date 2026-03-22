import { Worker } from 'bullmq'
import xlsx from 'xlsx'
import pkg from 'pg'
import fs from 'fs'

const { Pool } = pkg

const pool = new Pool({
  user: process.env.POSTGRES_USER || 'postgres',        // ✅ variables de entorno
  host: process.env.POSTGRES_HOST || 'db',
  database: process.env.POSTGRES_DB || 'test',
  password: process.env.POSTGRES_PASSWORD || '123456',
  port: 5432
})

const worker = new Worker(
  'excel-queue',
  async job => {
    const { filePath } = job.data
    console.log('📄 Procesando:', filePath)

    const workbook = xlsx.readFile(filePath)
    const sheet = workbook.Sheets[workbook.SheetNames[0]]
    const data = xlsx.utils.sheet_to_json(sheet)

    // ✅ inserción segura con queries parametrizadas
    for (const row of data) {
      await pool.query(
        'INSERT INTO users(name, age) VALUES ($1, $2)',
        [row.name, row.age]
      )
    }

    // ✅ borra el archivo solo si la inserción fue exitosa
    fs.unlinkSync(filePath)
    console.log('✅ Datos insertados:', data.length, 'filas')
  },
  {
    connection: {
      host: process.env.REDIS_HOST || 'localhost',          // ✅ variables de entorno
      port: process.env.REDIS_PORT || 6379
    }
  }
)

// ✅ manejo de errores del worker
worker.on('failed', (job, err) => {
  console.error(`❌ Job ${job.id} falló:`, err.message)
})
