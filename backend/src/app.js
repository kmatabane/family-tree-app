import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import membersRouter from './routes/members.js'
import relationshipsRouter from './routes/relationships.js'
import photosRouter from './routes/photos.js'
import { requestLogger } from './middleware/requestLogger.js'
import { requireAuth } from './middleware/auth.js'
import { errorHandler } from './middleware/errorHandler.js'

const app = express()
const PORT = process.env.PORT || 4000

app.use(cors())
app.use(express.json())
app.use(requestLogger)

// Health check
app.get('/health', (_req, res) =>
  res.json({ status: 'ok', db: process.env.USE_LOCAL_DB === 'true' ? 'local' : 'dynamodb' }),
)

// API routes — protected by Cognito JWT (bypassed in local dev mode)
app.use('/api/members', requireAuth, membersRouter)
app.use('/api/relationships', requireAuth, relationshipsRouter)
app.use('/api/photos', requireAuth, photosRouter)

// 404 fallback — must be before errorHandler
app.use((_req, res) =>
  res.status(404).json({ error: 'NOT_FOUND', message: 'Route not found' }),
)

app.use(errorHandler)

if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () => {
    const mode = process.env.USE_LOCAL_DB === 'true' ? 'LOCAL (JSON file)' : 'DynamoDB'
    console.log(`Family Tree API  http://localhost:${PORT}  [DB: ${mode}]`)
  })
}

export default app
