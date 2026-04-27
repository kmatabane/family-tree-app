import { useCallback, useMemo, useState } from 'react'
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
import MemberFormModal from '../components/MemberFormModal'
import { TreeContext } from '../context/TreeContext'
import { useFamilyTree } from '../hooks/useFamilyTree'
import styles from './TreeView.module.css'

const NODE_TYPES = { memberNode: MemberNode }

function FitOnLoad({ loaded }) {
  const { fitView } = useReactFlow()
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

  // Modal state: null = closed, undefined = create, member object = edit
  const [modalMember, setModalMember] = useState(null)
  const [modalOpen,   setModalOpen]   = useState(false)

  const openCreate = useCallback(() => {
    setModalMember(null)
    setModalOpen(true)
  }, [])

  const openEdit = useCallback((member) => {
    setModalMember(member)
    setModalOpen(true)
  }, [])

  const handleClose = useCallback(() => setModalOpen(false), [])

  const handleSaved = useCallback(() => refresh(), [refresh])

  // Sync hook data into react-flow state whenever it reloads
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
    <TreeContext.Provider value={{ openEdit }}>
      <div className={styles.canvasWrapper}>
        {isEmpty && (
          <div className={styles.emptyOverlay}>
            <h3>No family members yet</h3>
            <p>Press <strong>+</strong> to add your first member.</p>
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

        <button
          className={styles.fab}
          onClick={openCreate}
          title="Add family member"
          aria-label="Add family member"
        >
          +
        </button>
      </div>

      <MemberFormModal
        open={modalOpen}
        onClose={handleClose}
        onSaved={handleSaved}
        member={modalMember}
      />
    </TreeContext.Provider>
  )
}

export default function TreeView() {
  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <h2>Family Tree</h2>
        <p className={styles.hint}>
          Hover a member and click ✎ to edit · Click a card to view their profile · Drag to pan · Scroll to zoom
        </p>
      </div>

      <ReactFlowProvider>
        <TreeCanvas />
      </ReactFlowProvider>
    </div>
  )
}
