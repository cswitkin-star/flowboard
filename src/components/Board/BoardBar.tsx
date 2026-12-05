import { Link } from 'react-router-dom'
import styles from './BoardBar.module.css'

export default function BoardBar({ name, columns }: { name: string; columns: number }) {
  return (
    <div className={styles.bar}>
      <Link to="/boards" className={styles.crumb}>Boards</Link>
      <span className={styles.sep} aria-hidden="true">/</span>
      <h1 className={styles.name}>{name}</h1>
      <span className={styles.count}>{columns} columns</span>
    </div>
  )
}
