import { NextRequest } from 'next/server'
import { z } from 'zod'
import JSZip from 'jszip'
import { createServiceClient } from '@/lib/supabase/server'
import { generateResumePdf } from '@/lib/pdf/generator'
import { formatHhText } from '@/lib/hh/formatter'
import { ensureCoverLetter } from '@/lib/cover-letter/ensure'
import { buildResumeFilename } from '@/lib/utils/filename'
import type { ResultRow } from '@/types'

export const runtime = 'nodejs'
// PDF cold start + cover-letter генерация (если нет в кеше) могут занять до минуты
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

  try {
    // Генерируем все три артефакта параллельно
    const [pdfBuffer, hhText, coverText] = await Promise.all([
      generateResumePdf(result.rewritten_resume),
      Promise.resolve(formatHhText(result.rewritten_resume)),
      ensureCoverLetter(result),
    ])

    const pdfName = buildResumeFilename(result.rewritten_resume, 'pdf', result.created_at)
    const hhName = buildResumeFilename(result.rewritten_resume, 'hh', result.created_at)
    const coverName = buildResumeFilename(result.rewritten_resume, 'cover', result.created_at)

    const zip = new JSZip()
    zip.file(pdfName, pdfBuffer)
    // BOM для корректного открытия .txt в Windows-блокноте
    zip.file(hhName, '﻿' + hhText)
    zip.file(coverName, '﻿' + coverText)

    const zipBuffer = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' })

    const filename = encodeURIComponent(buildResumeFilename(result.rewritten_resume, 'bundle', result.created_at))
    return new Response(new Uint8Array(zipBuffer), {
      headers: {
        'Content-Type': 'application/zip',
        'Content-Disposition': `attachment; filename="${filename}"; filename*=UTF-8''${filename}`,
        'Content-Length': String(zipBuffer.length),
        'Cache-Control': 'no-store',
      },
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Bundle generation failed'
    console.error('[generate-bundle]', message)
    return Response.json({ error: 'Failed to generate bundle', detail: message }, { status: 500 })
  }
}
