import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import styles from './Layout.module.css'

export default function Layout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  async function handleSignOut() {
    await logout()
    navigate('/sign-in', { replace: true })
  }

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <NavLink to="/" className={styles.brand}>
          Family Tree
        </NavLink>

        <nav className={styles.nav}>
          <NavLink to="/" end className={({ isActive }) => isActive ? styles.active : ''}>
            Home
          </NavLink>
          <NavLink to="/tree" className={({ isActive }) => isActive ? styles.active : ''}>
            Tree View
          </NavLink>
        </nav>

        <div className={styles.userSection}>
          {user && <span className={styles.userEmail}>{user.email}</span>}
          <button className={styles.signOutBtn} onClick={handleSignOut}>
            Sign Out
          </button>
        </div>
      </header>

      <main className={styles.main}>
        <Outlet />
      </main>

      <footer className={styles.footer}>
        <p>&copy; {new Date().getFullYear()} Family Tree App</p>
      </footer>
    </div>
  )
}
