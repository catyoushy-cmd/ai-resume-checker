/**
 * POST /api/upload — лёгкий парсинг резюме без metadata.
 *
 * Поддерживает PDF, DOCX, DOC. Возвращает только { text }.
 * Используется хуком useUpload для быстрой текстовой версии.
 *
 * Edge runtime НЕ поддерживается — pdf-parse и mammoth требуют Node.js.
 */
import { NextRequest } from 'next/server'
import { parsePdf } from '@/lib/pdf/parser'
import { parseDoc } from '@/lib/doc/parser'

export const runtime = 'nodejs'
export const maxDuration = 30

const ACCEPTED_TYPES: Record<string, 'pdf' | 'docx' | 'doc'> = {
  'application/pdf': 'pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
  'application/msword': 'doc',
}

export async function POST(req: NextRequest) {
  let formData: FormData
  try {
    formData = await req.formData()
  } catch {
    return Response.json({ error: 'Expected multipart/form-data' }, { status: 400 })
  }

  const file = formData.get('file')

  if (!file || typeof file === 'string') {
    return Response.json({ error: 'No file provided' }, { status: 400 })
  }

  const format =
    ACCEPTED_TYPES[file.type] ?? guessFormatByExtension(file.name)

  if (!format) {
    return Response.json(
      { error: 'Поддерживаются только форматы PDF, DOCX и DOC' },
      { status: 415 },
    )
  }

  if (file.size > 5 * 1024 * 1024) {
    return Response.json({ error: 'File too large (max 5 MB)' }, { status: 413 })
  }

  const buffer = Buffer.from(await file.arrayBuffer())

  try {
    const text = format === 'pdf'
      ? await parsePdf(buffer)
      : await parseDoc(buffer, format)

    return Response.json({ text })
  } catch (err) {
    return Response.json(
      { error: err instanceof Error ? err.message : 'Не удалось прочитать файл.' },
      { status: 422 },
    )
  }
}

function guessFormatByExtension(filename: string): 'pdf' | 'docx' | 'doc' | null {
  const ext = filename.split('.').pop()?.toLowerCase()
  if (ext === 'pdf') return 'pdf'
  if (ext === 'docx') return 'docx'
  if (ext === 'doc') return 'doc'
  return null
}
