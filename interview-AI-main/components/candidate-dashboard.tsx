'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  Activity,
  ArrowRight,
  AudioLines,
  BarChart3,
  Bell,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Download,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  Mic,
  MicOff,
  Play,
  Plus,
  Settings2,
  ShieldCheck,
  Sparkles,
  Target,
  Trash2,
  Upload,
  User as UserIcon,
  Video,
  X,
} from 'lucide-react'

export interface CandidateUser {
  id: string
  name: string
  email: string
  role: 'CANDIDATE'
  plan: 'free' | 'pro'
}

type CandidateSection =
  | 'overview'
  | 'interviews'
  | 'practice'
  | 'progress'
  | 'resume'
  | 'questions'
  | 'notifications'
  | 'profile'
  | 'settings'

interface CandidateInterview {
  _id: string
  title: string
  role: string
  level: string
  difficulty: 'Easy' | 'Medium' | 'Hard'
  type: 'Technical' | 'HR' | 'Behavioral' | 'General' | 'Mixed'
  durationMinutes: number
  customQuestions: string[]
  mode: 'assigned' | 'practice'
  status: 'scheduled' | 'in_progress' | 'completed' | 'cancelled'
  score?: number
  scheduledAt?: string
  completedAt?: string
}

interface WeightedCategory {
  score: number | null
  weight: number
  reason: string
}

interface CandidateReport {
  _id: string
  overallScore: number
  weightedBreakdown?: {
    technicalKnowledge: WeightedCategory
    communication: WeightedCategory
    answerRelevance: WeightedCategory
    answerStructure: WeightedCategory
    speakingDelivery: WeightedCategory
    videoPresentation: WeightedCategory
  }
  strongestAreas?: string[]
  weakestAreas?: string[]
  correctlyExplainedConcepts?: string[]
  missingTechnicalConcepts?: string[]
  incorrectExplanations?: string[]
  communicationFeedback?: string
  recommendedTopics?: string[]
  transparencyNote?: string
  aiAssessment: string
  interviewerFeedback?: string
  improvements?: string[]
  createdAt: string
  interviewId?: {
    _id: string
    title: string
    role: string
    type: string
    level?: string
    difficulty?: string
  }
}

interface CandidateResponseRecord {
  _id: string
  interviewId: string
  questionPrompt: string
  answerText: string
  transcript?: string
  score?: number
  feedback?: string
}

interface CandidateResume {
  fileName: string
  skills: string[]
  projects: string[]
  experience: string[]
  education: string[]
}

interface CandidateNotification {
  _id: string
  title: string
  message: string
  read: boolean
  createdAt: string
}

interface CandidateQuestion {
  _id: string
  role: string
  category: string
  level: string
  tag: string
  prompt: string
}

interface SubmittedAnswer {
  questionPrompt: string
  answerText: string
  transcript: string
  difficulty: string
  isFollowup: boolean
  audioDurationSeconds?: number
  speakingPaceWpm?: number
  fillerWordCount?: number
  pauseCount?: number
}

const candidateNav: { id: CandidateSection; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'interviews', label: 'My Interviews', icon: Video },
  { id: 'practice', label: 'AI Interview Practice', icon: Sparkles },
  { id: 'progress', label: 'Feedback & Reports', icon: BarChart3 },
  { id: 'resume', label: 'Resume Studio', icon: FileText },
  { id: 'questions', label: 'Question Bank', icon: BookOpen },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'profile', label: 'My Profile', icon: UserIcon },
  { id: 'settings', label: 'Settings', icon: Settings2 },
]

function getInitials(name?: string) {
  const parts = (name || 'User').trim().split(/\s+/).filter(Boolean)
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

function countFillers(text: string): number {
  const matches = text.toLowerCase().match(/\b(um|uh|like|you know|basically|actually)\b/g)
  return matches ? matches.length : 0
}

export default function CandidateDashboard({
  user,
  initialSection = 'overview',
}: {
  user: CandidateUser
  initialSection?: CandidateSection
}) {
  const router = useRouter()
  const [section, setSection] = useState<CandidateSection>(initialSection)
  const [mobileNav, setMobileNav] = useState(false)
  const [notice, setNotice] = useState('')
  const [errorMsg, setErrorMsg] = useState('')
  const [displayName, setDisplayName] = useState(user.name || 'User')

  const [stats, setStats] = useState({
    totalSessions: 0,
    upcomingAssigned: 0,
    avgScore: 0,
    unreadNotifications: 0,
  })
  const [interviews, setInterviews] = useState<CandidateInterview[]>([])
  const [reports, setReports] = useState<CandidateReport[]>([])
  const [responses, setResponses] = useState<CandidateResponseRecord[]>([])
  const [resume, setResume] = useState<CandidateResume | null>(null)
  const [notifications, setNotifications] = useState<CandidateNotification[]>([])
  const [questions, setQuestions] = useState<CandidateQuestion[]>([])

  // Profile & Resume state
  const [skillsInput, setSkillsInput] = useState('React, TypeScript, Next.js')
  const [uploadingResume, setUploadingResume] = useState(false)

  // AI Practice setup state
  const [practiceRole, setPracticeRole] = useState('Frontend Engineer')
  const [practiceLevel, setPracticeLevel] = useState('Mid-level')
  const [practiceType, setPracticeType] = useState<'Technical' | 'HR' | 'Behavioral' | 'General' | 'Mixed'>('Technical')
  const [practiceDifficulty, setPracticeDifficulty] = useState<'Easy' | 'Medium' | 'Hard'>('Medium')
  const [practiceDuration, setPracticeDuration] = useState(20)
  const [practiceLanguage, setPracticeLanguage] = useState('English')
  const [useResumeForAI, setUseResumeForAI] = useState(true)
  const [startingAI, setStartingAI] = useState(false)

  // Active Interview Room state
  const [activeSession, setActiveSession] = useState<CandidateInterview | null>(null)
  const [roomQuestions, setRoomQuestions] = useState<string[]>([])
  const [roomMode, setRoomMode] = useState<'ai' | 'question-bank'>('ai')
  const [roomNotice, setRoomNotice] = useState('')
  const [questionIndex, setQuestionIndex] = useState(0)
  const [currentDifficulty, setCurrentDifficulty] = useState<'Easy' | 'Medium' | 'Hard'>('Medium')
  const [adaptiveNote, setAdaptiveNote] = useState('')
  const [currentAnswer, setCurrentAnswer] = useState('')
  const [submittedAnswers, setSubmittedAnswers] = useState<SubmittedAnswer[]>([])
  const [submittingSession, setSubmittingSession] = useState(false)

  // Audio recording + Whisper transcription state
  const [recording, setRecording] = useState(false)
  const [transcribing, setTranscribing] = useState(false)
  const [micError, setMicError] = useState('')
  const [apiTranscript, setApiTranscript] = useState('')
  const [lastAudioDuration, setLastAudioDuration] = useState<number | undefined>(undefined)
  const [openaiStatus, setOpenaiStatus] = useState<{ ok: boolean; message: string } | null>(null)
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const audioChunksRef = useRef<Blob[]>([])
  const recordStartRef = useRef<number>(0)

  useEffect(() => {
    if (section !== 'practice') return
    fetch('/api/health/openai')
      .then(async (res) => {
        const d = (await res.json()) as { success?: boolean; message?: string }
        setOpenaiStatus({ ok: Boolean(res.ok && d.success), message: d.message || 'Unavailable' })
      })
      .catch(() => setOpenaiStatus({ ok: false, message: 'Unable to check OpenAI API status.' }))
  }, [section])

  const loadData = useCallback(async () => {
    const [ovRes, qRes] = await Promise.all([
      fetch('/api/candidate/overview'),
      fetch('/api/candidate/questions'),
    ])

    if (ovRes.ok) {
      const data = (await ovRes.json()) as {
        profile: { name: string; skills?: string[] }
        resume: CandidateResume | null
        stats: typeof stats
        interviews: CandidateInterview[]
        reports: CandidateReport[]
        responses: CandidateResponseRecord[]
        notifications: CandidateNotification[]
      }
      if (data.profile?.name) setDisplayName(data.profile.name)
      if (data.profile?.skills?.length) setSkillsInput(data.profile.skills.join(', '))
      setResume(data.resume || null)
      setStats(data.stats)
      setInterviews(data.interviews || [])
      setReports(data.reports || [])
      setResponses(data.responses || [])
      setNotifications(data.notifications || [])
    }

    if (qRes.ok) {
      const qData = (await qRes.json()) as { questions: CandidateQuestion[] }
      setQuestions(qData.questions || [])
    }
  }, [])

  useEffect(() => {
    void loadData()
  }, [loadData])

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' })
    router.push('/')
    router.refresh()
  }

  const startAIInterview = async () => {
    setErrorMsg('')
    setStartingAI(true)
    try {
      const aiRes = await fetch('/api/ai/generate-questions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role: practiceRole,
          level: practiceLevel,
          category: practiceType,
          difficulty: practiceDifficulty,
          count: 5,
          language: practiceLanguage,
          useResume: useResumeForAI && Boolean(resume),
        }),
      })

      const aiData = (await aiRes.json()) as {
        success?: boolean
        mode?: 'ai' | 'question-bank'
        notice?: string
        questions?: { id?: string; question?: string; prompt?: string }[]
        error?: string
      }

      if (!aiRes.ok || !aiData.questions?.length) {
        setErrorMsg(aiData.error || 'Unable to load interview questions.')
        return
      }

      const prompts = aiData.questions
        .map((q) => (q.question || q.prompt || '').trim())
        .filter(Boolean)

      if (prompts.length === 0) {
        setErrorMsg('Received an empty question list. Please try again.')
        return
      }

      const createRes = await fetch('/api/candidate/interviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role: practiceRole,
          level: practiceLevel,
          difficulty: practiceDifficulty,
          type: practiceType,
          durationMinutes: practiceDuration,
          resumeName: resume?.fileName || '',
          customQuestions: prompts,
        }),
      })

      if (!createRes.ok) {
        setErrorMsg('Failed to initialize interview session in database.')
        return
      }

      const created = (await createRes.json()) as { interview: CandidateInterview }
      setActiveSession(created.interview)
      setRoomQuestions(prompts)
      setRoomMode(aiData.mode === 'question-bank' ? 'question-bank' : 'ai')
      setRoomNotice(aiData.notice || '')
      setCurrentDifficulty(practiceDifficulty)
      setAdaptiveNote('')
      setQuestionIndex(0)
      setCurrentAnswer('')
      setSubmittedAnswers([])
      setLastAudioDuration(undefined)
    } finally {
      setStartingAI(false)
    }
  }

  const joinAssignedInterview = (interview: CandidateInterview) => {
    if (!interview.customQuestions?.length) {
      setErrorMsg('This assigned interview has no questions configured yet.')
      return
    }
    setActiveSession(interview)
    setRoomQuestions(interview.customQuestions)
    setCurrentDifficulty(interview.difficulty || 'Medium')
    setAdaptiveNote('')
    setQuestionIndex(0)
    setCurrentAnswer('')
    setSubmittedAnswers([])
    setLastAudioDuration(undefined)
  }

  const toggleRecording = async () => {
    setMicError('')
    if (recording && mediaRecorderRef.current) {
      mediaRecorderRef.current.stop()
      setRecording(false)
      return
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const recorder = new MediaRecorder(stream)
      audioChunksRef.current = []
      recordStartRef.current = Date.now()

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) audioChunksRef.current.push(event.data)
      }

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop())
        const durationSec = Math.max(
          1,
          Math.round((Date.now() - recordStartRef.current) / 1000),
        )
        setLastAudioDuration(durationSec)

        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' })
        const formData = new FormData()
        formData.append('audio', audioBlob, 'answer.webm')

        setTranscribing(true)
        try {
          const res = await fetch('/api/ai/transcribe', {
            method: 'POST',
            body: formData,
          })
          const data = (await res.json()) as { transcript?: string; error?: string }
          if (!res.ok || !data.transcript) {
            setMicError(data.error || 'Transcription failed.')
            return
          }
          setApiTranscript(data.transcript)
          setCurrentAnswer((prev) =>
            prev ? `${prev.trim()} ${data.transcript}` : data.transcript!,
          )
        } catch {
          setMicError('Failed to send audio for Whisper transcription.')
        } finally {
          setTranscribing(false)
        }
      }

      mediaRecorderRef.current = recorder
      recorder.start()
      setRecording(true)
    } catch {
      setMicError(
        'Microphone permission denied or unavailable. Please allow microphone access or type your response.',
      )
    }
  }

  const handleNextOrSubmitAnswer = async () => {
    if (!activeSession || !currentAnswer.trim()) return

    const text = currentAnswer.trim()
    const words = text.split(/\s+/).filter(Boolean).length
    const wpm = lastAudioDuration
      ? Math.round((words / lastAudioDuration) * 60)
      : undefined

    const entry: SubmittedAnswer = {
      questionPrompt: roomQuestions[questionIndex],
      answerText: text,
      transcript: apiTranscript || text,
      difficulty: currentDifficulty,
      isFollowup: false,
      audioDurationSeconds: lastAudioDuration,
      speakingPaceWpm: wpm,
      fillerWordCount: lastAudioDuration ? countFillers(text) : undefined,
      pauseCount: lastAudioDuration ? Math.max(1, Math.floor(lastAudioDuration / 8)) : undefined,
    }

    try {
      await fetch('/api/ai/evaluate-answer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: entry.questionPrompt,
          answer: entry.answerText,
          role: activeSession.role,
          level: activeSession.level,
          difficulty: currentDifficulty,
        }),
      })
    } catch {
      // Handled during final report generation
    }

    const updated = [...submittedAnswers, entry]
    setSubmittedAnswers(updated)
    setCurrentAnswer('')
    setApiTranscript('')
    setLastAudioDuration(undefined)

    if (questionIndex + 1 < roomQuestions.length) {
      // Adaptive follow-up check on first question in practice mode
      if (questionIndex === 0 && activeSession.mode === 'practice') {
        try {
          const fRes = await fetch('/api/ai/followup', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              role: activeSession.role,
              level: activeSession.level,
              type: activeSession.type,
              currentDifficulty,
              previousQuestion: entry.questionPrompt,
              previousAnswer: entry.answerText,
              language: practiceLanguage,
            }),
          })
          if (fRes.ok) {
            const fData = (await fRes.json()) as {
              nextDifficulty: 'Easy' | 'Medium' | 'Hard'
              followupQuestion: string
              reason: string
            }
            setCurrentDifficulty(fData.nextDifficulty)
            setAdaptiveNote(`Adaptive difficulty → ${fData.nextDifficulty}: ${fData.reason}`)
            setRoomQuestions((prev) => {
              const copy = [...prev]
              copy[questionIndex + 1] = fData.followupQuestion
              return copy
            })
          }
        } catch {
          // Continue with next question if follow-up call fails
        }
      }

      setQuestionIndex((i) => i + 1)
      return
    }

    setSubmittingSession(true)
    setErrorMsg('')
    try {
      const res = await fetch('/api/ai/generate-report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          interviewId: activeSession._id,
          answers: updated,
        }),
      })
      const data = (await res.json()) as { error?: string }
      if (!res.ok) {
        setErrorMsg(data.error || 'Failed to evaluate interview responses.')
        return
      }
      setActiveSession(null)
      setNotice('Interview evaluated by AI and report saved to MongoDB.')
      await loadData()
      setSection('progress')
    } finally {
      setSubmittingSession(false)
    }
  }

  const handleUploadResume = async (file: File) => {
    setErrorMsg('')
    setUploadingResume(true)
    try {
      const formData = new FormData()
      formData.append('resume', file)
      const res = await fetch('/api/candidate/resume', {
        method: 'POST',
        body: formData,
      })
      const data = (await res.json()) as { resume?: CandidateResume; error?: string }
      if (!res.ok) {
        setErrorMsg(data.error || 'Failed to parse resume.')
        return
      }
      setNotice('Resume parsed with AI and saved to MongoDB.')
      await loadData()
    } finally {
      setUploadingResume(false)
    }
  }

  const handleDeleteResume = async () => {
    const res = await fetch('/api/candidate/resume', { method: 'DELETE' })
    if (res.ok) {
      setResume(null)
      setNotice('Uploaded resume deleted from your account.')
      await loadData()
    }
  }

  const handleDeleteInterview = async (id: string) => {
    const res = await fetch(`/api/candidate/interviews/${id}`, { method: 'DELETE' })
    if (res.ok) {
      setNotice('Interview and associated responses/report deleted.')
      await loadData()
    }
  }

  const saveProfile = async () => {
    const res = await fetch('/api/candidate/profile', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: displayName,
        skills: skillsInput.split(',').map((s) => s.trim()).filter(Boolean),
      }),
    })
    if (res.ok) {
      setNotice('Profile saved to MongoDB.')
      await loadData()
    }
  }

  const markNotificationsRead = async () => {
    const res = await fetch('/api/candidate/notifications', { method: 'PATCH' })
    if (res.ok) await loadData()
  }

  if (activeSession) {
    const promptText = roomQuestions[questionIndex]
    return (
      <main className="interview-room">
        <header className="room-header">
          <button className="room-brand" onClick={() => setActiveSession(null)}>
            <span className="brand-mark">
              <AudioLines size={18} />
            </span>
            interview<span className="brand-accent">ai</span>
          </button>
          <div className="room-session">
            <span className="live-dot" /> {activeSession.role} <i /> {activeSession.type} <i /> Difficulty: {currentDifficulty}
          </div>
          <div className="room-top-actions">
            <button className="button-outline small-button" onClick={() => setActiveSession(null)}>
              Exit room
            </button>
          </div>
        </header>

        <div className="room-body">
          <div className="room-main">
            <div className="room-progress">
              <div className="room-progress-label">
                <span>
                  QUESTION {String(questionIndex + 1).padStart(2, '0')} OF{' '}
                  {String(roomQuestions.length).padStart(2, '0')}
                </span>
                <span>{Math.round(((questionIndex + 1) / roomQuestions.length) * 100)}% complete</span>
              </div>
              <div className="room-progress-track">
                <i style={{ width: `${((questionIndex + 1) / roomQuestions.length) * 100}%` }} />
              </div>
            </div>

            {roomMode === 'question-bank' && (
              <div className="admin-notice" style={{ marginBottom: '10px', background: '#fffbeb', borderColor: '#fde68a', color: '#92400e' }}>
                <BookOpen size={15} />{' '}
                <strong>Question Bank Mode:</strong>{' '}
                {roomNotice || 'Loaded curated role-specific questions because OpenAI API credits are unavailable.'}
              </div>
            )}

            {adaptiveNote && (
              <div className="admin-notice" style={{ marginBottom: '10px' }}>
                <Sparkles size={15} /> {adaptiveNote}
              </div>
            )}

            <div className="question-stage">
              <div className="eyebrow">
                {roomMode === 'question-bank' ? 'QUESTION BANK MODE' : 'AI INTERVIEWER QUESTION'}
              </div>
              <h1>{promptText}</h1>
            </div>

            <div className="answer-box">
              <div className="answer-box-top">
                <span>
                  {recording
                    ? 'RECORDING AUDIO...'
                    : transcribing
                      ? 'TRANSCRIBING WITH WHISPER...'
                      : 'TRANSCRIPT / YOUR RESPONSE'}
                </span>
                <span>
                  {lastAudioDuration ? `${lastAudioDuration}s recorded · ` : ''}
                  {currentAnswer.trim() ? `${currentAnswer.trim().split(/\s+/).length} words` : 'Ready'}
                </span>
              </div>
              <textarea
                aria-label="Your interview answer"
                placeholder="Click 'Record with Microphone' to speak (transcribed by OpenAI), or type your response..."
                value={currentAnswer}
                onChange={(e) => setCurrentAnswer(e.target.value)}
              />
              {apiTranscript && (
                <div style={{ padding: '6px 14px', fontSize: '12px', color: '#4c3ca7', background: '#f5f3ff', borderTop: '1px solid #e9e4ff' }}>
                  <strong>OpenAI Audio Transcript:</strong> {apiTranscript}
                </div>
              )}
              {micError && (
                <div role="alert" style={{ color: '#c6384b', fontSize: '12px', padding: '0 14px 8px' }}>
                  {micError}
                </div>
              )}
              {errorMsg && (
                <div role="alert" style={{ color: '#c6384b', fontSize: '12px', padding: '0 14px 8px' }}>
                  {errorMsg}
                </div>
              )}
              <div className="answer-controls">
                <button
                  type="button"
                  className={`mic-record-button ${recording ? 'recording' : ''}`}
                  onClick={toggleRecording}
                  disabled={transcribing}
                >
                  {recording ? (
                    <>
                      <MicOff size={15} /> Stop recording
                    </>
                  ) : (
                    <>
                      <Mic size={15} /> {transcribing ? 'Transcribing...' : 'Record with Microphone'}
                    </>
                  )}
                </button>
                <span className="room-private">
                  <ShieldCheck size={14} /> Transcript saved to MongoDB
                </span>
                <button
                  className="button-primary"
                  disabled={!currentAnswer.trim() || submittingSession || recording || transcribing}
                  onClick={handleNextOrSubmitAnswer}
                >
                  {submittingSession
                    ? 'Evaluating with AI...'
                    : questionIndex + 1 >= roomQuestions.length
                      ? 'Submit & Evaluate'
                      : 'Next question'}{' '}
                  <ArrowRight size={15} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>
    )
  }

  const assignedInterviews = interviews.filter(
    (i) => i.mode === 'assigned' && i.status !== 'cancelled',
  )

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
          <div className="workspace-avatar">C</div>
          <div className="workspace-label">
            <strong>Candidate Portal</strong>
            <span>AI Assessment</span>
          </div>
        </div>

        <div className="nav-group">
          <div className="nav-label">WORKSPACE</div>
          {candidateNav.map(({ id, label, icon: Icon }) => (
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
              {id === 'notifications' && stats.unreadNotifications > 0 && (
                <span className="nav-count">{stats.unreadNotifications}</span>
              )}
            </button>
          ))}
        </div>

        <div className="sidebar-spacer" />

        <div className="profile-button" style={{ cursor: 'default' }}>
          <div className="profile-avatar">{getInitials(displayName)}</div>
          <div className="profile-copy">
            <strong>{displayName}</strong>
            <span>Candidate</span>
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
            <span>Candidate Portal</span>
            <ChevronRight size={14} />
            <strong>{candidateNav.find((n) => n.id === section)?.label}</strong>
          </div>
          <div className="topbar-actions">
            <button className="button-primary small-button" onClick={() => setSection('practice')}>
              <Play size={14} /> AI Interview
            </button>
            <button className="button-outline small-button" onClick={handleLogout}>
              <LogOut size={14} /> Sign out
            </button>
            <div className="topbar-avatar" title={displayName}>
              {getInitials(displayName)}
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

          {errorMsg && (
            <div
              role="alert"
              style={{
                marginBottom: '16px',
                padding: '12px 14px',
                borderRadius: '10px',
                background: '#fff1f2',
                border: '1px solid #fecdd3',
                color: '#9f1239',
                fontSize: '12px',
              }}
            >
              {errorMsg}
            </div>
          )}

          {section === 'overview' && (
            <>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">AI-BASED SMART INTERVIEW ASSESSMENT</div>
                  <h1>Good morning, {displayName}</h1>
                  <p>Practice with AI, speak naturally, and receive transparent concept-level feedback.</p>
                </div>
                <div className="heading-action">
                  <button className="button-primary" onClick={() => setSection('practice')}>
                    <Plus size={16} /> Start AI Interview
                  </button>
                </div>
              </div>

              <div className="stats-grid">
                <StatCard label="Assigned interviews" value={String(stats.upcomingAssigned)} delta="Scheduled by admin" icon={Video} accent="lavender" />
                <StatCard label="Completed sessions" value={String(stats.totalSessions)} delta="Stored in MongoDB" icon={Activity} accent="mint" />
                <StatCard label="Average score" value={stats.avgScore ? `${stats.avgScore}/100` : '—'} delta="Weighted AI evaluation" icon={Target} accent="peach" />
                <StatCard label="Unread alerts" value={String(stats.unreadNotifications)} delta="Notifications" icon={Bell} accent="blue" />
              </div>

              <div className="section-heading recent-heading">
                <div>
                  <h2>Assigned Interviews</h2>
                  <p>Scheduled sessions awaiting your participation</p>
                </div>
                <button className="text-link" onClick={() => setSection('interviews')}>
                  View all <ArrowRight size={15} />
                </button>
              </div>

              {assignedInterviews.length === 0 ? (
                <div className="surface" style={{ padding: '20px' }}>
                  No assigned interviews yet. Start an AI Interview Practice session anytime.
                </div>
              ) : (
                <div style={{ display: 'grid', gap: '10px' }}>
                  {assignedInterviews.slice(0, 3).map((item) => (
                    <div key={item._id} className="surface interview-list-item">
                      <div className="list-item-main">
                        <strong>{item.title || item.role}</strong>
                        <span>{item.type} · {item.level} · {item.difficulty}</span>
                      </div>
                      <div className="list-duration"><Clock3 size={14} /> {item.durationMinutes} min</div>
                      {item.status === 'completed' ? (
                        <span className="type-pill behavioral">Score: {item.score ?? '—'}/100</span>
                      ) : (
                        <button className="button-primary small-button" onClick={() => joinAssignedInterview(item)}>
                          Join Interview <ArrowRight size={14} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {section === 'practice' && (
            <>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">AI-POWERED INTERVIEW ENGINE</div>
                  <h1>Configure AI Interview</h1>
                  <p>Questions are dynamically generated by LLM based on your role, level, and optional resume.</p>
                </div>
              </div>

              <div className="surface" style={{ padding: '22px', maxWidth: '640px', display: 'grid', gap: '14px' }}>
                {openaiStatus && (
                  <div
                    style={{
                      padding: '10px 12px',
                      borderRadius: '8px',
                      fontSize: '12px',
                      background: openaiStatus.ok ? '#ecfdf5' : '#fff1f2',
                      color: openaiStatus.ok ? '#065f46' : '#9f1239',
                      border: `1px solid ${openaiStatus.ok ? '#a7f3d0' : '#fecdd3'}`,
                    }}
                  >
                    <strong>OpenAI Status:</strong> {openaiStatus.message}
                  </div>
                )}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <label style={{ display: 'grid', gap: '6px', fontSize: '12px', fontWeight: 600 }}>
                    Job Role
                    <input
                      value={practiceRole}
                      onChange={(e) => setPracticeRole(e.target.value)}
                      style={{ padding: '9px 12px', borderRadius: '8px', border: '1px solid var(--border)' }}
                    />
                  </label>
                  <label style={{ display: 'grid', gap: '6px', fontSize: '12px', fontWeight: 600 }}>
                    Experience Level
                    <select
                      value={practiceLevel}
                      onChange={(e) => setPracticeLevel(e.target.value)}
                      style={{ padding: '9px 12px', borderRadius: '8px', border: '1px solid var(--border)' }}
                    >
                      <option value="Entry-level">Entry-level</option>
                      <option value="Mid-level">Mid-level</option>
                      <option value="Senior">Senior</option>
                    </select>
                  </label>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px' }}>
                  <label style={{ display: 'grid', gap: '6px', fontSize: '12px', fontWeight: 600 }}>
                    Category
                    <select
                      value={practiceType}
                      onChange={(e) => setPracticeType(e.target.value as typeof practiceType)}
                      style={{ padding: '9px 12px', borderRadius: '8px', border: '1px solid var(--border)' }}
                    >
                      <option value="Technical">Technical Interview</option>
                      <option value="HR">HR Interview</option>
                      <option value="Behavioral">Behavioral Interview</option>
                      <option value="General">General Interview</option>
                    </select>
                  </label>
                  <label style={{ display: 'grid', gap: '6px', fontSize: '12px', fontWeight: 600 }}>
                    Starting Difficulty
                    <select
                      value={practiceDifficulty}
                      onChange={(e) => setPracticeDifficulty(e.target.value as typeof practiceDifficulty)}
                      style={{ padding: '9px 12px', borderRadius: '8px', border: '1px solid var(--border)' }}
                    >
                      <option value="Easy">Easy</option>
                      <option value="Medium">Medium</option>
                      <option value="Hard">Hard</option>
                    </select>
                  </label>
                  <label style={{ display: 'grid', gap: '6px', fontSize: '12px', fontWeight: 600 }}>
                    Language
                    <select
                      value={practiceLanguage}
                      onChange={(e) => setPracticeLanguage(e.target.value)}
                      style={{ padding: '9px 12px', borderRadius: '8px', border: '1px solid var(--border)' }}
                    >
                      <option value="English">English</option>
                      <option value="Hindi">Hindi</option>
                      <option value="Spanish">Spanish</option>
                      <option value="French">French</option>
                    </select>
                  </label>
                </div>

                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px' }}>
                  <input
                    type="checkbox"
                    checked={useResumeForAI}
                    onChange={(e) => setUseResumeForAI(e.target.checked)}
                    disabled={!resume}
                  />
                  Personalize questions using my uploaded resume ({resume ? resume.fileName : 'None uploaded'})
                </label>

                <button className="button-primary" onClick={startAIInterview} disabled={startingAI}>
                  <Play size={15} /> {startingAI ? 'Generating AI Questions...' : 'Start AI Interview'}
                </button>
              </div>
            </>
          )}

          {section === 'progress' && (
            <>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">INTELLIGENT ASSESSMENT REPORTS</div>
                  <h1>Feedback &amp; Reports</h1>
                  <p>Weighted breakdown, concept-level analysis, transcripts, and improvement guidance.</p>
                </div>
                <button className="button-outline" onClick={() => window.print()}>
                  <Download size={15} /> Print / PDF
                </button>
              </div>

              <div style={{ display: 'grid', gap: '16px' }}>
                {reports.length === 0 ? (
                  <div className="surface" style={{ padding: '24px' }}>
                    Complete an AI interview or assigned session to view your assessment report.
                  </div>
                ) : (
                  reports.map((rep) => {
                    const interviewResponses = responses.filter(
                      (r) => r.interviewId === rep.interviewId?._id,
                    )
                    return (
                      <section className="surface" style={{ padding: '20px', display: 'grid', gap: '14px' }} key={rep._id}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                          <div>
                            <strong>{displayName}</strong> · {rep.interviewId?.role || 'Interview'} ({rep.interviewId?.type})
                          </div>
                          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                            <span className="type-pill technical">Overall Score: {rep.overallScore}/100</span>
                            {rep.interviewId?._id && (
                              <button
                                className="button-outline small-button"
                                onClick={() => handleDeleteInterview(rep.interviewId!._id)}
                              >
                                <Trash2 size={14} /> Delete data
                              </button>
                            )}
                          </div>
                        </div>

                        {rep.weightedBreakdown && (
                          <div className="skill-bars">
                            {Object.entries(rep.weightedBreakdown).map(([key, item]) => (
                              <div key={key} style={{ display: 'grid', gap: '4px', marginBottom: '8px' }}>
                                <div className="skill-bar-row">
                                  <span style={{ textTransform: 'capitalize' }}>
                                    {key.replace(/([A-Z])/g, ' $1')} ({item.weight}%)
                                  </span>
                                  <div className="skill-track">
                                    <i
                                      className="skill-fill purple"
                                      style={{ width: `${item.score ?? 0}%` }}
                                    />
                                  </div>
                                  <b>{item.score !== null ? `${item.score}` : 'Unavailable'}</b>
                                </div>
                                <small style={{ color: 'var(--muted-foreground)', fontSize: '11px' }}>
                                  {item.reason}
                                </small>
                              </div>
                            ))}
                          </div>
                        )}

                        <p style={{ fontSize: '13px', margin: 0 }}>
                          <strong>AI Assessment:</strong> {rep.aiAssessment}
                        </p>

                        {rep.correctlyExplainedConcepts && rep.correctlyExplainedConcepts.length > 0 && (
                          <div style={{ fontSize: '12px' }}>
                            <strong>Correctly Explained Concepts:</strong> {rep.correctlyExplainedConcepts.join(', ')}
                          </div>
                        )}
                        {rep.missingTechnicalConcepts && rep.missingTechnicalConcepts.length > 0 && (
                          <div style={{ fontSize: '12px' }}>
                            <strong>Missing Technical Concepts:</strong> {rep.missingTechnicalConcepts.join(', ')}
                          </div>
                        )}
                        {rep.incorrectExplanations && rep.incorrectExplanations.length > 0 && (
                          <div style={{ fontSize: '12px', color: '#9f1239' }}>
                            <strong>Incorrect Explanations:</strong> {rep.incorrectExplanations.join(', ')}
                          </div>
                        )}
                        {rep.recommendedTopics && rep.recommendedTopics.length > 0 && (
                          <div style={{ fontSize: '12px' }}>
                            <strong>Recommended Topics to Practise:</strong> {rep.recommendedTopics.join(', ')}
                          </div>
                        )}

                        {interviewResponses.length > 0 && (
                          <div style={{ display: 'grid', gap: '6px', marginTop: '4px' }}>
                            <strong style={{ fontSize: '12px' }}>Question &amp; Transcript Review</strong>
                            {interviewResponses.map((resp) => (
                              <div key={resp._id} style={{ padding: '10px', borderRadius: '8px', background: 'var(--muted)', fontSize: '12px' }}>
                                <strong>Q: {resp.questionPrompt}</strong>
                                <p style={{ margin: '4px 0' }}>Transcript: {resp.transcript || resp.answerText}</p>
                                {resp.feedback && <small>Feedback: {resp.feedback}</small>}
                              </div>
                            ))}
                          </div>
                        )}

                        {rep.transparencyNote && (
                          <div style={{ fontSize: '11px', color: 'var(--muted-foreground)', borderTop: '1px solid var(--border)', paddingTop: '8px' }}>
                            <ShieldCheck size={13} style={{ display: 'inline', marginRight: '4px' }} />
                            {rep.transparencyNote}
                          </div>
                        )}
                      </section>
                    )
                  })
                )}
              </div>
            </>
          )}

          {section === 'resume' && (
            <>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">RESUME-BASED PERSONALIZATION</div>
                  <h1>Resume Studio</h1>
                  <p>Upload PDF, DOCX, or TXT to extract skills, projects, experience, and education.</p>
                </div>
              </div>
              <div className="surface" style={{ padding: '22px', maxWidth: '640px', display: 'grid', gap: '14px' }}>
                {openaiStatus && (
                  <div
                    style={{
                      padding: '10px 12px',
                      borderRadius: '8px',
                      fontSize: '12px',
                      background: openaiStatus.ok ? '#ecfdf5' : '#fff1f2',
                      color: openaiStatus.ok ? '#065f46' : '#9f1239',
                      border: `1px solid ${openaiStatus.ok ? '#a7f3d0' : '#fecdd3'}`,
                    }}
                  >
                    <strong>OpenAI Status:</strong> {openaiStatus.message}
                  </div>
                )}
                <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
                  <label className="button-primary upload-button" style={{ width: 'fit-content' }}>
                    <Upload size={16} /> {uploadingResume ? 'Parsing Resume...' : 'Upload & Parse Resume'}
                    <input
                      type="file"
                      accept=".pdf,.docx,.txt,.md"
                      disabled={uploadingResume}
                      onChange={(e) => {
                        const file = e.target.files?.[0]
                        if (file) void handleUploadResume(file)
                      }}
                    />
                  </label>
                  {resume && (
                    <button className="button-outline" onClick={handleDeleteResume}>
                      <Trash2 size={15} /> Delete Resume
                    </button>
                  )}
                </div>

                {resume ? (
                  <div style={{ display: 'grid', gap: '8px', fontSize: '13px' }}>
                    <div><strong>File:</strong> {resume.fileName}</div>
                    <div><strong>Extracted Skills:</strong> {resume.skills.join(', ') || 'None'}</div>
                    <div><strong>Projects:</strong> {resume.projects.join(' · ') || 'None'}</div>
                    <div><strong>Experience:</strong> {resume.experience.join(' · ') || 'None'}</div>
                    <div><strong>Education:</strong> {resume.education.join(' · ') || 'None'}</div>
                  </div>
                ) : (
                  <p style={{ fontSize: '12px', color: 'var(--muted-foreground)' }}>No resume uploaded yet.</p>
                )}
              </div>
            </>
          )}

          {section === 'interviews' && (
            <>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">HISTORY &amp; ASSIGNMENTS</div>
                  <h1>My Interviews</h1>
                  <p>Join assigned interviews or manage your completed sessions.</p>
                </div>
              </div>
              <div style={{ display: 'grid', gap: '10px' }}>
                {interviews.map((item) => (
                  <div key={item._id} className="surface interview-list-item">
                    <div className="list-item-main">
                      <strong>{item.title || item.role}</strong>
                      <span>{item.mode === 'assigned' ? 'Assigned' : 'AI Practice'} · {item.type} · {item.status}</span>
                    </div>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      {item.status !== 'completed' && item.status !== 'cancelled' && (
                        <button className="button-primary small-button" onClick={() => joinAssignedInterview(item)}>
                          Join
                        </button>
                      )}
                      <button className="button-outline small-button" onClick={() => handleDeleteInterview(item._id)}>
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {section === 'questions' && (
            <>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">STUDY PROMPTS</div>
                  <h1>Question Bank</h1>
                  <p>Browse questions curated by interviewers.</p>
                </div>
              </div>
              <div className="question-grid">
                {questions.map((q) => (
                  <article className="surface question-card" key={q._id}>
                    <span className="type-pill technical">{q.category}</span>
                    <h3>{q.prompt}</h3>
                    <div className="question-card-meta"><span>{q.role}</span><i /><span>{q.level}</span></div>
                  </article>
                ))}
              </div>
            </>
          )}

          {section === 'notifications' && (
            <>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">ALERTS</div>
                  <h1>Notifications</h1>
                  <p>Assigned interviews and evaluation updates.</p>
                </div>
                <button className="button-outline" onClick={markNotificationsRead}>Mark all read</button>
              </div>
              <div style={{ display: 'grid', gap: '10px' }}>
                {notifications.map((n) => (
                  <div key={n._id} className="surface" style={{ padding: '14px 16px', opacity: n.read ? 0.7 : 1 }}>
                    <strong>{n.title}</strong>
                    <p style={{ margin: '4px 0 0', fontSize: '12px' }}>{n.message}</p>
                  </div>
                ))}
              </div>
            </>
          )}

          {section === 'profile' && (
            <>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">ACCOUNT</div>
                  <h1>My Profile</h1>
                  <p>Update your candidate profile stored in MongoDB.</p>
                </div>
              </div>
              <div className="surface" style={{ padding: '22px', maxWidth: '560px', display: 'grid', gap: '12px' }}>
                <label style={{ display: 'grid', gap: '6px', fontSize: '12px', fontWeight: 600 }}>
                  Full Name
                  <input value={displayName} onChange={(e) => setDisplayName(e.target.value)} style={{ padding: '9px 12px', borderRadius: '8px', border: '1px solid var(--border)' }} />
                </label>
                <label style={{ display: 'grid', gap: '6px', fontSize: '12px', fontWeight: 600 }}>
                  Skills
                  <input value={skillsInput} onChange={(e) => setSkillsInput(e.target.value)} style={{ padding: '9px 12px', borderRadius: '8px', border: '1px solid var(--border)' }} />
                </label>
                <button className="button-primary" style={{ width: 'fit-content' }} onClick={saveProfile}>Save Profile</button>
              </div>
            </>
          )}

          {section === 'settings' && (
            <>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">PRIVACY &amp; ACCOUNT</div>
                  <h1>Settings</h1>
                  <p>Manage your session and data privacy.</p>
                </div>
              </div>
              <div className="surface" style={{ padding: '20px', maxWidth: '560px', display: 'grid', gap: '10px' }}>
                <div><strong>Name:</strong> {displayName}</div>
                <div><strong>Email:</strong> {user.email}</div>
                <div><strong>Role:</strong> CANDIDATE</div>
                <div><button className="button-outline" onClick={handleLogout}><LogOut size={15} /> Sign out</button></div>
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  )
}

function StatCard({ label, value, delta, icon: Icon, accent }: { label: string; value: string; delta: string; icon: typeof Activity; accent: string }) {
  return (
    <div className="surface stat-card">
      <div className="stat-top"><span>{label}</span><div className={`stat-icon ${accent}`}><Icon size={17} /></div></div>
      <div className="stat-value">{value}</div>
      <div className="stat-delta">{delta}</div>
    </div>
  )
}
