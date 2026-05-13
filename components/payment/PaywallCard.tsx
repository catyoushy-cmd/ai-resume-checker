'use client'

import { useState } from 'react'

type Props = { resultId: string }

export default function PaywallCard({ resultId }: Props) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handlePay() {
    setLoading(true)
    setError('')

    try {
      const res = await fetch('/api/payment/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resultId }),
      })

      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error ?? 'Ошибка создания платежа')
      }

      const { confirmationUrl } = await res.json()
      window.location.href = confirmationUrl
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Что-то пошло не так')
      setLoading(false)
    }
  }

  return (
    <div className="rounded-2xl border-2 border-primary/20 bg-blue-50 p-6 text-center space-y-4">
      <div>
        <p className="font-semibold text-lg">Скачать готовое резюме</p>
        <p className="text-sm text-muted-foreground mt-1">
          PDF с профессиональной вёрсткой, готовый к отправке
        </p>
      </div>
      <div className="text-3xl font-bold">149 ₽</div>
      <button
        onClick={handlePay}
        disabled={loading}
        className="w-full rounded-lg bg-primary py-3 font-semibold text-primary-foreground
                   hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        {loading ? 'Переход к оплате…' : 'Оплатить и скачать'}
      </button>
      <p className="text-xs text-muted-foreground">
        Оплата через ЮKassa · Карта, СБП, ЮMoney
      </p>
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  )
}
