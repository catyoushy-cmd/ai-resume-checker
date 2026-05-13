import { NextRequest } from 'next/server'
import { cookies } from 'next/headers'
import { z } from 'zod'
import { createClient, createServiceClient } from '@/lib/supabase/server'
import { randomUUID } from 'crypto'

const Schema = z.object({ resultId: z.string().uuid() })

export async function POST(req: NextRequest) {
  // ── Parse & validate ──────────────────────────────────────────────────────
  let body: unknown
  try {
    body = await req.json()
  } catch {
    return Response.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  const parsed = Schema.safeParse(body)
  if (!parsed.success) {
    return Response.json({ error: parsed.error.flatten() }, { status: 422 })
  }

  const { resultId } = parsed.data

  // ── Auth + result check with token validation ────────────────────────────
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const serviceSupabaseCheck = createServiceClient()

  let result: { id: string; status: string } | null = null

  if (user) {
    // Authenticated: RLS enforces user_id = auth.uid()
    const { data } = await supabase
      .from('results')
      .select('id, status')
      .eq('id', resultId)
      .single()
    result = data
  } else {
    // Anonymous: validate httpOnly cookie token
    const cookieStore = cookies()
    const token = cookieStore.get(`anon_token_${resultId}`)?.value
    if (!token) {
      return Response.json({ error: 'Unauthorized' }, { status: 403 })
    }
    const { data } = await serviceSupabaseCheck
      .from('results')
      .select('id, status')
      .eq('id', resultId)
      .eq('anonymous_token', token)
      .single()
    result = data
  }

  if (!result) {
    return Response.json({ error: 'Result not found' }, { status: 404 })
  }

  if (result.status === 'paid') {
    return Response.json({ error: 'Already paid' }, { status: 409 })
  }

  // ── DEV MODE: bypass ЮKassa, mark as paid immediately ───────────────────
  const serviceSupabase = createServiceClient()
  const fakePaymentId = randomUUID()

  await Promise.all([
    serviceSupabase.from('payments').insert({
      result_id: resultId,
      user_id: user?.id ?? null,
      yukassa_id: fakePaymentId,
      amount: 149,
      status: 'succeeded',
    }),
    // Also link user_id so authenticated user can access the result via RLS going forward
    serviceSupabase
      .from('results')
      .update({ status: 'paid', ...(user ? { user_id: user.id } : {}) })
      .eq('id', resultId),
  ])

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'
  return Response.json({ confirmationUrl: `${appUrl}/result/${resultId}?payment=success` })
}
