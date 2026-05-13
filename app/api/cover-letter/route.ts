/**
 * POST /api/cover-letter — ленивая генерация сопроводительного письма.
 *
 * Вызывается со страницы результата при первом открытии вкладки «Письмо».
 * Доступен только владельцу оплаченного результата.
 *
 * Если cover_letter уже сохранён в БД — отдаём его одним JSON-ответом
 * без стрима. Иначе стримим токены (SSE) и сохраняем в БД по завершении.
 *
 * Ответы:
 *   - 200 application/json    { text }                    — уже сгенерировано
 *   - 200 text/event-stream   SSE chunks → done           — генерация в реальном времени
 *   - 402                     { error: "Payment required" }
 *   - 404                     { error: "Not found" }
 */

import { NextRequest } from 'next/server'
import { z } from 'zod'
import { getResultSecure } from '@/lib/results/getResultSecure'
import { createServiceClient } from '@/lib/supabase/server'
import { chatCompletionStream } from '@/lib/ai/openrouter'
import { buildCoverLetterPrompt, detectLanguage } from '@/lib/ai/prompts'
import type { CoverLetterSseEvent } from '@/types'

const RequestSchema = z.object({
  resultId: z.string().uuid(),
})

export async function POST(req: NextRequest) {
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

  const result = await getResultSecure(parsed.data.resultId)
  if (!result) {
    return Response.json({ error: 'Not found' }, { status: 404 })
  }

  if (result.status !== 'paid') {
    return Response.json({ error: 'Payment required' }, { status: 402 })
  }

  // Кеш: если письмо уже сохранено в БД — возвращаем сразу без стрима
  if (result.cover_letter) {
    return Response.json({ text: result.cover_letter })
  }

  const targetLanguage = detectLanguage(result.resume_text)
  const messages = [
    {
      role: 'system' as const,
      content:
        'Ты опытный карьерный консультант, пишешь деловые сопроводительные письма от лица кандидата. Тон сдержанный, профессиональный, без воды и клише. Без AI-следов: никаких "успешно", "эффективно", "являюсь", "буду рад", "именно поэтому", тройных перечислений. ЗАПРЕЩЕНО длинное тире (—) полностью — заменяй на точку, запятую или двоеточие. Отвечай ТОЛЬКО чистым текстом письма (от приветствия до подписи) — никакого JSON, никакого markdown, никаких заголовков типа "Сопроводительное письмо".',
    },
    {
      role: 'user' as const,
      content: buildCoverLetterPrompt(
        result.resume_text,
        result.vacancy_text,
        result.rewritten_resume.personalInfo.name,
        result.strong_points,
        result.rewritten_resume.personalInfo.contacts,
        targetLanguage,
      ),
    },
  ]

  const encoder = new TextEncoder()
  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: CoverLetterSseEvent) =>
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`))

      try {
        let accumulated = ''
        for await (const token of chatCompletionStream(messages)) {
          accumulated += token
          send({ type: 'chunk', data: token })
        }

        const text = extractCoverLetterText(accumulated.trim())

        const service = createServiceClient()
        await service
          .from('results')
          .update({ cover_letter: text })
          .eq('id', result.id)

        send({ type: 'done', data: { text } })
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Неизвестная ошибка'
        send({ type: 'error', data: { message } })
      } finally {
        controller.close()
      }
    },
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  })
}

// Если модель вернула JSON вместо чистого текста — вытаскиваем содержимое письма
function extractCoverLetterText(raw: string): string {
  const trimmed = raw.trim()
  if (!trimmed.startsWith('{')) return trimmed
  try {
    const parsed = JSON.parse(trimmed)
    const textField =
      parsed['Содержание письма'] ??
      parsed['content'] ??
      parsed['text'] ??
      parsed['letter'] ??
      parsed['body'] ??
      null
    if (typeof textField === 'string') return textField.trim()
  } catch {
    // не JSON — вернём как есть
  }
  return trimmed
}
