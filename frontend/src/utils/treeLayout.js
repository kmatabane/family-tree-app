import dagre from '@dagrejs/dagre'

export const NODE_WIDTH = 190
export const NODE_HEIGHT = 72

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
