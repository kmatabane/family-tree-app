import { useState, useEffect, useCallback } from 'react'
import { membersApi, relationshipsApi } from '../utils/api'
import { applyDagreLayout } from '../utils/treeLayout'

const EDGE_STYLES = {
  parent: { stroke: '#2d6a4f', strokeWidth: 2 },
  spouse: { stroke: '#d4a373', strokeWidth: 2, strokeDasharray: '6 4' },
}

function buildEdge(rel) {
  // Normalize "child" relationships to parent→child direction for dagre ranking
  const [source, target] =
    rel.type === 'child' ? [rel.toId, rel.fromId] : [rel.fromId, rel.toId]

  const isSpouse = rel.type === 'spouse'

  return {
    id: rel.id,
    source,
    target,
    type: isSpouse ? 'straight' : 'smoothstep',
    style: EDGE_STYLES[isSpouse ? 'spouse' : 'parent'],
    markerEnd: isSpouse ? undefined : { type: 'ArrowClosed', color: '#2d6a4f' },
    label: isSpouse ? '♥' : undefined,
    labelStyle: { fontSize: 12, fill: '#d4a373' },
    data: { relType: rel.type, relId: rel.id },
  }
}

export function useFamilyTree() {
  const [nodes, setNodes] = useState([])
  const [edges, setEdges] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [members, relationships] = await Promise.all([
        membersApi.list(),
        relationshipsApi.list(),
      ])

      const rawNodes = members.map((m) => ({
        id: m.id,
        type: 'memberNode',
        data: { member: m },
        position: { x: 0, y: 0 }, // overwritten by dagre
      }))

      const rawEdges = relationships.map(buildEdge)

      const laid = rawNodes.length > 0 ? applyDagreLayout(rawNodes, rawEdges) : rawNodes

      setNodes(laid)
      setEdges(rawEdges)
    } catch (err) {
      setError(err.message || 'Failed to load family tree')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  return { nodes, edges, loading, error, refresh: load }
}
