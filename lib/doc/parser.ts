/**
 * Извлекает текст из DOCX (и попытка DOC) через mammoth.
 *
 * Используется только в Node.js runtime.
 * Для DOC: mammoth поддерживает его хуже — если не получилось, бросаем понятную ошибку.
 * Текст из таблиц: mammoth.extractRawText() охватывает все XML-узлы включая ячейки таблиц.
 */
import mammoth from 'mammoth'

const MIN_ALPHANUMERIC_RATIO = 0.3

export type DocFormat = 'docx' | 'doc'

export async function parseDoc(buffer: Buffer, format: DocFormat): Promise<string> {
  let text: string

  try {
    const result = await mammoth.extractRawText({ buffer })
    text = result.value.trim()
  } catch (err) {
    if (format === 'doc') {
      throw new Error(
        'Не удалось прочитать файл DOC. Пожалуйста, откройте документ в Word и сохраните его в формате DOCX (.docx), затем загрузите снова.',
      )
    }
    throw new Error(
      `Не удалось прочитать DOCX: ${err instanceof Error ? err.message : 'неизвестная ошибка'}. Убедитесь, что файл не повреждён.`,
    )
  }

  if (!text || text.length < 100) {
    const hint =
      format === 'doc'
        ? ' Формат DOC поддерживается хуже DOCX — попробуйте пересохранить в DOCX.'
        : ''
    throw new Error(
      `Документ содержит слишком мало текста. Возможно, резюме построено на изображениях или нечитаемых объектах.${hint}`,
    )
  }

  if (!isMeaningfulText(text)) {
    throw new Error(
      'Документ содержит нечитаемый текст (возможно, повреждён). Загрузите другой файл.',
    )
  }

  return text
}

function isMeaningfulText(text: string): boolean {
  const alphanumeric = (text.match(/[a-zA-Zа-яёА-ЯЁ0-9]/g) ?? []).length
  return alphanumeric / text.length >= MIN_ALPHANUMERIC_RATIO
}
