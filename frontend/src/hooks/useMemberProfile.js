import { useState, useEffect, useCallback } from 'react'
import { membersApi, relationshipsApi } from '../utils/api'

/**
 * Derives parents, children, spouses, and siblings for `id`
 * from the full members list and relationships list.
 * Handles both "parent" (fromId→toId means parent→child)
 * and "child" (fromId→toId means child→parent) stored types.
 */
function deriveRelatives(id, members, relationships) {
  const byId = Object.fromEntries(members.map((m) => [m.id, m]))

  // Normalise a relationship to { parentId, childId } for parent-type rels
  function parentChild(r) {
    if (r.type === 'parent') return { parentId: r.fromId, childId: r.toId }
    if (r.type === 'child')  return { parentId: r.toId,   childId: r.fromId }
    return null
  }

  const parents = []
  const children = []
  const spouses = []

  for (const r of relationships) {
    if (r.type === 'spouse') {
      if (r.fromId === id) spouses.push(byId[r.toId])
      else if (r.toId === id) spouses.push(byId[r.fromId])
      continue
    }
    const pc = parentChild(r)
    if (!pc) continue
    if (pc.childId  === id) parents.push(byId[pc.parentId])
    if (pc.parentId === id) children.push(byId[pc.childId])
  }

  // Siblings: other members who share at least one parent with this member
  const parentIds = new Set(parents.filter(Boolean).map((p) => p.id))
  const siblingIds = new Set()
  for (const r of relationships) {
    const pc = parentChild(r)
    if (!pc) continue
    if (parentIds.has(pc.parentId) && pc.childId !== id) {
      siblingIds.add(pc.childId)
    }
  }
  const siblings = [...siblingIds].map((sid) => byId[sid]).filter(Boolean)

  return {
    parents:  parents.filter(Boolean),
    children: children.filter(Boolean),
    spouses:  spouses.filter(Boolean),
    siblings,
  }
}

export function useMemberProfile(id) {
  const [member,   setMember]   = useState(null)
  const [relatives, setRelatives] = useState({
    parents: [], children: [], spouses: [], siblings: [],
  })
  const [loading, setLoading] = useState(true)
  const [error,   setError]   = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [m, allMembers, allRelationships] = await Promise.all([
        membersApi.get(id),
        membersApi.list(),
        relationshipsApi.list(),
      ])
      setMember(m)
      setRelatives(deriveRelatives(id, allMembers, allRelationships))
    } catch (err) {
      setError(err.response?.status === 404 ? 'not-found' : (err.message || 'Failed to load'))
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => { load() }, [load])

  return { member, ...relatives, loading, error, reload: load }
}
