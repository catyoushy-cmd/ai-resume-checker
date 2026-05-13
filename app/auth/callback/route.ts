/**
 * Auth callback для PKCE-флоу Supabase magic link.
 *
 * Magic link из письма ведёт сюда с ?code=... — мы обмениваем этот код
 * на сессию через `exchangeCodeForSession` и редиректим пользователя
 * на исходный URL (параметр ?next=).
 *
 * Без этого роута OTP протухает — клиент не успевает обработать токены
 * из URL-фрагмента до того, как Supabase их инвалидирует.
 */
import { NextResponse, type NextRequest } from 'next/server'
import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { cookies } from 'next/headers'

export async function GET(req: NextRequest) {
  const { searchParams, origin } = new URL(req.url)
  const code = searchParams.get('code')
  const next = searchParams.get('next') ?? '/app'

  if (code) {
    const cookieStore = cookies()
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return cookieStore.getAll()
          },
          setAll(
            cookiesToSet: { name: string; value: string; options: CookieOptions }[],
          ) {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            )
          },
        },
      },
    )

    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error) {
      return NextResponse.redirect(`${origin}${next}`)
    }
  }

  // Если код пустой или обмен не удался — обратно на логин
  return NextResponse.redirect(`${origin}/login?error=auth_failed`)
}
