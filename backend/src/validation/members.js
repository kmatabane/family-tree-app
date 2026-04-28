// ISO date: YYYY-MM-DD, validated with a real Date parse so "2024-02-30" is rejected
const ISO_RE = /^\d{4}-\d{2}-\d{2}$/

function isValidDate(str) {
  if (!ISO_RE.test(str)) return false
  const d = new Date(str)
  return !isNaN(d.getTime())
}

/**
 * Validates a member request body.
 * @param {object} body   - raw request body
 * @param {boolean} isUpdate - when true, firstName/lastName are optional
 * @returns {{ errors: Array<{field,message}>, data: object }}
 *   `errors` is empty on success; `data` is the sanitised payload to persist.
 */
export function validateMember(body, isUpdate = false) {
  const errors = []
  const {
    firstName, lastName,
    dateOfBirth, dateOfDeath,
    bio, photoUrl,
  } = body ?? {}

  // ── firstName ──────────────────────────────────────────────────────────────
  if (!isUpdate || firstName !== undefined) {
    if (!firstName || typeof firstName !== 'string' || !firstName.trim()) {
      errors.push({ field: 'firstName', message: 'First name is required' })
    } else if (firstName.trim().length > 100) {
      errors.push({ field: 'firstName', message: 'First name must be 100 characters or fewer' })
    }
  }

  // ── lastName ───────────────────────────────────────────────────────────────
  if (!isUpdate || lastName !== undefined) {
    if (!lastName || typeof lastName !== 'string' || !lastName.trim()) {
      errors.push({ field: 'lastName', message: 'Last name is required' })
    } else if (lastName.trim().length > 100) {
      errors.push({ field: 'lastName', message: 'Last name must be 100 characters or fewer' })
    }
  }

  // ── dateOfBirth ────────────────────────────────────────────────────────────
  const dobPresent = dateOfBirth !== undefined && dateOfBirth !== '' && dateOfBirth !== null
  if (dobPresent && !isValidDate(dateOfBirth)) {
    errors.push({ field: 'dateOfBirth', message: 'Date of birth must be a valid date (YYYY-MM-DD)' })
  }

  // ── dateOfDeath ────────────────────────────────────────────────────────────
  const dodPresent = dateOfDeath !== undefined && dateOfDeath !== '' && dateOfDeath !== null
  if (dodPresent) {
    if (!isValidDate(dateOfDeath)) {
      errors.push({ field: 'dateOfDeath', message: 'Date of death must be a valid date (YYYY-MM-DD)' })
    } else if (dobPresent && isValidDate(dateOfBirth) && dateOfDeath < dateOfBirth) {
      errors.push({ field: 'dateOfDeath', message: 'Date of death must be on or after date of birth' })
    }
  }

  // ── bio ────────────────────────────────────────────────────────────────────
  if (bio !== undefined && bio !== null && bio !== '') {
    if (typeof bio !== 'string') {
      errors.push({ field: 'bio', message: 'Bio must be a string' })
    } else if (bio.length > 1000) {
      errors.push({ field: 'bio', message: 'Bio must be 1000 characters or fewer' })
    }
  }

  // ── photoUrl ───────────────────────────────────────────────────────────────
  if (photoUrl !== undefined && photoUrl !== null && photoUrl !== '') {
    if (typeof photoUrl !== 'string') {
      errors.push({ field: 'photoUrl', message: 'Photo URL must be a string' })
    } else if (photoUrl.length > 2048) {
      errors.push({ field: 'photoUrl', message: 'Photo URL must be 2048 characters or fewer' })
    }
  }

  // ── Build sanitised payload ────────────────────────────────────────────────
  // Picks only known fields so no extra keys reach the DB.
  const data = {}
  if (firstName  !== undefined) data.firstName  = typeof firstName  === 'string' ? firstName.trim()  : firstName
  if (lastName   !== undefined) data.lastName   = typeof lastName   === 'string' ? lastName.trim()   : lastName
  if (dateOfBirth !== undefined) data.dateOfBirth = dobPresent ? dateOfBirth : null
  if (dateOfDeath !== undefined) data.dateOfDeath = dodPresent ? dateOfDeath : null
  if (bio        !== undefined) data.bio        = (bio && bio.trim()) ? bio.trim() : null
  if (photoUrl   !== undefined) data.photoUrl   = (photoUrl && photoUrl.trim()) ? photoUrl.trim() : null

  return { errors, data }
}
