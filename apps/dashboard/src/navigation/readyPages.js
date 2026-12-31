// Pages that show the shop's real data. Every other page came with the admin template or still runs on
// made-up sample data, so _app.js shows "not available yet" for it and no menu links to it.
// When a page is connected to the shop, add its route here and its link in navigation/vertical.
const READY_PAGES = new Set([
  '/',
  '/_error',
  '/401',
  '/404',
  '/500',
  '/login',
  '/register',
  '/dashboards/ecommerce',
  '/sales/orders',
  '/sales/orders/preview/[id]',
  '/sales/orders/print/[id]',
  '/sales/orders/packing/[id]',
  '/payments/verification',
  '/payments/methods',
  '/customers',
  '/customers/view/[tab]',
  '/catalog/products',
  '/catalog/products/add',
  '/catalog/products/[id]',
  '/catalog/products/edit/[id]',
  '/catalog/categories',
  '/catalog/collections',
  '/catalog/attributes',
  '/catalog/reviews',
  '/inventory/overview',
  '/inventory/stock',
  '/inventory/low-stock',
  '/reports/sales',
  '/reports/products',
  '/reports/customers',
  '/settings/storefront/home',
  '/settings/storefront/header',
  '/settings/storefront/footer'
])

/** `route` is Next's router.pathname, such as "/sales/orders/preview/[id]". */
export const isReadyPage = route => READY_PAGES.has(route.replace(/(.)\/$/, '$1'))
