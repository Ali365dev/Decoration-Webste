// ** Customers service. Reading comes from the shop; adding, editing and deleting are still sample-only.
// ** The UI must always go through these functions instead of calling axios or
// ** src/@fake-db directly - this is what lets a real backend swap in later
// ** without touching any page/view code (see BACKEND_READINESS.md).

// ** Axios Import
import axios from 'axios'

/** The shop's customer, with the names the dashboard screens read. */
const toCustomer = row => ({
  ...row,
  name: row.fullName || row.email,
  totalOrders: row.orderCount,
  joinedAt: row.createdAt
})

/**
 * @param {Object} [params]
 * @param {string} [params.q]
 * @param {string} [params.city]
 * @param {string} [params.sortBy]
 * @param {string} [params.sortDir]
 * @returns {Promise<{customers: import('./types').Customer[], allData: import('./types').Customer[], total: number}>}
 */
export const getCustomers = async (params = {}) => {
  const response = await axios.get('/api/admin/customers', { params })
  const rows = (response.data?.data ?? []).map(toCustomer)

  return { customers: rows, allData: rows, total: response.data?.total ?? rows.length }
}

/**
 * @param {string} id
 * @returns {Promise<import('./types').Customer>}
 */
export const getCustomerById = async id => {
  const response = await axios.get(`/api/admin/customers/${id}`)

  return toCustomer(response.data.data)
}

/**
 * @param {Partial<import('./types').Customer>} data
 */
export const createCustomer = async data => {
  const response = await axios.post('/apps/customers/add-customer', { data })

  return response.data.customer
}

/**
 * @param {number|string} id
 * @param {Partial<import('./types').Customer>} data
 */
export const updateCustomer = async (id, data) => {
  const response = await axios.put(`/apps/customers/update-customer/${id}`, { data })

  return response.data.customer
}

/**
 * @param {number|string} id
 */
export const deleteCustomer = async id => {
  const response = await axios.delete('/apps/customers/delete', { data: id })

  return response.data
}
