'use client'

import { useCallback, useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Download, Loader2, Mail, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { createClient } from '@/lib/supabase/client'
import type { User } from '@supabase/supabase-js'

type Props = {
  resultId: string
  isPaid: boolean
}

type AuthStep = 'idle' | 'email_form' | 'email_sent'

export default function ResultPaywall({ resultId, isPaid: initialPaid }: Props) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const paymentDone = searchParams.get('payment') === 'done'
  // ?pay=1 добавляется в emailRedirectTo — сигнал авто-запустить оплату после входа
  const autoPay = searchParams.get('pay') === '1'

  const [user, setUser] = useState<User | null>(null)
  const [userLoaded, setUserLoaded] = useState(false)

  const [authStep, setAuthStep] = useState<AuthStep>('idle')
  const [email, setEmail] = useState('')
  const [authLoading, setAuthLoading] = useState(false)
  const [authError, setAuthError] = useState('')

  const [payState, setPayState] = useState<'idle' | 'loading' | 'error'>('idle')
  const [payError, setPayError] = useState('')
  const [dlState, setDlState] = useState<'idle' | 'loading' | 'error'>('idle')
  const [dlError, setDlError] = useState('')

  // ── Загружаем сессию один раз + слушаем изменения ──────────────────────

  useEffect(() => {
    const supabase = createClient()

    supabase.auth.getUser().then(({ data }) => {
      setUser(data.user)
      setUserLoaded(true)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_, session) => {
      setUser(session?.user ?? null)
      setUserLoaded(true)
    })

    return () => subscription.unsubscribe()
  }, [])

  // ── Авто-оплата после возврата по magic link (?pay=1) ──────────────────

  useEffect(() => {
    if (autoPay && userLoaded && user && !initialPaid && payState === 'idle') {
      triggerPayment()
    }
    // triggerPayment стабильна через useCallback, в deps не нужна
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoPay, userLoaded, user, initialPaid])

  // ── Авто-рефреш после редиректа от ЮKassa (?payment=done) ─────────────

  useEffect(() => {
    if (!paymentDone || initialPaid) return
    const t = setTimeout(() => router.refresh(), 3000)
    return () => clearTimeout(t)
  }, [paymentDone, initialPaid, router])

  // ── Оплата ────────────────────────────────────────────────────────────────

  const triggerPayment = useCallback(async () => {
    setPayState('loading')
    setPayError('')

    try {
      const res = await fetch('/api/payment/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resultId }),
      })

      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? `HTTP ${res.status}`)

      window.location.href = data.confirmationUrl
    } catch (err) {
      setPayError(err instanceof Error ? err.message : 'Не удалось создать платёж')
      setPayState('error')
    }
  }, [resultId])

  function handlePayClick() {
    if (!user) {
      setAuthStep('email_form')
      return
    }
    triggerPayment()
  }

  // ── Отправка OTP ──────────────────────────────────────────────────────────

  async function handleSendOtp(e: React.FormEvent) {
    e.preventDefault()
    setAuthLoading(true)
    setAuthError('')

    const supabase = createClient()
    const next = encodeURIComponent(`/result/${resultId}?pay=1`)

    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback?next=${next}`,
      },
    })

    if (error) {
      setAuthError(error.message)
    } else {
      setAuthStep('email_sent')
    }

    setAuthLoading(false)
  }

  // ── Скачать PDF ───────────────────────────────────────────────────────────

  async function handleDownload() {
    setDlState('loading')
    setDlError('')

    try {
      const res = await fetch('/api/generate-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resultId }),
      })

      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data.error ?? `HTTP ${res.status}`)
      }

      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `resume-${resultId.slice(0, 8)}.pdf`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)

      setDlState('idle')
    } catch (err) {
      setDlError(err instanceof Error ? err.message : 'Не удалось скачать PDF')
      setDlState('error')
    }
  }

  // ── Состояние: уже оплачено ───────────────────────────────────────────────

  if (initialPaid) {
    return (
      <div className="flex flex-col items-center gap-3">
        <Button
          size="lg"
          className="gap-2 px-8"
          onClick={handleDownload}
          disabled={dlState === 'loading'}
        >
          {dlState === 'loading' ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Download className="h-4 w-4" />
          )}
          {dlState === 'loading' ? 'Генерируем PDF…' : 'Скачать PDF'}
        </Button>
        {dlError && <p className="text-sm text-destructive">{dlError}</p>}
      </div>
    )
  }

  // ── Состояние: ожидание webhook после ЮKassa ──────────────────────────────

  if (paymentDone) {
    return (
      <div className="flex flex-col items-center gap-3 text-center">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <RefreshCw className="h-4 w-4 animate-spin" />
          Проверяем платёж, подождите…
        </div>
        <p className="text-xs text-muted-foreground">Страница обновится автоматически</p>
      </div>
    )
  }

  // ── Состояние: письмо отправлено ──────────────────────────────────────────

  if (authStep === 'email_sent') {
    return (
      <div className="flex flex-col items-center gap-3 text-center max-w-xs">
        <div className="rounded-full bg-primary/10 p-3 text-primary">
          <Mail className="h-5 w-5" />
        </div>
        <div className="space-y-1">
          <p className="font-medium text-sm">Проверьте почту</p>
          <p className="text-xs text-muted-foreground">
            Отправили ссылку на <strong>{email}</strong>.
            После входа откроется оплата.
          </p>
        </div>
      </div>
    )
  }

  // ── Состояние: форма ввода email ──────────────────────────────────────────

  if (authStep === 'email_form') {
    return (
      <div className="flex flex-col items-center gap-4 w-full max-w-xs">
        <div className="text-center space-y-1">
          <p className="font-medium text-sm">Введите email для оплаты</p>
          <p className="text-xs text-muted-foreground">
            Отправим ссылку для входа — после этого сможете скачать PDF
          </p>
        </div>
        <form onSubmit={handleSendOtp} className="w-full space-y-2">
          <input
            type="email"
            placeholder="your@email.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoFocus
            className="w-full rounded-lg border px-4 py-2 text-sm outline-none
                       focus:ring-2 focus:ring-primary/30 focus:border-primary"
          />
          {authError && <p className="text-xs text-destructive">{authError}</p>}
          <Button type="submit" className="w-full" disabled={authLoading}>
            {authLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Отправить ссылку
          </Button>
          <button
            type="button"
            className="w-full text-xs text-muted-foreground hover:text-foreground transition-colors py-1"
            onClick={() => setAuthStep('idle')}
          >
            Отмена
          </button>
        </form>
      </div>
    )
  }

  // ── Состояние: не оплачено ────────────────────────────────────────────────

  return (
    <div className="flex flex-col items-center gap-2 w-full sm:w-auto">
      <button
        type="button"
        onClick={handlePayClick}
        disabled={payState === 'loading'}
        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-[10px] px-7 py-3 text-[15px] font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed"
        style={{ background: 'var(--accent-raw)', boxShadow: 'var(--shadow-md)' }}
      >
        {payState === 'loading' && <Loader2 className="h-4 w-4 animate-spin" />}
        Получить пакет — 149 ₽
      </button>
      {!user && (
        <p className="text-xs" style={{ color: 'hsl(var(--foreground) / 0.55)' }}>
          На email придёт ссылка для скачивания
        </p>
      )}
      {payError && <p className="text-sm" style={{ color: 'var(--bad)' }}>{payError}</p>}
    </div>
  )
}
