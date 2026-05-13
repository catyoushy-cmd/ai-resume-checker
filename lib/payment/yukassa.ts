import { YooCheckout } from '@a2seven/yoo-checkout'

// Фабрика клиента — вызываем per-request чтобы не держать singleton с credentials в памяти
export function getCheckout(): YooCheckout {
  if (!process.env.YUKASSA_SHOP_ID || !process.env.YUKASSA_SECRET_KEY) {
    throw new Error('YUKASSA_SHOP_ID and YUKASSA_SECRET_KEY must be set')
  }
  return new YooCheckout({
    shopId: process.env.YUKASSA_SHOP_ID,
    secretKey: process.env.YUKASSA_SECRET_KEY,
  })
}
