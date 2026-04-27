import { memo } from 'react'
import { Handle, Position } from 'reactflow'
import { useNavigate } from 'react-router-dom'
import { useTreeContext } from '../context/TreeContext'
import styles from './MemberNode.module.css'

function getInitials(m) {
  return `${m.firstName?.[0] ?? ''}${m.lastName?.[0] ?? ''}`.toUpperCase()
}

function lifespan(m) {
  const birth = m.dateOfBirth ? new Date(m.dateOfBirth).getFullYear() : '?'
  const death = m.dateOfDeath ? new Date(m.dateOfDeath).getFullYear() : null
  return death ? `${birth} – ${death}` : `b. ${birth}`
}

function MemberNode({ data, selected }) {
  const navigate = useNavigate()
  const { openEdit } = useTreeContext()
  const { member } = data

  function handleEdit(e) {
    e.stopPropagation() // don't trigger profile navigation
    openEdit(member)
  }

  return (
    <div
      className={`${styles.node} ${selected ? styles.selected : ''}`}
      onClick={() => navigate(`/member/${member.id}`)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && navigate(`/member/${member.id}`)}
      aria-label={`${member.firstName} ${member.lastName}`}
    >
      <Handle type="target" position={Position.Top}   className={styles.handle} />
      <Handle type="source" position={Position.Bottom} className={styles.handle} />
      <Handle type="target" position={Position.Left}   id="left-target"  className={styles.handle} />
      <Handle type="source" position={Position.Right}  id="right-source" className={styles.handle} />

      {/* Edit pencil — visible on hover ─────────── */}
      <button
        className={styles.editBtn}
        onClick={handleEdit}
        aria-label={`Edit ${member.firstName} ${member.lastName}`}
        title="Edit member"
      >
        ✎
      </button>

      <div className={styles.avatar}>
        {member.photoUrl ? (
          <img src={member.photoUrl} alt={member.firstName} className={styles.photo} />
        ) : (
          <span className={styles.initials}>{getInitials(member)}</span>
        )}
      </div>

      <div className={styles.info}>
        <span className={styles.name}>
          {member.firstName} {member.lastName}
        </span>
        {member.dateOfBirth && (
          <span className={styles.dates}>{lifespan(member)}</span>
        )}
      </div>
    </div>
  )
}

export default memo(MemberNode)
