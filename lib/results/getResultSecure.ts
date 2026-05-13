import { cookies } from 'next/headers'
import { createClient, createServiceClient } from '@/lib/supabase/server'
import type { ResultRow } from '@/types'

/**
 * Reads a result row with ownership validation.
 *
 * - Authenticated users: RLS enforces user_id = auth.uid()
 * - Anonymous users: service role query filtered by anonymous_token from httpOnly cookie
 *
 * Returns null if the result doesn't exist or the caller has no access.
 */
export async function getResultSecure(id: string): Promise<ResultRow | null> {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (user) {
    const { data } = await supabase
      .from('results')
      .select('*')
      .eq('id', id)
      .single()
    return (data as ResultRow) ?? null
  }

  const service = createServiceClient()

  // Anonymous path: validate the per-result httpOnly cookie
  const cookieStore = cookies()
  const token = cookieStore.get(`anon_token_${id}`)?.value

  if (token) {
    // New-style result: validate token
    const { data } = await service
      .from('results')
      .select('*')
      .eq('id', id)
      .eq('anonymous_token', token)
      .single()
    return (data as ResultRow) ?? null
  }

  // Legacy result (created before anonymous_token was introduced):
  // anonymous_token IS NULL AND user_id IS NULL — allow read-only access by ID.
  // New results always have a token, so this branch only fires for old data.
  const { data } = await service
    .from('results')
    .select('*')
    .eq('id', id)
    .is('anonymous_token', null)
    .is('user_id', null)
    .single()

  return (data as ResultRow) ?? null
}
