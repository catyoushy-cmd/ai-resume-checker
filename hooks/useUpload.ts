'use client'

import { useState, useCallback } from 'react'

type Status = 'idle' | 'loading' | 'done' | 'error'

type Options = {
  onParsed: (text: string) => void
}

const ACCEPTED_MIME_TYPES = new Set([
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/msword',
])

function isAcceptedFile(file: File): boolean {
  if (ACCEPTED_MIME_TYPES.has(file.type)) return true
  // Браузер иногда не определяет MIME — проверяем расширение
  const ext = file.name.split('.').pop()?.toLowerCase()
  return ext === 'pdf' || ext === 'docx' || ext === 'doc'
}

export function useUpload({ onParsed }: Options) {
  const [status, setStatus] = useState<Status>('idle')
  const [filename, setFilename] = useState('')
  const [error, setError] = useState('')

  const upload = useCallback(async (file: File) => {
    if (!isAcceptedFile(file)) {
      setError('Поддерживаются только PDF, DOCX и DOC')
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      setError('Файл слишком большой (максимум 5 МБ)')
      return
    }

    setStatus('loading')
    setError('')
    setFilename(file.name)

    try {
      const formData = new FormData()
      formData.append('file', file)

      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      })

      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error ?? `HTTP ${res.status}`)
      }

      const { text } = await res.json()
      onParsed(text)
      setStatus('done')
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Ошибка загрузки'
      setError(message)
      setStatus('error')
      setFilename('')
    }
  }, [onParsed])

  return { upload, status, filename, error }
}
