
import { motion } from 'motion/react'
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  Circle,
  Layers3,
  Menu,
  Plus,
  Search,
  Sparkles,
  Target,
  Users,
  Zap,
  Bell,
  CalendarDays,
  MoreHorizontal,
  Activity,
} from 'lucide-react'
import { useEffect, useState, type FormEvent, type CSSProperties } from 'react'
import { supabase } from './lib/supabase'
import './App.css'
import Dashboard from './pages/Dashboard'
import AcceptInvitation from './components/AcceptInvitation'

const tasks = [
  {
    title: 'Redesign onboarding experience',
    project: 'Product Design',
    priority: 'High',
    color: 'purple',
    status: 'In progress',
  },
  {
    title: 'Launch marketing website',
    project: 'Marketing',
    priority: 'Medium',
    color: 'blue',
    status: 'In review',
  },
  {
    title: 'Implement authentication flow',
    project: 'Engineering',
    priority: 'High',
    color: 'pink',
    status: 'In progress',
  },
]

const projects = [
  { name: 'Website redesign', progress: 78, color: '#a78bfa' },
  { name: 'Mobile application', progress: 46, color: '#67e8f9' },
  { name: 'Growth campaign', progress: 91, color: '#34d399' },
]

function DashboardPreview() {
  return (
    <motion.div
      className="dashboard-window"
      initial={{ opacity: 0, y: 60, scale: 0.94 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 1, delay: 0.3, ease: 'easeOut' }}
    >
      <div className="dashboard-topbar">
        <div className="window-dots">
          <span />
          <span />
          <span />
        </div>
        <div className="window-title">orbit.workspace</div>
        <div className="window-actions">
          <Search size={14} />
          <Bell size={14} />
        </div>
      </div>

      <div className="dashboard-content">
        <aside className="preview-sidebar">
          <div className="preview-brand">
            <div className="brand-symbol small">
              <span />
              <span />
            </div>
            <span>orbit</span>
          </div>

          <div className="preview-nav-label">WORKSPACE</div>
          <div className="preview-nav active">
            <Layers3 size={15} />
            <span>Overview</span>
          </div>
          <div className="preview-nav">
            <Target size={15} />
            <span>Projects</span>
          </div>
          <div className="preview-nav">
            <CalendarDays size={15} />
            <span>My tasks</span>
          </div>
          <div className="preview-nav">
            <Users size={15} />
            <span>Team</span>
          </div>

          <div className="preview-nav-label second">YOUR PROJECTS</div>
          <div className="preview-project">
            <span className="project-dot purple-dot" />
            Website redesign
          </div>
          <div className="preview-project">
            <span className="project-dot blue-dot" />
            Mobile app
          </div>
          <div className="preview-project">
            <span className="project-dot green-dot" />
            Marketing
          </div>
        </aside>

        <main className="preview-main">
          <div className="preview-greeting">
            <div>
              <div className="preview-date">MONDAY, DECEMBER 01</div>
              <h3>Good morning, Alex <span>✦</span></h3>
              <p>Here's what's happening across your workspace.</p>
            </div>
            <button className="preview-create">
              <Plus size={14} /> New task
            </button>
          </div>

          <div className="preview-stats">
            <div className="preview-stat">
              <span className="stat-label">Total tasks</span>
              <div className="stat-number">128 <span className="stat-trend">↗ 12%</span></div>
              <div className="stat-icon purple-stat"><Layers3 size={14} /></div>
            </div>
            <div className="preview-stat">
              <span className="stat-label">Completed</span>
              <div className="stat-number">84 <span className="stat-trend">↗ 8%</span></div>
              <div className="stat-icon green-stat"><Check size={14} /></div>
            </div>
            <div className="preview-stat">
              <span className="stat-label">Team members</span>
              <div className="stat-number">12</div>
              <div className="stat-icon blue-stat"><Users size={14} /></div>
            </div>
          </div>

          <div className="preview-grid">
            <div className="preview-panel task-panel">
              <div className="panel-heading">
                <div>
                  <h4>Today's priorities</h4>
                  <span>Stay focused on what matters</span>
                </div>
                <MoreHorizontal size={17} />
              </div>

              {tasks.map((task, index) => (
                <motion.div
                  className="preview-task"
                  key={task.title}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.9 + index * 0.15 }}
                >
                  <Circle size={14} className={`task-circle ${task.color}`} />
                  <div className="task-info">
                    <div className="task-title">{task.title}</div>
                    <div className="task-project">{task.project}</div>
                  </div>
                  <span className={`task-badge ${task.color}`}>{task.priority}</span>
                </motion.div>
              ))}
            </div>

            <div className="preview-panel projects-panel">
              <div className="panel-heading">
                <div>
                  <h4>Project progress</h4>
                  <span>Your team's momentum</span>
                </div>
                <ArrowUpRight size={17} />
              </div>

              {projects.map((project, index) => (
                <div className="project-progress" key={project.name}>
                  <div className="project-progress-head">
                    <span>{project.name}</span>
                    <span>{project.progress}%</span>
                  </div>
                  <div className="progress-track">
                    <motion.div
                      className="progress-fill"
                      style={{ background: project.color }}
                      initial={{ width: 0 }}
                      animate={{ width: `${project.progress}%` }}
                      transition={{ duration: 1.2, delay: 1 + index * 0.2 }}
                    />
                  </div>
                </div>
              ))}

              <div className="preview-activity">
                <div className="activity-avatar">JD</div>
                <div>
                  <span className="activity-text">Jordan completed a task</span>
                  <span className="activity-time">4 minutes ago</span>
                </div>
                <Check size={14} className="activity-check" />
              </div>
            </div>
          </div>
        </main>
      </div>
    </motion.div>
  )
}

function App() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [currentPage, setCurrentPage] = useState('landing')
  const [authMode, setAuthMode] = useState<'login' | 'signup' | null>(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [authLoading, setAuthLoading] = useState(false)
  const [authError, setAuthError] = useState('')
  const [authMessage, setAuthMessage] = useState('')
  const [userEmail, setUserEmail] = useState<string | null>(null)
  const [userId, setUserId] = useState<string | null>(null)
  const [profileStatus, setProfileStatus] = useState<'checking' | 'complete' | 'missing'>('checking')
  const [profileName, setProfileName] = useState('')
  const [profileSaving, setProfileSaving] = useState(false)

  // Initialize authentication once and avoid restarting profile checks
  // when Supabase emits another SIGNED_IN event for the same user.
  useEffect(() => {
    let mounted = true
    let activeUserId: string | null = null

    const applySession = (session: Awaited<ReturnType<typeof supabase.auth.getSession>>['data']['session']) => {
      if (!mounted) return

      if (session) {
        const nextUserId = session.user.id

        setUserEmail(session.user.email ?? null)
        setAuthMode(null)
        setCurrentPage('dashboard')

        if (activeUserId !== nextUserId) {
          activeUserId = nextUserId
          setUserId(nextUserId)
          setProfileName('')
          setAuthError('')
          setProfileStatus('checking')
        }
      } else {
        activeUserId = null
        setUserEmail(null)
        setUserId(null)
        setProfileName('')
        setProfileStatus('checking')
        setCurrentPage('landing')
      }
    }

    supabase.auth.getSession().then(({ data, error }) => {
      if (!mounted) return

      if (error) {
        setAuthError(error.message)
        return
      }

      applySession(data.session)
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return

      if (event === 'SIGNED_OUT') {
        activeUserId = null
        setUserEmail(null)
        setUserId(null)
        setProfileStatus('checking')
        setProfileName('')
        setCurrentPage('landing')
        setAuthMode(null)
        return
      }

      if (session) {
        applySession(session)
      }
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [])

  // Fetch the profile only when the authenticated user actually changes.
  useEffect(() => {
    if (!userId) return

    let cancelled = false

    const loadProfile = async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('full_name')
        .eq('id', userId)
        .maybeSingle()

      if (cancelled) return

      if (error) {
        setAuthError(`Unable to load your profile: ${error.message}`)
        setProfileStatus('missing')
        return
      }

      const existingName = data?.full_name?.trim() ?? ''

      if (existingName) {
        setProfileName(existingName)
        setProfileStatus('complete')
      } else {
        setProfileName('')
        setProfileStatus('missing')
      }
    }

    loadProfile()

    return () => {
      cancelled = true
    }
  }, [userId])

  // Save the name through the authenticated backend route.
  const handleProfileSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setAuthError('')

    const cleanName = profileName.trim()

    if (!userId) {
      setAuthError('Your session could not be found. Please log in again.')
      return
    }

    if (cleanName.length < 2) {
      setAuthError('Please enter your full name (at least 2 characters).')
      return
    }

    setProfileSaving(true)

    try {
      const { data: sessionData, error: sessionError } =
        await supabase.auth.getSession()

      if (sessionError) throw sessionError

      const token = sessionData.session?.access_token

      if (!token) {
        throw new Error('Your login session has expired. Please log in again.')
      }

      const apiUrl = import.meta.env.VITE_API_URL?.replace(/\/+$/, '')

      if (!apiUrl) {
        throw new Error('Backend API URL is not configured.')
      }

      const response = await fetch(`${apiUrl}/api/profile`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ fullName: cleanName }),
      })

      const result = await response.json()

      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Unable to save your name.')
      }

      setProfileName(result.fullName || cleanName)
      setProfileStatus('complete')
      setAuthError('')
    } catch (error) {
      setAuthError(
        error instanceof Error
          ? error.message
          : 'Unable to save your name. Please try again.'
      )
    } finally {
      setProfileSaving(false)
    }
  }

  const openAuth = (mode: 'login' | 'signup') => {
    setAuthError('')
    setAuthMessage('')
    setPassword('')
    setAuthMode(mode)
  }

  const handleAuth = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setAuthError('')
    setAuthMessage('')
    setAuthLoading(true)

    try {
      if (authMode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { data: { full_name: fullName.trim() } },
        })

        if (error) throw error

        if (data.session) {
          setUserEmail(data.user?.email ?? email)
          setUserId(data.user?.id ?? null)
          setProfileStatus('checking')
          setCurrentPage('dashboard')
          setAuthMode(null)
        } else {
          setAuthMessage('Account created! Check your email for the confirmation link, then log in.')
          setAuthMode('login')
        }
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        })

        if (error) throw error

        setUserEmail(data.user.email ?? email)
        setUserId(data.user.id)
        setProfileStatus('checking')
        setCurrentPage('dashboard')
        setAuthMode(null)
      }
    } catch (error) {
      setAuthError(
        error instanceof Error
          ? error.message
          : 'Something went wrong. Please try again.'
      )
    } finally {
      setAuthLoading(false)
    }
  }

  const handleLogout = async () => {
    const { error } = await supabase.auth.signOut()

    if (error) {
      setAuthError(error.message)
      return
    }

    setUserEmail(null)
    setUserId(null)
    setProfileStatus('checking')
    setProfileName('')
    setCurrentPage('landing')
    setAuthMode(null)
  }

  if (window.location.pathname === '/accept-invitation') {
    return <AcceptInvitation />
  }

  if (currentPage === 'dashboard') {
    if (profileStatus === 'checking') {
      return (
        <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', background: '#09090f', color: '#f8f7ff', fontFamily: 'inherit' }}>
          Checking your Orbit profile...
        </div>
      )
    }

    if (profileStatus === 'missing') {
      return (
        <main style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 20, background: 'radial-gradient(circle at top, #211735, #09090f 60%)', color: '#f8f7ff' }}>
          <section style={{ width: 'min(100%, 440px)', padding: 32, border: '1px solid rgba(167, 139, 250, 0.28)', borderRadius: 22, background: 'linear-gradient(145deg, #171323, #0c0b14)', boxShadow: '0 25px 90px rgba(0,0,0,.45)' }}>
            <div className="orbit-logo">
              <div className="brand-symbol"><span /><span /></div>
              <span className="brand-name">orbit</span>
            </div>

            <h1 style={{ margin: '28px 0 8px', fontSize: 27 }}>Welcome to your workspace</h1>

            <p style={{ margin: '0 0 22px', color: '#aaa3bd', fontSize: 14, lineHeight: 1.6 }}>
              Before you continue, tell your teammates what to call you.
            </p>

            <form onSubmit={handleProfileSave} style={{ display: 'grid', gap: 14 }}>
              <label htmlFor="orbit-profile-name" style={{ color: '#d8d5e7', fontSize: 13 }}>
                Your full name
              </label>

              <input
                id="orbit-profile-name"
                type="text"
                value={profileName}
                onChange={(event) => setProfileName(event.target.value)}
                placeholder="Enter your full name"
                autoComplete="name"
                required
                minLength={2}
                style={authInputStyle}
              />

              {authError && (
                <p role="alert" style={{ margin: 0, color: '#fda4af', fontSize: 13 }}>
                  {authError}
                </p>
              )}

              <button
                type="submit"
                disabled={profileSaving}
                className="primary-button"
                style={{ width: '100%', justifyContent: 'center', marginTop: 5, opacity: profileSaving ? 0.7 : 1 }}
              >
                {profileSaving ? 'Saving...' : 'Continue to Orbit'}
                <ArrowRight size={16} />
              </button>
            </form>

            <button
              onClick={handleLogout}
              style={{ marginTop: 18, border: 0, background: 'transparent', color: '#aaa3bd', cursor: 'pointer' }}
            >
              Log out
            </button>
          </section>
        </main>
      )
    }

    return (
      <div>
        <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 14, padding: '10px 24px', background: '#09090f', color: '#d8d5e7', fontSize: 13 }}>
          <span>{profileName || userEmail}</span>
          <button
            onClick={handleLogout}
            style={{ border: '1px solid #51466f', borderRadius: 9, padding: '8px 13px', background: '#171323', color: '#fff', cursor: 'pointer' }}
          >
            Log out
          </button>
        </div>
        <Dashboard />
      </div>
    )
  }

  return (
    <>
      {authMode && (
        <div
          role="presentation"
          onClick={() => setAuthMode(null)}
          style={{ position: 'fixed', inset: 0, zIndex: 1000, display: 'grid', placeItems: 'center', padding: 20, background: 'rgba(3, 3, 10, 0.78)', backdropFilter: 'blur(12px)' }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="orbit-auth-title"
            onClick={(event) => event.stopPropagation()}
            style={{ width: 'min(100%, 430px)', padding: 32, border: '1px solid rgba(167, 139, 250, 0.28)', borderRadius: 22, background: 'linear-gradient(145deg, #171323, #0c0b14)', color: '#f8f7ff', boxShadow: '0 25px 90px rgba(0,0,0,.55)' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div className="orbit-logo">
                <div className="brand-symbol"><span /><span /></div>
                <span className="brand-name">orbit</span>
              </div>

              <button
                type="button"
                onClick={() => setAuthMode(null)}
                aria-label="Close authentication"
                style={{ background: 'transparent', border: 0, color: '#aaa3bd', fontSize: 24, cursor: 'pointer' }}
              >
                ×
              </button>
            </div>

            <h2 id="orbit-auth-title" style={{ margin: '28px 0 8px', fontSize: 27 }}>
              {authMode === 'signup' ? 'Create your account' : 'Welcome back'}
            </h2>

            <p style={{ margin: '0 0 24px', color: '#aaa3bd', fontSize: 14 }}>
              {authMode === 'signup'
                ? 'Start bringing your work together in Orbit.'
                : 'Log in to continue to your Orbit workspace.'}
            </p>

            <form onSubmit={handleAuth} style={{ display: 'grid', gap: 14 }}>
              {authMode === 'signup' && (
                <input
                  type="text"
                  value={fullName}
                  onChange={(event) => setFullName(event.target.value)}
                  placeholder="Full name"
                  autoComplete="name"
                  required
                  style={authInputStyle}
                />
              )}

              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="Email address"
                autoComplete="email"
                required
                style={authInputStyle}
              />

              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Password (at least 6 characters)"
                autoComplete={authMode === 'signup' ? 'new-password' : 'current-password'}
                minLength={6}
                required
                style={authInputStyle}
              />

              {authError && (
                <p role="alert" style={{ margin: 0, color: '#fda4af', fontSize: 13 }}>
                  {authError}
                </p>
              )}

              {authMessage && (
                <p role="status" style={{ margin: 0, color: '#86efac', fontSize: 13 }}>
                  {authMessage}
                </p>
              )}

              <button
                type="submit"
                disabled={authLoading}
                className="primary-button"
                style={{ width: '100%', justifyContent: 'center', marginTop: 5, opacity: authLoading ? 0.7 : 1 }}
              >
                {authLoading ? 'Please wait...' : authMode === 'signup' ? 'Create account' : 'Log in'}
                <ArrowRight size={16} />
              </button>
            </form>

            <p style={{ margin: '22px 0 0', textAlign: 'center', color: '#aaa3bd', fontSize: 13 }}>
              {authMode === 'signup' ? 'Already have an account? ' : "Don't have an account? "}
              <button
                type="button"
                onClick={() => openAuth(authMode === 'signup' ? 'login' : 'signup')}
                style={{ border: 0, padding: 0, background: 'none', color: '#c4b5fd', cursor: 'pointer', fontWeight: 600 }}
              >
                {authMode === 'signup' ? 'Log in' : 'Sign up'}
              </button>
            </p>
          </section>
        </div>
      )}

      <div className="orbit-landing">
        <div className="landing-background">
          <div className="background-grid" />
          <div className="background-glow glow-one" />
          <div className="background-glow glow-two" />
          <div className="background-glow glow-three" />
        </div>

        <header className="landing-header">
          <a href="#home" className="orbit-logo">
            <div className="brand-symbol"><span /><span /></div>
            <span className="brand-name">orbit</span>
          </a>

          <nav className={`landing-nav ${menuOpen ? 'menu-open' : ''}`}>
            <a href="#features" onClick={() => setMenuOpen(false)}>Features</a>
            <a href="#preview" onClick={() => setMenuOpen(false)}>Product</a>
            <a href="#about" onClick={() => setMenuOpen(false)}>About</a>
            <a href="#contact" onClick={() => setMenuOpen(false)}>Contact</a>
          </nav>

          <div className="header-actions">
            <button className="login-button" onClick={() => openAuth('login')}>Log in</button>
            <button className="header-cta" onClick={() => openAuth('signup')}>
              Get started <ArrowRight size={15} />
            </button>
          </div>

          <button
            className="mobile-menu-button"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label="Toggle navigation menu"
          >
            <Menu size={22} />
          </button>
        </header>

        <main id="home">
          <section className="hero-section">
            <motion.div
              className="hero-content"
              initial="hidden"
              animate="visible"
              variants={{
                hidden: {},
                visible: { transition: { staggerChildren: 0.13 } },
              }}
            >
              <motion.div
                className="announcement-pill"
                variants={{
                  hidden: { opacity: 0, y: 15 },
                  visible: { opacity: 1, y: 0 },
                }}
              >
                <Sparkles size={13} />
                <span>Introducing a better way to work</span>
                <ArrowRight size={13} />
              </motion.div>

              <motion.h1
                className="hero-title font-display"
                variants={{
                  hidden: { opacity: 0, y: 35 },
                  visible: { opacity: 1, y: 0 },
                }}
              >
                Work together.
                <br />
                <span className="text-gradient">Move beyond.</span>
              </motion.h1>

              <motion.p
                className="hero-description"
                variants={{
                  hidden: { opacity: 0, y: 25 },
                  visible: { opacity: 1, y: 0 },
                }}
              >
                Projects, people, and ideas in one beautifully connected space.
                Give your team the clarity to focus and the momentum to do great things.
              </motion.p>

              <motion.div
                className="hero-actions"
                variants={{
                  hidden: { opacity: 0, y: 20 },
                  visible: { opacity: 1, y: 0 },
                }}
              >
                <button className="primary-button" onClick={() => openAuth('login')}>
                  Explore Orbit <ArrowRight size={16} />
                </button>
                <button className="secondary-button">
                  <span className="play-icon">▶</span>
                  See how it works
                </button>
              </motion.div>

              <motion.div
                className="hero-trust"
                variants={{
                  hidden: { opacity: 0 },
                  visible: { opacity: 1 },
                }}
              >
                <div className="trust-avatars">
                  <span>JD</span>
                  <span>AK</span>
                  <span>SM</span>
                  <span>RL</span>
                </div>
                <div className="trust-text">
                  <div className="trust-stars">★★★★★</div>
                  <span>Built for teams that think bigger</span>
                </div>
              </motion.div>
            </motion.div>

            <div className="hero-visual">
              <div className="orbit-rings">
                <div className="orbit-ring ring-one" />
                <div className="orbit-ring ring-two" />
                <div className="orbit-ring ring-three" />
                <div className="orbit-center">
                  <div className="orbit-center-inner">
                    <div className="brand-symbol large"><span /><span /></div>
                  </div>
                </div>
                <div className="orbit-node node-one"><Layers3 size={18} /></div>
                <div className="orbit-node node-two"><Users size={18} /></div>
                <div className="orbit-node node-three"><Zap size={18} /></div>
                <div className="orbit-node node-four"><Activity size={18} /></div>
              </div>

              <motion.div
                className="floating-card floating-card-one"
                animate={{ y: [0, -8, 0] }}
                transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
              >
                <div className="floating-card-icon green-stat"><Check size={14} /></div>
                <div>
                  <strong>Task completed</strong>
                  <span>Website redesign</span>
                </div>
              </motion.div>

              <motion.div
                className="floating-card floating-card-two"
                animate={{ y: [0, 8, 0] }}
                transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
              >
                <div className="floating-card-icon purple-stat"><Sparkles size={14} /></div>
                <div>
                  <strong>Team momentum</strong>
                  <span>Everything is moving</span>
                </div>
              </motion.div>
            </div>
          </section>

          <motion.div
            className="hero-bottom-label"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.4 }}
          >
            <span className="scroll-indicator" />
            SCROLL TO EXPLORE
            <ChevronDown size={14} />
          </motion.div>

          <section className="preview-section" id="preview">
            <motion.div
              className="section-heading"
              initial={{ opacity: 0, y: 35 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.7 }}
            >
              <span className="section-eyebrow">YOUR WORKSPACE, REIMAGINED</span>
              <h2 className="font-display">
                A clearer view of <span className="text-gradient">everything.</span>
              </h2>
              <p>One workspace. Every project. Zero chaos.</p>
            </motion.div>
            <div className="preview-frame">
              <DashboardPreview />
            </div>
          </section>

          <section className="features-section" id="features">
            <motion.div
              className="section-heading"
              initial={{ opacity: 0, y: 35 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.7 }}
            >
              <span className="section-eyebrow">MADE FOR MOMENTUM</span>
              <h2 className="font-display">
                Less managing.
                <br />
                <span className="text-gradient">More making.</span>
              </h2>
            </motion.div>

            <div className="feature-grid">
              {[
                {
                  icon: Layers3,
                  title: 'Everything in sync',
                  text: 'Projects, tasks, documents and goals come together in one connected workspace.',
                },
                {
                  icon: Zap,
                  title: 'Momentum by design',
                  text: 'Keep your team moving with clear priorities, meaningful updates and effortless workflows.',
                },
                {
                  icon: Users,
                  title: 'Better together',
                  text: 'Work alongside your team with live collaboration, shared context and transparent progress.',
                },
              ].map((feature, index) => (
                <motion.div
                  className="feature-card"
                  key={feature.title}
                  initial={{ opacity: 0, y: 40 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.6, delay: index * 0.15 }}
                  whileHover={{ y: -7, transition: { duration: 0.25 } }}
                >
                  <div className="feature-icon"><feature.icon size={21} /></div>
                  <h3>{feature.title}</h3>
                  <p>{feature.text}</p>
                  <div className="feature-link">
                    Explore feature <ArrowUpRight size={15} />
                  </div>
                </motion.div>
              ))}
            </div>
          </section>

          <section className="closing-section" id="about">
            <div className="closing-glow" />
            <motion.div
              className="closing-content"
              initial={{ opacity: 0, y: 35 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.8 }}
            >
              <div className="closing-icon"><Sparkles size={22} /></div>
              <h2 className="font-display">
                Your next chapter
                <br />
                <span className="text-gradient">starts here.</span>
              </h2>
              <p>Bring your team together. Turn ideas into action. Build something extraordinary.</p>
              <button className="primary-button closing-button" onClick={() => openAuth('signup')}>
                Get started with Orbit <ArrowRight size={16} />
              </button>
            </motion.div>
          </section>
        </main>

        <footer className="landing-footer" id="contact">
          <a href="#home" className="orbit-logo">
            <div className="brand-symbol"><span /><span /></div>
            <span className="brand-name">orbit</span>
          </a>
          <span>© 2026 Orbit. Built for teams in motion.</span>
          <div className="footer-links">
            <a href="#features">Features</a>
            <a href="#preview">Product</a>
            <a href="#about">About</a>
          </div>
        </footer>
      </div>
    </>
  )
}

const authInputStyle: CSSProperties = {
  width: '100%',
  boxSizing: 'border-box',
  padding: '13px 14px',
  border: '1px solid rgba(167, 139, 250, 0.24)',
  borderRadius: 10,
  outline: 'none',
  background: '#0c0b14',
  color: '#f8f7ff',
  fontSize: 14,
}

export default App
