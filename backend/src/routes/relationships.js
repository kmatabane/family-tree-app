/**
 * CRUD routes for family relationships (parent/child/spouse).
 *
 * Validation on POST:
 *  - Both members must exist
 *  - A member cannot be related to themselves
 *  - Duplicate spouse (either direction) → 409
 *  - Duplicate parent in the same direction → 409
 *  - Circular parent (A→B parent exists and user tries B→A parent) → 409
 */
import { Router } from 'express'
import { getDb } from '../db/index.js'

const router = Router()

const VALID_TYPES = new Set(['parent', 'child', 'spouse'])

// GET /api/relationships
router.get('/', async (_req, res, next) => {
  try {
    res.json(await getDb().listRelationships())
  } catch (err) {
    next(err)
  }
})

// POST /api/relationships
router.post('/', async (req, res, next) => {
  try {
    const { fromId, toId, type } = req.body

    // ── Field presence ──────────────────────────────────────────────────────
    if (!fromId || !toId || !type) {
      return res.status(400).json({ error: 'fromId, toId, and type are required' })
    }
    if (!VALID_TYPES.has(type)) {
      return res.status(400).json({ error: `type must be one of: ${[...VALID_TYPES].join(', ')}` })
    }

    // ── Self-relationship ───────────────────────────────────────────────────
    if (fromId === toId) {
      return res.status(400).json({ error: 'A member cannot be related to themselves' })
    }

    const db = getDb()

    // ── Both members must exist ─────────────────────────────────────────────
    const [from, to] = await Promise.all([db.getMember(fromId), db.getMember(toId)])
    if (!from) return res.status(400).json({ error: `Member '${fromId}' not found` })
    if (!to)   return res.status(400).json({ error: `Member '${toId}' not found` })

    // ── Duplicate / contradiction checks ────────────────────────────────────
    const existing = await db.listRelationships()

    // Normalise type so "child" is treated as its canonical "parent" direction
    const normType   = type === 'child' ? 'parent' : type
    const normFromId = type === 'child' ? toId   : fromId
    const normToId   = type === 'child' ? fromId : toId

    for (const r of existing) {
      const rNorm   = r.type === 'child' ? 'parent' : r.type
      const rFromId = r.type === 'child' ? r.toId   : r.fromId
      const rToId   = r.type === 'child' ? r.fromId : r.toId

      if (normType === 'spouse') {
        // Spouse is bidirectional — reject if pair already has a spouse relationship
        const sameSpouse =
          rNorm === 'spouse' &&
          ((rFromId === normFromId && rToId === normToId) ||
           (rFromId === normToId   && rToId === normFromId))
        if (sameSpouse) {
          return res.status(409).json({ error: 'A spouse relationship already exists between these two members' })
        }
      } else {
        // Parent → Child: reject exact duplicate
        if (rNorm === 'parent' && rFromId === normFromId && rToId === normToId) {
          return res.status(409).json({ error: 'This parent → child relationship already exists' })
        }
        // Circular parent: reject if the reverse already exists (B is parent of A)
        if (rNorm === 'parent' && rFromId === normToId && rToId === normFromId) {
          return res.status(409).json({
            error: 'This would create a circular parent relationship — the child is already a parent of the selected parent',
          })
        }
      }
    }

    const rel = await db.createRelationship({ fromId, toId, type })
    res.status(201).json(rel)
  } catch (err) {
    next(err)
  }
})

// DELETE /api/relationships/:id
router.delete('/:id', async (req, res, next) => {
  try {
    const deleted = await getDb().deleteRelationship(req.params.id)
    if (!deleted) return res.status(404).json({ error: 'Relationship not found' })
    res.status(204).send()
  } catch (err) {
    next(err)
  }
})

export default router
