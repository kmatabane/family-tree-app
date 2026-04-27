import { useCallback, useMemo } from 'react'
import ReactFlow, {
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  useReactFlow,
  ReactFlowProvider,
} from 'reactflow'
import 'reactflow/dist/style.css'

import MemberNode from '../components/MemberNode'
import { useFamilyTree } from '../hooks/useFamilyTree'
import styles from './TreeView.module.css'

// Register the custom node type once, outside the component
const NODE_TYPES = { memberNode: MemberNode }

function FitOnLoad({ loaded }) {
  const { fitView } = useReactFlow()
  // Fit the viewport the first time nodes arrive
  useMemo(() => {
    if (loaded) setTimeout(() => fitView({ padding: 0.15, duration: 400 }), 50)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded])
  return null
}

function TreeCanvas() {
  const { nodes: initialNodes, edges: initialEdges, loading, error, refresh } = useFamilyTree()

  const [nodes, setNodes, onNodesChange] = useNodesState([])
  const [edges, setEdges, onEdgesChange] = useEdgesState([])

  // Sync hook data into react-flow state when it loads
  useMemo(() => {
    setNodes(initialNodes)
    setEdges(initialEdges)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialNodes, initialEdges])

  const onConnect = useCallback(() => {
    // Relationship creation handled in step 6
  }, [])

  if (loading) {
    return (
      <div className={styles.centered}>
        <div className={styles.spinner} />
        <p>Loading family tree…</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className={styles.centered}>
        <p className={styles.errorMsg}>Error: {error}</p>
        <button className={styles.retryBtn} onClick={refresh}>Retry</button>
      </div>
    )
  }

  const isEmpty = nodes.length === 0

  return (
    <div className={styles.canvasWrapper}>
      {isEmpty && (
        <div className={styles.emptyOverlay}>
          <h3>No family members yet</h3>
          <p>Add your first member to start building your tree.</p>
        </div>
      )}

      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        nodeTypes={NODE_TYPES}
        fitView
        fitViewOptions={{ padding: 0.15 }}
        minZoom={0.2}
        maxZoom={2}
        attributionPosition="bottom-left"
      >
        <Background color="#d1e7dd" gap={24} />
        <Controls />
        <MiniMap
          nodeColor={() => '#2d6a4f'}
          maskColor="rgba(248,249,250,0.7)"
          style={{ border: '1px solid var(--color-border)', borderRadius: 6 }}
        />
        <FitOnLoad loaded={!loading && !isEmpty} />
      </ReactFlow>

      {/* FAB — Add Member (wired up fully in step 5) */}
      <button className={styles.fab} title="Add family member" aria-label="Add family member">
        +
      </button>
    </div>
  )
}

export default function TreeView() {
  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <h2>Family Tree</h2>
        <p className={styles.hint}>Click any member to view their profile. Drag to pan, scroll to zoom.</p>
      </div>

      <ReactFlowProvider>
        <TreeCanvas />
      </ReactFlowProvider>
    </div>
  )
}
