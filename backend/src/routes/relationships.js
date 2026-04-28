import { Router } from 'express'
import { getDb } from '../db/index.js'

const router = Router()

const VALID_TYPES = new Set(['parent', 'child', 'spouse'])

// ── Helpers ───────────────────────────────────────────────────────────────────

function notFound(res) {
  return res.status(404).json({ error: 'NOT_FOUND', message: 'Relationship not found' })
}
function conflict(res, message) {
  return res.status(409).json({ error: 'CONFLICT', message })
}
function badRequest(res, message, details) {
  return res.status(400).json({ error: 'VALIDATION_ERROR', message, details })
}

/**
 * Validates the POST body fields (type, presence) and returns
 * an array of { field, message } errors. Empty = valid.
 */
function validateRelBody(body) {
  const errors = []
  const { fromId, toId, type } = body ?? {}

  if (!fromId || typeof fromId !== 'string' || !fromId.trim())
    errors.push({ field: 'fromId', message: 'fromId is required' })

  if (!toId || typeof toId !== 'string' || !toId.trim())
    errors.push({ field: 'toId', message: 'toId is required' })

  if (!type || typeof type !== 'string' || !type.trim())
    errors.push({ field: 'type', message: 'type is required' })
  else if (!VALID_TYPES.has(type))
    errors.push({ field: 'type', message: `type must be one of: ${[...VALID_TYPES].join(', ')}` })

  return errors
}

/** Normalise a stored relationship to canonical parent→child direction. */
function normalise(r) {
  if (r.type === 'child') return { type: 'parent', fromId: r.toId, toId: r.fromId }
  return { type: r.type, fromId: r.fromId, toId: r.toId }
}

// ── GET /api/relationships ────────────────────────────────────────────────────

router.get('/', async (_req, res, next) => {
  try {
    res.json(await getDb().listRelationships())
  } catch (err) { next(err) }
})

// ── POST /api/relationships ───────────────────────────────────────────────────

router.post('/', async (req, res, next) => {
  try {
    const fieldErrors = validateRelBody(req.body)
    if (fieldErrors.length) return badRequest(res, 'Validation failed', fieldErrors)

    const { fromId, toId, type } = req.body

    // Self-relationship
    if (fromId === toId) {
      return badRequest(res, 'A member cannot be related to themselves', [
        { field: 'toId', message: 'Must be a different member than fromId' },
      ])
    }

    const db = getDb()

    // Both members must exist
    const [from, to] = await Promise.all([db.getMember(fromId), db.getMember(toId)])
    if (!from) return badRequest(res, `Member '${fromId}' not found`, [{ field: 'fromId', message: 'Member does not exist' }])
    if (!to)   return badRequest(res, `Member '${toId}' not found`,   [{ field: 'toId',   message: 'Member does not exist' }])

    // Duplicate / contradiction checks
    const norm = normalise({ type, fromId, toId })
    const existing = await db.listRelationships()

    for (const r of existing) {
      const n = normalise(r)

      if (norm.type === 'spouse') {
        const samePair =
          (n.fromId === norm.fromId && n.toId === norm.toId) ||
          (n.fromId === norm.toId   && n.toId === norm.fromId)
        if (n.type === 'spouse' && samePair) {
          return conflict(res, 'A spouse relationship already exists between these two members')
        }
      } else {
        // Parent → Child: exact same direction
        if (n.type === 'parent' && n.fromId === norm.fromId && n.toId === norm.toId) {
          return conflict(res, 'This parent → child relationship already exists')
        }
        // Circular: reverse already exists
        if (n.type === 'parent' && n.fromId === norm.toId && n.toId === norm.fromId) {
          return conflict(res, 'This would create a circular parent relationship — the child is already a parent of the selected parent')
        }
      }
    }

    const rel = await db.createRelationship({ fromId, toId, type })
    res.status(201).json(rel)
  } catch (err) { next(err) }
})

// ── DELETE /api/relationships/:id ─────────────────────────────────────────────

router.delete('/:id', async (req, res, next) => {
  try {
    const deleted = await getDb().deleteRelationship(req.params.id)
    if (!deleted) return notFound(res)
    res.status(204).send()
  } catch (err) { next(err) }
})

export default router
