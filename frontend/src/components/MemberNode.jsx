import { memo } from 'react'
import { Handle, Position } from 'reactflow'
import { useNavigate } from 'react-router-dom'
import { useTreeContext } from '../context/TreeContext'
import styles from './MemberNode.module.css'

const HomeIcon = () => (
  <svg width="11" height="10" viewBox="0 0 11 10" fill="none"
    stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M1 5L5.5 1L10 5" />
    <path d="M2 4.5V9H4.5V6.5H6.5V9H9V4.5" />
  </svg>
)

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
  const { openEdit, homeId, setHomeId } = useTreeContext()
  const { member } = data

  const tip = lifespan(member)
  const isHome = homeId === member.id

  function handleEdit(e) {
    e.stopPropagation()
    openEdit(member)
  }

  function handleHomeToggle(e) {
    e.stopPropagation()
    setHomeId(isHome ? null : member.id)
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
        className={`${styles.homeBtn} ${isHome ? styles.homeActive : ''}`}
        onClick={handleHomeToggle}
        title={isHome ? 'Remove home designation' : 'Set as home member'}
        aria-label={isHome ? 'Remove home' : 'Set as home'}
      >
        <HomeIcon />
      </button>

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
