// ** Thin service layer over the Inventory mock endpoints. Inventory reads/writes
// ** the same Product.stock field (see src/@fake-db/apps/inventory.js), so these
// ** functions are what keep Products and Inventory screens in sync.
import axios from 'axios'

export const getInventoryOverview = async () => {
  const response = await axios.get('/api/admin/inventory')
  return response.data?.summary ?? {}
}

export const getStock = async (params = {}) => {
  const response = await axios.get('/api/admin/inventory', { params })
  const rows = response.data?.data ?? []

  return { stock: rows, allData: rows, total: response.data?.total ?? rows.length }
}

export const getLowStock = async () => {
  const response = await axios.get('/api/admin/inventory', { params: { lowStock: true } })
  return { stock: response.data?.data ?? [], total: response.data?.total ?? 0 }
}

export const getStockHistory = async (params = {}) => {
  const response = await axios.get('/apps/inventory/history', { params })

  return response.data
}

// Stock is kept per size, so both calls take the row's `id` (the size), never its `productId`.

/** Sets how many units of a size there are. */
export const setStock = async (id, quantity) => {
  const response = await axios.put('/api/admin/inventory', { variantId: id, quantity })

  return response.data.data.inventoryQuantity
}

/** Adds units to whatever the stock is now, and returns the new total. */
export const addStock = async (id, add) => {
  const response = await axios.put('/api/admin/inventory', { variantId: id, add })

  return response.data.data.inventoryQuantity
}

export const setLowStockThreshold = async (productId, threshold) => {
  const response = await axios.put(`/apps/inventory/threshold/${productId}`, { data: { threshold } })

  return response.data
}
