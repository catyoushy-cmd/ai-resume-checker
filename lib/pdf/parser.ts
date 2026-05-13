/**
 * Извлекает текст из PDF-файла резюме.
 *
 * Используется только в Node.js runtime (pdf-parse несовместим с Edge).
 * Если в PDF нет реального текстового слоя (т.е. это сканированное изображение),
 * мы бросаем понятную ошибку — OCR не делаем.
 */
import pdfParse from 'pdf-parse'

/** Минимальная доля буквенно-цифровых символов в тексте (0..1). */
const MIN_ALPHANUMERIC_RATIO = 0.3

export async function parsePdf(buffer: Buffer): Promise<string> {
  let data: Awaited<ReturnType<typeof pdfParse>>

  try {
    data = await pdfParse(buffer)
  } catch (err) {
    const msg = err instanceof Error ? err.message.toLowerCase() : ''
    if (msg.includes('encrypt') || msg.includes('password')) {
      throw new Error(
        'PDF защищён паролем. Снимите защиту и загрузите файл повторно.',
      )
    }
    throw new Error('Не удалось прочитать PDF. Убедитесь, что файл не повреждён.')
  }

  const text = data.text.trim()

  if (!text || text.length < 100) {
    throw new Error(
      'PDF содержит слишком мало текста. Возможно, файл отсканирован как изображение — загрузите версию с текстовым слоем.',
    )
  }

  if (!isMeaningfulText(text)) {
    throw new Error(
      'PDF содержит нечитаемый текст (возможно, повреждён или зашифрован). Загрузите другой файл.',
    )
  }

  return text
}

/**
 * Проверяет, содержит ли текст достаточно буквенно-цифровых символов,
 * чтобы считаться осмысленным контентом (не просто символы / крякозябры).
 */
function isMeaningfulText(text: string): boolean {
  const alphanumeric = (text.match(/[a-zA-Zа-яёА-ЯЁ0-9]/g) ?? []).length
  return alphanumeric / text.length >= MIN_ALPHANUMERIC_RATIO
}
