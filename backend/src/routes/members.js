import { Router } from 'express'
import { getDb } from '../db/index.js'
import { validateMember } from '../validation/members.js'

const router = Router()

// ── Helpers ───────────────────────────────────────────────────────────────────

function notFound(res)  { return res.status(404).json({ error: 'NOT_FOUND',  message: 'Member not found' }) }
function badRequest(res, message, details) {
  return res.status(400).json({ error: 'VALIDATION_ERROR', message, details })
}

// ── GET /api/members ──────────────────────────────────────────────────────────

router.get('/', async (_req, res, next) => {
  try {
    res.json(await getDb().listMembers())
  } catch (err) { next(err) }
})

// ── GET /api/members/:id ──────────────────────────────────────────────────────

router.get('/:id', async (req, res, next) => {
  try {
    const member = await getDb().getMember(req.params.id)
    if (!member) return notFound(res)
    res.json(member)
  } catch (err) { next(err) }
})

// ── POST /api/members ─────────────────────────────────────────────────────────

router.post('/', async (req, res, next) => {
  try {
    const { errors, data } = validateMember(req.body, false)
    if (errors.length) return badRequest(res, 'Validation failed', errors)

    const member = await getDb().createMember(data)
    res.status(201).json(member)
  } catch (err) { next(err) }
})

// ── PUT /api/members/:id ──────────────────────────────────────────────────────

router.put('/:id', async (req, res, next) => {
  try {
    const { errors, data } = validateMember(req.body, true)
    if (errors.length) return badRequest(res, 'Validation failed', errors)

    // Nothing to update — treat as a no-op but still return current record
    if (Object.keys(data).length === 0) {
      const member = await getDb().getMember(req.params.id)
      return member ? res.json(member) : notFound(res)
    }

    const member = await getDb().updateMember(req.params.id, data)
    if (!member) return notFound(res)
    res.json(member)
  } catch (err) { next(err) }
})

// ── DELETE /api/members/:id ───────────────────────────────────────────────────

router.delete('/:id', async (req, res, next) => {
  try {
    const deleted = await getDb().deleteMember(req.params.id)
    if (!deleted) return notFound(res)
    res.status(204).send()
  } catch (err) { next(err) }
})

export default router
