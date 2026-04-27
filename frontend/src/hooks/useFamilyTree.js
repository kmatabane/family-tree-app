import { useState, useEffect, useCallback } from 'react'
import { membersApi, relationshipsApi } from '../utils/api'
import { applyDagreLayout, buildEdge } from '../utils/treeLayout'

export function useFamilyTree() {
  const [nodes, setNodes] = useState([])
  const [edges, setEdges] = useState([])
  const [members, setMembers]           = useState([]) // raw, for form dropdowns
  const [relationships, setRelationships] = useState([]) // raw, for client-side validation
  const [loading, setLoading] = useState(true)
  const [error, setError]     = useState(null)

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true)
    setError(null)
    try {
      const [rawMembers, rawRelationships] = await Promise.all([
        membersApi.list(),
        relationshipsApi.list(),
      ])

      const rawNodes = rawMembers.map((m) => ({
        id: m.id,
        type: 'memberNode',
        data: { member: m },
        position: { x: 0, y: 0 },
      }))

      const rawEdges = rawRelationships.map(buildEdge)
      const laid = rawNodes.length > 0 ? applyDagreLayout(rawNodes, rawEdges) : rawNodes

      setMembers(rawMembers)
      setRelationships(rawRelationships)
      setNodes(laid)
      setEdges(rawEdges)
    } catch (err) {
      setError(err.message || 'Failed to load family tree')
    } finally {
      if (!silent) setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  return {
    nodes, edges,
    members, relationships,
    loading, error,
    refresh:       () => load(false),
    refreshSilent: () => load(true),
  }
}
