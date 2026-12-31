// Sidebar menu. Sections group the work by what the team is doing: selling, the catalogue, growth and the
// store itself. `counts` comes from GET /api/admin/nav-counts; a count shows only when something waits.
// Only pages with real shop data belong here; see ../readyPages.js.
const count = n => (n > 0 ? String(n) : undefined)

const navigation = (counts = {}) => {
  return [
    {
      title: 'Dashboard',
      icon: 'mdi:view-dashboard-outline',
      path: '/dashboards/ecommerce'
    },

    { sectionTitle: 'Sales' },
    {
      title: 'Orders',
      icon: 'mdi:cart-outline',
      badgeContent: count(counts.pendingOrders),
      children: [
        { title: 'All orders', path: '/sales/orders' },
        { title: 'Pending', path: '/sales/orders?status=pending', badgeContent: count(counts.pendingOrders) },
        { title: 'Processing', path: '/sales/orders?status=processing' },
        { title: 'Shipped', path: '/sales/orders?status=shipped' },
        { title: 'Delivered', path: '/sales/orders?status=delivered' },
        { title: 'Cancelled', path: '/sales/orders?status=cancelled' },
        { title: 'Returns', path: '/sales/orders?status=returned' }
      ]
    },
    {
      title: 'Payments',
      icon: 'mdi:cash-multiple',
      badgeContent: count(counts.paymentsToVerify),
      children: [
        { title: 'Verify payments', path: '/payments/verification', badgeContent: count(counts.paymentsToVerify) },
        { title: 'Payment methods', path: '/payments/methods' }
      ]
    },
    {
      title: 'Customers',
      icon: 'mdi:account-outline',
      path: '/customers'
    },

    { sectionTitle: 'Catalog' },
    {
      title: 'Products',
      icon: 'mdi:shape-outline',
      badgeContent: count(counts.reviewsWaiting),
      children: [
        { title: 'All products', path: '/catalog/products' },
        { title: 'Categories', path: '/catalog/categories' },
        { title: 'Collections', path: '/catalog/collections' },
        { title: 'Attributes', path: '/catalog/attributes' },
        { title: 'Reviews', path: '/catalog/reviews', badgeContent: count(counts.reviewsWaiting) }
      ]
    },
    {
      title: 'Inventory',
      icon: 'mdi:warehouse',
      children: [
        { title: 'Overview', path: '/inventory/overview' },
        { title: 'Stock', path: '/inventory/stock' },
        { title: 'Low stock', path: '/inventory/low-stock' }
      ]
    },

    { sectionTitle: 'Growth' },
    {
      title: 'Reports',
      icon: 'mdi:chart-box-outline',
      children: [
        { title: 'Sales', path: '/reports/sales' },
        { title: 'Products', path: '/reports/products' },
        { title: 'Customers', path: '/reports/customers' }
      ]
    },

    { sectionTitle: 'Store' },
    {
      title: 'Storefront',
      icon: 'mdi:storefront-outline',
      children: [
        { title: 'Home page', path: '/settings/storefront/home' },
        { title: 'Header menu', path: '/settings/storefront/header' },
        { title: 'Footer and contact', path: '/settings/storefront/footer' }
      ]
    }
  ]
}

export default navigation
