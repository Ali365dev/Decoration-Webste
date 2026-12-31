/**
 * Reviews service — calls the storefront admin API (/api/admin/reviews)
 * through the dashboard proxy at /api/admin/[...path].
 *
 * Maps the API shape to what ReviewList.js expects:
 *   productName, customerName, rating, title, comment, status,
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
    rating: r.rating,
    title: r.title ?? '',
    comment: r.body ?? '',
    status: r.status,
    createdAt: r.createdAt,
    adminReply: r.reply ?? null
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
  // approved, pending or rejected; the API stores each one
  const response = await axios.patch('/api/admin/reviews/', { id, status })
  return response.data.data
}

/** Saves the shop's public answer; an empty one removes it. */
export const replyToReview = async (id, reply) => {
  const response = await axios.patch('/api/admin/reviews/', { id, reply })

  return response.data.data
}

export const deleteReview = async id => {
  const response = await axios.delete('/api/admin/reviews/', { data: { id } })
  return response.data
}
