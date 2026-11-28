/**
 * Reviews service — calls the storefront admin API (/api/admin/reviews)
 * through the dashboard proxy at /api/admin/[...path].
 *
 * Maps the API shape to what ReviewList.js expects:
 *   productName, customerName, customerCity, rating, comment, status,
 *   createdAt, adminReply
 */
import axios from 'axios'

function mapReview(r) {
  return {
    id: r.id,
    productId: r.productId,
    productName: r.productName,
    customerId: r.customerId,
    customerName: r.customerName,
    customerCity: '',          // not stored in schema yet
    rating: r.rating,
    comment: r.body ?? r.title ?? '',
    status: r.status,
    createdAt: r.createdAt,
    adminReply: null,          // admin reply not stored in schema yet
  }
}

export const getReviews = async (params = {}) => {
  const response = await axios.get('/api/admin/reviews/')
  const all = (response.data.data ?? []).map(mapReview)
  // Client-side filter by status
  const { status } = params
  const filtered = status ? all.filter(r => r.status === status) : all
  return { reviews: filtered }
}

export const updateReviewStatus = async (id, status) => {
  // "rejected" is not a DB value yet — treat it as "pending"
  const apiStatus = status === 'approved' ? 'approved' : 'pending'
  const response = await axios.patch('/api/admin/reviews/', { id, status: apiStatus })
  return response.data.data
}

export const replyToReview = async (id, adminReply) => {
  // Admin replies are not stored in the schema yet; resolve silently
  return { id, adminReply }
}

export const deleteReview = async id => {
  const response = await axios.delete('/api/admin/reviews/', { data: { id } })
  return response.data
}
