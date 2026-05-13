import { NextRequest } from 'next/server'
import { z } from 'zod'
import { createServiceClient } from '@/lib/supabase/server'
import { formatHhText } from '@/lib/hh/formatter'
import { buildResumeFilename } from '@/lib/utils/filename'
import type { ResultRow } from '@/types'

export const runtime = 'nodejs'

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
    .select('id, status, rewritten_resume, created_at')
    .eq('id', parsed.data.resultId)
    .single()

  if (error || !data) {
    return Response.json({ error: 'Result not found' }, { status: 404 })
  }
  if ((data as ResultRow).status !== 'paid') {
    return Response.json({ error: 'Payment required' }, { status: 403 })
  }

  const row = data as ResultRow
  const text = formatHhText(row.rewritten_resume)
  const filename = encodeURIComponent(buildResumeFilename(row.rewritten_resume, 'hh', row.created_at))

  // BOM для Windows-Notepad чтобы правильно открывался UTF-8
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
