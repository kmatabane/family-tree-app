import { Link } from 'react-router-dom'
import styles from './Home.module.css'

export default function Home() {
  return (
    <div className={styles.container}>
      <section className={styles.hero}>
        <h1>Your Family Tree</h1>
        <p>Explore, add, and connect generations of your family history in one place.</p>
        <Link to="/tree" className={styles.cta}>
          View Family Tree
        </Link>
      </section>

      <section className={styles.features}>
        <div className={styles.feature}>
          <h3>Interactive Visualization</h3>
          <p>Navigate your family tree with an intuitive, zoomable graph view.</p>
        </div>
        <div className={styles.feature}>
          <h3>Rich Profiles</h3>
          <p>Add photos, dates, biographies, and relationships for every member.</p>
        </div>
        <div className={styles.feature}>
          <h3>Family Connections</h3>
          <p>Define parent, child, and spouse relationships with ease.</p>
        </div>
      </section>
    </div>
  )
}
