import { NextRequest } from 'next/server'
import { z } from 'zod'
import { createServiceClient } from '@/lib/supabase/server'
import { ensureCoverLetter } from '@/lib/cover-letter/ensure'
import { buildResumeFilename } from '@/lib/utils/filename'
import type { ResultRow } from '@/types'

export const runtime = 'nodejs'
export const maxDuration = 60

const Schema = z.object({ resultId: z.string().uuid() })

export async function POST(req: NextRequest) {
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

  const supabase = createServiceClient()
  const { data, error } = await supabase
    .from('results')
    .select('*')
    .eq('id', parsed.data.resultId)
    .single()

  if (error || !data) {
    return Response.json({ error: 'Result not found' }, { status: 404 })
  }
  const result = data as ResultRow
  if (result.status !== 'paid') {
    return Response.json({ error: 'Payment required' }, { status: 403 })
  }

  let text: string
  try {
    text = await ensureCoverLetter(result)
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Cover letter generation failed'
    console.error('[generate-cover-txt]', message)
    return Response.json({ error: 'Failed to generate cover letter', detail: message }, { status: 500 })
  }

  const filename = encodeURIComponent(buildResumeFilename(result.rewritten_resume, 'cover', result.created_at))
  const buffer = Buffer.concat([Buffer.from('﻿', 'utf8'), Buffer.from(text, 'utf8')])

  return new Response(new Uint8Array(buffer), {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Content-Disposition': `attachment; filename="${filename}"; filename*=UTF-8''${filename}`,
      'Content-Length': String(buffer.length),
      'Cache-Control': 'no-store',
    },
  })
}
