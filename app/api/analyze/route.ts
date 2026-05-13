/**
 * POST /api/analyze — основной AI-эндпоинт.
 *
 * Pipeline через OpenRouter, ответ — Server-Sent Events:
 *
 *   1. Валидация вакансии + match-анализ (объединённый JSON-вызов)
 *      → SSE { type: "match", data }
 *      → score < 30 / isVacancy=false → SSE { type: "error" }, стоп
 *      → score 30–60 → SSE { type: "warning" }, продолжаем
 *   2. Streaming-переписывание резюме        → SSE { type: "chunk", data }  ×N
 *   3. Парсинг финального JSON и INSERT      → SSE { type: "done",  data: { id, resumeJson } }
 *   Любая ошибка                             → SSE { type: "error", data: { message } }
 *
 * Сопроводительное письмо генерируется лениво на странице результата
 * через /api/cover-letter (только после оплаты, по запросу пользователя).
 *
 * Клиентская сторона: hooks/useAnalysis.ts читает поток построчно.
 */

import { NextRequest } from 'next/server'
import { randomUUID } from 'crypto'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import {
  chatCompletionJson,
  chatCompletionStream,
  extractJson,
} from '@/lib/ai/openrouter'
import {
  buildVacancyAnalysisPrompt,
  buildRewritePrompt,
  detectLanguage,
} from '@/lib/ai/prompts'
import {
  applyPostProcess,
  computeAtsScore,
  computeAiCheckPassed,
} from '@/lib/ai/postprocess'
import type { MatchAnalysis, RewrittenResume, SseEvent } from '@/types'

// ---------------------------------------------------------------------------
// Validation
// ---------------------------------------------------------------------------

const RequestSchema = z.object({
  resumeText: z.string().min(100, 'Resume too short').max(50_000),
  vacancyText: z.string().min(20, 'Vacancy too short').max(10_000),
})

type VacancyAnalysisResponse = MatchAnalysis & {
  isVacancy: boolean
  reason: string
}

// ---------------------------------------------------------------------------
// Score threshold constants
// ---------------------------------------------------------------------------

const SCORE_BLOCK = 30   // ниже — не генерируем резюме
const SCORE_WARN = 60    // ниже — предупреждаем, но продолжаем

// ---------------------------------------------------------------------------
// Route handler
// ---------------------------------------------------------------------------

export async function POST(req: NextRequest) {
  // ── Parse + validate body ────────────────────────────────────────────────
  let body: unknown
  try {
    body = await req.json()
  } catch {
    return Response.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  const parsed = RequestSchema.safeParse(body)
  if (!parsed.success) {
    return Response.json({ error: parsed.error.flatten() }, { status: 422 })
  }

  const { resumeText, vacancyText } = parsed.data

  // ── Pre-generate result ID + anonymous token (if no session) ─────────────
  // Done outside the stream so we can set Set-Cookie on the response headers.
  const resultId = randomUUID()
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const anonymousToken = user ? null : randomUUID()

  // ── SSE-стрим ─────────────────────────────────────────────────────────────
  const encoder = new TextEncoder()
  const stream = new ReadableStream({
    async start(controller) {
      // Если клиент отключился — enqueue бросит. Глушим, пайплайн доходит
      // до DB.insert и результат сохраняется даже без открытой вкладки.
      let clientDisconnected = false
      const send = (event: SseEvent) => {
        if (clientDisconnected) return
        try {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`))
        } catch {
          clientDisconnected = true
        }
      }

      try {
        // Шаг 1: валидация вакансии + match-анализ за один вызов
        const analysis = await chatCompletionJson<VacancyAnalysisResponse>([
          {
            role: 'system',
            content:
              'Ты эксперт по HR и анализу резюме. Отвечай только валидным JSON без markdown.',
          },
          { role: 'user', content: buildVacancyAnalysisPrompt(resumeText, vacancyText) },
        ])

        if (!analysis.isVacancy) {
          send({
            type: 'error',
            data: {
              message: `Переданный текст не похож на описание вакансии: ${analysis.reason}. Пожалуйста, вставьте текст вакансии с требованиями к кандидату.`,
            },
          })
          return
        }

        const match: MatchAnalysis = {
          matchScore: analysis.matchScore,
          strongPoints: analysis.strongPoints,
          gaps: analysis.gaps,
          keywords: analysis.keywords,
        }
        send({ type: 'match', data: match })

        // Шаг 1a: проверка порога соответствия
        if (match.matchScore < SCORE_BLOCK) {
          const gapsList = match.gaps.slice(0, 5).map((g) => `• ${g}`).join('\n')
          send({
            type: 'error',
            data: {
              message: `Резюме слабо соответствует вакансии (${match.matchScore}%). Генерация невозможна.\n\nОсновные причины несоответствия:\n${gapsList}\n\nПодтяните эти направления и повторите анализ.`,
            },
          })
          return
        }

        if (match.matchScore < SCORE_WARN) {
          const gapsList = match.gaps.slice(0, 3).map((g) => `• ${g}`).join('\n')
          send({
            type: 'warning',
            data: {
              matchScore: match.matchScore,
              message: `Резюме частично соответствует вакансии (${match.matchScore}%). Можно улучшить:\n${gapsList}\n\nАдаптируем резюме с учётом имеющегося опыта.`,
            },
          })
        }

        // Определяем язык резюме для финального вывода
        const targetLanguage = detectLanguage(resumeText)

        // Шаг 2: streaming rewrite — копим токены и одновременно пушим в SSE
        let accumulated = ''
        const messages = [
          {
            role: 'system' as const,
            content:
              'Ты эксперт по написанию резюме для российского рынка. Отвечай только валидным JSON без markdown.',
          },
          {
            role: 'user' as const,
            content: buildRewritePrompt(resumeText, vacancyText, match.keywords, targetLanguage),
          },
        ]

        for await (const token of chatCompletionStream(messages)) {
          accumulated += token
          send({ type: 'chunk', data: token })
        }

        // Шаг 3: парсим JSON, применяем postprocess, считаем метрики
        const rawResumeJson = extractJson<RewrittenResume>(accumulated)
        const resumeJson = applyPostProcess(rawResumeJson)
        const atsScore = computeAtsScore(resumeJson, match.keywords)
        const aiCheckPassed = computeAiCheckPassed(resumeJson)

        const { data: row, error } = await supabase
          .from('results')
          .insert({
            id: resultId,
            user_id: user?.id ?? null,
            match_score: match.matchScore,
            strong_points: match.strongPoints,
            gaps: match.gaps,
            keywords: match.keywords,
            resume_text: resumeText,
            vacancy_text: vacancyText,
            rewritten_resume: resumeJson,
            ats_score: atsScore,
            ai_check_passed: aiCheckPassed,
            ...(anonymousToken ? { anonymous_token: anonymousToken } : {}),
          })
          .select('id')
          .single()

        if (error) throw new Error(`DB save failed: ${error.message}`)

        send({ type: 'done', data: { id: row.id, resumeJson, atsScore, aiCheckPassed } })
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Неизвестная ошибка'
        send({ type: 'error', data: { message } })
      } finally {
        try {
          controller.close()
        } catch {
          // Already closed by client disconnect
        }
      }
    },
  })

  const responseHeaders: Record<string, string> = {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    // Отключаем буферизацию на Nginx/Vercel — иначе SSE копится и приходит пачкой
    'X-Accel-Buffering': 'no',
  }

  if (anonymousToken) {
    // httpOnly + SameSite=Strict — JS не может читать токен, CSRF исключён
    const maxAge = 60 * 60 * 24 * 90 // 90 дней
    responseHeaders['Set-Cookie'] =
      `anon_token_${resultId}=${anonymousToken}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${maxAge}`
  }

  return new Response(stream, { headers: responseHeaders })
}
