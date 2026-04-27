/**
 * CRUD routes for family members.
 * Full implementation comes in step 8; stubs wired to the DB layer now.
 */
import { Router } from 'express'
import { getDb } from '../db/index.js'

const router = Router()

// GET /api/members
router.get('/', async (_req, res, next) => {
  try {
    const members = await getDb().listMembers()
    res.json(members)
  } catch (err) {
    next(err)
  }
})

// GET /api/members/:id
router.get('/:id', async (req, res, next) => {
  try {
    const member = await getDb().getMember(req.params.id)
    if (!member) return res.status(404).json({ error: 'Member not found' })
    res.json(member)
  } catch (err) {
    next(err)
  }
})

// POST /api/members
router.post('/', async (req, res, next) => {
  try {
    const member = await getDb().createMember(req.body)
    res.status(201).json(member)
  } catch (err) {
    next(err)
  }
})

// PUT /api/members/:id
router.put('/:id', async (req, res, next) => {
  try {
    const member = await getDb().updateMember(req.params.id, req.body)
    if (!member) return res.status(404).json({ error: 'Member not found' })
    res.json(member)
  } catch (err) {
    next(err)
  }
})

// DELETE /api/members/:id
router.delete('/:id', async (req, res, next) => {
  try {
    const deleted = await getDb().deleteMember(req.params.id)
    if (!deleted) return res.status(404).json({ error: 'Member not found' })
    res.status(204).send()
  } catch (err) {
    next(err)
  }
})

export default router
