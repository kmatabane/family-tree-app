import { useEffect, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import Modal from './Modal'
import { membersApi, photosApi } from '../utils/api'
import styles from './MemberFormModal.module.css'

const EMPTY = {
  firstName: '', lastName: '',
  dateOfBirth: '', dateOfDeath: '',
  bio: '', photoUrl: '',
}

function toFormValues(member) {
  return {
    firstName:   member.firstName   || '',
    lastName:    member.lastName    || '',
    dateOfBirth: member.dateOfBirth || '',
    dateOfDeath: member.dateOfDeath || '',
    bio:         member.bio         || '',
    photoUrl:    member.photoUrl    || '',
  }
}

export default function MemberFormModal({ open, onClose, onSaved, member }) {
  const isEdit = Boolean(member)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [submitting, setSubmitting]       = useState(false)
  const [serverError, setServerError]     = useState(null)

  const photoInputRef  = useRef(null)
  const objectUrlRef   = useRef(null)
  const [uploading, setUploading]       = useState(false)
  const [uploadError, setUploadError]   = useState(null)

  const {
    register, handleSubmit, reset, setValue, watch, getValues,
    formState: { errors },
  } = useForm({ defaultValues: EMPTY })

  // Reset form whenever the modal opens
  useEffect(() => {
    if (!open) return
    setConfirmDelete(false)
    setServerError(null)
    setUploadError(null)
    reset(isEdit ? toFormValues(member) : EMPTY)
  }, [open, member, isEdit, reset])

  // Revoke any local object URL when the modal closes to free memory
  useEffect(() => {
    if (!open && objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current)
      objectUrlRef.current = null
    }
  }, [open])

  const photoUrl = watch('photoUrl')

  async function handlePhotoChange(e) {
    const file = e.target.files?.[0]
    if (!file) return

    // Show local preview instantly while the upload is in-flight
    if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current)
    const preview = URL.createObjectURL(file)
    objectUrlRef.current = preview
    setValue('photoUrl', preview, { shouldDirty: true })

    setUploading(true)
    setUploadError(null)
    try {
      const { uploadUrl, objectUrl } = await photosApi.presign(
        file.name,
        file.type,
        member?.id || '',
      )
      // PUT directly to S3 — no auth header needed, URL is pre-signed
      const res = await fetch(uploadUrl, {
        method: 'PUT',
        body: file,
        headers: { 'Content-Type': file.type },
      })
      if (!res.ok) throw new Error(`S3 upload failed (${res.status})`)

      // Swap preview for the permanent S3 URL
      URL.revokeObjectURL(objectUrlRef.current)
      objectUrlRef.current = null
      setValue('photoUrl', objectUrl, { shouldDirty: true })
    } catch (err) {
      setUploadError(err.message || 'Photo upload failed — please try again')
      // Leave preview in place so the user can see what they picked
    } finally {
      setUploading(false)
    }
  }

  async function onSubmit(data) {
    setSubmitting(true)
    setServerError(null)
    try {
      const payload = { ...data }
      if (!payload.dateOfDeath) delete payload.dateOfDeath
      if (!payload.bio)         delete payload.bio
      if (!payload.photoUrl)    delete payload.photoUrl

      if (isEdit) {
        await membersApi.update(member.id, payload)
      } else {
        await membersApi.create(payload)
      }
      onSaved()
      onClose()
    } catch (err) {
      setServerError(err.response?.data?.error || err.message || 'Something went wrong')
      setSubmitting(false)
    }
  }

  async function handleDelete() {
    if (!confirmDelete) { setConfirmDelete(true); return }
    setSubmitting(true)
    try {
      await membersApi.delete(member.id)
      onSaved()
      onClose()
    } catch (err) {
      setServerError(err.response?.data?.error || err.message || 'Delete failed')
      setSubmitting(false)
    }
  }

  const title = isEdit
    ? `Edit — ${member.firstName} ${member.lastName}`
    : 'Add Family Member'

  return (
    <Modal open={open} onClose={onClose} title={title}>
      <form onSubmit={handleSubmit(onSubmit)} noValidate>

        {/* ── Photo upload ─────────────────────────────── */}
        <div className={styles.photoSection}>
          <button
            type="button"
            className={styles.photoPreview}
            onClick={() => !uploading && photoInputRef.current?.click()}
            aria-label="Upload photo"
            disabled={uploading}
          >
            {photoUrl
              ? <img src={photoUrl} alt="preview" className={`${styles.photoImg} ${uploading ? styles.photoUploading : ''}`} />
              : <span className={styles.photoIcon} aria-hidden>📷</span>
            }
            {uploading && <span className={styles.photoSpinner} aria-label="Uploading…" />}
          </button>
          <div className={styles.photoMeta}>
            <button
              type="button"
              className={styles.photoLink}
              onClick={() => !uploading && photoInputRef.current?.click()}
              disabled={uploading}
            >
              {uploading ? 'Uploading…' : photoUrl ? 'Change photo' : 'Upload photo'}
            </button>
            <span className={styles.photoHint}>JPG, PNG or WebP · max 5 MB</span>
            {uploadError && <span className={styles.uploadError}>{uploadError}</span>}
            <input
              ref={photoInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handlePhotoChange}
              style={{ display: 'none' }}
              aria-hidden="true"
            />
          </div>
        </div>

        {/* ── Name row ─────────────────────────────────── */}
        <div className={styles.row}>
          <Field label="First name" required error={errors.firstName?.message}>
            <input
              className={inputCls(errors.firstName)}
              {...register('firstName', { required: 'Required' })}
              placeholder="e.g. Robert"
              autoComplete="given-name"
            />
          </Field>
          <Field label="Last name" required error={errors.lastName?.message}>
            <input
              className={inputCls(errors.lastName)}
              {...register('lastName', { required: 'Required' })}
              placeholder="e.g. Smith"
              autoComplete="family-name"
            />
          </Field>
        </div>

        {/* ── Date row ─────────────────────────────────── */}
        <div className={styles.row}>
          <Field label="Date of birth" error={errors.dateOfBirth?.message}>
            <input
              type="date"
              className={inputCls(errors.dateOfBirth)}
              {...register('dateOfBirth')}
            />
          </Field>
          <Field label="Date of death" error={errors.dateOfDeath?.message}>
            <input
              type="date"
              className={inputCls(errors.dateOfDeath)}
              {...register('dateOfDeath', {
                validate: (val) => {
                  if (!val) return true
                  const dob = getValues('dateOfBirth')
                  if (dob && val < dob) return 'Must be after date of birth'
                  return true
                },
              })}
            />
          </Field>
        </div>

        {/* ── Bio ──────────────────────────────────────── */}
        <Field label="Bio" error={errors.bio?.message}>
          <textarea
            className={`${styles.input} ${styles.textarea}`}
            rows={4}
            placeholder="A short biography…"
            {...register('bio', {
              maxLength: { value: 1000, message: 'Max 1 000 characters' },
            })}
          />
        </Field>

        {/* ── Server error ─────────────────────────────── */}
        {serverError && (
          <p className={styles.serverError} role="alert">{serverError}</p>
        )}

        {/* ── Footer ───────────────────────────────────── */}
        <div className={styles.footer}>
          <div className={styles.footerLeft}>
            {isEdit && !confirmDelete && (
              <button
                type="button"
                className={styles.deleteBtn}
                onClick={handleDelete}
                disabled={submitting}
              >
                Delete member
              </button>
            )}
            {isEdit && confirmDelete && (
              <span className={styles.confirmRow}>
                <span className={styles.confirmMsg}>Are you sure?</span>
                <button
                  type="button"
                  className={styles.confirmYes}
                  onClick={handleDelete}
                  disabled={submitting}
                >
                  {submitting ? 'Deleting…' : 'Yes, delete'}
                </button>
                <button
                  type="button"
                  className={styles.confirmNo}
                  onClick={() => setConfirmDelete(false)}
                  disabled={submitting}
                >
                  Cancel
                </button>
              </span>
            )}
          </div>

          <div className={styles.footerRight}>
            <button
              type="button"
              className={styles.cancelBtn}
              onClick={onClose}
              disabled={submitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className={styles.saveBtn}
              disabled={submitting || uploading}
            >
              {submitting ? 'Saving…' : isEdit ? 'Save changes' : 'Add member'}
            </button>
          </div>
        </div>

      </form>
    </Modal>
  )
}

// ── Small helpers ────────────────────────────────────────────────────────────

function inputCls(error) {
  return `${styles.input} ${error ? styles.inputError : ''}`
}

function Field({ label, required, error, children }) {
  return (
    <div className={styles.field}>
      <label className={styles.label}>
        {label}{required && <span className={styles.required}> *</span>}
      </label>
      {children}
      {error && <span className={styles.errorMsg} role="alert">{error}</span>}
    </div>
  )
}
