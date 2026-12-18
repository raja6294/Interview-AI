export interface CuratedQuestion {
  id: string
  question: string
  difficulty: 'Easy' | 'Medium' | 'Hard'
  category: string
  expectedConcepts: string[]
}

interface BankEntry {
  roles: string[]
  category: 'Technical' | 'HR' | 'Behavioral' | 'General'
  difficulty: 'Easy' | 'Medium' | 'Hard'
  question: string
  expectedConcepts: string[]
}

const QUESTION_BANK: BankEntry[] = [
  // Frontend Engineer
  {
    roles: ['frontend engineer', 'web developer', 'react developer'],
    category: 'Technical',
    difficulty: 'Easy',
    question: 'Explain the difference between the Virtual DOM and the real DOM in React.',
    expectedConcepts: ['Virtual DOM', 'Reconciliation', 'Diffing', 'DOM updates'],
  },
  {
    roles: ['frontend engineer', 'web developer', 'react developer'],
    category: 'Technical',
    difficulty: 'Medium',
    question: 'How do you decide between Server Components and Client Components in Next.js App Router?',
    expectedConcepts: ['Bundle size', 'Interactivity', 'Data fetching', 'use client'],
  },
  {
    roles: ['frontend engineer', 'web developer', 'react developer'],
    category: 'Technical',
    difficulty: 'Medium',
    question: 'Walk through how you would diagnose and optimize a slow Largest Contentful Paint (LCP) on a web page.',
    expectedConcepts: ['Image optimization', 'Critical rendering path', 'Caching', 'Code splitting'],
  },
  {
    roles: ['frontend engineer', 'web developer', 'react developer'],
    category: 'Technical',
    difficulty: 'Medium',
    question: 'Explain how React keys work in lists and what bugs occur when using array indexes as keys.',
    expectedConcepts: ['Reconciliation', 'Component state', 'Stable identity', 'Reordering'],
  },
  {
    roles: ['frontend engineer', 'web developer', 'react developer'],
    category: 'Technical',
    difficulty: 'Medium',
    question: 'How do CSS Grid and Flexbox differ, and when would you choose one over the other?',
    expectedConcepts: ['1D vs 2D layout', 'Alignment', 'Responsive design'],
  },
  {
    roles: ['frontend engineer', 'web developer', 'react developer'],
    category: 'Technical',
    difficulty: 'Hard',
    question: 'Design a resilient client-side API fetching layer with caching, deduplication, and optimistic updates.',
    expectedConcepts: ['Cache invalidation', 'Race conditions', 'Rollback', 'Stale-while-revalidate'],
  },
  // Software / Backend Engineer
  {
    roles: ['software engineer', 'backend engineer', 'full stack developer', 'java developer', 'python developer'],
    category: 'Technical',
    difficulty: 'Easy',
    question: 'Explain the difference between REST APIs and GraphQL, and when you would use each.',
    expectedConcepts: ['Over-fetching', 'Endpoints', 'Schema', 'Caching'],
  },
  {
    roles: ['software engineer', 'backend engineer', 'full stack developer', 'java developer', 'python developer'],
    category: 'Technical',
    difficulty: 'Medium',
    question: 'How do database indexes improve query performance, and what trade-offs do they introduce?',
    expectedConcepts: ['B-tree', 'Read vs write speed', 'Storage overhead', 'Query planner'],
  },
  {
    roles: ['software engineer', 'backend engineer', 'full stack developer', 'java developer', 'python developer'],
    category: 'Technical',
    difficulty: 'Medium',
    question: 'How would you design a rate limiter for a public API to prevent abuse?',
    expectedConcepts: ['Token bucket', 'Sliding window', 'Redis', 'HTTP 429'],
  },
  {
    roles: ['software engineer', 'backend engineer', 'full stack developer', 'java developer', 'python developer'],
    category: 'Technical',
    difficulty: 'Medium',
    question: 'Explain how authentication sessions with HttpOnly cookies differ from Bearer tokens in localStorage.',
    expectedConcepts: ['XSS', 'CSRF', 'HttpOnly', 'SameSite'],
  },
  {
    roles: ['software engineer', 'backend engineer', 'full stack developer', 'java developer', 'python developer'],
    category: 'Technical',
    difficulty: 'Hard',
    question: 'How would you debug an intermittent memory leak or latency spike in a production Node.js service?',
    expectedConcepts: ['Heap snapshots', 'Event loop lag', 'Profiling', 'Observability'],
  },
  // Data Analyst
  {
    roles: ['data analyst', 'data scientist'],
    category: 'Technical',
    difficulty: 'Medium',
    question: 'How would you investigate a sudden 15% drop in weekly active users?',
    expectedConcepts: ['Segmentation', 'Funnel analysis', 'Data quality', 'Seasonality'],
  },
  {
    roles: ['data analyst', 'data scientist'],
    category: 'Technical',
    difficulty: 'Medium',
    question: 'Explain how you validate that an A/B test result is statistically meaningful.',
    expectedConcepts: ['Sample size', 'p-value', 'Confidence interval', 'Novelty effect'],
  },
  {
    roles: ['data analyst', 'data scientist'],
    category: 'Technical',
    difficulty: 'Medium',
    question: 'What is the difference between INNER JOIN, LEFT JOIN, and window functions in SQL?',
    expectedConcepts: ['Relational algebra', 'Null handling', 'PARTITION BY'],
  },
  // Behavioral / HR / General (universal)
  {
    roles: ['all'],
    category: 'Behavioral',
    difficulty: 'Easy',
    question: 'Tell me about a time you received constructive feedback and how you acted on it.',
    expectedConcepts: ['Self-awareness', 'Action taken', 'Outcome'],
  },
  {
    roles: ['all'],
    category: 'Behavioral',
    difficulty: 'Medium',
    question: 'Describe a situation where you had to align teammates with conflicting technical opinions.',
    expectedConcepts: ['Active listening', 'Trade-off analysis', 'Consensus'],
  },
  {
    roles: ['all'],
    category: 'Behavioral',
    difficulty: 'Medium',
    question: 'Tell me about a project where you had to deliver under tight deadlines with incomplete requirements.',
    expectedConcepts: ['Prioritization', 'Communication', 'Risk mitigation'],
  },
  {
    roles: ['all'],
    category: 'HR',
    difficulty: 'Easy',
    question: 'What motivates you in your work, and what kind of engineering environment helps you thrive?',
    expectedConcepts: ['Motivation', 'Team culture', 'Growth'],
  },
  {
    roles: ['all'],
    category: 'General',
    difficulty: 'Medium',
    question: 'Walk me through a project you are most proud of and your specific technical contributions.',
    expectedConcepts: ['Ownership', 'Architecture', 'Measurable impact'],
  },
]

export function getCuratedFallbackQuestions(params: {
  role: string
  category: string
  difficulty: 'Easy' | 'Medium' | 'Hard'
  count?: number
  dbQuestions?: { _id?: unknown; prompt: string; category: string; level?: string; tag?: string }[]
}): CuratedQuestion[] {
  const count = Math.max(5, params.count ?? 5)
  const normRole = params.role.trim().toLowerCase()
  const normCategory = params.category.trim().toLowerCase()

  const dbMapped: CuratedQuestion[] = (params.dbQuestions || []).map((q, idx) => ({
    id: q._id ? String(q._id) : `db-${idx + 1}`,
    question: q.prompt,
    difficulty: params.difficulty,
    category: q.category || params.category,
    expectedConcepts: q.tag ? [q.tag] : ['Core concepts'],
  }))

  const scored = QUESTION_BANK.map((entry) => {
    let score = 0
    if (entry.roles.some((r) => normRole.includes(r) || r.includes(normRole))) score += 4
    else if (entry.roles.includes('all')) score += 1
    if (entry.category.toLowerCase() === normCategory) score += 3
    if (entry.difficulty === params.difficulty) score += 2
    return { entry, score }
  })
    .sort((a, b) => b.score - a.score)
    .map((item, idx) => ({
      id: `q${idx + 1}`,
      question: item.entry.question,
      difficulty: item.entry.difficulty,
      category: item.entry.category,
      expectedConcepts: item.entry.expectedConcepts,
    }))

  const seen = new Set<string>()
  const combined: CuratedQuestion[] = []

  for (const item of [...dbMapped, ...scored]) {
    if (seen.has(item.question)) continue
    seen.add(item.question)
    combined.push({ ...item, id: `q${combined.length + 1}` })
    if (combined.length >= count) break
  }

  return combined
}
