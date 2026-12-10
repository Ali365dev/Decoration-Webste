// Sidebar menu. Sections group the work by what the team is doing: selling, the catalogue, growth and the
// store itself. `counts` comes from GET /api/admin/nav-counts; a count shows only when something waits.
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
        { title: 'Overview', path: '/payments/overview' },
        { title: 'Transactions', path: '/payments/transactions' },
        { title: 'Verify payments', path: '/payments/verification', badgeContent: count(counts.paymentsToVerify) },
        { title: 'Payment methods', path: '/payments/methods' },
        { title: 'Bank accounts', path: '/payments/bank-accounts' },
        { title: 'Wallet accounts', path: '/payments/wallet-accounts' },
        { title: 'COD reconciliation', path: '/payments/cod-reconciliation' },
        { title: 'Refunds', path: '/payments/refunds' }
      ]
    },
    {
      title: 'Shipping',
      icon: 'mdi:truck-outline',
      children: [
        { title: 'Overview', path: '/shipping/overview' },
        { title: 'Shipping zones', path: '/shipping/zones' },
        { title: 'Delivery charges', path: '/shipping/delivery-charges' },
        { title: 'Couriers', path: '/shipping/couriers' },
        { title: 'Shipments', path: '/shipping/shipments' }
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
        { title: 'Low stock', path: '/inventory/low-stock' },
        { title: 'Stock history', path: '/inventory/history' }
      ]
    },

    { sectionTitle: 'Growth' },
    {
      title: 'Marketing',
      icon: 'mdi:bullhorn-outline',
      children: [
        { title: 'Coupons', path: '/marketing/coupons' },
        { title: 'Discounts', path: '/marketing/discounts' },
        { title: 'Flash sales', path: '/marketing/flash-sales' },
        { title: 'Campaigns', path: '/marketing/campaigns' },
        { title: 'Newsletter', path: '/marketing/newsletter' }
      ]
    },
    {
      title: 'Reports',
      icon: 'mdi:chart-box-outline',
      children: [
        { title: 'Sales', path: '/reports/sales' },
        { title: 'Products', path: '/reports/products' },
        { title: 'Customers', path: '/reports/customers' },
        { title: 'Inventory', path: '/reports/inventory' },
        { title: 'Payments', path: '/reports/payments' }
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
    },
    {
      title: 'Settings',
      icon: 'mdi:cog-outline',
      children: [
        { title: 'General', path: '/settings/general' },
        { title: 'Store information', path: '/settings/store' },
        { title: 'Payments', path: '/settings/payments' },
        { title: 'Shipping', path: '/settings/shipping' },
        { title: 'Tax', path: '/settings/tax' },
        { title: 'Notifications', path: '/settings/notifications' },
        { title: 'SEO', path: '/settings/seo' }
      ]
    },
    {
      title: 'Team',
      icon: 'mdi:account-group-outline',
      children: [
        { title: 'Staff', path: '/team/staff' },
        { title: 'Roles', path: '/team/roles' },
        { title: 'Permissions', path: '/team/permissions' },
        { title: 'Activity log', path: '/team/activity-logs' }
      ]
    }
  ]
}

export default navigation
