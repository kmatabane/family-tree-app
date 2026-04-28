import { useNavigate } from 'react-router-dom'
import styles from './RelativeCard.module.css'

function initials(m) {
  return `${m.firstName?.[0] ?? ''}${m.lastName?.[0] ?? ''}`.toUpperCase()
}

function birthYear(m) {
  if (!m.dateOfBirth) return null
  return new Date(m.dateOfBirth).getFullYear()
}

export default function RelativeCard({ member }) {
  const navigate = useNavigate()

  return (
    <button
      className={styles.card}
      onClick={() => navigate(`/member/${member.id}`)}
      aria-label={`View profile of ${member.firstName} ${member.lastName}`}
    >
      <div className={styles.avatar}>
        {member.photoUrl
          ? <img src={member.photoUrl} alt={member.firstName} className={styles.photo} />
          : <span className={styles.initials}>{initials(member)}</span>
        }
      </div>
      <div className={styles.info}>
        <span className={styles.name}>{member.firstName} {member.lastName}</span>
        {birthYear(member) && (
          <span className={styles.year}>b. {birthYear(member)}</span>
        )}
      </div>
    </button>
  )
}
