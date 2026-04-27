import { Outlet, NavLink } from 'react-router-dom'
import styles from './Layout.module.css'

export default function Layout() {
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
