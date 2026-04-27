import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import membersRouter from './routes/members.js'
import relationshipsRouter from './routes/relationships.js'
import { errorHandler } from './middleware/errorHandler.js'

const app = express()
const PORT = process.env.PORT || 4000

app.use(cors())
app.use(express.json())

// Health check
app.get('/health', (_req, res) => res.json({ status: 'ok' }))

// API routes
app.use('/api/members', membersRouter)
app.use('/api/relationships', relationshipsRouter)

// 404 fallback
app.use((_req, res) => res.status(404).json({ error: 'Not found' }))

// Central error handler
app.use(errorHandler)

if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () => {
    const mode = process.env.USE_LOCAL_DB === 'true' ? 'LOCAL (JSON file)' : 'DynamoDB'
    console.log(`Family Tree API running on http://localhost:${PORT}  [DB: ${mode}]`)
  })
}

export default app
