import { useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { format, parseISO, differenceInYears } from 'date-fns'
import { useMemberProfile } from '../hooks/useMemberProfile'
import { useHomeId } from '../hooks/useHomeId'
import RelativeCard from '../components/RelativeCard'
import MemberFormModal from '../components/MemberFormModal'
import styles from './MemberProfile.module.css'

// ── Date helpers ─────────────────────────────────────────────────────────────

function fmt(dateStr) {
  if (!dateStr) return null
  try { return format(parseISO(dateStr), 'd MMMM yyyy') }
  catch { return dateStr }
}

function age(dobStr, dodStr) {
  if (!dobStr) return null
  try {
    const years = differenceInYears(
      dodStr ? parseISO(dodStr) : new Date(),
      parseISO(dobStr),
    )
    return dodStr ? `aged ${years}` : `age ${years}`
  } catch { return null }
}

function lifespan(member) {
  const birth = fmt(member.dateOfBirth)
  const death = fmt(member.dateOfDeath)
  const a     = age(member.dateOfBirth, member.dateOfDeath)

  if (birth && death) return `${birth} – ${death}${a ? ` · ${a}` : ''}`
  if (birth)          return `Born ${birth}${a ? ` · ${a}` : ''}`
  return null
}

function initials(m) {
  return `${m.firstName?.[0] ?? ''}${m.lastName?.[0] ?? ''}`.toUpperCase()
}

// ── Sub-components ────────────────────────────────────────────────────────────

function Avatar({ member, size = 96 }) {
  return (
    <div className={styles.avatar} style={{ width: size, height: size }}>
      {member.photoUrl
        ? <img src={member.photoUrl} alt={`${member.firstName} ${member.lastName}`} className={styles.avatarPhoto} />
        : <span className={styles.avatarInitials} style={{ fontSize: size * 0.3 }}>{initials(member)}</span>
      }
    </div>
  )
}

function RelativesSection({ title, members, note }) {
  return (
    <section className={styles.section}>
      <div className={styles.sectionHeader}>
        <h2 className={styles.sectionTitle}>{title}</h2>
        {note && <span className={styles.sectionNote}>{note}</span>}
      </div>
      {members.length > 0 ? (
        <div className={styles.cardRow}>
          {members.map((m) => <RelativeCard key={m.id} member={m} />)}
        </div>
      ) : (
        <p className={styles.none}>None recorded</p>
      )}
    </section>
  )
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function MemberProfile() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { member, parents, children, spouses, siblings, loading, error, reload } =
    useMemberProfile(id)

  const [editOpen, setEditOpen] = useState(false)
  const { homeId, setHomeId } = useHomeId()
  const isHome = homeId === id

  // ── Loading ──────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className={styles.centered}>
        <div className={styles.spinner} />
        <p>Loading profile…</p>
      </div>
    )
  }

  // ── Not found (including post-delete) ────────────────────────────────────
  if (error === 'not-found') {
    return (
      <div className={styles.centered}>
        <p className={styles.errorHeading}>Member not found</p>
        <p className={styles.errorSub}>They may have been deleted.</p>
        <Link to="/tree" className={styles.backLink}>← Back to Tree</Link>
      </div>
    )
  }

  // ── Generic error ────────────────────────────────────────────────────────
  if (error) {
    return (
      <div className={styles.centered}>
        <p className={styles.errorHeading}>Something went wrong</p>
        <p className={styles.errorSub}>{error}</p>
        <button className={styles.retryBtn} onClick={reload}>Retry</button>
        <Link to="/tree" className={styles.backLink}>← Back to Tree</Link>
      </div>
    )
  }

  if (!member) return null

  const span = lifespan(member)

  return (
    <div className={styles.page}>

      {/* ── Top nav ────────────────────────────────────────────────────── */}
      <div className={styles.topNav}>
        <button className={styles.backBtn} onClick={() => navigate(-1)} aria-label="Go back">
          ← Back
        </button>
        <div className={styles.navActions}>
          <button
            className={`${styles.homeBtn} ${isHome ? styles.homeBtnActive : ''}`}
            onClick={() => setHomeId(isHome ? null : id)}
            title={isHome ? 'Remove home designation' : 'Set as home (auto-pan on tree open)'}
          >
            ⌂ {isHome ? 'Home' : 'Set home'}
          </button>
          <button className={styles.editBtn} onClick={() => setEditOpen(true)}>
            ✎ Edit member
          </button>
        </div>
      </div>

      {/* ── Hero card ──────────────────────────────────────────────────── */}
      <div className={styles.hero}>
        <Avatar member={member} size={96} />
        <div className={styles.heroInfo}>
          <h1 className={styles.fullName}>
            {member.firstName} {member.lastName}
          </h1>
          {span && <p className={styles.lifespan}>{span}</p>}
          {member.bio && <p className={styles.bio}>{member.bio}</p>}
        </div>
      </div>

      {/* ── Relatives ──────────────────────────────────────────────────── */}
      <div className={styles.relatives}>
        <RelativesSection title="Parents"  members={parents}  />
        <RelativesSection title="Spouses"  members={spouses}  />
        <RelativesSection title="Children" members={children} />
        <RelativesSection
          title="Siblings"
          members={siblings}
          note="derived from shared parents"
        />
      </div>

      {/* ── Edit modal ─────────────────────────────────────────────────── */}
      <MemberFormModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        onSaved={reload}
        member={member}
      />
    </div>
  )
}
