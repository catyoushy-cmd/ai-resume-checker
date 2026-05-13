import { createClient } from '@/lib/supabase/server'
import type { HistoryItem } from '@/types'

export async function GET() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return Response.json({ items: [] })
  }

  const { data, error } = await supabase
    .from('results')
    .select('id, match_score, rewritten_resume, created_at')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(5)

  if (error || !data) {
    return Response.json({ items: [] })
  }

  const items: HistoryItem[] = data.map((row) => ({
    id: row.id,
    score: row.match_score,
    name: row.rewritten_resume?.personalInfo?.name ?? '',
    title: row.rewritten_resume?.personalInfo?.title ?? '',
    createdAt: row.created_at,
  }))

  return Response.json({ items })
}
