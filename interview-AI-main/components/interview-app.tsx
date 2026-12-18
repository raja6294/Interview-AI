'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  Activity, ArrowRight, ArrowUpRight, AudioLines, Award, BarChart3,
  Bell, BookOpen, BriefcaseBusiness, Check, CheckCircle2, ChevronDown,
  ChevronLeft, ChevronRight, CircleHelp, Clock3, Download, FileText, Filter,

  LayoutDashboard, Menu, Mic, MicOff, MoreHorizontal, Play, Plus, Search, Settings2,
  ShieldCheck, Sparkles, Star, Target, TrendingUp, Upload, Users, Video, VideoOff,
  X,
} from 'lucide-react'

type View = 'overview' | 'interviews' | 'progress' | 'resume' | 'questions' | 'admin'
type Interview = { role: string; date: string; score: number; type: string; duration: string }
type InterviewConfig = { role: string; level: string; type: string; duration: string; resumeName: string }
type AuthUser = { id: string; name: string; email: string; role: 'CANDIDATE' | 'ADMIN'; plan: 'free' | 'pro' }

function getDisplayName(user?: AuthUser | null) {
  return user?.name?.trim() || 'User'
}

function getInitials(name?: string | null) {
  const trimmed = name?.trim()
  if (!trimmed) return 'U'
  const parts = trimmed.split(/\s+/).filter(Boolean)
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

const seedInterviews: Interview[] = [
  { role: 'Frontend Engineer', date: 'Nov 21, 2026', score: 86, type: 'Technical', duration: '24 min' },
  { role: 'Product Designer', date: 'Nov 18, 2026', score: 78, type: 'Behavioral', duration: '18 min' },
  { role: 'Frontend Engineer', date: 'Nov 14, 2026', score: 72, type: 'Technical', duration: '21 min' },
]

const navItems: { id: View; label: string; icon: typeof LayoutDashboard; group: string }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard, group: 'workspace' },
  { id: 'interviews', label: 'My interviews', icon: Video, group: 'workspace' },
  { id: 'progress', label: 'My progress', icon: BarChart3, group: 'workspace' },
  { id: 'resume', label: 'Resume studio', icon: FileText, group: 'workspace' },
  { id: 'questions', label: 'Question bank', icon: BookOpen, group: 'workspace' },
  { id: 'admin', label: 'Admin console', icon: ShieldCheck, group: 'manage' },
]

const questionsByRole: Record<string, string[]> = {
  'Frontend Engineer': ['Tell me about a complex UI you built and how you approached its architecture.', 'How do you decide when to use client-side versus server-side rendering?', 'Walk me through how you would optimize a page with a slow Largest Contentful Paint.'],
  'Software Engineer': ['How would you design a reliable notification system at scale?', 'Tell me about a trade-off you made in a recent project.', 'How do you approach debugging an intermittent production issue?'],
  'Data Analyst': ['How would you investigate a sudden drop in weekly active users?', 'Explain a time you used data to change a product decision.', 'How do you validate that an experiment is statistically meaningful?'],
  'Product Designer': ['How do you balance user needs with business constraints?', 'Walk me through your process for testing an early design concept.', 'Tell me about a design decision you changed after getting feedback.'],
  'Product Manager': ['How do you decide what not to build?', 'Tell me about a time you aligned teams around a difficult decision.', 'How would you measure whether a new onboarding flow is successful?'],
  'People & Culture': ['How do you build trust with a team during a period of change?', 'Describe how you handle a sensitive employee conversation.', 'What signals help you understand the health of a team?'],
}

const scoreHistory = [62, 67, 65, 72, 70, 78, 74, 82, 78, 86]

function cx(...classes: (string | false | null | undefined)[]) { return classes.filter(Boolean).join(' ') }

export default function InterviewApp() {
  const router = useRouter()
  const [view, setView] = useState<View>('overview')
  const [showSetup, setShowSetup] = useState(false)
  const [showAuth, setShowAuth] = useState(false)
  const [activeInterview, setActiveInterview] = useState(false)
  const [showReport, setShowReport] = useState(false)
  const [isAdmin, setIsAdmin] = useState(false)
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null)
  const [interviews, setInterviews] = useState(seedInterviews)
  const [reportInterview, setReportInterview] = useState<Interview | null>(null)
  const [interviewConfig, setInterviewConfig] = useState<InterviewConfig>({ role: 'Frontend Engineer', level: 'Mid-level', type: 'Technical', duration: '20 min', resumeName: '' })
  const [mobileNav, setMobileNav] = useState(false)

  useEffect(() => {
    let cancelled = false
    fetch('/api/auth/me')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { user?: AuthUser | null } | null) => {
        if (cancelled || !data?.user) return
        setCurrentUser(data.user)
        setIsAdmin(data.user.role === 'ADMIN')
        router.replace(data.user.role === 'ADMIN' ? '/admin/dashboard' : '/candidate/dashboard')
      })
      .catch(() => {})
    return () => { cancelled = true }
  }, [router])

  const handleAuthenticated = (user: AuthUser, redirectTo?: string) => {
    setCurrentUser(user)
    setIsAdmin(user.role === 'ADMIN')
    setShowAuth(false)
    router.push(redirectTo || (user.role === 'ADMIN' ? '/admin/dashboard' : '/candidate/dashboard'))
    router.refresh()
  }

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' }).catch(() => {})
    setCurrentUser(null)
    setIsAdmin(false)
  }

  useEffect(() => {
    const stored = window.localStorage.getItem('interviewai-history')
    if (stored) {
      try { setInterviews(JSON.parse(stored) as Interview[]) } catch { window.localStorage.removeItem('interviewai-history') }
    }
  }, [])

  useEffect(() => {
    window.localStorage.setItem('interviewai-history', JSON.stringify(interviews))
  }, [interviews])

  const startInterview = () => { setShowSetup(true); setShowReport(false) }
  const beginSession = (config: InterviewConfig) => { setInterviewConfig(config); setShowSetup(false); setActiveInterview(true) }
  const openReport = (interview: Interview) => { setReportInterview(interview); setShowReport(true) }
  const completeInterview = (score: number, role: string, type: string, duration: string) => {
    const completed = { role, date: 'Just now', score, type, duration }
    setInterviews((current) => [completed, ...current])
    setReportInterview(completed)
    setActiveInterview(false)
    setShowReport(true)
    setView('interviews')
  }

  if (activeInterview) return <InterviewRoom config={interviewConfig} onFinish={completeInterview} onExit={() => setActiveInterview(false)} />

  return (
    <div className="app-shell">
      <Sidebar view={view} onNavigate={(id) => { setView(id); setShowReport(false); setMobileNav(false) }} mobileOpen={mobileNav} onMobileClose={() => setMobileNav(false)} isAdmin={isAdmin} user={currentUser} onRoleToggle={() => setIsAdmin((value) => !value)} />
      <div className="main-column">
        <Topbar currentView={view} user={currentUser} onMenu={() => setMobileNav(true)} onAuthClick={() => setShowAuth(true)} />
        <main className="page-content">
          {showReport ? <ReportView interview={reportInterview ?? interviews[0]} onBack={() => setShowReport(false)} /> : (
            <>
              {view === 'overview' && <Dashboard interviews={interviews} user={currentUser} onStart={startInterview} onNavigate={setView} onOpenReport={openReport} />}
              {view === 'interviews' && <InterviewsView interviews={interviews} onStart={startInterview} onViewReport={openReport} />}
              {view === 'progress' && <ProgressView interviews={interviews} />}
              {view === 'resume' && <ResumeView onStart={startInterview} />}
              {view === 'questions' && <QuestionBank onStart={startInterview} />}
              {view === 'admin' && <AdminView />}
            </>
          )}
        </main>
      </div>
      {showSetup && <InterviewSetup onClose={() => setShowSetup(false)} onStart={beginSession} />}
      {showAuth && <AuthDialog user={currentUser} onAuthenticated={handleAuthenticated} onLogout={handleLogout} onClose={() => setShowAuth(false)} />}
    </div>
  )
}

function Sidebar({ view, onNavigate, mobileOpen, onMobileClose, isAdmin, user, onRoleToggle }: { view: View; onNavigate: (id: View) => void; mobileOpen: boolean; onMobileClose: () => void; isAdmin: boolean; user: AuthUser | null; onRoleToggle: () => void }) {
  return <>
    <button className={cx('mobile-scrim', mobileOpen && 'is-visible')} aria-label="Close navigation" onClick={onMobileClose} />
    <aside className={cx('sidebar', mobileOpen && 'sidebar-open')}>
      <div className="brand"><div className="brand-mark"><AudioLines size={19} strokeWidth={2.5} /></div><span>interview<span className="brand-accent">ai</span></span><button className="icon-button sidebar-close" onClick={onMobileClose} aria-label="Close menu"><X size={18} /></button></div>
      <div className="workspace-select"><div className="workspace-avatar">{isAdmin ? 'A' : 'S'}</div><div className="workspace-label"><strong>{isAdmin ? 'Talent team' : 'My workspace'}</strong><span>{isAdmin ? 'Admin account' : 'Candidate plan'}</span></div><ChevronDown size={15} className="subtle-icon" /></div>
      <div className="nav-group"><div className="nav-label">WORKSPACE</div>{navItems.filter((item) => item.group === 'workspace').map(({ id, label, icon: Icon }) => <button key={id} className={cx('nav-item', view === id && 'active')} onClick={() => onNavigate(id)}><Icon size={18} strokeWidth={1.8} /><span>{label}</span>{id === 'interviews' && <span className="nav-count">08</span>}</button>)}</div>
      <div className="nav-group nav-manage"><div className="nav-label">MANAGE</div>{navItems.filter((item) => item.group === 'manage').map(({ id, label, icon: Icon }) => <button key={id} className={cx('nav-item', view === id && 'active')} onClick={() => onNavigate(id)}><Icon size={18} strokeWidth={1.8} /><span>{label}</span><span className="admin-pill">NEW</span></button>)}</div>
      <div className="sidebar-spacer" />
      <div className="plan-card"><div className="plan-spark"><Sparkles size={16} /></div><div className="plan-title">Make every answer count</div><p>Unlock unlimited practice sessions and deeper insights.</p><button onClick={() => onNavigate('progress')}>Explore Pro <ArrowRight size={14} /></button><div className="plan-glow" /></div>
      <button className="profile-button" onClick={onRoleToggle}><div className="profile-avatar">{getInitials(user?.name)}</div><div className="profile-copy"><strong>{getDisplayName(user)}</strong><span>{user?.role === 'ADMIN' || isAdmin ? 'Administrator' : user?.plan === 'pro' ? 'Pro plan' : 'Free plan'}</span></div><MoreHorizontal size={18} className="subtle-icon" /></button>
    </aside>
  </>
}

function Topbar({ onMenu, currentView, user, onAuthClick }: { onMenu: () => void; currentView: View; user: AuthUser | null; onAuthClick: () => void }) {
  const [search, setSearch] = useState('')
  const [noticeOpen, setNoticeOpen] = useState(false)
  return <header className="topbar"><button className="icon-button mobile-menu" aria-label="Open navigation" onClick={onMenu}><Menu size={20} /></button><div className="breadcrumbs"><span>Workspace</span><ChevronRight size={14} /><strong>{navItems.find((item) => item.id === currentView)?.label ?? 'Overview'}</strong></div><div className="topbar-actions"><label className="search-box"><Search size={16} /><input aria-label="Search" placeholder="Search anything..." value={search} onChange={(event) => setSearch(event.target.value)} /><kbd>⌘ K</kbd></label><div className="notification-wrap"><button className="icon-button notification-button" aria-label="Notifications" onClick={() => setNoticeOpen(!noticeOpen)}><Bell size={18} /><i /></button>{noticeOpen && <div className="notification-popover"><strong>You’re all caught up</strong><span>Your next practice session is waiting.</span><button onClick={() => setNoticeOpen(false)}>Dismiss</button></div>}</div><button className="topbar-avatar" aria-label="Open sign-in and registration" onClick={onAuthClick}>{getInitials(user?.name)}</button></div></header>
}

function PageHeading({ eyebrow, title, description, action }: { eyebrow?: string; title: string; description?: string; action?: React.ReactNode }) {
  return <div className="page-heading"><div>{eyebrow && <div className="eyebrow">{eyebrow}</div>}<h1>{title}</h1>{description && <p>{description}</p>}</div>{action && <div className="heading-action">{action}</div>}</div>
}

function AuthDialog({ user, onAuthenticated, onLogout, onClose }: { user: AuthUser | null; onAuthenticated: (user: AuthUser, redirectTo?: string) => void; onLogout: () => Promise<void>; onClose: () => void }) {
  const [selectedRole, setSelectedRole] = useState<'CANDIDATE' | 'ADMIN'>('CANDIDATE')
  const [mode, setMode] = useState<'signin' | 'signup'>('signin')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [complete, setComplete] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleSelectRole = (nextRole: 'CANDIDATE' | 'ADMIN') => {
    setSelectedRole(nextRole)
    setError('')
    setPassword('')
    setConfirmPassword('')
    setMode('signin')
  }

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')

    const trimmedName = name.trim()
    const trimmedEmail = email.trim()
    const isCandidateSignup = selectedRole === 'CANDIDATE' && mode === 'signup'

    if (isCandidateSignup && !trimmedName) {
      setError('Please enter your full name.')
      return
    }
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid email address.')
      return
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.')
      return
    }
    if (isCandidateSignup && confirmPassword !== password) {
      setError('Passwords do not match.')
      return
    }

    setSubmitting(true)

    try {
      const endpoint =
        selectedRole === 'ADMIN'
          ? '/api/auth/admin/login'
          : mode === 'signup'
            ? '/api/auth/signup'
            : '/api/auth/candidate/login'

      const payload = isCandidateSignup
        ? { name: trimmedName, email: trimmedEmail, password, confirmPassword }
        : { email: trimmedEmail, password }

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const data = (await response.json()) as { user?: AuthUser; redirectTo?: string; error?: string }

      if (!response.ok || !data.user) {
        setError(data.error || 'Authentication failed. Please try again.')
        return
      }

      onAuthenticated(data.user, data.redirectTo)
      setPassword('')
      setConfirmPassword('')
      setComplete(true)
    } catch {
      setError('Unable to reach the server. Please check your connection and try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section className="auth-modal" role="dialog" aria-modal="true" aria-labelledby="auth-title">
        <button className="icon-button auth-close" onClick={onClose} aria-label="Close sign-in"><X size={18}/></button>
        <div className="auth-brand"><span className="brand-mark"><AudioLines size={19}/></span><span>interview<span className="brand-accent">ai</span></span></div>

        {complete || user ? (
          <div className="auth-complete">
            <div className="auth-complete-icon"><CheckCircle2 size={23}/></div>
            <div className="eyebrow">{user?.role === 'ADMIN' ? 'ADMIN ACCOUNT' : 'CANDIDATE ACCOUNT'}</div>
            <h2 id="auth-title">Welcome, {getDisplayName(user)}.</h2>
            <p>Signed in as {user?.email}. Your {user?.role === 'ADMIN' ? 'admin' : 'candidate'} workspace is ready.</p>
            <div style={{ display: 'flex', gap: '8px', justifyContent: 'center', flexWrap: 'wrap' }}>
              <button className="button-primary" onClick={onClose}>Continue to workspace <ArrowRight size={15}/></button>
              <button className="button-outline" type="button" onClick={async () => { await onLogout(); setComplete(false) }}>Sign out</button>
            </div>
          </div>
        ) : (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '14px' }}>
              <button
                type="button"
                onClick={() => handleSelectRole('ADMIN')}
                aria-pressed={selectedRole === 'ADMIN'}
                style={{
                  textAlign: 'left',
                  padding: '10px',
                  borderRadius: '10px',
                  border: selectedRole === 'ADMIN' ? '1.5px solid #7865ed' : '1px solid #e7e4ef',
                  background: selectedRole === 'ADMIN' ? '#f5f3ff' : '#ffffff',
                  cursor: 'pointer',
                  display: 'grid',
                  gap: '4px',
                  transition: 'all 0.2s ease',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: 700, color: selectedRole === 'ADMIN' ? '#5844c7' : '#353240' }}>
                  <ShieldCheck size={15} /> ADMIN
                </div>
                <span style={{ fontSize: '10px', lineHeight: 1.35, color: '#6b6878' }}>
                  Manage interviews, candidates, questions and assessments.
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleSelectRole('CANDIDATE')}
                aria-pressed={selectedRole === 'CANDIDATE'}
                style={{
                  textAlign: 'left',
                  padding: '10px',
                  borderRadius: '10px',
                  border: selectedRole === 'CANDIDATE' ? '1.5px solid #7865ed' : '1px solid #e7e4ef',
                  background: selectedRole === 'CANDIDATE' ? '#f5f3ff' : '#ffffff',
                  cursor: 'pointer',
                  display: 'grid',
                  gap: '4px',
                  transition: 'all 0.2s ease',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: 700, color: selectedRole === 'CANDIDATE' ? '#5844c7' : '#353240' }}>
                  <Target size={15} /> CANDIDATE
                </div>
                <span style={{ fontSize: '10px', lineHeight: 1.35, color: '#6b6878' }}>
                  Attend interviews, practise with AI and track your performance.
                </span>
              </button>
            </div>

            <div className="auth-heading">
              <div className="eyebrow">
                {selectedRole === 'ADMIN' ? 'ADMIN PORTAL ACCESS' : 'CANDIDATE WORKSPACE'}
              </div>
              <h2 id="auth-title">
                {selectedRole === 'ADMIN'
                  ? 'Admin Login'
                  : mode === 'signin'
                    ? 'Candidate Login'
                    : 'Create Candidate Account'}
              </h2>
              <p>
                {selectedRole === 'ADMIN'
                  ? 'Sign in with your administrator credentials.'
                  : mode === 'signin'
                    ? 'Sign in to attend interviews and practice with AI.'
                    : 'Register as a candidate to start practicing.'}
              </p>
            </div>

            {selectedRole === 'CANDIDATE' && (
              <div className="auth-mode-tabs">
                <button
                  type="button"
                  className={mode === 'signin' ? 'active' : ''}
                  onClick={() => {
                    setMode('signin')
                    setError('')
                    setPassword('')
                    setConfirmPassword('')
                  }}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  className={mode === 'signup' ? 'active' : ''}
                  onClick={() => {
                    setMode('signup')
                    setError('')
                    setPassword('')
                    setConfirmPassword('')
                  }}
                >
                  Create Account
                </button>
              </div>
            )}

            <form className="auth-form" onSubmit={submit}>
              {selectedRole === 'CANDIDATE' && mode === 'signup' && (
                <label>
                  Full name
                  <input name="name" type="text" placeholder="Your full name" value={name} onChange={(event) => setName(event.target.value)} required autoComplete="name"/>
                </label>
              )}
              <label>
                Email address
                <input name="email" type="email" placeholder={selectedRole === 'ADMIN' ? 'admin@example.com' : 'you@example.com'} value={email} onChange={(event) => setEmail(event.target.value)} required autoComplete="email"/>
              </label>
              <label>
                Password
                <input name="password" type="password" placeholder="At least 8 characters" value={password} onChange={(event) => setPassword(event.target.value)} minLength={8} required autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}/>
              </label>
              {selectedRole === 'CANDIDATE' && mode === 'signup' && (
                <label>
                  Confirm password
                  <input name="confirmPassword" type="password" placeholder="Re-enter your password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} minLength={8} required autoComplete="new-password"/>
                </label>
              )}
              {error && <div role="alert" style={{ color: '#c6384b', fontSize: '12px', marginTop: '2px' }}>{error}</div>}
              <button className="button-primary auth-submit" type="submit" disabled={submitting}>
                {submitting
                  ? 'Please wait...'
                  : selectedRole === 'ADMIN'
                    ? 'Sign in as Admin'
                    : mode === 'signin'
                      ? 'Sign in as Candidate'
                      : 'Create my account'}{' '}
                <ArrowRight size={15}/>
              </button>
            </form>

            <div className="auth-demo-note">
              <ShieldCheck size={14}/>{' '}
              {selectedRole === 'ADMIN'
                ? 'Admin accounts are provisioned securely by the system.'
                : 'Public accounts are registered with the Candidate role.'}
            </div>
          </>
        )}
      </section>
    </div>
  )
}

function Dashboard({ interviews, user, onStart, onNavigate, onOpenReport }: { interviews: Interview[]; user: AuthUser | null; onStart: () => void; onNavigate: (id: View) => void; onOpenReport: (interview: Interview) => void }) {
  const latest = interviews[0]
  return <>
    <PageHeading eyebrow="SUNDAY, NOVEMBER 22, 2026" title={`Good morning, ${getDisplayName(user)}`} description="A little practice today can make a big difference tomorrow." action={<button className="button-primary" onClick={onStart}><Plus size={17} /> Start an interview</button>} />
    <section className="welcome-banner"><div className="welcome-copy"><div className="banner-kicker"><span className="live-dot" /> YOUR NEXT OPPORTUNITY STARTS HERE</div><h2>Show up as your<br /><span>most confident self.</span></h2><p>Practice with a thoughtful AI interviewer, get clear feedback, and make your next conversation your best one yet.</p><button className="banner-button" onClick={onStart}><Play size={15} fill="currentColor" /> Start practicing <ArrowRight size={16} /></button><div className="banner-proof"><div className="proof-avatars"><span>JM</span><span>AL</span><span>RK</span><b>+</b></div><span><strong>12k+</strong> candidates practiced this week</span></div></div><div className="banner-visual" aria-hidden="true"><div className="orbit orbit-outer"/><div className="orbit orbit-inner"/><div className="visual-core"><AudioLines size={42} /></div><div className="orbit-tag tag-top"><span className="tag-dot teal" /> Thoughtful feedback</div><div className="orbit-tag tag-right"><span className="tag-dot purple" /> Realistic questions</div><div className="orbit-tag tag-bottom"><span className="tag-dot gold" /> At your own pace</div><div className="visual-star star-one"><Sparkles size={17}/></div><div className="visual-star star-two"><Star size={13}/></div></div><div className="banner-decor" /></section>
    <div className="section-heading"><div><h2>Your momentum</h2><p>Small steps add up. Here’s how you’re doing.</p></div><button className="text-link" onClick={() => onNavigate('progress')}>Full analytics <ArrowRight size={15} /></button></div>
    <div className="stats-grid"><StatCard label="Practice sessions" value={String(Math.max(interviews.length, 8)).padStart(2, '0')} delta="3 this month" icon={Activity} accent="lavender" /><StatCard label="Average score" value="79<span class='stat-unit'>/100</span>" delta="↑ 8 pts this month" icon={Target} accent="mint" /><StatCard label="Practice time" value="4.8<span class='stat-unit'>h</span>" delta="↑ 1.2h this month" icon={Clock3} accent="peach" /><StatCard label="Strongest area" value="Clarity" delta="Your answers stand out" icon={Award} accent="blue" /></div>
    <div className="dashboard-grid"><section className="surface performance-card"><div className="card-heading"><div><h3>Performance over time</h3><p>Your scores are trending up</p></div><button className="select-ghost">Last 30 days <ChevronDown size={14}/></button></div><div className="chart-legend"><span><i className="legend-dot legend-primary"/> Overall score</span><span><i className="legend-dot legend-secondary"/> Communication</span></div><ScoreChart compact /><div className="chart-foot"><span>Oct 24</span><span>Oct 31</span><span>Nov 7</span><span>Nov 14</span><span>Nov 21</span></div></section>
      <section className="surface focus-card"><div className="card-heading"><div><h3>Your focus areas</h3><p>Personalized, just for you</p></div><button className="dots-button" aria-label="Focus area options"><MoreHorizontal size={19}/></button></div><div className="focus-list"><FocusRow title="Answer structure" detail="Use a clear beginning, middle, and end" score={68} color="lavender"/><FocusRow title="Technical depth" detail="Go one level deeper in your examples" score={74} color="mint"/><FocusRow title="Concise delivery" detail="Keep your strongest points up front" score={82} color="gold"/></div><button className="focus-link" onClick={() => onNavigate('progress')}>View your growth plan <ArrowRight size={14}/></button></section></div>
    <div className="section-heading recent-heading"><div><h2>Recent interviews</h2><p>Pick up where you left off</p></div><button className="text-link" onClick={() => onNavigate('interviews')}>View all <ArrowRight size={15}/></button></div>
    <InterviewTable interviews={interviews.slice(0, 3)} onView={onOpenReport} />
    <div className="bottom-promo"><div className="promo-icon"><FileText size={19}/></div><div><strong>Bring your experience into the room</strong><span>Upload your resume and get questions tailored to your story.</span></div><button onClick={() => onNavigate('resume')}>Add your resume <ArrowRight size={15}/></button></div>
    {latest?.date === 'Just now' && <div className="sr-only" aria-live="polite">Your latest interview score is {latest.score}.</div>}
  </>
}

function StatCard({ label, value, delta, icon: Icon, accent }: { label: string; value: string; delta: string; icon: typeof Activity; accent: string }) {
  return <div className="surface stat-card"><div className="stat-top"><span>{label}</span><div className={`stat-icon ${accent}`}><Icon size={17}/></div></div><div className="stat-value" dangerouslySetInnerHTML={{ __html: value }} /><div className="stat-delta">{delta}</div></div>
}

function FocusRow({ title, detail, score, color }: { title: string; detail: string; score: number; color: string }) {
  return <div className="focus-row"><div className="focus-row-copy"><strong>{title}</strong><span>{detail}</span></div><div className="focus-meter"><div className={`meter-track ${color}`}><i style={{ width: `${score}%` }}/></div><b>{score}</b></div></div>
}

function ScoreChart({ compact = false }: { compact?: boolean }) {
  return <div className={cx('chart-wrap', compact && 'compact-chart')}><svg className="score-chart" viewBox="0 0 700 194" role="img" aria-label="Line chart showing interview scores increasing from 62 to 86 over the last month" preserveAspectRatio="none"><defs><linearGradient id="scoreFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#7865ed" stopOpacity=".16"/><stop offset="100%" stopColor="#7865ed" stopOpacity="0"/></linearGradient></defs><g className="chart-grid"><line x1="0" y1="24" x2="700" y2="24"/><line x1="0" y1="67" x2="700" y2="67"/><line x1="0" y1="110" x2="700" y2="110"/><line x1="0" y1="153" x2="700" y2="153"/></g><g className="chart-y-labels"><text x="0" y="19">100</text><text x="0" y="62">80</text><text x="0" y="105">60</text><text x="0" y="148">40</text></g><path className="chart-area" d="M45 111 C78 115 87 100 116 97 S165 103 190 89 S233 95 265 76 S310 87 338 82 S387 91 416 66 S458 77 488 61 S530 76 558 50 S606 64 630 42 S664 53 682 31 L682 168 L45 168 Z"/><path className="chart-line" d="M45 111 C78 115 87 100 116 97 S165 103 190 89 S233 95 265 76 S310 87 338 82 S387 91 416 66 S458 77 488 61 S530 76 558 50 S606 64 630 42 S664 53 682 31"/><circle className="chart-highlight" cx="682" cy="31" r="5"/><circle className="chart-highlight-ring" cx="682" cy="31" r="10"/></svg></div>
}

function InterviewTable({ interviews, onView }: { interviews: Interview[]; onView: (interview: Interview) => void }) {
  return <div className="surface table-surface"><div className="table-scroll"><table className="interview-table"><thead><tr><th>INTERVIEW</th><th>DATE</th><th>TYPE</th><th>DURATION</th><th>SCORE</th><th></th></tr></thead><tbody>{interviews.map((item, index) => <tr key={`${item.role}-${item.date}-${index}`}><td><div className="role-cell"><span className={`role-icon role-${index % 3}`}><BriefcaseBusiness size={16}/></span><span><strong>{item.role}</strong><small>{item.type === 'Technical' ? 'Mid-level · Practice' : 'Practice session'}</small></span></div></td><td className="muted-cell">{item.date}</td><td><span className={`type-pill ${item.type.toLowerCase()}`}>{item.type}</span></td><td className="muted-cell">{item.duration}</td><td><span className="score-cell"><b>{item.score}</b><span>/100</span></span></td><td><button className="row-action" aria-label={`View ${item.role} interview`} onClick={() => onView(item)}><ArrowRight size={16}/></button></td></tr>)}</tbody></table></div></div>
}

function InterviewsView({ interviews, onStart, onViewReport }: { interviews: Interview[]; onStart: () => void; onViewReport: (interview: Interview) => void }) {
  const [filter, setFilter] = useState('All interviews')
  const filtered = filter === 'All interviews' ? interviews : interviews.filter((interview) => interview.type === filter)
  return <><PageHeading eyebrow="YOUR PRACTICE LIBRARY" title="My interviews" description="Every conversation is a chance to get a little better." action={<button className="button-primary" onClick={onStart}><Plus size={17}/> New interview</button>} /><div className="toolbar-row"><div className="filter-tabs">{['All interviews', 'Technical', 'Behavioral'].map((item) => <button key={item} className={filter === item ? 'selected' : ''} onClick={() => setFilter(item)}>{item}<span>{item === 'All interviews' ? interviews.length : interviews.filter((i) => i.type === item).length}</span></button>)}</div><button className="button-outline small-button"><Filter size={15}/> Filter</button></div>{filtered.length ? <div className="interview-list">{filtered.map((item, index) => <button key={`${item.date}-${index}`} className="surface interview-list-item" onClick={() => onViewReport(item)}><div className={`list-role-icon role-${index % 3}`}><BriefcaseBusiness size={18}/></div><div className="list-item-main"><strong>{item.role}</strong><span>{item.type} interview <i/> {item.date}</span></div><div className="list-duration"><Clock3 size={14}/>{item.duration}</div><div className="list-score"><b>{item.score}</b><span>/ 100</span></div><ArrowRight size={17} className="list-arrow"/></button>)}</div> : <EmptyState title="No interviews in this filter" description="Try another filter or start a fresh practice session." onAction={onStart} />}</>
}

function ProgressView({ interviews }: { interviews: Interview[] }) {
  return <><PageHeading eyebrow="YOUR PERSONAL GROWTH" title="Progress & insights" description="A clearer picture of what’s working—and what to practice next." action={<button className="button-outline" onClick={() => window.print()}><Download size={16}/> Export report</button>} /><div className="stats-grid progress-stats"><StatCard label="Average score" value="79<span class='stat-unit'>/100</span>" delta="↑ 8 points vs. last month" icon={Target} accent="lavender"/><StatCard label="Consistency" value="8<span class='stat-unit'> days</span>" delta="Your longest practice streak" icon={TrendingUp} accent="mint"/><StatCard label="Questions answered" value="46" delta="Across 8 practice sessions" icon={CheckCircle2} accent="peach"/><StatCard label="Time invested" value="4.8<span class='stat-unit'>h</span>" delta="That’s real progress" icon={Clock3} accent="blue"/></div><section className="surface full-chart-card"><div className="card-heading"><div><h3>Your score journey</h3><p>You’ve improved 24 points since your first session</p></div><div className="trend-badge"><ArrowUpRight size={15}/> +24 pts</div></div><div className="chart-legend"><span><i className="legend-dot legend-primary"/> Overall score</span><span><i className="legend-dot legend-secondary"/> Communication</span></div><ScoreChart/><div className="chart-foot"><span>Oct 24</span><span>Oct 31</span><span>Nov 7</span><span>Nov 14</span><span>Nov 21</span></div></section><div className="dashboard-grid progress-bottom"><section className="surface focus-card"><div className="card-heading"><div><h3>Skills snapshot</h3><p>Across your last 5 sessions</p></div></div><div className="skill-bars"><SkillBar label="Communication" value={88} color="purple"/><SkillBar label="Answer relevance" value={84} color="teal"/><SkillBar label="Technical depth" value={76} color="gold"/><SkillBar label="Answer structure" value={68} color="coral"/></div></section><section className="surface insight-card"><div className="insight-icon"><Sparkles size={17}/></div><div className="eyebrow">YOUR NEXT SMALL WIN</div><h3>Lead with the outcome.</h3><p>Your strongest answers share a pattern: you explain the impact before the implementation. Try bringing that into your next technical example.</p><span className="insight-source">BASED ON YOUR LAST 3 SESSIONS</span></section></div></>
}

function SkillBar({ label, value, color }: { label: string; value: number; color: string }) { return <div className="skill-bar-row"><span>{label}</span><div className="skill-track"><i className={`skill-fill ${color}`} style={{ width: `${value}%` }}/></div><b>{value}</b></div> }

function ResumeView({ onStart }: { onStart: () => void }) {
  const [fileName, setFileName] = useState('')
  const [uploaded, setUploaded] = useState(false)
  const [tab, setTab] = useState('Overview')
  return <><PageHeading eyebrow="MAKE YOUR STORY WORK FOR YOU" title="Resume studio" description="Turn your experience into thoughtful, personalized practice." /><div className="resume-layout"><section className="surface resume-main"><div className="resume-tabs">{['Overview', 'Extracted skills', 'Question preview'].map((item) => <button className={tab === item ? 'active' : ''} key={item} onClick={() => setTab(item)}>{item}</button>)}</div>{!uploaded ? <div className="upload-zone"><div className="upload-icon"><Upload size={22}/></div><h2>Start with your resume</h2><p>We’ll use it to create interview questions rooted in your real experience.</p><label className="button-primary upload-button"><Upload size={16}/> Choose a file<input type="file" accept=".pdf,.doc,.docx" onChange={(event) => { const file = event.target.files?.[0]; if (file) { setFileName(file.name); setUploaded(true) } }}/></label><span className="upload-note">PDF or DOCX · up to 10 MB</span><div className="privacy-note"><ShieldCheck size={15}/> Your resume stays on this device in this demo.</div></div> : <div className="resume-ready"><div className="resume-file"><div className="file-icon"><FileText size={21}/></div><div><strong>{fileName || 'Resume.pdf'}</strong><span>Uploaded just now · Ready to personalize</span></div><button className="icon-button" onClick={() => setUploaded(false)} aria-label="Remove resume"><X size={17}/></button></div>{tab === 'Question preview' ? <div className="personalized-questions"><div className="eyebrow">PERSONALIZED FOR YOUR EXPERIENCE</div>{['Tell me about the checkout optimization project on your resume. What trade-offs did you consider?', 'You mention mentoring two engineers. How did you adapt your approach to each person?', 'Your portfolio shows a design system migration. How did you measure its impact?'].map((question, index) => <div className="preview-question" key={question}><span>0{index + 1}</span><p>{question}</p><ArrowRight size={15}/></div>)}</div> : <><div className="resume-summary"><div className="eyebrow">WE FOUND YOUR STORY</div><h3>Experience that makes you, you.</h3><p>Frontend engineer with 5 years of experience building accessible, high-performance web experiences.</p><div className="resume-meta"><span><BriefcaseBusiness size={15}/> 3 roles</span><span><Target size={15}/> 6 core skills</span><span><FileText size={15}/> 2 featured projects</span></div></div><div className="skill-chip-list"><span>React</span><span>TypeScript</span><span>Design systems</span><span>Accessibility</span><span>Performance</span><span>Mentorship</span></div></>}</div>}<div className="resume-footer"><button className="button-primary" onClick={onStart}><Sparkles size={16}/> Practice with your resume <ArrowRight size={15}/></button><span>Questions will be tailored to your experience</span></div></section><aside className="surface resume-side"><div className="side-illustration"><div className="resume-document"><div/><div/><div/><div className="doc-accent"/></div><div className="side-spark"><Sparkles size={16}/></div></div><div className="eyebrow">A MORE PERSONAL PRACTICE</div><h3>Your experience is your edge.</h3><p>Resume-based sessions help you tell the stories behind your achievements—with the context interviewers actually care about.</p><div className="resume-benefit"><Check size={15}/> Questions grounded in your real work</div><div className="resume-benefit"><Check size={15}/> Practice your most meaningful stories</div><div className="resume-benefit"><Check size={15}/> No resume? No problem—start anytime</div></aside></div></>
}

function QuestionBank({ onStart }: { onStart: () => void }) {
  const [category, setCategory] = useState('All questions')
  const [search, setSearch] = useState('')
  const [saved, setSaved] = useState<string[]>(['Tell me about a time you changed your mind after receiving feedback.'])
  const questions = [
    { group: 'Behavioral', text: 'Tell me about a time you changed your mind after receiving feedback.', level: 'All levels', tag: 'Growth mindset' },
    { group: 'Technical', text: 'How would you make a search experience feel fast with a dataset of 10 million records?', level: 'Mid-level', tag: 'System design' },
    { group: 'Behavioral', text: 'Describe a moment when you had to make progress with incomplete information.', level: 'All levels', tag: 'Decision making' },
    { group: 'Technical', text: 'What trade-offs would you consider when choosing between server and client rendering?', level: 'Mid-level', tag: 'Frontend' },
    { group: 'Leadership', text: 'How do you help a teammate who is struggling to meet a deadline?', level: 'Senior', tag: 'Collaboration' },
    { group: 'Technical', text: 'Walk through how you would investigate a sudden increase in API latency.', level: 'Senior', tag: 'Debugging' },
  ]
  const visible = questions.filter((item) => (category === 'All questions' || item.group === category) && item.text.toLowerCase().includes(search.toLowerCase()))
  return <><PageHeading eyebrow="PRACTICE WITH PURPOSE" title="Question bank" description="Explore thoughtful prompts from real interview formats." action={<button className="button-outline" onClick={() => setCategory('All questions')}><Settings2 size={15}/> Customize</button>} /><div className="question-controls"><label className="search-box question-search"><Search size={16}/><input placeholder="Find a question..." aria-label="Find a question" value={search} onChange={(event) => setSearch(event.target.value)}/></label><div className="filter-tabs">{['All questions', 'Technical', 'Behavioral', 'Leadership'].map((item) => <button className={category === item ? 'selected' : ''} key={item} onClick={() => setCategory(item)}>{item}</button>)}</div></div><div className="question-grid">{visible.map((question) => <article className="surface question-card" key={question.text}><div className="question-card-top"><span className={`type-pill ${question.group.toLowerCase()}`}>{question.group}</span><button className={cx('save-question', saved.includes(question.text) && 'saved')} onClick={() => setSaved((current) => current.includes(question.text) ? current.filter((item) => item !== question.text) : [...current, question.text])} aria-label={saved.includes(question.text) ? 'Remove saved question' : 'Save question'}><Star size={17} fill={saved.includes(question.text) ? 'currentColor' : 'none'}/></button></div><h3>{question.text}</h3><div className="question-card-meta"><span>{question.level}</span><i/><span>{question.tag}</span></div><button className="practice-question" onClick={onStart}>Practice this <ArrowRight size={15}/></button></article>)}</div>{visible.length === 0 && <EmptyState title="No questions found" description="Try another search or category." onAction={() => { setSearch(''); setCategory('All questions') }}/>}</>
}

function AdminView() {
  const [tab, setTab] = useState('Overview')
  const [notice, setNotice] = useState('')
  const users = [{ initials: 'AR', name: 'Alex Rivera', email: 'alex.rivera@email.com', role: 'Candidate', sessions: '08', status: 'Active' }, { initials: 'JM', name: 'Jordan Miller', email: 'jordan.m@email.com', role: 'Candidate', sessions: '12', status: 'Active' }, { initials: 'AL', name: 'Avery Lee', email: 'avery.lee@email.com', role: 'Interviewer', sessions: '24', status: 'Active' }, { initials: 'RK', name: 'Riley Kim', email: 'riley.k@email.com', role: 'Candidate', sessions: '03', status: 'Invited' }]
  return <><PageHeading eyebrow="PLATFORM MANAGEMENT" title="Admin console" description="A clear view of your interview program at a glance." action={<button className="button-primary" onClick={() => setNotice('Invite link copied to clipboard.')}><Plus size={16}/> Invite a user</button>} />{notice && <div className="admin-notice"><CheckCircle2 size={16}/>{notice}<button onClick={() => setNotice('')} aria-label="Dismiss"><X size={15}/></button></div>}<div className="admin-tabs">{['Overview', 'Users', 'Question sets', 'Templates'].map((item) => <button className={tab === item ? 'active' : ''} key={item} onClick={() => setTab(item)}>{item}</button>)}</div>{tab === 'Overview' ? <><div className="stats-grid progress-stats"><StatCard label="Total candidates" value="1,284" delta="↑ 12% this month" icon={Users} accent="lavender"/><StatCard label="Interviews completed" value="3,862" delta="↑ 18% this month" icon={Video} accent="mint"/><StatCard label="Average score" value="76<span class='stat-unit'>/100</span>" delta="Across all candidates" icon={Target} accent="peach"/><StatCard label="Completion rate" value="84<span class='stat-unit'>%</span>" delta="↑ 4% this month" icon={CheckCircle2} accent="blue"/></div><section className="surface admin-activity"><div className="card-heading"><div><h3>Platform activity</h3><p>Interview sessions completed this month</p></div><button className="select-ghost">This month <ChevronDown size={14}/></button></div><div className="admin-chart"><div className="admin-y"><span>500</span><span>400</span><span>300</span><span>200</span><span>100</span></div><div className="bar-chart">{[38,48,42,63,55,72,59,76,68,88,78,95].map((value, index) => <div key={index} className="bar-group"><i style={{ height: `${value}%` }}/><span>{['W1','','W3','','W5','','W7','','W9','','W11',''][index]}</span></div>)}</div></div></section></> : tab === 'Users' ? <div className="surface admin-users"><div className="table-scroll"><table className="interview-table"><thead><tr><th>USER</th><th>ROLE</th><th>SESSIONS</th><th>STATUS</th><th></th></tr></thead><tbody>{users.map((user) => <tr key={user.email}><td><div className="role-cell"><span className="user-initials">{user.initials}</span><span><strong>{user.name}</strong><small>{user.email}</small></span></div></td><td>{user.role}</td><td>{user.sessions}</td><td><span className={`status-pill ${user.status.toLowerCase()}`}><i/>{user.status}</span></td><td><button className="row-action" aria-label={`More options for ${user.name}`} onClick={() => setNotice(`User options opened for ${user.name}.`)}><MoreHorizontal size={17}/></button></td></tr>)}</tbody></table></div></div> : <div className="surface admin-manage"><div className="manage-head"><div className="manage-icon"><BookOpen size={19}/></div><div><h3>{tab === 'Question sets' ? 'Question sets' : 'Interview templates'}</h3><p>{tab === 'Question sets' ? 'Curate the prompts your team practices with.' : 'Build consistent interview experiences for every role.'}</p></div><button className="button-primary small-button" onClick={() => setNotice(`${tab === 'Question sets' ? 'Question set' : 'Template'} created.`)}><Plus size={15}/> Create new</button></div>{(tab === 'Question sets' ? ['Frontend engineering · 24 questions', 'Product & strategy · 18 questions', 'Leadership principles · 12 questions'] : ['Software engineer · 30 minutes', 'Product manager · 25 minutes', 'Culture & values · 20 minutes']).map((item, index) => <div className="manage-row" key={item}><div className="manage-row-index">0{index + 1}</div><strong>{item.split(' · ')[0]}</strong><span>{item.split(' · ')[1]}</span><button className="row-action" aria-label={`Edit ${item}`} onClick={() => setNotice(`Editing ${item.split(' · ')[0]}.`)}><ArrowRight size={16}/></button></div>)}</div>}</>
}

function InterviewSetup({ onClose, onStart }: { onClose: () => void; onStart: (config: InterviewConfig) => void }) {
  const [role, setRole] = useState('Frontend Engineer')
  const [level, setLevel] = useState('Mid-level')
  const [type, setType] = useState('Technical')
  const [duration, setDuration] = useState('20 min')
  const [resumeName, setResumeName] = useState('')
  const [camera, setCamera] = useState(false)
  const [mic, setMic] = useState(false)
  const roleQuestions = questionsByRole[role] || questionsByRole['Software Engineer']
  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}><section className="setup-modal" role="dialog" aria-modal="true" aria-labelledby="setup-title"><div className="modal-header"><div><div className="eyebrow">YOUR NEXT PRACTICE SESSION</div><h2 id="setup-title">Let’s make it yours.</h2><p>A few quick choices, then you’re in the room.</p></div><button className="icon-button" onClick={onClose} aria-label="Close setup"><X size={19}/></button></div><div className="setup-scroll"><div className="setup-field"><label htmlFor="setup-role">What role are you preparing for?</label><div className="select-wrap"><BriefcaseBusiness size={16}/><select id="setup-role" value={role} onChange={(event) => setRole(event.target.value)}>{['Frontend Engineer', 'Software Engineer', 'Data Analyst', 'Product Designer', 'Product Manager', 'People & Culture', 'Java Developer', 'Python Developer', 'Web Developer'].map((item) => <option key={item}>{item}</option>)}</select><ChevronDown size={15}/></div></div><div className="setup-field"><span className="field-label">Experience level</span><div className="choice-row">{['Entry-level', 'Mid-level', 'Senior'].map((item) => <button key={item} className={cx('choice-button', level === item && 'chosen')} onClick={() => setLevel(item)}>{item}{level === item && <Check size={14}/>}</button>)}</div></div><div className="setup-field"><span className="field-label">Interview style</span><div className="choice-row type-choices">{['Technical', 'Behavioral', 'Mixed'].map((item) => <button key={item} className={cx('choice-button', type === item && 'chosen')} onClick={() => setType(item)}>{item}{type === item && <Check size={14}/>}</button>)}</div></div><div className="setup-field"><span className="field-label">How much time do you have?</span><div className="duration-row">{['10 min', '20 min', '30 min'].map((item) => <button key={item} className={cx('duration-button', duration === item && 'chosen')} onClick={() => setDuration(item)}><Clock3 size={15}/>{item}</button>)}</div></div><div className="setup-field resume-attach"><span className="field-label">Add your resume <span>OPTIONAL</span></span><label className="attach-input"><FileText size={16}/><span>{resumeName || 'Attach a resume to personalize questions'}</span><input type="file" accept=".pdf,.doc,.docx" onChange={(event) => setResumeName(event.target.files?.[0]?.name || '')}/><Upload size={15}/></label></div><div className="setup-field device-field"><div className="device-label"><div><span className="field-label">Check your setup</span><span className="device-help">You can change these anytime.</span></div><div className="device-buttons"><button className={cx('device-toggle', camera && 'device-on')} onClick={() => setCamera(!camera)} aria-label={camera ? 'Turn camera off' : 'Turn camera on'}>{camera ? <Video size={15}/> : <VideoOff size={15}/>}</button><button className={cx('device-toggle', mic && 'device-on')} onClick={() => setMic(!mic)} aria-label={mic ? 'Turn microphone off' : 'Turn microphone on'}>{mic ? <Mic size={15}/> : <MicOff size={15}/>}</button></div></div><div className="device-status"><span className={camera ? 'device-ready' : ''}/>{camera ? 'Camera ready' : 'Camera off'}<i/><span className={mic ? 'device-ready' : ''}/>{mic ? 'Microphone ready' : 'Mic off'}</div></div><div className="question-teaser"><div><Sparkles size={15}/><strong>A taste of what’s ahead</strong></div><p>{roleQuestions[0]}</p></div></div><div className="modal-footer"><span><ShieldCheck size={15}/> Private, judgment-free practice</span><button className="button-primary" onClick={() => onStart({ role, level, type, duration, resumeName })}>Enter interview room <ArrowRight size={16}/></button></div></section></div>
}

function InterviewRoom({ config, onFinish, onExit }: { config: InterviewConfig; onFinish: (score: number, role: string, type: string, duration: string) => void; onExit: () => void }) {
  const { role, type, duration } = config
  const [questionIndex, setQuestionIndex] = useState(0)
  const [answer, setAnswer] = useState('')
  const [recording, setRecording] = useState(false)
  const [cameraOn, setCameraOn] = useState(false)
  const [seconds, setSeconds] = useState(Number.parseInt(duration, 10) * 60)
  const [submitted, setSubmitted] = useState<string[]>([])
  const [showExit, setShowExit] = useState(false)
  const [followup, setFollowup] = useState<string | null>(null)
  const [followupAsked, setFollowupAsked] = useState(false)
  const baseQuestions = questionsByRole[role] || questionsByRole['Software Engineer']
  const questions = config.resumeName
    ? [`Your resume highlights a project you’re proud of. What was your specific contribution, and what changed because of your work?`, ...baseQuestions.slice(1)]
    : baseQuestions
  const currentQuestion = followup || questions[questionIndex % questions.length]

  useEffect(() => { const timer = window.setInterval(() => setSeconds((value) => Math.max(0, value - 1)), 1000); return () => window.clearInterval(timer) }, [])
  useEffect(() => { if (!recording) return; const timer = window.setTimeout(() => { setAnswer((current) => current || 'I would start by understanding the user impact, then break the problem into measurable parts. In my last project, we used performance data to identify the biggest opportunity and aligned the team on a focused solution.'); setRecording(false) }, 3200); return () => window.clearTimeout(timer) }, [recording])
  const finish = () => onFinish(82 + Math.floor(Math.random() * 9), role, type, duration)
  const submitAnswer = () => {
    const response = answer.trim()
    if (!response) return
    setSubmitted((current) => [...current, response])
    setAnswer('')
    if (followup) {
      setFollowup(null)
      if (questionIndex >= 2) finish()
      else setQuestionIndex((index) => index + 1)
      return
    }
    if (questionIndex === 0 && !followupAsked && response.length > 35) {
      const detail = response.split(/[.!?]/)[0].trim().split(/\\s+/).slice(0, 8).join(' ')
      setFollowupAsked(true)
      setFollowup(`You mentioned “${detail}…” — what impact did that have for your team or users?`)
      return
    }
    if (questionIndex >= 2) finish()
    else setQuestionIndex((index) => index + 1)
  }
  const clock = `${Math.floor(seconds / 60).toString().padStart(2, '0')}:${(seconds % 60).toString().padStart(2, '0')}`
  return <main className="interview-room"><header className="room-header"><button className="room-brand" onClick={() => setShowExit(true)}><span className="brand-mark"><AudioLines size={18}/></span>interview<span className="brand-accent">ai</span></button><div className="room-session"><span className="live-dot"/> LIVE SESSION <i/> {role} <i/> {type}</div><div className="room-top-actions"><span className="room-timer"><Clock3 size={15}/>{clock}</span><button className="button-outline small-button" onClick={() => setShowExit(true)}>End session</button></div></header><div className="room-body"><div className="room-main"><div className="room-progress"><div className="room-progress-label"><span>{followup ? 'PERSONALIZED FOLLOW-UP' : <>QUESTION {String(questionIndex + 1).padStart(2, '0')} <i>OF 03</i></>}</span><span>{followup ? 'One more detail' : `${Math.round(((questionIndex + 1) / 3) * 100)}% complete`}</span></div><div className="room-progress-track"><i style={{ width: followup ? '50%' : `${((questionIndex + 1) / 3) * 100}%` }}/></div></div><div className="interviewer-block"><div className="interviewer-avatar"><div className="avatar-orbit"/><AudioLines size={29}/></div><div><div className="ai-label"><span className="live-dot"/> YOUR INTERVIEWER <span className="ai-badge">AI</span></div><div className="interviewer-name">Alex Morgan <span>· Senior Engineering Manager</span></div></div></div><div className="question-stage"><div className="eyebrow">TAKE A MOMENT. THERE’S NO RUSH.</div><h1>{currentQuestion}</h1><div className="question-tip"><Sparkles size={15}/><span>Try framing your answer with the situation, your approach, and the impact.</span></div></div><div className="answer-box"><div className="answer-box-top"><span>{recording ? <><span className="recording-pulse"/> Listening to your answer…</> : 'YOUR RESPONSE'}</span><span>{answer.trim() ? `${answer.trim().split(/\s+/).length} words` : 'Take your time'}</span></div><textarea aria-label="Your interview answer" placeholder="Type your answer here, or use the microphone to speak…" value={answer} onChange={(event) => setAnswer(event.target.value)} /><div className="answer-controls"><button className={cx('mic-record-button', recording && 'recording')} onClick={() => setRecording(!recording)}>{recording ? <><span className="stop-square"/> Stop recording</> : <><Mic size={15}/> {answer ? 'Add to answer' : 'Answer out loud'}</>}</button><span className="room-private"><ShieldCheck size={14}/> Only you can see this</span><button className="button-primary" onClick={submitAnswer} disabled={!answer.trim()}>{questionIndex === 2 ? 'Finish interview' : 'Submit answer'} <ArrowRight size={15}/></button></div></div><div className="room-question-nav"><button onClick={() => setQuestionIndex((index) => Math.max(0, index - 1))} disabled={questionIndex === 0}><ChevronLeft size={15}/> Previous</button><div className="question-dots">{questions.map((_, index) => <button key={index} aria-label={`Go to question ${index + 1}`} className={cx(index === questionIndex && 'current', submitted[index] && 'answered')} onClick={() => setQuestionIndex(index)} />)}</div><button onClick={() => { if (followup) { setFollowup(null); setQuestionIndex((index) => Math.min(2, index + 1)) } else if (questionIndex < 2) setQuestionIndex((index) => index + 1); else finish() }}>Skip question <ChevronRight size={15}/></button></div></div><aside className="room-aside"><div className={cx('camera-preview', cameraOn && 'camera-active')}><div className="camera-placeholder"><div className="camera-person"><div className="person-head"/><div className="person-body"/></div><div className="camera-caption">{cameraOn ? 'Camera preview is on' : 'Camera preview is off'}</div></div><div className="camera-controls"><span><span className={cameraOn ? 'device-ready' : ''}/>{cameraOn ? 'Camera ready' : 'No camera preview'}</span><button className="device-toggle" onClick={() => setCameraOn(!cameraOn)} aria-label={cameraOn ? 'Turn camera off' : 'Turn camera on'}>{cameraOn ? <Video size={15}/> : <VideoOff size={15}/>}</button></div></div><div className="room-guidance"><div className="guidance-heading"><div className="guidance-icon"><Sparkles size={16}/></div><div><strong>A little encouragement</strong><span>From your practice guide</span></div></div><p>There isn’t one perfect answer. I’m here to help you find the clearest version of yours.</p><div className="guidance-rule"/><div className="room-tips"><div><CheckCircle2 size={15}/><span>Think out loud—your process matters</span></div><div><CheckCircle2 size={15}/><span>It’s okay to pause and gather your thoughts</span></div><div><CheckCircle2 size={15}/><span>Specific examples make a lasting impression</span></div></div></div><div className="session-note"><ShieldCheck size={16}/><span>Your practice is private and never shared with employers.</span></div></aside></div>{showExit && <div className="modal-backdrop"><section className="exit-modal" role="dialog" aria-modal="true" aria-labelledby="exit-title"><div className="exit-icon"><CircleHelp size={21}/></div><h2 id="exit-title">Leave this interview?</h2><p>Your progress on this session won’t be saved. You can always start a new practice anytime.</p><div><button className="button-outline" onClick={() => setShowExit(false)}>Stay a little longer</button><button className="button-primary" onClick={onExit}>Leave session</button></div></section></div>}</main>
}

function ReportView({ interview, onBack }: { interview: Interview; onBack: () => void }) {
  const [activeTab, setActiveTab] = useState('Overview')
  const score = interview?.score || 86
  const download = () => window.print()
  return <><div className="report-back"><button onClick={onBack}><ChevronLeft size={16}/> Back to interviews</button><button className="button-outline small-button" onClick={download}><Download size={15}/> Download PDF</button></div><PageHeading eyebrow="YOUR PRACTICE REPORT · JUST NOW" title="Look how far you’ve come." description={`A thoughtful look at your ${interview?.role || 'Frontend Engineer'} practice session.`} /><div className="report-tabs">{['Overview', 'Question feedback', 'Communication'].map((item) => <button key={item} className={activeTab === item ? 'active' : ''} onClick={() => setActiveTab(item)}>{item}</button>)}</div>{activeTab === 'Overview' ? <><div className="report-layout"><section className="surface overall-score-card"><div className="eyebrow">OVERALL PERFORMANCE</div><div className="score-dial" style={{ '--score': `${score * 3.6}deg` } as React.CSSProperties}><div><strong>{score}</strong><span>out of 100</span></div></div><div className="score-rating"><span className="rating-stars">★★★★★</span><strong>Strong performance</strong></div><p>You showed up with clear thinking and a grounded, confident approach.</p></section><section className="surface breakdown-card"><div className="card-heading"><div><h3>What made your answers work</h3><p>A balanced view of your interview performance</p></div></div><SkillBar label="Technical correctness" value={88} color="purple"/><SkillBar label="Answer completeness" value={82} color="teal"/><SkillBar label="Communication clarity" value={91} color="gold"/><SkillBar label="Example quality" value={76} color="coral"/><div className="score-method"><CircleHelp size={14}/> Scores reflect the quality and clarity of your practice responses.</div></section></div><div className="report-strength-grid"><div className="surface report-note"><div className="note-icon note-positive"><ArrowUpRight size={17}/></div><div className="eyebrow">WHAT YOU DID WELL</div><h3>You made your thinking easy to follow.</h3><p>Your examples felt grounded in real work, and you explained the “why” behind your decisions—not just the “what.”</p></div><div className="surface report-note"><div className="note-icon note-next"><Target size={17}/></div><div className="eyebrow">ONE THING TO TRY NEXT TIME</div><h3>Make the impact the headline.</h3><p>Start with the result you achieved, then bring us along for how you got there. It helps your strongest work land sooner.</p></div></div><div className="report-footer"><span><Sparkles size={15}/> Every interview is practice. Every practice is progress.</span><button className="button-primary" onClick={onBack}>Back to my interviews <ArrowRight size={15}/></button></div></> : activeTab === 'Question feedback' ? <div className="feedback-list">{['Tell me about a complex UI you built and how you approached its architecture.', 'How do you decide when to use client-side versus server-side rendering?', 'Walk me through how you would optimize a page with a slow Largest Contentful Paint.'].map((question, index) => <section className="surface feedback-card" key={question}><div className="feedback-card-head"><span>QUESTION 0{index + 1}</span><span className="feedback-score">{[88, 82, 79][index]} / 100</span></div><h3>{question}</h3><p>{['You set a clear context and explained the architecture in a way that was easy to follow. Try adding a little more about how you evaluated trade-offs.', 'You showed a strong grasp of the trade-offs. A brief example from your own work would make this answer even more memorable.', 'Your answer was technically sound. Lead with the user impact, then walk through the metrics and tools you would use.'][index]}</p><div className="feedback-tags"><span><CheckCircle2 size={14}/> Clear reasoning</span><span><Sparkles size={14}/> Add a concrete example</span></div></section>)}</div> : <div className="surface communication-card"><div className="communication-summary"><div className="communication-ring"><strong>91</strong><span>clarity</span></div><div><div className="eyebrow">YOUR COMMUNICATION STYLE</div><h3>Thoughtful and easy to follow.</h3><p>You gave yourself room to think and delivered answers at a comfortable pace. That’s a strength worth keeping.</p></div></div><div className="communication-metrics"><div><span>Speaking pace</span><strong>138 <small>wpm</small></strong><i>Comfortable and clear</i></div><div><span>Filler words</span><strong>4 <small>total</small></strong><i>Less than 1 per answer</i></div><div><span>Pauses</span><strong>6 <small>thoughtful</small></strong><i>Good use of reflection</i></div><div><span>Answer structure</span><strong>84 <small>/100</small></strong><i>Clear setup and outcome</i></div></div><div className="camera-feedback"><Video size={17}/><span><strong>Camera presence</strong>Relaxed framing and steady eye line. Your setup feels professional.</span><span className="camera-feedback-score">88</span></div></div>}</>
}

function EmptyState({ title, description, onAction }: { title: string; description: string; onAction: () => void }) { return <div className="surface empty-state"><div className="empty-icon"><Search size={19}/></div><h3>{title}</h3><p>{description}</p><button className="button-outline" onClick={onAction}>Start an interview <ArrowRight size={15}/></button></div> }
