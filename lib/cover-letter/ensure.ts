import { createServiceClient } from '@/lib/supabase/server'
import { chatCompletionStream } from '@/lib/ai/openrouter'
import { buildCoverLetterPrompt, detectLanguage } from '@/lib/ai/prompts'
import type { ResultRow } from '@/types'

/**
 * Возвращает сопроводительное письмо для результата.
 * Если письмо уже есть в БД — отдаёт кеш. Иначе генерирует синхронно
 * и сохраняет в БД.
 *
 * Используется не-стриминговыми эндпоинтами (например, bundle-скачиванием).
 */
export async function ensureCoverLetter(result: ResultRow): Promise<string> {
  if (result.cover_letter) return result.cover_letter

  const targetLanguage = detectLanguage(result.resume_text)
  const messages = [
    {
      role: 'system' as const,
      content:
        'Ты опытный карьерный консультант, пишешь деловые сопроводительные письма от лица кандидата. Тон сдержанный, профессиональный, без воды и клише. Без AI-следов: никаких "успешно", "эффективно", "являюсь", "буду рад", "именно поэтому", тройных перечислений. ЗАПРЕЩЕНО длинное тире (—) полностью — заменяй на точку, запятую или двоеточие. Отвечай ТОЛЬКО чистым текстом письма (от приветствия до подписи) — никакого JSON, никакого markdown, никаких заголовков.',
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

  let accumulated = ''
  for await (const token of chatCompletionStream(messages)) {
    accumulated += token
  }

  const text = extractCoverLetterText(accumulated.trim())

  const service = createServiceClient()
  await service.from('results').update({ cover_letter: text }).eq('id', result.id)

  return text
}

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
