// Top menu for the horizontal layout. Built from the sidebar's menu so the two never drift apart: the
// top bar has no section labels, so each sidebar section (Sales, Catalog, Growth, Store) becomes one
// dropdown holding that section's groups and links.
import verticalNavigation from 'src/navigation/vertical'

const SECTION_ICONS = {
  Sales: 'mdi:cart-outline',
  Catalog: 'mdi:shape-outline',
  Growth: 'mdi:chart-box-outline',
  Store: 'mdi:storefront-outline'
}

const navigation = (counts = {}) => {
  const items = []
  let section = null

  verticalNavigation(counts).forEach(item => {
    if (item.sectionTitle) {
      section = { title: item.sectionTitle, icon: SECTION_ICONS[item.sectionTitle], children: [] }
      items.push(section)
    } else if (section) {
      section.children.push(item)
    } else {
      items.push(item)
    }
  })

  return items
}

export default navigation
