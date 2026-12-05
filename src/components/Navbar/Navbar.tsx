import { Link } from 'react-router-dom'
import { Avatar, Button, Logo } from '../../ui'
import { supabase } from '../../supabase'
import { useTheme } from '../../useTheme'
import styles from './Navbar.module.css'

export default function Navbar({ email }: { email: string }) {
  const { theme, toggle } = useTheme()
  return (
    <header className={styles.navbar}>
      <nav className={styles.left} aria-label="Primary">
        <Link to="/" className={styles.brand}>
          <Logo />
          <span className={styles.brandText}>FlowBoard</span>
        </Link>
        <Link to="/" className={styles.link}>Boards</Link>
      </nav>
      <div className={styles.right}>
        <Button variant="ghost" className={styles.themeBtn} onClick={toggle} aria-label="Toggle dark mode">
          {theme === 'dark' ? '☀️' : '🌙'}
        </Button>
        <Avatar name={email} />
        <button type="button" className={styles.signOut} onClick={() => void supabase.auth.signOut()}>
          Sign out
        </button>
      </div>
    </header>
  )
}
