# AI Resume Checker

> Адаптация резюме под вакансию с помощью AI — Next.js + OpenRouter + Supabase

[![Next.js](https://img.shields.io/badge/Next.js-14-black?logo=next.js)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-CSS-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![Supabase](https://img.shields.io/badge/Supabase-Postgres-3ECF8E?logo=supabase&logoColor=white)](https://supabase.com)

Загружаешь резюме (PDF / DOCX / DOC) и вставляешь описание вакансии — AI анализирует соответствие, переписывает резюме под требования и отдаёт готовый пакет файлов: PDF, `.txt` для hh.ru, сопроводительное письмо.

**Бизнес-модель**: аудит соответствия — бесплатно и без регистрации. Финальный пакет файлов — 149 ₽ через ЮKassa (email запрашивается инлайн при оплате).

---

## Что умеет

- **Анализ соответствия** — score 0–100 по четырём критериям (навыки 40%, опыт 30%, достижения 20%, стиль 10%), сильные стороны, пробелы, ключевые слова. Валидация вакансии и матчинг идут одним JSON-вызовом к OpenRouter — на один roundtrip меньше.
- **Переписывание резюме** — AI адаптирует должность, достижения, summary и навыки. Жёсткие ограничения в промпте запрещают добавлять факты, компании или цифры, которых нет в оригинале. Язык итогового резюме совпадает с языком оригинала.
- **Сопроводительное письмо** — генерируется лениво при первом открытии вкладки (только после оплаты). Промпт настроен на деловой тон без AI-маркеров: запрещены клише, тройные перечисления, длинное тире, шаблонные «буду рад» / «искренний интерес».
- **Три формата экспорта** — PDF (Puppeteer), `.txt` для hh.ru, `.txt` сопроводительного. Плюс `.zip` со всеми тремя одной кнопкой.
- **HR-friendly имена файлов** — `2026-05-09 Иванов Иван — Senior Frontend.pdf`.
- **SSE-стриминг** — анализ и переписывание в реальном времени. Пайплайн устойчив к дисконнекту: даже если пользователь закрыл вкладку, AI-работа завершается и результат сохраняется в БД.
- **Secure paywall** — до оплаты в HTML отсутствует текст резюме (только имя + должность + skeleton-полоски). Полное резюме рендерится только при `status = 'paid'`. Обход через DevTools невозможен.

---

## Стек

| Слой | Технология |
|------|------------|
| Framework | Next.js 14 App Router, TypeScript strict |
| UI | Tailwind CSS, shadcn/ui (Radix), Inter + Onest |
| AI | OpenRouter (`anthropic/claude-3.5-sonnet` по умолчанию) |
| DOCX/DOC → text | `mammoth` |
| PDF → text | `pdf-parse` |
| PDF генерация | Puppeteer + `@sparticuz/chromium` |
| ZIP | `jszip` |
| Auth + DB | Supabase (PKCE magic link, Postgres + RLS) |
| Email | Resend через Supabase custom SMTP |
| Платежи | ЮKassa (`@a2seven/yoo-checkout`) |
| Деплой | Vercel |

---

## Быстрый старт

### Требования

- Node.js 18+
- Supabase проект (бесплатного тарифа достаточно)
- OpenRouter API key

### Установка

```bash
git clone https://github.com/your-username/ai-resume-checker
cd ai-resume-checker
npm install
cp .env.example .env.local   # заполни своими ключами
```

### Настройка Supabase

1. Создай проект на [supabase.com](https://supabase.com)
2. В **Authentication → URL Configuration** добавь:
   - Site URL: `http://localhost:3000`
   - Redirect URLs: `http://localhost:3000/auth/callback`
3. Примени миграцию: открой **SQL Editor** в Dashboard и выполни содержимое `supabase/migrations/001_init.sql`

### Настройка SMTP

Бесплатный Supabase ограничен 2 письмами в час. Для разработки подключи [Resend](https://resend.com) (бесплатно, 100 писем/день):

В Supabase → **Project Settings → Auth → SMTP Settings**:
- Host: `smtp.resend.com`, Port: `465`
- User: `resend`, Password: `<Resend API key>`
- Sender: `onboarding@resend.dev`

### Запуск

```bash
npm run dev    # http://localhost:3000
npm run build  # production build
npm run lint
```

> **Dev-режим**: ЮKassa отключена — оплата автоматически помечается как успешная. Это позволяет разрабатывать без боевых ключей.

---

## Структура проекта

```
app/
  page.tsx                  Лендинг
  app/page.tsx              Форма загрузки резюме + вакансии
  result/[id]/page.tsx      Страница результата (score, сильные/слабые стороны, paywall)
  auth/callback/route.ts    PKCE: обмен кода на сессию
  api/
    analyze/route.ts        SSE: валидация → матчинг → переписывание → INSERT
    cover-letter/route.ts   SSE: генерация письма (только paid, кеш в БД)
    generate-pdf/           Puppeteer → PDF blob
    generate-hh-txt/        hh.ru .txt
    generate-cover-txt/     Сопроводительное .txt
    generate-bundle/        .zip со всеми тремя
    payment/                ЮKassa create + webhook

lib/
  ai/
    openrouter.ts           chatCompletionJson / chatCompletionStream / extractJson
    prompts.ts              Промпты: detectLanguage, матчинг, rewrite, cover letter
  pdf/
    parser.ts               pdf-parse + валидация (доля буквенных символов ≥ 30%)
    generator.ts            Puppeteer: HTML → PDF
    template.ts             buildResumeHtml — HTML шаблон с Inter-шрифтом
  doc/parser.ts             mammoth: DOCX/DOC → text
  hh/formatter.ts           RewrittenResume → plain text с === СЕКЦИЯ === заголовками
  cover-letter/ensure.ts    Получить или сгенерировать письмо (для bundle)
  utils/filename.ts         HR-friendly имя файла: дата + ФИО + должность
  supabase/                 SSR-клиент, browser-клиент, service role

components/
  landing/                  Hero, HowItWorks, WhatYouGet (ArtifactStack), FAQ
  resume/
    ResumeContent.tsx       Готовое резюме в emerald-стиле
    ResultContent.tsx       Табы + контекстная кнопка скачивания (paid)
    ResultTeaserTabs.tsx    Превью с lock-чипами (до оплаты)
    AnalysisProgress.tsx    Шаги SSE в реальном времени
    CollapsibleList.tsx     Раскрывающиеся Strengths / Gaps
  layout/
    Header.tsx              Контекстный: «Попробовать» на лендинге, «На главную» внутри

hooks/
  useAnalysis.ts            SSE /api/analyze → state (step, error, warning, id)
  useUpload.ts              Загрузка файла → resumeText + metadata
  useHistory.ts             История анализов в localStorage
```

---

## Архитектура ключевых пайплайнов

### `/api/analyze` — SSE

```
POST { resumeText, vacancyText }
  │
  ├─ Zod: resumeText ≥ 100 символов
  │
  ├─ chatCompletionJson() — валидация вакансии + матчинг в одном вызове
  │     isVacancy=false → SSE { type:"error" }
  │     score < 30      → SSE { type:"error" }
  │     score 30–60     → SSE { type:"warning" }, продолжаем
  │     ──► SSE { type:"match", score, strongPoints, gaps, keywords }
  │
  ├─ detectLanguage(resumeText) → 'ru' | 'en'
  │
  ├─ chatCompletionStream() ──► SSE { type:"chunk" } × N
  │     промпт: targetLanguage + АБСОЛЮТНЫЕ ЗАПРЕТЫ (без галлюцинаций)
  │
  ├─ extractJson<RewrittenResume>(accumulated)
  │
  └─ Supabase INSERT ──► SSE { type:"done", id }
```

**Устойчивость к дисконнекту**: `send()` обёрнут в try-catch. При закрытии вкладки флаг `clientDisconnected` выставляется, дальнейшие SSE-события молча пропускаются. AI-работа завершается, INSERT в БД выполняется — фраза «можно закрыть вкладку, результат сохранится» правдива.

### Платёжный флоу

```
Клик "Получить пакет"
  │
  ├─ нет сессии → инлайн email → magic link
  │     /auth/callback → сессия → /result/[id]?pay=1
  │     useEffect(autoPay) → авто-запуск оплаты
  │
  ├─► POST /api/payment/create
  │     DEV: bypass → status='paid' сразу
  │     PROD: ЮKassa → confirmation_url → webhook → status='paid'
  │
  └─► /result/[id]?payment=done → auto-refresh → ResultContent
```

### Secure paywall

- `rewritten_resume` не попадает в HTML при `status ≠ 'paid'`
- До оплаты рендерится `ResultTeaserTabs` — только имя, должность, CSS skeleton
- После оплаты — `ResultContent` с полными данными, кнопками скачивания, bundle

---

## Переменные окружения

Скопируй `.env.example` → `.env.local` и заполни:

| Переменная | Описание |
|-----------|---------|
| `NEXT_PUBLIC_SUPABASE_URL` | URL проекта Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Публичный anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | Service role (только серверные роуты) |
| `OPENROUTER_API_KEY` | Ключ OpenRouter |
| `OPENROUTER_MODEL` | Опционально, дефолт `anthropic/claude-3.5-sonnet` |
| `YUKASSA_SHOP_ID` | ЮKassa — не нужен в dev (bypass) |
| `YUKASSA_SECRET_KEY` | ЮKassa — не нужен в dev (bypass) |
| `NEXT_PUBLIC_APP_URL` | `http://localhost:3000` в dev, production URL в prod |
| `CHROME_EXECUTABLE_PATH` | Опционально — путь к Chrome для PDF в dev |

---

## Деплой на Vercel

1. Подключить репозиторий в Vercel, добавить переменные окружения
2. В Supabase → **Auth → URL Configuration** добавить `https://your-domain.vercel.app/auth/callback`
3. В ЮKassa → **Webhooks**: `https://your-domain.vercel.app/api/payment/webhook`

> **Важно**: `@sparticuz/chromium` весит ~50 МБ. На Vercel Hobby функция может не вписаться в лимит — нужен **Pro** план.

---

## Известные ограничения

- `pdf-parse` и `mammoth` несовместимы с Edge runtime — все роуты загрузки используют `runtime = 'nodejs'`
- mammoth не поддерживает старый бинарный формат DOC (OLE) — пользователям предлагается пересохранить в DOCX
- ЮKassa webhook требует публичный URL — для localhost нужен ngrok
- Бесплатный Supabase: 2 email/час → нужен custom SMTP (Resend)
- `@sparticuz/chromium` > 50 МБ → Vercel Hobby может не справиться с лимитом размера функции
- Демо-видео в Hero — плейсхолдер. Нужен файл `public/landing/demo.mp4` + `public/landing/demo-poster.jpg`

---

## Лицензия

MIT
