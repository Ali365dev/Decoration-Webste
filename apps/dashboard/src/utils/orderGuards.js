const SENDS_GOODS = ['shipped', 'delivered']

/**
 * Orders that would leave the workshop without being paid for if moved to `status`.
 * Cash on delivery is never flagged: the courier collects that money.
 */
export const unpaidShipments = (orders, status) =>
  SENDS_GOODS.includes(status) ? orders.filter(o => o.paymentMethod !== 'cod' && o.paymentStatus !== 'paid') : []
