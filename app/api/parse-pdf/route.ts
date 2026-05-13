/**
 * POST /api/parse-pdf — парсинг резюме с метаданными.
 *
 * Поддерживает форматы: PDF, DOCX, DOC.
 * Возвращает { text, pageCount, filename } — используется в ResumeUploader
 * для отображения превью. pageCount = null для DOCX/DOC (страницы не определяются).
 *
 * Edge runtime НЕ поддерживается (pdf-parse и mammoth требуют Node.js).
 */
import { NextRequest } from 'next/server'
import pdfParse from 'pdf-parse'
import { parseDoc } from '@/lib/doc/parser'

export const runtime = 'nodejs'
export const maxDuration = 30

const MAX_SIZE = 5 * 1024 * 1024 // 5 MB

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
    return Response.json({ error: 'Файл не передан' }, { status: 400 })
  }

  const format = ACCEPTED_TYPES[file.type] ?? guessFormatByExtension(file.name)

  if (!format) {
    return Response.json(
      { error: 'Поддерживаются только форматы PDF, DOCX и DOC' },
      { status: 415 },
    )
  }

  if (file.size > MAX_SIZE) {
    return Response.json(
      { error: 'Файл слишком большой. Максимальный размер — 5 МБ' },
      { status: 413 },
    )
  }

  const buffer = Buffer.from(await file.arrayBuffer())

  try {
    if (format === 'pdf') {
      const data = await pdfParse(buffer)
      const text = data.text.trim()

      if (!text || text.length < 100) {
        return Response.json(
          {
            error:
              'PDF содержит слишком мало текста. Возможно, файл отсканирован как изображение — загрузите версию с текстовым слоем.',
          },
          { status: 422 },
        )
      }

      const alphanumeric = (text.match(/[a-zA-Zа-яёА-ЯЁ0-9]/g) ?? []).length
      if (alphanumeric / text.length < 0.3) {
        return Response.json(
          { error: 'PDF содержит нечитаемый текст (возможно, повреждён). Загрузите другой файл.' },
          { status: 422 },
        )
      }

      return Response.json({ text, pageCount: data.numpages, filename: file.name })
    }

    // DOC / DOCX
    const text = await parseDoc(buffer, format)
    return Response.json({ text, pageCount: null, filename: file.name })
  } catch (err) {
    const msg = err instanceof Error ? err.message.toLowerCase() : ''
    if (msg.includes('encrypt') || msg.includes('password')) {
      return Response.json(
        { error: 'PDF защищён паролем. Снимите защиту и загрузите файл повторно.' },
        { status: 422 },
      )
    }
    return Response.json(
      { error: err instanceof Error ? err.message : 'Не удалось прочитать файл.' },
      { status: 422 },
    )
  }
}

/** Определяет формат по расширению файла — на случай если браузер не проставил MIME. */
function guessFormatByExtension(filename: string): 'pdf' | 'docx' | 'doc' | null {
  const ext = filename.split('.').pop()?.toLowerCase()
  if (ext === 'pdf') return 'pdf'
  if (ext === 'docx') return 'docx'
  if (ext === 'doc') return 'doc'
  return null
}
