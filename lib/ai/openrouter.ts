/**
 * Тонкий клиент для OpenRouter Chat Completions API.
 *
 * Содержит:
 *  • headers/model хелперы
 *  • `chatCompletionJson` — синхронный запрос с json_object response_format
 *  • `chatCompletionStream` — стриминг с json_object response_format
 *  • `extractJson` — устойчивый парсер JSON из «грязного» ответа модели
 *
 * Все запросы идут на единый OPENROUTER_URL и используют одинаковые заголовки.
 * Модель берётся из env (OPENROUTER_MODEL), либо дефолтная.
 */

export const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions'

/** Дефолтная модель — переопределяется через OPENROUTER_MODEL */
export const DEFAULT_MODEL = 'anthropic/claude-3.5-sonnet'

export type ChatMessage = {
  role: 'system' | 'user' | 'assistant'
  content: string
}

/** Заголовки для всех вызовов OpenRouter. HTTP-Referer и X-Title — рекомендация OR. */
export function openRouterHeaders(): HeadersInit {
  return {
    Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
    'Content-Type': 'application/json',
    'HTTP-Referer': process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000',
    'X-Title': 'AI Resume Checker',
  }
}

export function getModel(): string {
  return process.env.OPENROUTER_MODEL ?? DEFAULT_MODEL
}

// ---------------------------------------------------------------------------
// Sync JSON request
// ---------------------------------------------------------------------------

/**
 * Делает синхронный chat-completion запрос с `response_format: json_object`
 * и возвращает распарсенный JSON-объект типа `T`.
 *
 * Используется для коротких ответов с фиксированной схемой (анализ совпадения).
 */
export async function chatCompletionJson<T>(
  messages: ChatMessage[],
): Promise<T> {
  const res = await fetch(OPENROUTER_URL, {
    method: 'POST',
    headers: openRouterHeaders(),
    body: JSON.stringify({
      model: getModel(),
      stream: false,
      response_format: { type: 'json_object' },
      messages,
    }),
  })

  if (!res.ok) {
    const body = await res.text()
    throw new Error(`OpenRouter ${res.status}: ${body}`)
  }

  const json = await res.json()
  const content: string = json.choices?.[0]?.message?.content ?? ''
  if (!content) throw new Error('Пустой ответ от OpenRouter')

  return JSON.parse(content) as T
}

// ---------------------------------------------------------------------------
// Streaming
// ---------------------------------------------------------------------------

/**
 * Стримит chat-completion как async-генератор токенов.
 *
 * `response_format: json_object` форсирует валидную JSON-структуру даже в стриме —
 * модели, которые поддерживают этот режим, гарантированно вернут единый JSON-объект.
 */
export async function* chatCompletionStream(
  messages: ChatMessage[],
): AsyncGenerator<string> {
  const res = await fetch(OPENROUTER_URL, {
    method: 'POST',
    headers: openRouterHeaders(),
    body: JSON.stringify({
      model: getModel(),
      stream: true,
      response_format: { type: 'json_object' },
      messages,
    }),
  })

  if (!res.ok || !res.body) {
    const body = await res.text().catch(() => res.statusText)
    throw new Error(`OpenRouter stream ${res.status}: ${body}`)
  }

  const reader = res.body.getReader()
  const decoder = new TextDecoder()

  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break

      const raw = decoder.decode(value, { stream: true })

      // OpenRouter присылает SSE: каждая строка вида `data: {...}` или `data: [DONE]`
      for (const line of raw.split('\n')) {
        const trimmed = line.trim()
        if (!trimmed.startsWith('data: ')) continue

        const payload = trimmed.slice(6)
        if (payload === '[DONE]') return

        try {
          const parsed = JSON.parse(payload)
          const token: string | undefined =
            parsed.choices?.[0]?.delta?.content
          if (token) yield token
        } catch {
          // Невалидная SSE-строка (heartbeat / пустой чанк) — пропускаем
        }
      }
    }
  } finally {
    reader.cancel()
  }
}

// ---------------------------------------------------------------------------
// JSON extraction
// ---------------------------------------------------------------------------

/**
 * Устойчиво вытаскивает JSON из ответа модели:
 *   1. Если строка начинается с `{` — парсим как есть
 *   2. Если обёрнут в ```json … ``` — снимаем fence
 *   3. Fallback: ищем первый `{` и последний `}` — парсим срез
 *
 * Бросает Error с превью «грязной» строки, если ничего не помогло.
 */
export function extractJson<T>(raw: string): T {
  const trimmed = raw.trim()

  if (trimmed.startsWith('{')) {
    return JSON.parse(trimmed) as T
  }

  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]+?)\s*```/)
  if (fenced) {
    return JSON.parse(fenced[1]) as T
  }

  const start = trimmed.indexOf('{')
  const end = trimmed.lastIndexOf('}')
  if (start !== -1 && end > start) {
    return JSON.parse(trimmed.slice(start, end + 1)) as T
  }

  throw new Error(
    `Не удалось извлечь JSON из ответа. Начало: ${trimmed.slice(0, 200)}`,
  )
}
