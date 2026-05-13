import { NextRequest } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { getCheckout } from '@/lib/payment/yukassa'

// ---------------------------------------------------------------------------
// ЮKassa webhook payload shape
// ---------------------------------------------------------------------------

type YkWebhookPayload = {
  type: string
  event: string
  object: {
    id: string
    status: string
    amount: { value: string; currency: string }
    metadata?: Record<string, unknown>
  }
}

function isWebhookPayload(v: unknown): v is YkWebhookPayload {
  if (!v || typeof v !== 'object') return false
  const o = v as Record<string, unknown>
  return (
    typeof o.type === 'string' &&
    typeof o.event === 'string' &&
    typeof o.object === 'object' &&
    o.object !== null &&
    typeof (o.object as Record<string, unknown>).id === 'string'
  )
}

// ---------------------------------------------------------------------------
// ЮKassa IP ranges (официальный список из документации)
// Используем как дополнительный слой — основная верификация через re-fetch
// ---------------------------------------------------------------------------

const YUKASSA_CIDRS = [
  '185.71.76.',   // 185.71.76.0/27
  '185.71.77.',   // 185.71.77.0/27
  '77.75.153.',   // 77.75.153.0/25
  '77.75.154.',   // 77.75.154.128/25
  '77.75.156.',   // 77.75.156.11, 77.75.156.35
]

function isYukassaIp(ip: string | null): boolean {
  // В dev-режиме (localhost/ngrok) не проверяем IP
  if (!ip || process.env.NODE_ENV !== 'production') return true
  return YUKASSA_CIDRS.some((prefix) => ip.startsWith(prefix))
}

// ---------------------------------------------------------------------------
// Handler
// ---------------------------------------------------------------------------

export async function POST(req: NextRequest) {
  // ── IP check (первый рубеж) ───────────────────────────────────────────────
  const ip =
    req.headers.get('x-real-ip') ??
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    null

  if (!isYukassaIp(ip)) {
    console.warn('[webhook] Rejected unknown IP:', ip)
    return Response.json({ error: 'Forbidden' }, { status: 403 })
  }

  // ── Parse body ────────────────────────────────────────────────────────────
  let payload: unknown
  try {
    payload = await req.json()
  } catch {
    return Response.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  if (!isWebhookPayload(payload)) {
    return Response.json({ error: 'Unexpected payload shape' }, { status: 400 })
  }

  // ЮKassa повторяет webhook пока не получит 200 — всегда отвечаем 200
  // даже для событий которые нас не интересуют
  if (payload.type !== 'notification') {
    return Response.json({ ok: true })
  }

  const yukassaId = payload.object.id

  // ── Re-fetch verification (главный рубеж) ────────────────────────────────
  // Не доверяем телу webhook — переспрашиваем платёж у ЮKassa напрямую.
  // Это исключает подмену payload при MITM или с нашего же эндпоинта.
  let verified: Awaited<ReturnType<ReturnType<typeof getCheckout>['getPayment']>>
  try {
    verified = await getCheckout().getPayment(yukassaId)
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    console.error('[webhook] Failed to fetch payment from ЮKassa:', msg)
    // Возвращаем 500 — ЮKassa повторит запрос
    return Response.json({ error: 'Verification failed' }, { status: 500 })
  }

  // Убеждаемся что metadata.result_id совпадает с тем что в теле webhook
  // (предотвращает replay-атаки с чужим yukassaId)
  const metaResultId = verified.metadata?.result_id as string | undefined
  if (metaResultId && payload.object.metadata?.result_id) {
    if (metaResultId !== payload.object.metadata.result_id) {
      console.warn('[webhook] metadata.result_id mismatch, ignoring')
      return Response.json({ ok: true })
    }
  }

  // ── Process event ─────────────────────────────────────────────────────────
  const supabase = createServiceClient()

  if (verified.status === 'succeeded') {
    await handleSucceeded(supabase, yukassaId, metaResultId)
  } else if (verified.status === 'canceled') {
    await handleCanceled(supabase, yukassaId)
  }
  // 'pending' / 'waiting_for_capture' — ничего не делаем, ждём следующего события

  // Всегда 200 — иначе ЮKassa будет повторять каждые несколько минут
  return Response.json({ ok: true })
}

// ---------------------------------------------------------------------------
// Event handlers
// ---------------------------------------------------------------------------

async function handleSucceeded(
  supabase: ReturnType<typeof createServiceClient>,
  yukassaId: string,
  metaResultId?: string,
) {
  // Обновляем запись платежа
  const { data: payment, error: paymentError } = await supabase
    .from('payments')
    .update({ status: 'succeeded' })
    .eq('yukassa_id', yukassaId)
    .select('result_id')
    .maybeSingle()

  if (paymentError) {
    console.error('[webhook] payments update error:', paymentError.message)
  }

  // result_id берём из БД (приоритет) или из metadata как fallback
  const resultId = payment?.result_id ?? metaResultId
  if (!resultId) {
    console.warn('[webhook] Cannot find result_id for payment', yukassaId)
    return
  }

  const { error: resultError } = await supabase
    .from('results')
    .update({ status: 'paid' })
    .eq('id', resultId)

  if (resultError) {
    console.error('[webhook] results update error:', resultError.message)
  }
}

async function handleCanceled(
  supabase: ReturnType<typeof createServiceClient>,
  yukassaId: string,
) {
  const { error } = await supabase
    .from('payments')
    .update({ status: 'failed' })
    .eq('yukassa_id', yukassaId)

  if (error) {
    console.error('[webhook] payments cancel update error:', error.message)
  }
}
