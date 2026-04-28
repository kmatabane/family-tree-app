import { useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { useAuth } from '../context/AuthContext.jsx'
import styles from './SignIn.module.css'

export default function ConfirmSignUp() {
  const { confirmRegistration } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const prefillEmail = location.state?.email || ''
  const [serverError, setServerError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const { register, handleSubmit, formState: { errors } } = useForm({
    defaultValues: { email: prefillEmail },
  })

  async function onSubmit({ email, code }) {
    setServerError('')
    setSubmitting(true)
    try {
      await confirmRegistration(email, code)
      navigate('/sign-in', { state: { message: 'Account confirmed — please sign in.' } })
    } catch (err) {
      setServerError(err.message || 'Confirmation failed')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className={styles.page}>
      <div className={styles.card}>
        <h1 className={styles.title}>Confirm Account</h1>
        <p style={{ color: '#6b7280', marginBottom: '1.25rem', fontSize: '0.9rem' }}>
          We sent a verification code to your email.
        </p>

        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <div className={styles.field}>
            <label htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              {...register('email', { required: 'Email is required' })}
            />
            {errors.email && <span className={styles.error}>{errors.email.message}</span>}
          </div>

          <div className={styles.field}>
            <label htmlFor="code">Verification Code</label>
            <input
              id="code"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              {...register('code', { required: 'Code is required' })}
            />
            {errors.code && <span className={styles.error}>{errors.code.message}</span>}
          </div>

          {serverError && <p className={styles.serverError}>{serverError}</p>}

          <button type="submit" className={styles.btn} disabled={submitting}>
            {submitting ? 'Confirming…' : 'Confirm Account'}
          </button>
        </form>
      </div>
    </div>
  )
}
