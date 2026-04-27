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
import RelationshipFormModal from '../components/RelationshipFormModal'
import { TreeContext } from '../context/TreeContext'
import { useFamilyTree } from '../hooks/useFamilyTree'
import { buildEdge } from '../utils/treeLayout'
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
  const {
    nodes: initialNodes, edges: initialEdges,
    members, relationships,
    loading, error,
    refresh, refreshSilent,
  } = useFamilyTree()

  const [nodes, setNodes, onNodesChange] = useNodesState([])
  const [edges, setEdges, onEdgesChange] = useEdgesState([])

  // ── Member modal ────────────────────────────────────────────────────────
  const [memberModalOpen,   setMemberModalOpen]   = useState(false)
  const [editingMember,     setEditingMember]      = useState(null)

  const openCreate = useCallback(() => {
    setEditingMember(null)
    setMemberModalOpen(true)
  }, [])

  const openEdit = useCallback((member) => {
    setEditingMember(member)
    setMemberModalOpen(true)
  }, [])

  const handleMemberClose = useCallback(() => setMemberModalOpen(false), [])
  const handleMemberSaved = useCallback(() => refresh(), [refresh])

  // ── Relationship modal ──────────────────────────────────────────────────
  const [relModalOpen, setRelModalOpen] = useState(false)

  const openAddRelationship = useCallback(() => setRelModalOpen(true), [])
  const handleRelClose      = useCallback(() => setRelModalOpen(false), [])

  const handleRelationshipSaved = useCallback((newRel) => {
    // 1. Immediately add the edge so the tree updates without any spinner
    setEdges((prev) => [...prev, buildEdge(newRel)])
    // 2. Silent refresh re-runs dagre layout to account for new parent→child hierarchy
    refreshSilent()
  }, [setEdges, refreshSilent])

  // ── Sync hook → react-flow state ────────────────────────────────────────
  useMemo(() => {
    setNodes(initialNodes)
    setEdges(initialEdges)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialNodes, initialEdges])

  const onConnect = useCallback(() => {}, [])

  // ── Loading / error states ──────────────────────────────────────────────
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

        {/* ── Canvas toolbar ───────────────────────────── */}
        <div className={styles.canvasToolbar}>
          <button
            className={styles.relBtn}
            onClick={openAddRelationship}
            disabled={members.length < 2}
            title={members.length < 2 ? 'Add at least two members first' : 'Add a relationship'}
          >
            + Add Relationship
          </button>
        </div>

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

        {/* FAB — Add Member */}
        <button
          className={styles.fab}
          onClick={openCreate}
          title="Add family member"
          aria-label="Add family member"
        >
          +
        </button>
      </div>

      {/* ── Modals ───────────────────────────────────────────────────────── */}
      <MemberFormModal
        open={memberModalOpen}
        onClose={handleMemberClose}
        onSaved={handleMemberSaved}
        member={editingMember}
      />

      <RelationshipFormModal
        open={relModalOpen}
        onClose={handleRelClose}
        onSaved={handleRelationshipSaved}
        members={members}
        relationships={relationships}
      />
    </TreeContext.Provider>
  )
}

export default function TreeView() {
  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div>
          <h2>Family Tree</h2>
          <p className={styles.hint}>
            Hover a node and click ✎ to edit · Click a card to view profile · Drag to pan · Scroll to zoom
          </p>
        </div>
      </div>

      <ReactFlowProvider>
        <TreeCanvas />
      </ReactFlowProvider>
    </div>
  )
}
