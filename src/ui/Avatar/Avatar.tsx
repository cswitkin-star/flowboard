import styles from './Avatar.module.css'

export default function Avatar({ name }: { name: string }) {
  return <span className={styles.avatar} aria-hidden="true">{(name.trim()[0] ?? 'U').toUpperCase()}</span>
}
