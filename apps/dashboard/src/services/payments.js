// ** Real payments, from the store's database (unlike services/transactions.js, which is demo data).
import axios from 'axios'

/** Prepaid payments waiting to be checked, oldest first. */
export const getPaymentsToVerify = async () => {
  const response = await axios.get('/api/admin/payments')

  return response.data?.data ?? []
}

/**
 * Records the decision on a pending payment. Refused if someone else already changed it.
 * @param {string} paymentId
 * @param {'paid'|'failed'} paymentStatus
 */
export const decidePayment = async (paymentId, paymentStatus) => {
  await axios.patch('/api/admin/orders', { paymentId, paymentStatus, expectedStatus: 'pending' })
}

/** A temporary link to a receipt in private storage. */
export const getReceiptUrl = async path => {
  if (path.startsWith('http')) return path
  const response = await axios.get('/api/admin/receipts', { params: { path } })

  return response.data?.url ?? null
}
