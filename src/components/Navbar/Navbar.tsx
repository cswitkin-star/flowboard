import { Link } from 'react-router-dom'
import { Avatar, Button, Logo } from '../../ui'
import { supabase } from '../../supabase'
import { useTheme } from '../../useTheme'
import styles from './Navbar.module.css'

const SunIcon = () => (
  <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
  </svg>
)
const MoonIcon = () => (
  <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
  </svg>
)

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
        <Button variant="ghost" className={styles.themeBtn} onClick={toggle} aria-label="Dark mode" aria-pressed={theme === 'dark'}>
          {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
        </Button>
        <Avatar name={email} />
        <span className="sr-only">Signed in as {email}</span>
        <button type="button" className={styles.signOut} onClick={() => void supabase.auth.signOut()}>
          Sign out
        </button>
      </div>
    </header>
  )
}
