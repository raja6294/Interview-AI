'use client'

import { useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  Activity,
  AudioLines,
  Award,
  BarChart3,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Download,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Plus,
  Search,
  Settings2,
  ShieldCheck,
  Sparkles,
  Target,
  Trash2,
  TrendingUp,
  Users,
  Video,
  X,
} from 'lucide-react'

export interface AdminUser {
  id: string
  name: string
  email: string
  role: 'ADMIN'
  plan: 'free' | 'pro'
}

type AdminSection =
  | 'overview'
  | 'interviews'
  | 'create'
  | 'live'
  | 'candidates'
  | 'questions'
  | 'results'
  | 'analytics'
  | 'schedule'
  | 'settings'

interface AdminStats {
  totalCandidates: number
  totalInterviews: number
  upcomingInterviews: number
  completedInterviews: number
  pendingEvaluations: number
  avgScore: number
  avgTechnical: number
  avgCommunication: number
  completionRate: number
}

interface CandidateRecord {
  id: string
  name: string
  email: string
  plan: string
  status: string
  resumeName: string
  skills: string[]
  totalInterviews: number
  averageScore: number | null
  history: {
    _id: string
    role: string
    type: string
    status: string
    score?: number
    scheduledAt?: string
  }[]
}

interface AdminInterviewRecord {
  _id: string
  title: string
  role: string
  level: string
  difficulty: string
  type: string
  durationMinutes: number
  customQuestions: string[]
  status: 'scheduled' | 'in_progress' | 'completed' | 'cancelled'
  score?: number
  interviewerNotes?: string
  scheduledAt?: string
  completedAt?: string
  candidateId?: { _id: string; name: string; email: string }
  userId?: { _id: string; name: string; email: string }
}

interface QuestionRecord {
  _id: string
  role: string
  category: 'Technical' | 'Behavioral' | 'Leadership'
  level: string
  tag: string
  prompt: string
}

interface ReportRecord {
  _id: string
  overallScore: number
  skillBreakdown: {
    technicalCorrectness: number
    answerCompleteness: number
    communicationClarity: number
    exampleQuality: number
  }
  answerRelevance: number
  confidenceFeedback: string
  aiAssessment: string
  interviewerFeedback?: string
  summary: string
  createdAt: string
  userId?: { name: string; email: string }
  interviewId?: {
    _id: string
    title: string
    role: string
    type: string
    level: string
    difficulty: string
    durationMinutes: number
  }
}

interface ResponseRecord {
  _id: string
  questionPrompt: string
  answerText: string
  score?: number
  feedback?: string
  createdAt: string
}

const adminNav: { id: AdminSection; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'interviews', label: 'Interview Management', icon: Video },
  { id: 'create', label: 'Create Interview', icon: Plus },
  { id: 'live', label: 'Live Interviews', icon: MessageSquare },
  { id: 'candidates', label: 'Candidate Management', icon: Users },
  { id: 'questions', label: 'Question Management', icon: BookOpen },
  { id: 'results', label: 'Interview Results', icon: Award },
  { id: 'analytics', label: 'Analytics & Reports', icon: BarChart3 },
  { id: 'schedule', label: 'Schedule & Calendar', icon: Calendar },
  { id: 'settings', label: 'Settings', icon: Settings2 },
]

function getInitials(name?: string) {
  const parts = (name || 'Admin').trim().split(/\s+/).filter(Boolean)
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

export default function AdminDashboard({
  user,
  initialSection = 'overview',
}: {
  user: AdminUser
  initialSection?: AdminSection
}) {
  const router = useRouter()
  const [section, setSection] = useState<AdminSection>(initialSection)
  const [mobileNav, setMobileNav] = useState(false)
  const [notice, setNotice] = useState('')
  const [loading, setLoading] = useState(true)

  const [stats, setStats] = useState<AdminStats>({
    totalCandidates: 0,
    totalInterviews: 0,
    upcomingInterviews: 0,
    completedInterviews: 0,
    pendingEvaluations: 0,
    avgScore: 0,
    avgTechnical: 0,
    avgCommunication: 0,
    completionRate: 0,
  })
  const [interviews, setInterviews] = useState<AdminInterviewRecord[]>([])
  const [candidates, setCandidates] = useState<CandidateRecord[]>([])
  const [questions, setQuestions] = useState<QuestionRecord[]>([])
  const [reports, setReports] = useState<ReportRecord[]>([])

  // Create Interview form state
  const [newCandidateId, setNewCandidateId] = useState('')
  const [newTitle, setNewTitle] = useState('')
  const [newRole, setNewRole] = useState('Frontend Engineer')
  const [newLevel, setNewLevel] = useState('Mid-level')
  const [newDifficulty, setNewDifficulty] = useState<'Easy' | 'Medium' | 'Hard'>('Medium')
  const [newType, setNewType] = useState<'Technical' | 'HR' | 'Behavioral' | 'Mixed'>('Technical')
  const [newDuration, setNewDuration] = useState(30)
  const [newScheduledAt, setNewScheduledAt] = useState('')
  const [newQuestionsText, setNewQuestionsText] = useState(
    'Tell me about a complex system or UI you architected recently.\nHow do you handle performance bottlenecks and trade-offs?',
  )
  const [creating, setCreating] = useState(false)

  // Live Interview Console state
  const [selectedInterviewId, setSelectedInterviewId] = useState('')
  const [liveResponses, setLiveResponses] = useState<ResponseRecord[]>([])
  const [askQuestion, setAskQuestion] = useState('')
  const [candidateResponseNote, setCandidateResponseNote] = useState('')
  const [interviewerNotes, setInterviewerNotes] = useState('')
  const [evalOverall, setEvalOverall] = useState(85)
  const [evalTech, setEvalTech] = useState(86)
  const [evalComm, setEvalComm] = useState(88)
  const [evalRel, setEvalRel] = useState(84)
  const [evalConfidence, setEvalConfidence] = useState('Confident, structured delivery.')
  const [evalAiSummary, setEvalAiSummary] = useState('Strong technical reasoning and clear examples.')
  const [evalFeedback, setEvalFeedback] = useState('Recommended to advance to the next round.')

  // Candidate Search & Question Creation
  const [candidateSearch, setCandidateSearch] = useState('')
  const [selectedCandidate, setSelectedCandidate] = useState<CandidateRecord | null>(null)
  const [qRole, setQRole] = useState('Frontend Engineer')
  const [qCategory, setQCategory] = useState<'Technical' | 'Behavioral' | 'Leadership'>('Technical')
  const [qLevel, setQLevel] = useState('Mid-level')
  const [qTag, setQTag] = useState('Architecture')
  const [qPrompt, setQPrompt] = useState('')

  const loadAll = useCallback(async () => {
    setLoading(true)
    try {
      const [ovRes, intRes, candRes, qRes, resRes] = await Promise.all([
        fetch('/api/admin/overview'),
        fetch('/api/admin/interviews'),
        fetch('/api/admin/candidates'),
        fetch('/api/admin/questions'),
        fetch('/api/admin/results'),
      ])
      if (ovRes.ok) {
        const d = (await ovRes.json()) as { stats: AdminStats }
        setStats(d.stats)
      }
      if (intRes.ok) {
        const d = (await intRes.json()) as { interviews: AdminInterviewRecord[] }
        setInterviews(d.interviews)
        if (!selectedInterviewId && d.interviews.length > 0) {
          setSelectedInterviewId(d.interviews[0]._id)
        }
      }
      if (candRes.ok) {
        const d = (await candRes.json()) as { candidates: CandidateRecord[] }
        setCandidates(d.candidates)
        if (!newCandidateId && d.candidates.length > 0) {
          setNewCandidateId(d.candidates[0].id)
        }
      }
      if (qRes.ok) {
        const d = (await qRes.json()) as { questions: QuestionRecord[] }
        setQuestions(d.questions)
      }
      if (resRes.ok) {
        const d = (await resRes.json()) as { reports: ReportRecord[] }
        setReports(d.reports)
      }
    } finally {
      setLoading(false)
    }
  }, [newCandidateId, selectedInterviewId])

  useEffect(() => {
    void loadAll()
  }, [loadAll])

  const loadLiveInterview = useCallback(async (id: string) => {
    if (!id) return
    const res = await fetch(`/api/admin/interviews/${id}`)
    if (!res.ok) return
    const data = (await res.json()) as {
      interview: AdminInterviewRecord
      responses: ResponseRecord[]
    }
    setLiveResponses(data.responses || [])
    setInterviewerNotes(data.interview.interviewerNotes || '')
    if (data.interview.customQuestions?.length && !askQuestion) {
      setAskQuestion(data.interview.customQuestions[0])
    }
  }, [askQuestion])

  useEffect(() => {
    if (section === 'live' && selectedInterviewId) {
      void loadLiveInterview(selectedInterviewId)
    }
  }, [section, selectedInterviewId, loadLiveInterview])

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' })
    router.push('/')
    router.refresh()
  }

  const handleCreateInterview = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newCandidateId) {
      setNotice('Please select a candidate before creating an interview.')
      return
    }
    setCreating(true)
    try {
      const res = await fetch('/api/admin/interviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          candidateId: newCandidateId,
          title: newTitle.trim() || `${newRole} — ${newType}`,
          role: newRole,
          level: newLevel,
          difficulty: newDifficulty,
          type: newType,
          durationMinutes: newDuration,
          scheduledAt: newScheduledAt || new Date().toISOString(),
          customQuestions: newQuestionsText.split('\n').map((l) => l.trim()).filter(Boolean),
        }),
      })
      const data = (await res.json()) as { error?: string }
      if (!res.ok) {
        setNotice(data.error || 'Failed to create interview.')
        return
      }
      setNotice('Interview created, assigned to candidate, and notification sent.')
      setNewTitle('')
      await loadAll()
      setSection('interviews')
    } finally {
      setCreating(false)
    }
  }

  const handleUpdateInterviewStatus = async (
    id: string,
    status: 'scheduled' | 'in_progress' | 'completed' | 'cancelled',
  ) => {
    const res = await fetch(`/api/admin/interviews/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    })
    if (res.ok) {
      setNotice(`Interview marked as ${status.replace('_', ' ')}.`)
      await loadAll()
    }
  }

  const handleRecordLiveResponse = async () => {
    if (!selectedInterviewId || !askQuestion.trim() || !candidateResponseNote.trim()) {
      setNotice('Enter both the question asked and the candidate response.')
      return
    }
    const res = await fetch(`/api/admin/interviews/${selectedInterviewId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        status: 'in_progress',
        interviewerNotes,
        recordQuestionPrompt: askQuestion,
        recordAnswerText: candidateResponseNote,
      }),
    })
    if (res.ok) {
      setCandidateResponseNote('')
      setNotice('Question & candidate response recorded.')
      await loadLiveInterview(selectedInterviewId)
    }
  }

  const handleSubmitEvaluation = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedInterviewId) return
    const res = await fetch(`/api/admin/interviews/${selectedInterviewId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        interviewerNotes,
        evaluation: {
          overallScore: evalOverall,
          technicalScore: evalTech,
          communicationScore: evalComm,
          answerRelevance: evalRel,
          confidenceFeedback: evalConfidence,
          aiAssessment: evalAiSummary,
          interviewerFeedback: evalFeedback,
        },
      }),
    })
    if (res.ok) {
      setNotice('Interview evaluation submitted and report published to candidate.')
      await loadAll()
      setSection('results')
    }
  }

  const handleCreateQuestion = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!qPrompt.trim()) return
    const res = await fetch('/api/admin/questions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        role: qRole,
        category: qCategory,
        level: qLevel,
        tag: qTag,
        prompt: qPrompt,
      }),
    })
    if (res.ok) {
      setQPrompt('')
      setNotice('Question added to question bank.')
      await loadAll()
    }
  }

  const handleDeleteQuestion = async (id: string) => {
    const res = await fetch(`/api/admin/questions?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    })
    if (res.ok) {
      setNotice('Question removed.')
      await loadAll()
    }
  }

  const downloadReportText = (report: ReportRecord) => {
    const content = [
      `InterviewAI Evaluation Report`,
      `Candidate: ${report.userId?.name || 'Candidate'} (${report.userId?.email || ''})`,
      `Role: ${report.interviewId?.role || ''} (${report.interviewId?.type || ''})`,
      `Overall Score: ${report.overallScore}/100`,
      `Technical: ${report.skillBreakdown.technicalCorrectness}/100`,
      `Communication: ${report.skillBreakdown.communicationClarity}/100`,
      `Answer Relevance: ${report.answerRelevance}/100`,
      `Confidence Feedback: ${report.confidenceFeedback}`,
      `AI Assessment: ${report.aiAssessment}`,
      `Interviewer Feedback: ${report.interviewerFeedback || 'N/A'}`,
    ].join('\n')
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `interview-report-${report._id}.txt`
    a.click()
    URL.revokeObjectURL(url)
  }

  const filteredCandidates = candidates.filter(
    (c) =>
      c.name.toLowerCase().includes(candidateSearch.toLowerCase()) ||
      c.email.toLowerCase().includes(candidateSearch.toLowerCase()),
  )

  const selectedLiveInterview = interviews.find((i) => i._id === selectedInterviewId)

  return (
    <div className="app-shell">
      <button
        className={`mobile-scrim ${mobileNav ? 'is-visible' : ''}`}
        aria-label="Close navigation"
        onClick={() => setMobileNav(false)}
      />
      <aside className={`sidebar ${mobileNav ? 'sidebar-open' : ''}`}>
        <div className="brand">
          <div className="brand-mark">
            <AudioLines size={19} strokeWidth={2.5} />
          </div>
          <span>
            interview<span className="brand-accent">ai</span>
          </span>
          <button
            className="icon-button sidebar-close"
            onClick={() => setMobileNav(false)}
            aria-label="Close menu"
          >
            <X size={18} />
          </button>
        </div>

        <div className="workspace-select">
          <div className="workspace-avatar">A</div>
          <div className="workspace-label">
            <strong>Admin Console</strong>
            <span>Interviewer &amp; Ops</span>
          </div>
          <ShieldCheck size={15} className="subtle-icon" />
        </div>

        <div className="nav-group">
          <div className="nav-label">ADMINISTRATION</div>
          {adminNav.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              className={`nav-item ${section === id ? 'active' : ''}`}
              onClick={() => {
                setSection(id)
                setMobileNav(false)
              }}
            >
              <Icon size={17} strokeWidth={1.8} />
              <span>{label}</span>
            </button>
          ))}
        </div>

        <div className="sidebar-spacer" />

        <div className="profile-button" style={{ cursor: 'default' }}>
          <div className="profile-avatar">{getInitials(user.name)}</div>
          <div className="profile-copy">
            <strong>{user.name}</strong>
            <span>Administrator</span>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            aria-label="Sign out"
            title="Sign out"
            style={{ background: 'none', border: 0, color: 'inherit', cursor: 'pointer' }}
          >
            <LogOut size={16} />
          </button>
        </div>
      </aside>

      <div className="main-column">
        <header className="topbar">
          <button
            className="icon-button mobile-menu"
            aria-label="Open navigation"
            onClick={() => setMobileNav(true)}
          >
            <Menu size={20} />
          </button>
          <div className="breadcrumbs">
            <span>Admin Portal</span>
            <ChevronRight size={14} />
            <strong>{adminNav.find((n) => n.id === section)?.label}</strong>
          </div>
          <div className="topbar-actions">
            <button
              className="button-primary small-button"
              onClick={() => setSection('create')}
            >
              <Plus size={15} /> Create interview
            </button>
            <button
              className="button-outline small-button"
              onClick={handleLogout}
            >
              <LogOut size={14} /> Sign out
            </button>
            <div className="topbar-avatar" title={`${user.name} (Admin)`}>
              {getInitials(user.name)}
            </div>
          </div>
        </header>

        <main className="page-content">
          {notice && (
            <div className="admin-notice" style={{ marginBottom: '16px' }}>
              <CheckCircle2 size={16} />
              {notice}
              <button onClick={() => setNotice('')} aria-label="Dismiss">
                <X size={15} />
              </button>
            </div>
          )}

          {section === 'overview' && (
            <>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">ADMINISTRATION OVERVIEW</div>
                  <h1>Welcome, {user.name}</h1>
                  <p>
                    Manage candidates, schedule interviews, conduct live evaluations,
                    and review performance reports.
                  </p>
                </div>
                <div className="heading-action">
                  <button
                    className="button-primary"
                    onClick={() => setSection('create')}
                  >
                    <Plus size={16} /> Create &amp; assign interview
                  </button>
                </div>
              </div>

              <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))' }}>
                <StatBox label="Total candidates" value={String(stats.totalCandidates)} delta="Registered in MongoDB" icon={Users} accent="lavender" />
                <StatBox label="Total interviews" value={String(stats.totalInterviews)} delta="Assigned & practice" icon={Video} accent="mint" />
                <StatBox label="Upcoming interviews" value={String(stats.upcomingInterviews)} delta="Scheduled or live" icon={Calendar} accent="peach" />
                <StatBox label="Completed interviews" value={String(stats.completedInterviews)} delta={`${stats.completionRate}% completion rate`} icon={CheckCircle2} accent="blue" />
                <StatBox label="Pending evaluations" value={String(stats.pendingEvaluations)} delta="Awaiting review" icon={Clock3} accent="lavender" />
                <StatBox label="Avg candidate score" value={`${stats.avgScore}/100`} delta="Across evaluated sessions" icon={Target} accent="mint" />
              </div>

              <div className="dashboard-grid" style={{ marginTop: '18px' }}>
                <section className="surface performance-card">
                  <div className="card-heading">
                    <div>
                      <h3>Interview &amp; Score Breakdown</h3>
                      <p>Live metrics computed from MongoDB evaluations</p>
                    </div>
                  </div>
                  <div className="skill-bars" style={{ marginTop: '16px' }}>
                    <MetricBar label="Technical score avg" value={stats.avgTechnical} color="purple" />
                    <MetricBar label="Communication score avg" value={stats.avgCommunication} color="teal" />
                    <MetricBar label="Completion rate" value={stats.completionRate} color="gold" />
                    <MetricBar label="Overall candidate avg" value={stats.avgScore} color="coral" />
                  </div>
                </section>

                <section className="surface focus-card">
                  <div className="card-heading">
                    <div>
                      <h3>Quick Admin Actions</h3>
                      <p>Conduct and review interviews</p>
                    </div>
                  </div>
                  <div style={{ display: 'grid', gap: '10px', marginTop: '14px' }}>
                    <button className="button-primary" onClick={() => setSection('live')}>
                      <MessageSquare size={15} /> Open Live Interviewer Console
                    </button>
                    <button className="button-outline" onClick={() => setSection('candidates')}>
                      <Users size={15} /> Browse Candidate Profiles
                    </button>
                    <button className="button-outline" onClick={() => setSection('results')}>
                      <Award size={15} /> Review Interview Results
                    </button>
                  </div>
                </section>
              </div>
            </>
          )}

          {section === 'interviews' && (
            <>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">INTERVIEW PIPELINE</div>
                  <h1>Interview Management</h1>
                  <p>Track scheduled, in-progress, completed, and cancelled interviews.</p>
                </div>
                <button className="button-primary" onClick={() => setSection('create')}>
                  <Plus size={16} /> New interview
                </button>
              </div>

              <div className="surface table-surface">
                <div className="table-scroll">
                  <table className="interview-table">
                    <thead>
                      <tr>
                        <th>ROLE &amp; TITLE</th>
                        <th>CANDIDATE</th>
                        <th>TYPE / LEVEL</th>
                        <th>SCHEDULED</th>
                        <th>STATUS</th>
                        <th>SCORE</th>
                        <th>ACTIONS</th>
                      </tr>
                    </thead>
                    <tbody>
                      {interviews.length === 0 ? (
                        <tr>
                          <td colSpan={7} style={{ textAlign: 'center', padding: '24px' }}>
                            {loading ? 'Loading interviews...' : 'No interviews created yet.'}
                          </td>
                        </tr>
                      ) : (
                        interviews.map((item) => (
                          <tr key={item._id}>
                            <td>
                              <strong>{item.role}</strong>
                              <div><small>{item.title}</small></div>
                            </td>
                            <td>
                              <strong>{item.candidateId?.name || item.userId?.name || 'Candidate'}</strong>
                              <div><small>{item.candidateId?.email || item.userId?.email}</small></div>
                            </td>
                            <td>{item.type} · {item.level}</td>
                            <td className="muted-cell">
                              {item.scheduledAt ? new Date(item.scheduledAt).toLocaleString() : 'Flexible'}
                            </td>
                            <td>
                              <span className={`type-pill ${item.status === 'completed' ? 'behavioral' : 'technical'}`}>
                                {item.status}
                              </span>
                            </td>
                            <td>{typeof item.score === 'number' ? `${item.score}/100` : '—'}</td>
                            <td>
                              <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end' }}>
                                <button
                                  className="button-outline small-button"
                                  onClick={() => {
                                    setSelectedInterviewId(item._id)
                                    setSection('live')
                                  }}
                                >
                                  Conduct
                                </button>
                                {item.status !== 'cancelled' && item.status !== 'completed' && (
                                  <button
                                    className="button-outline small-button"
                                    onClick={() => handleUpdateInterviewStatus(item._id, 'cancelled')}
                                  >
                                    Cancel
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

          {section === 'create' && (
            <>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">SCHEDULE &amp; ASSIGN</div>
                  <h1>Create Interview</h1>
                  <p>Configure an interview, assign it to a registered candidate, and notify them.</p>
                </div>
              </div>

              <form className="surface" style={{ padding: '22px', display: 'grid', gap: '14px', maxWidth: '760px' }} onSubmit={handleCreateInterview}>
                <label style={{ display: 'grid', gap: '6px', fontSize: '12px', fontWeight: 600 }}>
                  Assign to Candidate
                  <select
                    value={newCandidateId}
                    onChange={(e) => setNewCandidateId(e.target.value)}
                    required
                    style={{ padding: '9px 12px', borderRadius: '8px', border: '1px solid var(--border)' }}
                  >
                    <option value="">Select a registered candidate...</option>
                    {candidates.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.email})
                      </option>
                    ))}
                  </select>
                </label>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <label style={{ display: 'grid', gap: '6px', fontSize: '12px', fontWeight: 600 }}>
                    Job Role
                    <input
                      value={newRole}
                      onChange={(e) => setNewRole(e.target.value)}
                      required
                      style={{ padding: '9px 12px', borderRadius: '8px', border: '1px solid var(--border)' }}
                    />
                  </label>
                  <label style={{ display: 'grid', gap: '6px', fontSize: '12px', fontWeight: 600 }}>
                    Interview Title
                    <input
                      value={newTitle}
                      onChange={(e) => setNewTitle(e.target.value)}
                      placeholder={`${newRole} — ${newType}`}
                      style={{ padding: '9px 12px', borderRadius: '8px', border: '1px solid var(--border)' }}
                    />
                  </label>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px' }}>
                  <label style={{ display: 'grid', gap: '6px', fontSize: '12px', fontWeight: 600 }}>
                    Type
                    <select
                      value={newType}
                      onChange={(e) => setNewType(e.target.value as typeof newType)}
                      style={{ padding: '9px 12px', borderRadius: '8px', border: '1px solid var(--border)' }}
                    >
                      <option value="Technical">Technical</option>
                      <option value="HR">HR</option>
                      <option value="Behavioral">Behavioral</option>
                      <option value="Mixed">Mixed</option>
                    </select>
                  </label>
                  <label style={{ display: 'grid', gap: '6px', fontSize: '12px', fontWeight: 600 }}>
                    Experience Level
                    <select
                      value={newLevel}
                      onChange={(e) => setNewLevel(e.target.value)}
                      style={{ padding: '9px 12px', borderRadius: '8px', border: '1px solid var(--border)' }}
                    >
                      <option value="Entry-level">Entry-level</option>
                      <option value="Mid-level">Mid-level</option>
                      <option value="Senior">Senior</option>
                    </select>
                  </label>
                  <label style={{ display: 'grid', gap: '6px', fontSize: '12px', fontWeight: 600 }}>
                    Difficulty
                    <select
                      value={newDifficulty}
                      onChange={(e) => setNewDifficulty(e.target.value as typeof newDifficulty)}
                      style={{ padding: '9px 12px', borderRadius: '8px', border: '1px solid var(--border)' }}
                    >
                      <option value="Easy">Easy</option>
                      <option value="Medium">Medium</option>
                      <option value="Hard">Hard</option>
                    </select>
                  </label>
                  <label style={{ display: 'grid', gap: '6px', fontSize: '12px', fontWeight: 600 }}>
                    Duration (min)
                    <input
                      type="number"
                      min={10}
                      max={120}
                      value={newDuration}
                      onChange={(e) => setNewDuration(Number(e.target.value))}
                      style={{ padding: '9px 12px', borderRadius: '8px', border: '1px solid var(--border)' }}
                    />
                  </label>
                </div>

                <label style={{ display: 'grid', gap: '6px', fontSize: '12px', fontWeight: 600 }}>
                  Schedule Date &amp; Time
                  <input
                    type="datetime-local"
                    value={newScheduledAt}
                    onChange={(e) => setNewScheduledAt(e.target.value)}
                    style={{ padding: '9px 12px', borderRadius: '8px', border: '1px solid var(--border)' }}
                  />
                </label>

                <label style={{ display: 'grid', gap: '6px', fontSize: '12px', fontWeight: 600 }}>
                  Interview Questions (one per line)
                  <textarea
                    rows={4}
                    value={newQuestionsText}
                    onChange={(e) => setNewQuestionsText(e.target.value)}
                    style={{ padding: '9px 12px', borderRadius: '8px', border: '1px solid var(--border)' }}
                  />
                </label>

                <div>
                  <button className="button-primary" type="submit" disabled={creating}>
                    <Plus size={15} /> {creating ? 'Creating...' : 'Create & Assign Interview'}
                  </button>
                </div>
              </form>
            </>
          )}

          {section === 'live' && (
            <>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">INTERVIEWER CONSOLE</div>
                  <h1>Live Interviews</h1>
                  <p>Conduct an assigned interview, record responses, and submit final evaluations.</p>
                </div>
              </div>

              <div className="surface" style={{ padding: '18px', marginBottom: '16px', display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
                <strong style={{ fontSize: '12px' }}>Active Interview Session:</strong>
                <select
                  value={selectedInterviewId}
                  onChange={(e) => setSelectedInterviewId(e.target.value)}
                  style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid var(--border)', minWidth: '280px' }}
                >
                  <option value="">Select an interview...</option>
                  {interviews.map((i) => (
                    <option key={i._id} value={i._id}>
                      {i.candidateId?.name || i.userId?.name || 'Candidate'} — {i.role} ({i.status})
                    </option>
                  ))}
                </select>
                {selectedLiveInterview && selectedLiveInterview.status === 'scheduled' && (
                  <button
                    className="button-primary small-button"
                    onClick={() => handleUpdateInterviewStatus(selectedLiveInterview._id, 'in_progress')}
                  >
                    Start Live Session
                  </button>
                )}
              </div>

              {selectedLiveInterview && (
                <div className="dashboard-grid">
                  <section className="surface" style={{ padding: '18px', display: 'grid', gap: '12px' }}>
                    <h3>Ask Question &amp; Record Response</h3>
                    <input
                      placeholder="Question prompt to ask candidate..."
                      value={askQuestion}
                      onChange={(e) => setAskQuestion(e.target.value)}
                      style={{ padding: '9px 12px', borderRadius: '8px', border: '1px solid var(--border)' }}
                    />
                    <textarea
                      rows={3}
                      placeholder="Record candidate response or live notes..."
                      value={candidateResponseNote}
                      onChange={(e) => setCandidateResponseNote(e.target.value)}
                      style={{ padding: '9px 12px', borderRadius: '8px', border: '1px solid var(--border)' }}
                    />
                    <button className="button-outline" type="button" onClick={handleRecordLiveResponse}>
                      Save Question &amp; Response
                    </button>

                    <div style={{ marginTop: '8px' }}>
                      <strong style={{ fontSize: '12px' }}>Recorded Candidate Responses ({liveResponses.length})</strong>
                      <div style={{ display: 'grid', gap: '8px', marginTop: '8px' }}>
                        {liveResponses.map((r) => (
                          <div key={r._id} style={{ padding: '10px', borderRadius: '8px', background: 'var(--muted)', fontSize: '12px' }}>
                            <strong>Q: {r.questionPrompt}</strong>
                            <p style={{ margin: '4px 0 0' }}>A: {r.answerText}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </section>

                  <form className="surface" style={{ padding: '18px', display: 'grid', gap: '10px' }} onSubmit={handleSubmitEvaluation}>
                    <h3>Submit Interview Evaluation</h3>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                      <label style={{ fontSize: '11px' }}>
                        Overall Score (0–100)
                        <input type="number" min={0} max={100} value={evalOverall} onChange={(e) => setEvalOverall(Number(e.target.value))} style={{ width: '100%', padding: '7px', borderRadius: '6px', border: '1px solid var(--border)' }} />
                      </label>
                      <label style={{ fontSize: '11px' }}>
                        Technical Knowledge
                        <input type="number" min={0} max={100} value={evalTech} onChange={(e) => setEvalTech(Number(e.target.value))} style={{ width: '100%', padding: '7px', borderRadius: '6px', border: '1px solid var(--border)' }} />
                      </label>
                      <label style={{ fontSize: '11px' }}>
                        Communication Score
                        <input type="number" min={0} max={100} value={evalComm} onChange={(e) => setEvalComm(Number(e.target.value))} style={{ width: '100%', padding: '7px', borderRadius: '6px', border: '1px solid var(--border)' }} />
                      </label>
                      <label style={{ fontSize: '11px' }}>
                        Answer Relevance
                        <input type="number" min={0} max={100} value={evalRel} onChange={(e) => setEvalRel(Number(e.target.value))} style={{ width: '100%', padding: '7px', borderRadius: '6px', border: '1px solid var(--border)' }} />
                      </label>
                    </div>
                    <label style={{ fontSize: '11px' }}>
                      Confidence &amp; Presentation Feedback
                      <input value={evalConfidence} onChange={(e) => setEvalConfidence(e.target.value)} style={{ width: '100%', padding: '7px', borderRadius: '6px', border: '1px solid var(--border)' }} />
                    </label>
                    <label style={{ fontSize: '11px' }}>
                      AI Assessment Summary
                      <textarea rows={2} value={evalAiSummary} onChange={(e) => setEvalAiSummary(e.target.value)} style={{ width: '100%', padding: '7px', borderRadius: '6px', border: '1px solid var(--border)' }} />
                    </label>
                    <label style={{ fontSize: '11px' }}>
                      Interviewer Notes &amp; Final Feedback
                      <textarea rows={3} value={evalFeedback} onChange={(e) => setEvalFeedback(e.target.value)} style={{ width: '100%', padding: '7px', borderRadius: '6px', border: '1px solid var(--border)' }} />
                    </label>
                    <button className="button-primary" type="submit">
                      Publish Evaluation &amp; Complete Interview
                    </button>
                  </form>
                </div>
              )}
            </>
          )}

          {section === 'candidates' && (
            <>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">CANDIDATE DIRECTORY</div>
                  <h1>Candidate Management</h1>
                  <p>Search registered candidates, inspect resumes and scores, and assign interviews.</p>
                </div>
              </div>

              <div style={{ marginBottom: '14px' }}>
                <label className="search-box" style={{ maxWidth: '360px' }}>
                  <Search size={16} />
                  <input
                    placeholder="Search candidates by name or email..."
                    value={candidateSearch}
                    onChange={(e) => setCandidateSearch(e.target.value)}
                  />
                </label>
              </div>

              <div className="surface table-surface">
                <div className="table-scroll">
                  <table className="interview-table">
                    <thead>
                      <tr>
                        <th>CANDIDATE</th>
                        <th>RESUME</th>
                        <th>INTERVIEWS</th>
                        <th>AVG SCORE</th>
                        <th>ACTIONS</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredCandidates.map((c) => (
                        <tr key={c.id}>
                          <td>
                            <strong>{c.name}</strong>
                            <div><small>{c.email}</small></div>
                          </td>
                          <td>{c.resumeName || 'Not uploaded'}</td>
                          <td>{c.totalInterviews}</td>
                          <td>{c.averageScore !== null ? `${c.averageScore}/100` : '—'}</td>
                          <td>
                            <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end' }}>
                              <button
                                className="button-outline small-button"
                                onClick={() => setSelectedCandidate(c)}
                              >
                                Profile
                              </button>
                              <button
                                className="button-primary small-button"
                                onClick={() => {
                                  setNewCandidateId(c.id)
                                  setSection('create')
                                }}
                              >
                                Assign interview
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {selectedCandidate && (
                <div className="surface" style={{ marginTop: '16px', padding: '18px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h3>{selectedCandidate.name} — Profile &amp; History</h3>
                    <button className="icon-button" onClick={() => setSelectedCandidate(null)}><X size={16} /></button>
                  </div>
                  <p style={{ fontSize: '12px', color: 'var(--muted-foreground)' }}>
                    Email: {selectedCandidate.email} · Resume: {selectedCandidate.resumeName || 'None'} · Skills: {selectedCandidate.skills.join(', ') || 'None listed'}
                  </p>
                </div>
              )}
            </>
          )}

          {section === 'questions' && (
            <>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">CURATED PROMPTS</div>
                  <h1>Question Management</h1>
                  <p>Manage technical, behavioral, and leadership questions in MongoDB.</p>
                </div>
              </div>

              <form className="surface" style={{ padding: '18px', marginBottom: '16px', display: 'grid', gap: '10px' }} onSubmit={handleCreateQuestion}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '10px' }}>
                  <input value={qRole} onChange={(e) => setQRole(e.target.value)} placeholder="Role" style={{ padding: '8px', borderRadius: '8px', border: '1px solid var(--border)' }} />
                  <select value={qCategory} onChange={(e) => setQCategory(e.target.value as typeof qCategory)} style={{ padding: '8px', borderRadius: '8px', border: '1px solid var(--border)' }}>
                    <option value="Technical">Technical</option>
                    <option value="Behavioral">Behavioral</option>
                    <option value="Leadership">Leadership</option>
                  </select>
                  <input value={qLevel} onChange={(e) => setQLevel(e.target.value)} placeholder="Level" style={{ padding: '8px', borderRadius: '8px', border: '1px solid var(--border)' }} />
                  <input value={qTag} onChange={(e) => setQTag(e.target.value)} placeholder="Tag" style={{ padding: '8px', borderRadius: '8px', border: '1px solid var(--border)' }} />
                </div>
                <div style={{ display: 'flex', gap: '10px' }}>
                  <input
                    value={qPrompt}
                    onChange={(e) => setQPrompt(e.target.value)}
                    placeholder="Enter a new interview question..."
                    required
                    style={{ flex: 1, padding: '8px 12px', borderRadius: '8px', border: '1px solid var(--border)' }}
                  />
                  <button className="button-primary" type="submit"><Plus size={15} /> Add question</button>
                </div>
              </form>

              <div className="question-grid">
                {questions.map((q) => (
                  <article className="surface question-card" key={q._id}>
                    <div className="question-card-top">
                      <span className={`type-pill ${q.category.toLowerCase()}`}>{q.category}</span>
                      <button className="icon-button" onClick={() => handleDeleteQuestion(q._id)} aria-label="Delete question">
                        <Trash2 size={15} />
                      </button>
                    </div>
                    <h3>{q.prompt}</h3>
                    <div className="question-card-meta">
                      <span>{q.role}</span><i /><span>{q.level}</span><i /><span>{q.tag}</span>
                    </div>
                  </article>
                ))}
              </div>
            </>
          )}

          {section === 'results' && (
            <>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">EVALUATION REPORTS</div>
                  <h1>Interview Results</h1>
                  <p>Review candidate technical, communication, relevance, and interviewer feedback.</p>
                </div>
                <button className="button-outline" onClick={() => window.print()}>
                  <Download size={15} /> Print / PDF
                </button>
              </div>

              <div style={{ display: 'grid', gap: '14px' }}>
                {reports.length === 0 ? (
                  <div className="surface" style={{ padding: '24px' }}>No interview reports have been published yet.</div>
                ) : (
                  reports.map((rep) => (
                    <section className="surface" style={{ padding: '18px' }} key={rep._id}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                        <div>
                          <strong>{rep.userId?.name || 'Candidate'}</strong> · <small>{rep.userId?.email}</small>
                          <div style={{ fontSize: '12px', color: 'var(--muted-foreground)' }}>
                            {rep.interviewId?.role || 'Interview'} ({rep.interviewId?.type || 'Session'})
                          </div>
                        </div>
                        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                          <span className="type-pill technical">Overall: {rep.overallScore}/100</span>
                          <button className="button-outline small-button" onClick={() => downloadReportText(rep)}>
                            <Download size={14} /> Download
                          </button>
                        </div>
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '10px', marginTop: '12px', fontSize: '12px' }}>
                        <div>Technical: <strong>{rep.skillBreakdown.technicalCorrectness}/100</strong></div>
                        <div>Communication: <strong>{rep.skillBreakdown.communicationClarity}/100</strong></div>
                        <div>Answer Relevance: <strong>{rep.answerRelevance}/100</strong></div>
                        <div>Confidence: <strong>{rep.confidenceFeedback}</strong></div>
                      </div>
                      <p style={{ marginTop: '10px', fontSize: '12px' }}><strong>AI Assessment:</strong> {rep.aiAssessment}</p>
                      {rep.interviewerFeedback && (
                        <p style={{ marginTop: '4px', fontSize: '12px' }}><strong>Interviewer Feedback:</strong> {rep.interviewerFeedback}</p>
                      )}
                    </section>
                  ))
                )}
              </div>
            </>
          )}

          {section === 'analytics' && (
            <>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">PLATFORM INSIGHTS</div>
                  <h1>Analytics &amp; Reports</h1>
                  <p>Aggregate candidate performance and completion metrics.</p>
                </div>
              </div>
              <div className="stats-grid">
                <StatBox label="Completion rate" value={`${stats.completionRate}%`} delta="Completed vs total" icon={TrendingUp} accent="mint" />
                <StatBox label="Technical avg" value={`${stats.avgTechnical}/100`} delta="Across evaluated interviews" icon={Sparkles} accent="lavender" />
                <StatBox label="Communication avg" value={`${stats.avgCommunication}/100`} delta="Clarity & structure" icon={Activity} accent="blue" />
                <StatBox label="Reports generated" value={String(reports.length)} delta="Stored in MongoDB" icon={FileText} accent="peach" />
              </div>
            </>
          )}

          {section === 'schedule' && (
            <>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">TIMELINE</div>
                  <h1>Schedule &amp; Calendar</h1>
                  <p>Upcoming and scheduled interviews across all candidates.</p>
                </div>
              </div>
              <div className="surface" style={{ padding: '18px', display: 'grid', gap: '10px' }}>
                {interviews.filter((i) => i.status === 'scheduled' || i.status === 'in_progress').length === 0 ? (
                  <p style={{ fontSize: '13px' }}>No upcoming scheduled interviews.</p>
                ) : (
                  interviews
                    .filter((i) => i.status === 'scheduled' || i.status === 'in_progress')
                    .map((item) => (
                      <div key={item._id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 12px', borderRadius: '8px', border: '1px solid var(--border)' }}>
                        <div>
                          <strong>{item.candidateId?.name || 'Candidate'} — {item.role}</strong>
                          <div style={{ fontSize: '12px', color: 'var(--muted-foreground)' }}>
                            {item.scheduledAt ? new Date(item.scheduledAt).toLocaleString() : 'Unscheduled'} · {item.durationMinutes} min · {item.type}
                          </div>
                        </div>
                        <button
                          className="button-primary small-button"
                          onClick={() => {
                            setSelectedInterviewId(item._id)
                            setSection('live')
                          }}
                        >
                          Open Live Room
                        </button>
                      </div>
                    ))
                )}
              </div>
            </>
          )}

          {section === 'settings' && (
            <>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">ADMINISTRATION</div>
                  <h1>Settings</h1>
                  <p>Role-based access control and administrator session configuration.</p>
                </div>
              </div>
              <div className="surface" style={{ padding: '20px', maxWidth: '640px', display: 'grid', gap: '10px' }}>
                <div><strong>Administrator Name:</strong> {user.name}</div>
                <div><strong>Email:</strong> {user.email}</div>
                <div><strong>Role:</strong> {user.role.toUpperCase()}</div>
                <div><strong>Access Policy:</strong> Server-verified `HttpOnly` session cookies + `/api/admin/*` RBAC guards.</div>
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  )
}

function StatBox({
  label,
  value,
  delta,
  icon: Icon,
  accent,
}: {
  label: string
  value: string
  delta: string
  icon: typeof Activity
  accent: string
}) {
  return (
    <div className="surface stat-card">
      <div className="stat-top">
        <span>{label}</span>
        <div className={`stat-icon ${accent}`}>
          <Icon size={17} />
        </div>
      </div>
      <div className="stat-value">{value}</div>
      <div className="stat-delta">{delta}</div>
    </div>
  )
}

function MetricBar({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="skill-bar-row">
      <span>{label}</span>
      <div className="skill-track">
        <i className={`skill-fill ${color}`} style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
      </div>
      <b>{value}</b>
    </div>
  )
}
