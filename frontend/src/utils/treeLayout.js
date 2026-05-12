import dagre from '@dagrejs/dagre'

export const NODE_WIDTH  = 160   // matches MemberNode.module.css width: 160px
export const NODE_HEIGHT = 54    // 8px padding + 36px avatar + 8px padding + 2px border

const EDGE_STYLES = {
  parent: { stroke: '#5C4A3A', strokeWidth: 2 },
  spouse: { stroke: '#D4A853', strokeWidth: 2, strokeDasharray: '6 4' },
}

/**
 * Convert a raw relationship object to a react-flow edge descriptor.
 * Exported so callers can build optimistic edges using the same logic as the hook.
 */
export function buildEdge(rel) {
  // Normalise "child" to parent→child direction for dagre ranking
  const [source, target] =
    rel.type === 'child' ? [rel.toId, rel.fromId] : [rel.fromId, rel.toId]
  const isSpouse = rel.type === 'spouse'

  return {
    id: rel.id,
    source,
    target,
    type: isSpouse ? 'straight' : 'smoothstep',
    style: EDGE_STYLES[isSpouse ? 'spouse' : 'parent'],
    markerEnd: isSpouse ? undefined : { type: 'ArrowClosed', color: '#5C4A3A' },
    label: isSpouse ? '♥' : undefined,
    labelStyle: { fontSize: 12, fill: '#D4A853' },
    data: { relType: rel.type, relId: rel.id },
  }
}

/**
 * Runs the Dagre TB layout over the given react-flow nodes/edges.
 * Spouse edges are excluded from ranking so they stay horizontal.
 * Returns a new nodes array with `position` filled in.
 */
export function applyDagreLayout(nodes, edges) {
  const g = new dagre.graphlib.Graph()
  g.setDefaultEdgeLabel(() => ({}))
  g.setGraph({ rankdir: 'TB', nodesep: 70, ranksep: 90, marginx: 40, marginy: 40 })

  nodes.forEach((node) => {
    g.setNode(node.id, { width: NODE_WIDTH, height: NODE_HEIGHT })
  })

  edges.forEach((edge) => {
    // Only parent→child edges drive vertical ranking
    if (edge.data?.relType !== 'spouse') {
      g.setEdge(edge.source, edge.target)
    }
  })

  dagre.layout(g)

  return nodes.map((node) => {
    const { x, y } = g.node(node.id)
    return {
      ...node,
      position: { x: x - NODE_WIDTH / 2, y: y - NODE_HEIGHT / 2 },
    }
  })
}
