import { NextRequest } from 'next/server'
import { z } from 'zod'
import { createServiceClient } from '@/lib/supabase/server'
import { generateResumePdf } from '@/lib/pdf/generator'
import { buildResumeFilename } from '@/lib/utils/filename'
import type { ResultRow } from '@/types'

export const runtime = 'nodejs'
// Puppeteer на cold start может занять до 30s; Vercel Pro поддерживает 60s
export const maxDuration = 60

const Schema = z.object({ resultId: z.string().uuid() })

export async function POST(req: NextRequest) {
  // ── Parse body ────────────────────────────────────────────────────────────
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

  // ── Verify payment ────────────────────────────────────────────────────────
  // Используем service role чтобы обойти RLS — проверка идёт по payment status,
  // не по user_id. Это позволяет скачать PDF по прямой ссылке без сессии.
  const supabase = createServiceClient()

  const { data, error } = await supabase
    .from('results')
    .select('id, status, rewritten_resume, created_at')
    .eq('id', resultId)
    .single()

  if (error || !data) {
    return Response.json({ error: 'Result not found' }, { status: 404 })
  }

  if ((data as ResultRow).status !== 'paid') {
    return Response.json(
      { error: 'Payment required. Complete the payment before downloading.' },
      { status: 403 },
    )
  }

  // ── Generate PDF ──────────────────────────────────────────────────────────
  let pdfBuffer: Buffer
  try {
    pdfBuffer = await generateResumePdf((data as ResultRow).rewritten_resume)
  } catch (err) {
    const message = err instanceof Error ? err.message : 'PDF generation failed'
    console.error('[generate-pdf]', message)
    return Response.json({ error: 'Failed to generate PDF', detail: message }, { status: 500 })
  }

  // ── Return PDF blob ───────────────────────────────────────────────────────
  const row = data as ResultRow
  const filename = encodeURIComponent(buildResumeFilename(row.rewritten_resume, 'pdf', row.created_at))

  return new Response(new Uint8Array(pdfBuffer), {
    headers: {
      'Content-Type': 'application/pdf',
      // inline — открыть в браузере; attachment — принудительное скачивание
      'Content-Disposition': `attachment; filename="${filename}"; filename*=UTF-8''${filename}`,
      'Content-Length': String(pdfBuffer.length),
      // Не кешировать — каждый запрос должен проверять payment status
      'Cache-Control': 'no-store',
    },
  })
}
