'use client'

import { useCallback, useState } from 'react'
import { useUpload } from '@/hooks/useUpload'

type Props = {
  onParsed: (text: string) => void
  disabled?: boolean
}

export default function UploadZone({ onParsed, disabled }: Props) {
  const [dragging, setDragging] = useState(false)
  const { upload, status, filename, error } = useUpload({ onParsed })

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      setDragging(false)
      const file = e.dataTransfer.files[0]
      if (file) upload(file)
    },
    [upload],
  )

  return (
    <div
      onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      className={`relative flex flex-col items-center justify-center rounded-xl border-2 border-dashed
        p-8 text-center transition-colors min-h-[180px]
        ${dragging ? 'border-primary bg-blue-50' : 'border-border bg-slate-50'}
        ${disabled ? 'opacity-50 pointer-events-none' : 'cursor-pointer hover:border-primary/60'}`}
    >
      <input
        type="file"
        accept=".pdf,.docx,.doc,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/msword"
        className="absolute inset-0 opacity-0 cursor-pointer"
        disabled={disabled}
        onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(f) }}
      />
      {status === 'loading' ? (
        <p className="text-sm text-muted-foreground animate-pulse">Читаем документ…</p>
      ) : status === 'done' ? (
        <div className="space-y-1">
          <p className="text-sm font-medium text-green-700">✓ {filename}</p>
          <p className="text-xs text-muted-foreground">Нажмите чтобы заменить</p>
        </div>
      ) : (
        <div className="space-y-2">
          <p className="text-2xl">📄</p>
          <p className="text-sm font-medium">Перетащите резюме</p>
          <p className="text-xs text-muted-foreground">PDF, DOCX или DOC · до 5 МБ</p>
        </div>
      )}
      {error && <p className="mt-2 text-xs text-destructive">{error}</p>}
    </div>
  )
}
