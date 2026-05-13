'use client'

import { useState } from 'react'
import { Copy, Check } from 'lucide-react'

export default function CoverLetterView({ text }: { text: string }) {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      const el = document.createElement('textarea')
      el.value = text
      el.style.position = 'fixed'
      el.style.opacity = '0'
      document.body.appendChild(el)
      el.select()
      document.execCommand('copy')
      document.body.removeChild(el)
    }
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          Готово к отправке — скопируйте и вставьте в поле отклика на hh.ru или в письмо
        </p>
        <button
          onClick={handleCopy}
          className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors shrink-0
            ${copied
              ? 'bg-green-100 text-green-700'
              : 'bg-background border hover:bg-accent text-foreground'
            }`}
        >
          {copied
            ? <><Check className="h-3 w-3" /> Скопировано</>
            : <><Copy className="h-3 w-3" /> Скопировать</>
          }
        </button>
      </div>

      <div className="rounded-lg border bg-card p-5">
        <p className="text-sm leading-relaxed whitespace-pre-wrap font-sans text-foreground select-text">
          {text}
        </p>
      </div>
    </div>
  )
}
