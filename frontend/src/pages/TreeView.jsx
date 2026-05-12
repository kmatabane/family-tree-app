import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import ReactFlow, {
  Background,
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
import { useHomeId } from '../hooks/useHomeId'
import { buildEdge, NODE_WIDTH, NODE_HEIGHT } from '../utils/treeLayout'
import styles from './TreeView.module.css'

const NODE_TYPES = { memberNode: MemberNode }

// ── Inline SVG icons ──────────────────────────────────────────────────────────

const ZoomInIcon = () => (
  <svg width="14" height="14" viewBox="0 0 14 14" fill="none"
    stroke="currentColor" strokeWidth="2" strokeLinecap="round">
    <line x1="7" y1="2" x2="7" y2="12" />
    <line x1="2" y1="7" x2="12" y2="7" />
  </svg>
)

const ZoomOutIcon = () => (
  <svg width="14" height="14" viewBox="0 0 14 14" fill="none"
    stroke="currentColor" strokeWidth="2" strokeLinecap="round">
    <line x1="2" y1="7" x2="12" y2="7" />
  </svg>
)

const FitViewIcon = () => (
  <svg width="14" height="14" viewBox="0 0 14 14" fill="none"
    stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="1,4 1,1 4,1" />
    <polyline points="10,1 13,1 13,4" />
    <polyline points="13,10 13,13 10,13" />
    <polyline points="4,13 1,13 1,10" />
  </svg>
)

const AddMemberIcon = () => (
  <svg width="15" height="15" viewBox="0 0 15 15" fill="none"
    stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
    <circle cx="5.5" cy="4.5" r="2.5" />
    <path d="M1 12.5c0-2.5 2-4 4.5-4" />
    <line x1="11" y1="8" x2="11" y2="14" />
    <line x1="8" y1="11" x2="14" y2="11" />
  </svg>
)

const AddLinkIcon = () => (
  <svg width="15" height="15" viewBox="0 0 15 15" fill="none"
    stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
    <path d="M5.5 8a2.5 2.5 0 003.54.2l2-2a2.5 2.5 0 00-3.54-3.54L6.25 3.9" />
    <path d="M9.5 7a2.5 2.5 0 00-3.54-.2l-2 2a2.5 2.5 0 003.54 3.54l1.25-1.24" />
  </svg>
)

// ── Floating controls (needs useReactFlow → must be inside ReactFlowProvider) ─

function FloatingControls({ onAddMember, onAddRelationship, canAddRel }) {
  const { zoomIn, zoomOut, fitView } = useReactFlow()
  return (
    <div className={styles.controls}>
      <div className={styles.ctrlGroup}>
        <button
          className={styles.ctrlBtn}
          onClick={() => zoomIn({ duration: 200 })}
          title="Zoom in"
          aria-label="Zoom in"
        >
          <ZoomInIcon />
        </button>
        <button
          className={styles.ctrlBtn}
          onClick={() => zoomOut({ duration: 200 })}
          title="Zoom out"
          aria-label="Zoom out"
        >
          <ZoomOutIcon />
        </button>
        <button
          className={styles.ctrlBtn}
          onClick={() => fitView({ padding: 0.15, duration: 400 })}
          title="Fit to screen"
          aria-label="Fit to screen"
        >
          <FitViewIcon />
        </button>
      </div>

      <div className={styles.ctrlGroup}>
        <button
          className={`${styles.ctrlBtn} ${styles.ctrlBtnAccent}`}
          onClick={onAddMember}
          title="Add family member"
          aria-label="Add family member"
        >
          <AddMemberIcon />
        </button>
        <button
          className={`${styles.ctrlBtn} ${styles.ctrlBtnAccent}`}
          onClick={onAddRelationship}
          disabled={!canAddRel}
          title={canAddRel ? 'Add relationship' : 'Add at least 2 members first'}
          aria-label="Add relationship"
        >
          <AddLinkIcon />
        </button>
      </div>
    </div>
  )
}

// ── Initial view: center on home member or fitView ───────────────────────────

function InitialView({ nodes, homeId }) {
  const { fitView, setCenter } = useReactFlow()
  const didInitRef  = useRef(false)
  const prevHomeRef = useRef(homeId)

  useEffect(() => {
    if (nodes.length === 0) return

    const centerOn = (id) => {
      const node = nodes.find((n) => n.id === id)
      if (!node) return false
      setCenter(
        node.position.x + NODE_WIDTH  / 2,
        node.position.y + NODE_HEIGHT / 2,
        { zoom: 1, duration: 500 },
      )
      return true
    }

    const homeChanged = prevHomeRef.current !== homeId
    prevHomeRef.current = homeId

    if (!didInitRef.current) {
      didInitRef.current = true
      const t = setTimeout(() => {
        if (homeId) centerOn(homeId)
        else fitView({ padding: 0.15, duration: 400 })
      }, 50)
      return () => clearTimeout(t)
    }

    if (homeChanged && homeId) {
      const t = setTimeout(() => centerOn(homeId), 50)
      return () => clearTimeout(t)
    }
  }, [nodes, homeId, fitView, setCenter])

  return null
}

// ── Main canvas ───────────────────────────────────────────────────────────────

function TreeCanvas() {
  const {
    nodes: initialNodes, edges: initialEdges,
    members, relationships,
    loading, error,
    refresh, refreshSilent,
  } = useFamilyTree()

  const { homeId, setHomeId } = useHomeId()

  const [nodes, setNodes, onNodesChange] = useNodesState([])
  const [edges, setEdges, onEdgesChange] = useEdgesState([])

  // Member modal
  const [memberModalOpen, setMemberModalOpen] = useState(false)
  const [editingMember,   setEditingMember]   = useState(null)

  const openCreate = useCallback(() => { setEditingMember(null); setMemberModalOpen(true) }, [])
  const openEdit   = useCallback((m) => { setEditingMember(m);  setMemberModalOpen(true) }, [])

  // Relationship modal
  const [relModalOpen, setRelModalOpen] = useState(false)

  const handleRelationshipSaved = useCallback((newRel) => {
    setEdges((prev) => [...prev, buildEdge(newRel)])
    refreshSilent()
  }, [setEdges, refreshSilent])

  // Sync hook data → react-flow state
  useMemo(() => {
    setNodes(initialNodes)
    setEdges(initialEdges)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialNodes, initialEdges])

  const onConnect = useCallback(() => {}, [])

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
        <p className={styles.errorMsg}>Error loading tree</p>
        <button className={styles.retryBtn} onClick={refresh}>Retry</button>
      </div>
    )
  }

  const isEmpty = nodes.length === 0

  return (
    <TreeContext.Provider value={{ openEdit, homeId, setHomeId }}>
      <div className={styles.canvasWrapper}>

        <Link to="/" className={styles.homeLink}>← Home</Link>

        {isEmpty && (
          <div className={styles.emptyOverlay}>
            <h3>No family members yet</h3>
            <p>Use the <strong>+</strong> button below to add your first member.</p>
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
          attributionPosition="top-left"
        >
          <Background color="#D4C4B8" gap={24} />
          <MiniMap
            position="bottom-left"
            nodeColor={() => '#C4714A'}
            maskColor="rgba(250, 247, 242, 0.7)"
            style={{ borderRadius: 8, border: '1px solid #E8DDD4' }}
          />
          <InitialView nodes={nodes} homeId={homeId} />
        </ReactFlow>

        <FloatingControls
          onAddMember={openCreate}
          onAddRelationship={() => setRelModalOpen(true)}
          canAddRel={members.length >= 2}
        />
      </div>

      <MemberFormModal
        open={memberModalOpen}
        onClose={() => setMemberModalOpen(false)}
        onSaved={() => refresh()}
        member={editingMember}
      />
      <RelationshipFormModal
        open={relModalOpen}
        onClose={() => setRelModalOpen(false)}
        onSaved={handleRelationshipSaved}
        members={members}
        relationships={relationships}
      />
    </TreeContext.Provider>
  )
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function TreeView() {
  return (
    <div className={styles.page}>
      <ReactFlowProvider>
        <TreeCanvas />
      </ReactFlowProvider>
    </div>
  )
}
