import { useEffect, useState } from 'react'
import Modal from './Modal'
import { relationshipsApi } from '../utils/api'
import styles from './RelationshipFormModal.module.css'

const REL_TYPES = [
  { value: 'parent', label: 'is parent of' },
  { value: 'spouse', label: 'is spouse of' },
]

/** Returns an error string if the proposed relationship is invalid, otherwise null. */
function clientValidate(fromId, relType, toId, relationships) {
  if (!fromId || !toId) return null // nothing to validate yet

  if (fromId === toId) return 'A member cannot be related to themselves.'

  for (const r of relationships) {
    // Normalise stored "child" to "parent" so comparisons are direction-agnostic
    const rType  = r.type === 'child' ? 'parent' : r.type
    const rFrom  = r.type === 'child' ? r.toId   : r.fromId
    const rTo    = r.type === 'child' ? r.fromId  : r.toId

    if (relType === 'spouse') {
      const samePair =
        (rFrom === fromId && rTo === toId) ||
        (rFrom === toId   && rTo === fromId)
      if (rType === 'spouse' && samePair) {
        return 'A spouse relationship already exists between these two members.'
      }
    } else {
      // parent
      if (rType === 'parent' && rFrom === fromId && rTo === toId) {
        return 'This parent → child relationship already exists.'
      }
      if (rType === 'parent' && rFrom === toId && rTo === fromId) {
        return 'This would create a circular parent relationship.'
      }
    }
  }
  return null
}

function memberLabel(m) {
  return `${m.firstName} ${m.lastName}`
}

function sortedMembers(members) {
  return [...members].sort((a, b) => memberLabel(a).localeCompare(memberLabel(b)))
}

export default function RelationshipFormModal({ open, onClose, onSaved, members, relationships }) {
  const [fromId,  setFromId]  = useState('')
  const [relType, setRelType] = useState('parent')
  const [toId,    setToId]    = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [serverError, setServerError] = useState(null)

  // Reset form when modal opens
  useEffect(() => {
    if (open) {
      setFromId('')
      setRelType('parent')
      setToId('')
      setServerError(null)
    }
  }, [open])

  const sorted = sortedMembers(members)

  // Real-time client validation
  const validationError = clientValidate(fromId, relType, toId, relationships)

  // If Member A is switched, clear B if it's now the same
  function handleFromChange(e) {
    const val = e.target.value
    setFromId(val)
    if (val === toId) setToId('')
    setServerError(null)
  }

  function handleRelTypeChange(e) {
    setRelType(e.target.value)
    setServerError(null)
  }

  function handleToChange(e) {
    setToId(e.target.value)
    setServerError(null)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (validationError) return
    setSubmitting(true)
    setServerError(null)
    try {
      const rel = await relationshipsApi.create({ fromId, toId, type: relType })
      onSaved(rel)
      onClose()
    } catch (err) {
      setServerError(err.response?.data?.error || err.message || 'Something went wrong')
      setSubmitting(false)
    }
  }

  const canSubmit = fromId && toId && fromId !== toId && !validationError && !submitting

  // Human-readable preview of the relationship that will be created
  const fromMember = members.find((m) => m.id === fromId)
  const toMember   = members.find((m) => m.id === toId)
  const preview    = fromMember && toMember
    ? `"${memberLabel(fromMember)} ${REL_TYPES.find(t => t.value === relType)?.label} ${memberLabel(toMember)}"`
    : null

  return (
    <Modal open={open} onClose={onClose} title="Add Relationship" width={480}>
      <form onSubmit={handleSubmit} noValidate>

        {/* ── Sentence-style selectors ──────────────────── */}
        <div className={styles.sentence}>
          {/* Member A */}
          <select
            className={styles.select}
            value={fromId}
            onChange={handleFromChange}
            required
            aria-label="First member"
          >
            <option value="">Select member…</option>
            {sorted.map((m) => (
              <option key={m.id} value={m.id}>{memberLabel(m)}</option>
            ))}
          </select>

          {/* Relationship type */}
          <select
            className={`${styles.select} ${styles.relSelect}`}
            value={relType}
            onChange={handleRelTypeChange}
            aria-label="Relationship type"
          >
            {REL_TYPES.map(({ value, label }) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>

          {/* Member B — excludes Member A */}
          <select
            className={styles.select}
            value={toId}
            onChange={handleToChange}
            required
            aria-label="Second member"
          >
            <option value="">Select member…</option>
            {sorted
              .filter((m) => m.id !== fromId)
              .map((m) => (
                <option key={m.id} value={m.id}>{memberLabel(m)}</option>
              ))}
          </select>
        </div>

        {/* ── Preview ───────────────────────────────────── */}
        {preview && !validationError && (
          <p className={styles.preview}>{preview}</p>
        )}

        {/* ── Validation / server errors ────────────────── */}
        {(validationError || serverError) && (
          <p className={styles.error} role="alert">
            {validationError || serverError}
          </p>
        )}

        {/* ── Type legend ───────────────────────────────── */}
        <div className={styles.legend}>
          <span className={styles.legendItem}>
            <span className={styles.lineParent} aria-hidden /> parent → child
          </span>
          <span className={styles.legendItem}>
            <span className={styles.lineSpouse} aria-hidden /> spouse
          </span>
        </div>

        {/* ── Footer ───────────────────────────────────── */}
        <div className={styles.footer}>
          <button type="button" className={styles.cancelBtn} onClick={onClose} disabled={submitting}>
            Cancel
          </button>
          <button type="submit" className={styles.saveBtn} disabled={!canSubmit}>
            {submitting ? 'Saving…' : 'Add relationship'}
          </button>
        </div>

      </form>
    </Modal>
  )
}
