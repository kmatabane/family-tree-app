/**
 * CRUD routes for family relationships (parent/child/spouse).
 */
import { Router } from 'express'
import { getDb } from '../db/index.js'

const router = Router()

// GET /api/relationships
router.get('/', async (_req, res, next) => {
  try {
    const rels = await getDb().listRelationships()
    res.json(rels)
  } catch (err) {
    next(err)
  }
})

// POST /api/relationships
router.post('/', async (req, res, next) => {
  try {
    // Expected body: { fromId, toId, type }  type = "parent"|"child"|"spouse"
    const { fromId, toId, type } = req.body
    if (!fromId || !toId || !type) {
      return res.status(400).json({ error: 'fromId, toId, and type are required' })
    }
    const rel = await getDb().createRelationship({ fromId, toId, type })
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
