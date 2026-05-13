// ---------------------------------------------------------------------------
// AI Analysis
// ---------------------------------------------------------------------------

export type MatchAnalysis = {
  matchScore: number
  strongPoints: string[]
  gaps: string[]
  keywords: string[]
}

export type ResumeContact = {
  email?: string
  phone?: string
  location?: string
  linkedin?: string
  github?: string
  [key: string]: string | undefined
}

export type ResumeExperience = {
  company: string
  role: string
  period: string
  achievements: string[]
}

export type ResumeEducation = {
  institution: string
  degree: string
  year: string
}

export type RewrittenResume = {
  personalInfo: {
    name: string
    title: string
    contacts: ResumeContact
  }
  summary: string
  experience: ResumeExperience[]
  skills: string[]
  education: ResumeEducation[]
}

// ---------------------------------------------------------------------------
// SSE Events (/api/analyze)
// ---------------------------------------------------------------------------

export type SseEvent =
  | { type: 'match'; data: MatchAnalysis }
  | { type: 'chunk'; data: string }
  | { type: 'done'; data: { id: string; resumeJson: RewrittenResume; atsScore: number; aiCheckPassed: boolean } }
  | { type: 'error'; data: { message: string } }
  | { type: 'warning'; data: { message: string; matchScore: number } }

// События /api/cover-letter (ленивая генерация на странице результата)
export type CoverLetterSseEvent =
  | { type: 'chunk'; data: string }
  | { type: 'done'; data: { text: string } }
  | { type: 'error'; data: { message: string } }

// ---------------------------------------------------------------------------
// Database rows
// ---------------------------------------------------------------------------

export type ResultRow = {
  id: string
  user_id: string | null
  anonymous_token: string | null
  match_score: number
  ats_score: number | null
  ai_check_passed: boolean | null
  strong_points: string[]
  gaps: string[]
  keywords: string[]
  resume_text: string
  vacancy_text: string
  rewritten_resume: RewrittenResume
  cover_letter: string | null
  status: 'done' | 'paid'
  created_at: string
}

// ---------------------------------------------------------------------------
// History (localStorage)
// ---------------------------------------------------------------------------

export type HistoryItem = {
  id: string
  score: number
  name: string
  title: string
  createdAt: string
}

export type PaymentRow = {
  id: string
  result_id: string
  user_id: string | null
  yukassa_id: string
  amount: number
  status: 'pending' | 'succeeded' | 'failed'
  created_at: string
}

// ---------------------------------------------------------------------------
// ЮKassa
// ---------------------------------------------------------------------------

export type YukassaPaymentStatus = 'pending' | 'waiting_for_capture' | 'succeeded' | 'canceled'

export type YukassaWebhookPayload = {
  type: 'notification'
  event: 'payment.succeeded' | 'payment.canceled' | string
  object: {
    id: string
    status: YukassaPaymentStatus
    amount: { value: string; currency: string }
    metadata: Record<string, string>
  }
}
