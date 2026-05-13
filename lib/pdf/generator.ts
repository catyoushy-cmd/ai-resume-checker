import type { Browser } from 'puppeteer-core'
import type { RewrittenResume } from '@/types'
import { buildResumeHtml } from './template'

// ---------------------------------------------------------------------------
// Browser launch
// ---------------------------------------------------------------------------

async function launchBrowser(): Promise<Browser> {
  const isProd = process.env.NODE_ENV === 'production'

  if (isProd) {
    const [chromium, puppeteer] = await Promise.all([
      import('@sparticuz/chromium'),
      import('puppeteer-core'),
    ])
    return puppeteer.default.launch({
      args: chromium.default.args,
      defaultViewport: chromium.default.defaultViewport,
      executablePath: await chromium.default.executablePath(),
      headless: true,
    })
  }

  const puppeteer = await import('puppeteer-core')

  // Пути к Chrome по платформам для локальной разработки
  const executablePath =
    process.env.CHROME_EXECUTABLE_PATH ??
    (process.platform === 'win32'
      ? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
      : process.platform === 'darwin'
        ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
        : '/usr/bin/google-chrome-stable')

  return puppeteer.default.launch({
    executablePath,
    headless: true,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage', // важно для Docker / CI
    ],
  })
}

// ---------------------------------------------------------------------------
// PDF generation
// ---------------------------------------------------------------------------

export async function generateResumePdf(resume: RewrittenResume): Promise<Buffer> {
  const html = buildResumeHtml(resume)
  const browser = await launchBrowser()

  try {
    const page = await browser.newPage()

    // networkidle0 = ждёт пока Google Fonts загрузятся
    // timeout 10s достаточно; при сетевых проблемах шрифт упадёт на system-ui
    await page.setContent(html, {
      waitUntil: 'networkidle0',
      timeout: 10_000,
    })

    const pdf = await page.pdf({
      format: 'A4',
      margin: {
        top: '20mm',
        bottom: '20mm',
        left: '20mm',
        right: '20mm',
      },
      printBackground: true, // нужно для фона chip-ов навыков
    })

    return Buffer.from(pdf)
  } finally {
    // Гарантируем закрытие даже при ошибке
    await browser.close()
  }
}
