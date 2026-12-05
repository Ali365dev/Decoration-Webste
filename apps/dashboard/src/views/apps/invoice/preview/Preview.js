// ** React Imports
import { useState, useEffect, useCallback } from 'react'

// ** Next Import
import Link from 'next/link'

// ** MUI Imports
import Grid from '@mui/material/Grid'
import Alert from '@mui/material/Alert'

// ** Third Party Imports
import toast from 'react-hot-toast'

// ** Services Import
import { getOrderById, updateOrderStatus } from 'src/services/orders'

// ** Demo Components Imports
import PreviewCard from 'src/views/apps/invoice/preview/PreviewCard'
import PreviewActions from 'src/views/apps/invoice/preview/PreviewActions'

const OrderPreview = ({ id }) => {
  const [error, setError] = useState(false)
  const [order, setOrder] = useState(null)

  const fetchOrder = useCallback(() => {
    getOrderById(id)
      .then(data => { setOrder(data); setError(false) })
      .catch(() => { setOrder(null); setError(true) })
  }, [id])

  useEffect(() => {
    fetchOrder()
  }, [fetchOrder])

  const handleStatusChange = status => {
    updateOrderStatus(id, status)
      .then(() => { toast.success(`Order marked as ${status}`); fetchOrder() })
      .catch(err => {
        const msg = err?.response?.data?.error ?? 'Unable to update order status'
        toast.error(msg)
      })
  }

  if (order) {
    return (
      <Grid container spacing={6}>
        <Grid item xl={9} md={8} xs={12}>
          <PreviewCard order={order} />
        </Grid>
        <Grid item xl={3} md={4} xs={12}>
          <PreviewActions
            id={id}
            order={order}
            onStatusChange={handleStatusChange}
            onRefresh={fetchOrder}
          />
        </Grid>
      </Grid>
    )
  } else if (error) {
    return (
      <Grid container spacing={6}>
        <Grid item xs={12}>
          <Alert severity='error'>
            Order {id} not found.{' '}
            <Link href='/sales/orders'>Back to orders</Link>
          </Alert>
        </Grid>
      </Grid>
    )
  } else {
    return null
  }
}

export default OrderPreview
