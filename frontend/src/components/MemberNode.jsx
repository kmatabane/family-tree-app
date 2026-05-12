import { memo } from 'react'
import { Handle, Position } from 'reactflow'
import { useNavigate } from 'react-router-dom'
import { useTreeContext } from '../context/TreeContext'
import styles from './MemberNode.module.css'

function getInitials(m) {
  return `${m.firstName?.[0] ?? ''}${m.lastName?.[0] ?? ''}`.toUpperCase()
}

function lifespan(m) {
  const birth = m.dateOfBirth ? new Date(m.dateOfBirth).getFullYear() : null
  if (!birth) return null
  const death = m.dateOfDeath ? new Date(m.dateOfDeath).getFullYear() : null
  return death ? `${birth} – ${death}` : `b. ${birth}`
}

function MemberNode({ data, selected }) {
  const navigate = useNavigate()
  const { openEdit } = useTreeContext()
  const { member } = data

  const tip = lifespan(member)

  function handleEdit(e) {
    e.stopPropagation()
    openEdit(member)
  }

  return (
    <div
      className={`${styles.node} ${selected ? styles.selected : ''}`}
      onClick={() => navigate(`/member/${member.id}`)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && navigate(`/member/${member.id}`)}
      aria-label={`${member.firstName} ${member.lastName}${tip ? `, ${tip}` : ''}`}
    >
      <Handle type="target" position={Position.Top}    className={styles.handle} />
      <Handle type="source" position={Position.Bottom} className={styles.handle} />
      <Handle type="target" position={Position.Left}   id="left-target"  className={styles.handle} />
      <Handle type="source" position={Position.Right}  id="right-source" className={styles.handle} />

      <button
        className={styles.editBtn}
        onClick={handleEdit}
        title="Edit member"
        aria-label={`Edit ${member.firstName} ${member.lastName}`}
      >
        ✎
      </button>

      <div className={styles.avatar}>
        {member.photoUrl
          ? <img src={member.photoUrl} alt={member.firstName} className={styles.photo} />
          : <span className={styles.initials}>{getInitials(member)}</span>
        }
      </div>

      <span className={styles.name}>
        {member.firstName} {member.lastName}
      </span>

      {tip && (
        <div className={styles.tooltip} role="tooltip" aria-hidden="true">
          {tip}
          <span className={styles.tooltipArrow} />
        </div>
      )}
    </div>
  )
}

export default memo(MemberNode)
