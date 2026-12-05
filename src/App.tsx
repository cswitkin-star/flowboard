import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './supabase'
import Auth from './components/Auth/Auth'
import Navbar from './components/Navbar/Navbar'

const ResetPassword = lazy(() => import('./components/Auth/ResetPassword'))
const BoardsPage = lazy(() => import('./pages/BoardsPage'))
const BoardPage = lazy(() => import('./pages/BoardPage'))

const Loading = () => <main id="main"><p role="status" style={{ padding: 'var(--space-6)' }}>Loading…</p></main>

export default function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [ready, setReady] = useState(false)
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const firstRender = useRef(true)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setReady(true)
    })
    const { data } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s)
      if (event === 'PASSWORD_RECOVERY') navigate('/reset-password', { replace: true })
    })
    return () => data.subscription.unsubscribe()
  }, [navigate])

  // After navigating, move focus to the new page's heading so keyboard and screen-reader users
  // land at the top of the new content instead of staying on the (now gone) link (WCAG 2.4.3).
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false
      return
    }
    const target = document.querySelector<HTMLElement>('main h1') ?? document.getElementById('main')
    if (target) {
      target.tabIndex = -1
      target.focus({ preventScroll: true })
    }
  }, [pathname])

  if (!ready) return <Loading />

  if (!session)
    return (
      <Routes>
        <Route path="/login" element={<Auth />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    )

  return (
    <>
      <a
        className="skip-link"
        href="#main"
        onClick={(e) => {
          e.preventDefault()
          document.getElementById('main')?.focus()
        }}
      >
        Skip to main content
      </a>
      <Navbar email={session.user.email ?? ''} />
      <Suspense fallback={<Loading />}>
        <Routes>
          <Route path="/boards" element={<BoardsPage />} />
          <Route path="/boards/:boardId" element={<BoardPage />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/login" element={<Navigate to="/boards" replace />} />
          <Route path="*" element={<Navigate to="/boards" replace />} />
        </Routes>
      </Suspense>
    </>
  )
}
