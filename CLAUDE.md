# AI Resume Checker — CLAUDE.md

> Инструкции для Claude Code при работе с этим репозиторием. Содержит архитектурные правила, ограничения и точки внимания.

## Проект

Веб-приложение для адаптации резюме под вакансию (российский рынок).
Пользователь загружает резюме (PDF/DOCX/DOC) и вставляет вакансию →
AI валидирует входные данные, анализирует соответствие и переписывает резюме →
аудит (скор + сильные/слабые стороны) **бесплатно без регистрации**,
финальный пакет файлов (PDF + .txt для hh.ru + сопроводительное .txt + .zip)
за **149 ₽** (email запрашивается инлайн при оплате).

## Стек

| Слой | Технология |
|------|-----------|
| Framework | Next.js 14 (App Router), TypeScript strict |
| UI | Tailwind CSS, shadcn/ui (Radix primitives) |
| Шрифты | Inter (текст) + Onest (заголовки) через next/font/google |
| Палитра | Stone-нейтральная + emerald-акцент через CSS-переменные |
| AI | OpenRouter API (`anthropic/claude-3.5-sonnet` по умолчанию) |
| DOC/DOCX in | mammoth |
| PDF in | pdf-parse |
| PDF out | Puppeteer + @sparticuz/chromium |
| ZIP-архив | jszip |
| Auth + DB | Supabase (magic link через PKCE, Postgres, RLS) |
| Email SMTP | Resend (через Supabase custom SMTP) |
| Оплата | ЮKassa через `@a2seven/yoo-checkout` (в DEV-режиме отключена — bypass) |
| Деплой | Vercel |

## Структура директорий

```
app/
  layout.tsx                    Подключение Inter + Onest шрифтов
  globals.css                   Stone+emerald токены, keyframes анимаций
  page.tsx                      Лендинг (/)
  login/page.tsx                Magic link авторизация (PKCE flow; для оплаты)
  auth/callback/route.ts        Обмен code на session, редирект на ?next=
  app/
    layout.tsx                  Header + Footer с max-w-4xl
    page.tsx                    Форма + плавный переход на прогресс при анализе
                                — fade-out формы 220мс перед unmount
                                — beforeunload guard во время анализа
                                — RunningSummary при isRunning
    ResumeUploader.tsx          Drag&drop + textarea fallback; передаёт meta родителю
  result/
    layout.tsx                  Header + Footer с max-w-5xl
    [id]/loading.tsx            Skeleton пока page.tsx грузится
    [id]/page.tsx               Server Component:
                                — компактный score-блок (136px кольцо)
                                — статусные чипы (ATS, AI-маркеры, ключевые слова)
                                — CollapsibleList × 2 (Strengths/Gaps)
                                — ResultContent (paid) или ResultTeaserTabs (unpaid) + paywall
                                — score-ring-anim класс на кольце
    [id]/ResultPaywall.tsx      Client: инлайн-auth → оплата → авто-возврат
  api/
    upload/route.ts             POST: multipart PDF/DOCX/DOC → { text }
    parse-pdf/route.ts          POST: multipart PDF/DOCX/DOC → { text, pageCount, filename }
    analyze/route.ts            POST: SSE-стрим (валидация+матчинг → переписывание)
                                — устойчив к дисконнекту: send() обёрнут в try-catch,
                                  пайплайн дописывается до конца и сохраняет результат
    cover-letter/route.ts       POST: { resultId } → SSE письма (только paid; кеш в БД)
                                — клиент не показывает частичный текст во время стрима
                                  (модель иногда отдаёт JSON-обёртку)
    generate-pdf/route.ts       POST: { resultId } → PDF blob (требует paid)
    generate-hh-txt/route.ts    POST: { resultId } → .txt с разметкой для hh.ru (paid)
    generate-cover-txt/route.ts POST: { resultId } → .txt сопроводительного (paid)
    generate-bundle/route.ts    POST: { resultId } → .zip со всеми тремя (paid)
    payment/create/route.ts     POST: создать платёж (сейчас bypass для dev)
    payment/webhook/route.ts    POST: webhook ЮKassa (IP + re-fetch верификация)

lib/
  supabase/client.ts            createBrowserClient (только 'use client')
  supabase/server.ts            createServerClient + createServiceClient
  ai/openrouter.ts              chatCompletionJson, chatCompletionStream, extractJson
  ai/prompts.ts                 detectLanguage, buildVacancyAnalysisPrompt (валидация+матчинг
                                в одном промпте), buildRewritePrompt, buildCoverLetterPrompt
                                — последний переписан под деловой тон без AI-маркеров
                                  (запрет «успешно/эффективно», тройных перечислений,
                                   длинного тире —, шаблонных фраз)
  doc/parser.ts                 parseDoc(buffer, format) → string (mammoth)
  pdf/parser.ts                 parsePdf(buffer) → string (pdf-parse + валидация)
  pdf/generator.ts              generateResumePdf(resume) → Buffer (Puppeteer)
  pdf/template.ts               buildResumeHtml(resume) → HTML с Inter-шрифтом
  hh/formatter.ts               formatHhText(resume) → plain text с === СЕКЦИЯ === заголовками
  cover-letter/ensure.ts        ensureCoverLetter(result) → string
                                для не-стриминговых эндпоинтов (bundle), кеш или генерация
  utils/filename.ts             buildResumeFilename(resume, type, createdAt?)
                                → "2026-05-09 Иванов Иван — Senior Frontend.pdf"
  payment/yukassa.ts            getCheckout() → YooCheckout instance
  utils.ts                      cn() (clsx + tailwind-merge)

components/
  ui/                           shadcn:
                                — Button, Card, Skeleton, Progress, Textarea
                                — Tabs (TabsList grid-3 на мобиле, активный таб emerald-заливка,
                                   TabsContent с tabs-fade анимацией через data-state)
  layout/Header.tsx             Контекстный: на / → "Попробовать"; на /app, /result → "На главную"
  layout/Footer.tsx             Однострочный с containerClass пропом
  landing/Hero.tsx              Видео-плейсхолдер справа (DemoVideo)
  landing/HowItWorks.tsx        3 шага с emerald-номерами, hover-lift на карточках
  landing/WhatYouGet.tsx        Сплит-формат: список фич + ArtifactStack (3 косых карточки)
                                — overflow-hidden на стэке от вылета на мобиле
  landing/Faq.tsx               6 вопросов, аккордеон без hover-перекрытия открытого
  resume/ResumeContent.tsx      Финальное резюме (палитра emerald, секции с акцентом)
  resume/ResultContent.tsx      Табы для paid:
                                — контекстная кнопка скачивания справа (PDF/hh.txt/cover.txt)
                                — bundle CTA внизу (.zip)
                                — на мобиле TabsList grid-3 без иконок
  resume/ResultTeaserTabs.tsx   Превью трёх артефактов до оплаты
                                — резюме (имя+должность+skeleton), hh (4 копи-блока), письмо
                                — Lock-чип "Доступно после оплаты" в правом верхнем углу
  resume/HhExportView.tsx       Копи-блоки, заголовки секций emerald-акцентом
  resume/CoverLetterView.tsx    Финальный вид письма
  resume/CoverLetterSkeleton.tsx Skeleton под итоговое письмо для streaming-периода
  resume/AnalysisProgress.tsx   3 шага SSE с emerald-фоном активного шага
  resume/CollapsibleList.tsx    Раскрывающиеся Strengths/Gaps с плавным max-height
  resume/JobDescriptionInput.tsx
  resume/RecentAnalyses.tsx
  payment/PaywallCard.tsx       (legacy, не используется на главной странице результата)

hooks/useAnalysis.ts            SSE-стрим /api/analyze → state (+ warning, error)
hooks/useUpload.ts              Загрузка файла (PDF/DOCX/DOC) → resumeText
hooks/useHistory.ts             localStorage история анализов

types/index.ts                  MatchAnalysis, RewrittenResume, ResultRow, PaymentRow, SseEvent, …
supabase/migrations/001_init.sql Таблицы results + payments, RLS
middleware.ts                   Обновление Supabase-сессии (без защиты роутов)
.mcp.json                       Конфигурация Supabase MCP server
```

## База данных

### results
```sql
id               uuid PK default gen_random_uuid()
user_id          uuid FK → auth.users (nullable — анонимные пользователи)
match_score      int
strong_points    text[]
gaps             text[]
keywords         text[]
resume_text      text
vacancy_text     text
rewritten_resume jsonb        -- тип RewrittenResume
status           text         -- 'done' | 'paid'
cover_letter     text         -- nullable, кеш сопроводительного
ats_score        int          -- nullable
ai_check_passed  boolean      -- nullable
anonymous_token  text         -- nullable, UUID для анонимного владения
created_at       timestamptz default now()
```

### payments
```sql
id           uuid PK default gen_random_uuid()
result_id    uuid FK → results
user_id      uuid FK → auth.users (nullable)
yukassa_id   text UNIQUE
amount       int default 79  -- legacy default; route всегда передаёт явно (теперь 149)
status       text         -- 'pending' | 'succeeded' | 'failed'
created_at   timestamptz default now()
```

RLS политики:
- `results_select`: владелец или анонимные строки (user_id IS NULL)
- `results_insert`: открыто (анонимные пользователи создают результаты)
- `payments_select`: только владелец
- `payments_update`: открыто (обновляет только service_role через webhook)

## Переменные окружения

```bash
# Supabase
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=       # только серверные route handlers
SUPABASE_DB_PASSWORD=            # для scripts/migrate.mjs (устарело)

# OpenRouter
OPENROUTER_API_KEY=
OPENROUTER_MODEL=                # опционально, дефолт: anthropic/claude-3.5-sonnet

# ЮKassa (сейчас не используется — оплата bypass в DEV)
YUKASSA_SHOP_ID=
YUKASSA_SECRET_KEY=

# App
NEXT_PUBLIC_APP_URL=             # https://your-domain.vercel.app
CHROME_EXECUTABLE_PATH=          # опционально для локального Chrome в dev
WEBHOOK_SECRET=                  # резерв для будущих интеграций
```

## Ключевые паттерны

### Пользовательский флоу

```
/ (лендинг с видео-демо) → /app (форма, без авторизации)
  → загрузка резюме (PDF/DOCX/DOC) + вставка вакансии
  → POST /api/analyze (SSE)
     ├─ форма fade-out 220мс → unmount
     ├─ показывается RunningSummary (имя файла + размер вакансии)
     └─ AnalysisProgress с реальными шагами SSE
  → /result/[id]
     ├─ score-кольцо с анимацией заполнения
     ├─ Strengths/Gaps с CollapsibleList
     └─ ResultTeaserTabs (3 превью с lock-чипами)
  → клик "Получить пакет — 149₽"
  → инлайн email-форма (если не авторизован)
  → magic link → /auth/callback?next=/result/[id]?pay=1
  → авто-запуск оплаты → ЮKassa (или bypass) → status='paid'
  → ResultContent с табами + контекстная кнопка скачивания + bundle .zip
```

### SSE-стрим (/api/analyze) — устойчив к дисконнекту

Ключевая правка: `send()` обёрнут в try-catch и проверяет флаг `clientDisconnected`. При первой неудачной enqueue (клиент закрыл вкладку) флаг выставляется, остальные `send()` — no-op. AI-работа не прерывается, INSERT в БД выполняется. Финальный `controller.close()` тоже в try-catch.

Это позволяет показывать пользователю «можно закрыть вкладку — результат сохранится» без вранья.

### Скачивания (фаза 4)

Все 4 роута требуют `result.status === 'paid'`, иначе 403.

Имена файлов собирает `lib/utils/filename.ts::buildResumeFilename(resume, type, createdAt)`:
- `2026-05-09 Иванов Иван — Senior Frontend.pdf`
- `2026-05-09 Иванов Иван — Senior Frontend (hh).txt`
- `2026-05-09 Иванов Иван — Senior Frontend (письмо).txt`
- `2026-05-09 Иванов Иван — Senior Frontend.zip` (внутри — те же три файла)

Bundle-роут генерирует все три параллельно через `Promise.all`. Если cover_letter не в БД — `ensureCoverLetter()` синхронно генерирует и сохраняет.

### Промпт сопроводительного — без AI-следов

`buildCoverLetterPrompt` запрещает явные маркеры AI-генерации:
- Слова: «успешно», «эффективно», «являюсь», «обладаю опытом», «стрессоустойчивый», «буду рад», «искренний интерес», «идеальный кандидат»
- Связки: «именно поэтому», «не просто X, а Y», «более того», «помимо этого»
- Усилители: «глубокие знания», «большой опыт», «стремлюсь к развитию»
- Длинное тире (—) **полностью** — заменять на точку, запятую, двоеточие
- Тройные параллельные перечисления — максимум 1 на письмо
- «В современных условиях», «в эпоху цифровизации»

Структура жёсткая: приветствие → 1 абзац (роль + причина) → 1 абзац (3-5 предложений с пересечениями + кейс) → 1 короткий абзац (готовность обсудить) + подпись.

System message в `/api/cover-letter` дублирует основные запреты.

`ensureCoverLetter` использует тот же набор сообщений (важно держать в синхроне при изменениях).

### Streaming сопроводительного — почему не показываем частичный текст

Модель иногда возвращает JSON `{"Содержание письма": "..."}` вместо plain text. Если клиент рендерит частично-собранный JSON, пользователь видит сырое мусорное содержимое. Поэтому `ResultContent` **намеренно** не вызывает `setLetter` на каждом chunk — только на `done`, когда сервер уже распарсил через `extractCoverLetterText()`. Во время стрима показывается `CoverLetterSkeleton`.

### Защита от галлюцинаций (rewrite-промпт)

`buildRewritePrompt` содержит блок **АБСОЛЮТНЫЕ ЗАПРЕТЫ**: модель не может добавлять факты, навыки, компании, даты или цифры, которых нет в оригинальном резюме. `targetLanguage` определяется через `detectLanguage()` и передаётся явно.

### Secure paywall (result/[id]/page.tsx)

Данные `rewritten_resume` в HTML попадают **только при `isPaid = true`**.

- **Не оплачено**: рендерится `ResultTeaserTabs` — три превью (резюме/hh/письмо), в каждом только имя+должность+CSS-skeleton-полоски. Полный текст резюме отсутствует в DOM.
- **Оплачено**: рендерится полный `ResultContent` со всеми данными резюме.

Это исключает обход paywall через DevTools.

### Auth: PKCE magic link (только для оплаты)

Auth требуется только для финального пакета. Запрашивается инлайн в `ResultPaywall.tsx`:

```
1. Клик "Получить пакет — 149₽" без сессии → email-форма внутри компонента
2. signInWithOtp({ emailRedirectTo: /auth/callback?next=/result/[id]?pay=1 })
3. /auth/callback/route.ts → exchangeCodeForSession(code) → redirect to /result/[id]?pay=1
4. ResultPaywall: useEffect на autoPay=true + user → авто-запускает triggerPayment()
```

**Важно**: без `/auth/callback` роута OTP мгновенно протухает. В Supabase Dashboard → Auth → URL Configuration должен быть `http://localhost:3000/auth/callback` (и production-URL).

### Header — контекстный

`Header.tsx` использует `usePathname()`:
- На `/` показывает кнопку «Попробовать» → `/app` (emerald, заметная)
- На `/app` и `/result/*` показывает «На главную» → `/` (нейтральная)

Это решает проблему no-op перехода на ту же страницу и даёт user'у явный путь покинуть текущий контекст.

### Загрузка резюме (PDF/DOCX/DOC)

Оба роута (`/api/upload`, `/api/parse-pdf`) принимают все три формата. mammoth не умеет старый бинарный DOC (OLE) — на ошибке предлагаем пересохранить в DOCX.

Валидация для всех форматов: длина ≥ 100 симв., доля буквенно-цифровых символов ≥ 30% (защита от крякозябр).

### Дизайн-токены (globals.css)

Все цвета через CSS-переменные (`--accent-raw`, `--ok`, `--warn`, `--bad`, `--surface`, `--surface-2`, `--bg-2`, `--bg-3`). Перекраска делается одним местом — компоненты не меняются.

Шрифты подключены в `layout.tsx` через `next/font/google` как Inter (`--font-sans`) и Onest (`--font-display`). Заголовки h1-h6 в `@layer base` имеют `font-family: var(--font-display)` через `!important`, чтобы Tailwind preflight не перебивал.

### Анимации

- `fade-up` (0.4с) — появление секций при mount
- `fade-out` (0.22с) — исчезание формы перед unmount
- `ring-pulse` (1.4–1.6с) — пульсация активных индикаторов
- `cursor-blink` — мигающий курсор в стриминге
- `skel-shimmer` — пробегающий блик на skeleton-полосках
- `score-ring-fill` (0.9с cubic-bezier) — анимация заполнения score-кольца на mount через `--ring-c` переменную
- `hover-lift` — translateY(-2px) + shadow на hover для landing-карточек
- `tabs-fade` — fade-up на TabsContent через `[data-state="active"]` селектор

### Supabase клиенты
- `createClient()` из `lib/supabase/server.ts` — Server Components, route handlers (anon key, RLS)
- `createServiceClient()` — webhook, generate-pdf, ensureCoverLetter и все скачивания (service role, обход RLS)
- `createClient()` из `lib/supabase/client.ts` — только `'use client'` компоненты

### PDF генерация (Puppeteer)
- Dev: локальный Chrome по пути из `CHROME_EXECUTABLE_PATH` или дефолтным путям
- Prod (Vercel): `@sparticuz/chromium` + `puppeteer-core`
- `waitUntil: 'networkidle0'` — ждёт загрузки Google Fonts (Inter)
- `printBackground: true` — нужен для цветных chip-ов навыков

### Webhook верификация (ЮKassa)
Два рубежа — IP-фильтр (CIDR из документации ЮKassa) + `checkout.getPayment(id)`:
тело webhook не доверяем, переспрашиваем ЮKassa напрямую.

### Текущее состояние оплаты (DEV mode)
`app/api/payment/create/route.ts` сейчас **обходит** ЮKassa: создаёт fake payment
со статусом `succeeded` и сразу помечает результат как `paid` (amount=149).
Это для отладки — вернуть нормальный флоу можно из git-истории, когда будут готовы боевые ключи ЮKassa.

## Конфиги которые нельзя менять без причины

- `next.config.js` → `serverComponentsExternalPackages` включает `pdf-parse`, `mammoth`, `puppeteer-core`, `@sparticuz/chromium`; без этого они не работают в App Router
- `app/api/upload/route.ts`, `app/api/parse-pdf/route.ts`, `app/api/generate-*` → `export const runtime = 'nodejs'` обязателен (Edge не поддерживает pdf-parse, mammoth, Puppeteer, jszip)
- `app/api/generate-pdf/route.ts`, `generate-bundle/route.ts`, `generate-cover-txt/route.ts` → `export const maxDuration = 60` (Puppeteer cold start + AI-генерация)
- `middleware.ts` → **не содержит** защиты роутов; только обновляет Supabase-сессию через `getUser()`; `/api/*` не защищён — каждый роут проверяет права сам
- `app/globals.css` → `body { overflow-x: hidden }` — страховка от случайных горизонтальных скроллов на мобиле
- `app/globals.css` → `h1-h6` font-family с `!important` — преодоление Tailwind preflight
- `.mcp.json` → конфигурация Supabase MCP для работы с БД из Claude Code

## Известные ограничения

- `next.config.ts` не поддерживается в Next.js 14.2.5 — используем `.js`
- Webpack warning про "big strings" от pdf-parse — косметический, не влияет на работу
- `@sparticuz/chromium` требует Vercel Pro или выше (функции > 50 MB)
- ЮKassa webhook не работает на localhost — нужен ngrok или аналог
- Бесплатный тариф Supabase: email rate limit 2/час → custom SMTP (Resend подключён)
- mammoth не поддерживает старый бинарный формат DOC (OLE) — пересохранение в DOCX
- `beforeunload`-гард на `/app` не срабатывает на Next.js client-side навигацию (только на закрытие/обновление вкладки или внешние переходы). Серверный пайплайн всё равно сохранит результат.
- Демо-видео в Hero — пока плейсхолдер. Файл должен лежать в `public/landing/demo.mp4` + постер `public/landing/demo-poster.jpg`. Без файла показывается fallback с play-иконкой.
- Полная унификация Preview = PDF (один React-компонент через `renderToString` для Puppeteer) — отдельная задача. Сейчас `ResumeContent` визуально подогнан под `lib/pdf/template.ts`, но это две независимые имплементации.
- `cover_letter` в БД у старых результатов сгенерирован старым промптом. При скачивании/просмотре отдаётся из кеша. Если нужно перегенерить — добавить кнопку «Перегенерировать» во вкладку «Письмо» (TODO).

## Workflow для Claude Code

При работе с этим проектом:

1. **Перед изменениями БД** — используй Supabase MCP (`mcp__supabase__list_tables`, `apply_migration`)
2. **Запуск dev-сервера — ВСЕГДА на порту 3000**:
   - Сначала останови все фоновые задачи `npm run dev` через `TaskStop`
   - Затем убей все процессы на портах 3000–3004 через PS-скрипт (единственный надёжный способ в Git Bash):
     ```bash
     cat > /tmp/kill_ports.ps1 << 'EOF'
     Get-NetTCPConnection -LocalPort 3000,3001,3002,3003,3004 -ErrorAction SilentlyContinue |
       Select-Object -ExpandProperty OwningProcess | Sort-Object -Unique |
       ForEach-Object { Stop-Process -Id $_ -Force -ErrorAction SilentlyContinue; "Killed PID: $_" }
     EOF
     "C:\Windows\System32\WindowsPowerShell\v1.0\powershell.exe" -NonInteractive -File "C:\Users\w1nte\AppData\Local\Temp\kill_ports.ps1"
     ```
   - Только после этого запускай `npm run dev` — он поднимется на 3000
   - Причина: `NEXT_PUBLIC_APP_URL` и redirect-ы ЮKassa/Supabase завязаны на порт 3000
   - **Важно**: `taskkill /PID` и `cmd /c taskkill` через Git Bash не работают — `$_` разворачивается bash'ем. Только PS-файл работает надёжно.
3. **Любой роут на pdf-parse, mammoth, Puppeteer, jszip** → `runtime = 'nodejs'` обязателен
4. **Любой клиентский Supabase-вызов** → `createClient()` из `lib/supabase/client.ts`, не из `server.ts`
5. **Финальная проверка** — всегда `npx tsc --noEmit` перед завершением задачи
6. **Secure paywall** — не передавать `rewritten_resume` в клиентские компоненты или HTML без проверки `isPaid`
7. **Изменение цены** — точки в коде: `app/api/payment/create/route.ts` (amount), все упоминания «149 ₽» в `components/landing/*`, `app/result/[id]/ResultPaywall.tsx`, `components/payment/PaywallCard.tsx`. Default `79` в `supabase/migrations/001_init.sql` — legacy, не трогать (route передаёт явно).
8. **Перекраска UI** — менять только CSS-переменные в `app/globals.css`. Все компоненты подцепят автоматически.
9. **Изменение промпта сопроводительного** — синхронизировать `lib/ai/prompts.ts::buildCoverLetterPrompt` и system message в `app/api/cover-letter/route.ts` + `lib/cover-letter/ensure.ts`.
