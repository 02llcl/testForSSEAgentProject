import express from 'express'
import dotenv from 'dotenv'
import cors from 'cors'
import helmet from 'helmet'
import { fileURLToPath } from 'url'
import { dirname, resolve } from 'path'
import chatRouter from './routes/chat.js'

const __dirname = dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: resolve(__dirname, '../../.env') })

const app = express()
const PORT = process.env.PORT || 3001

app.use(helmet())
app.use(cors())
app.use(express.json())

app.use('/api', chatRouter)

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
})

app.listen(PORT, () => {
  console.log(`BFF Server running on http://localhost:${PORT}`)
  console.log(`API endpoints: http://localhost:${PORT}/api/chat`)
  console.log(`Health check: http://localhost:${PORT}/api/health`)
})