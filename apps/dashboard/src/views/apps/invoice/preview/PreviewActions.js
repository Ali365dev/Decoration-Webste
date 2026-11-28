// ** React Imports
import { useState, useEffect } from 'react'

// ** Next Import
import Link from 'next/link'

// ** MUI Imports
import Box from '@mui/material/Box'
import Card from '@mui/material/Card'
import Divider from '@mui/material/Divider'
import Button from '@mui/material/Button'
import Select from '@mui/material/Select'
import MenuItem from '@mui/material/MenuItem'
import InputLabel from '@mui/material/InputLabel'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import CardContent from '@mui/material/CardContent'
import FormControl from '@mui/material/FormControl'
import Dialog from '@mui/material/Dialog'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import DialogActions from '@mui/material/DialogActions'
import IconButton from '@mui/material/IconButton'
import Alert from '@mui/material/Alert'

// ** Icon Imports
import Icon from 'src/@core/components/icon'

// ** Services
import { updateOrder, updatePaymentStatus } from 'src/services/orders'

// ** Utils
import { formatPKR } from 'src/@core/utils/format'

import axios from 'axios'
import toast from 'react-hot-toast'

// Valid next statuses per current status
const NEXT_STATUSES = {
  pending:    ['processing', 'cancelled'],
  processing: ['shipped',    'cancelled'],
  shipped:    ['delivered',  'returned',  'cancelled'],
  delivered:  ['returned'],
  cancelled:  [],
  returned:   [],
}

const STATUS_LABELS = {
  pending:    'Pending',
  processing: 'Processing',
  shipped:    'Shipped',
  delivered:  'Delivered',
  cancelled:  'Cancelled',
  returned:   'Returned',
}

const PAYMENT_STATUS_LABELS = {
  pending:  'Pending',
  paid:     'Paid',
  failed:   'Failed',
  refunded: 'Refunded',
}

// Payment statuses that can be manually set by admin
// COD: pending → paid (when collecting cash), or failed
// Non-COD: pending → paid (after verifying receipt), failed, refunded
const PAYMENT_STATUS_TRANSITIONS = {
  pending:  ['paid', 'failed'],
  paid:     ['refunded'],
  failed:   ['pending'],
  refunded: [],
}

const COURIERS = ['TCS', 'Leopards', 'M&P', 'BlueEx', 'Call Courier', 'Daewoo', 'Other']

// ── Receipt dialog ────────────────────────────────────────────────
function ReceiptDialog({ open, path, onClose }) {
  const [signedUrl, setSignedUrl] = useState(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!open || !path) { setSignedUrl(null); return }
    if (path.startsWith('http')) { setSignedUrl(path); return }
    setLoading(true)
    axios.get('/api/admin/receipts', { params: { path } })
      .then(res => setSignedUrl(res.data?.url ?? null))
      .catch(() => setSignedUrl(null))
      .finally(() => setLoading(false))
  }, [open, path])

  const isPdf = path?.toLowerCase().endsWith('.pdf')

  return (
    <Dialog open={open} onClose={onClose} maxWidth='md' fullWidth>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        Payment Receipt
        <IconButton size='small' onClick={onClose}><Icon icon='mdi:close' /></IconButton>
      </DialogTitle>
      <DialogContent dividers sx={{ p: 2, minHeight: 360, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f4f4f4' }}>
        {loading ? (
          <Typography color='text.secondary'>Loading…</Typography>
        ) : signedUrl ? (
          isPdf
            ? <iframe src={signedUrl} title='receipt' style={{ width: '100%', height: 500, border: 'none', borderRadius: 6 }} />
            // eslint-disable-next-line @next/next/no-img-element
            : <img src={signedUrl} alt='payment receipt' style={{ maxWidth: '100%', maxHeight: 500, borderRadius: 6, boxShadow: '0 2px 12px rgba(0,0,0,.12)' }} />
        ) : (
          <Typography color='text.secondary'>Could not load receipt</Typography>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2, gap: 1 }}>
        {signedUrl && <Button variant='outlined' size='small' href={signedUrl} target='_blank' rel='noopener' startIcon={<Icon icon='mdi:open-in-new' />}>Open</Button>}
        <Button variant='contained' size='small' onClick={onClose}>Close</Button>
      </DialogActions>
    </Dialog>
  )
}

// ── Main component ────────────────────────────────────────────────
const PreviewActions = ({ id, order, onStatusChange, onRefresh, shipment, onCreateShipment }) => {
  const [tracking, setTracking]       = useState(order?.trackingNumber || '')
  const [courier, setCourier]         = useState(order?.courier || '')
  const [savingTracking, setSavingTracking] = useState(false)
  const [receiptOpen, setReceiptOpen] = useState(false)
  const [savingPayment, setSavingPayment]   = useState(false)

  const isCod        = order?.paymentMethod === 'cod'
  const currentStatus  = order?.status ?? 'pending'
  const currentPayment = order?.paymentStatus ?? 'pending'
  const nextStatuses   = NEXT_STATUSES[currentStatus] ?? []
  const nextPayments   = PAYMENT_STATUS_TRANSITIONS[currentPayment] ?? []

  // COD: receipt upload not expected; non-COD receipt should be reviewed before marking paid
  const hasReceipt = Boolean(order?.receiptPath)
  const needsReceiptReview = !isCod && currentPayment === 'pending' && !hasReceipt

  const customerPhone = order?.customer?.phone ?? order?.customerPhone ?? order?.contactPhone ?? ''
  const customerName  = order?.customer?.name  ?? order?.customerName  ?? 'Customer'
  const customerId    = order?.customer?.id    ?? order?.customerId

  const handleSaveTracking = async () => {
    if (!tracking.trim()) { toast.error('Enter a tracking number first'); return }
    setSavingTracking(true)
    try {
      await updateOrder(id, { trackingNumber: tracking.trim(), courier })
      toast.success('Tracking saved')
    } catch {
      toast.error('Could not save tracking')
    } finally {
      setSavingTracking(false)
    }
  }

  const handlePaymentStatus = async status => {
    if (!order?.paymentId) { toast.error('No payment record found'); return }
    setSavingPayment(true)
    try {
      await updatePaymentStatus(order.paymentId, status)
      toast.success(`Payment marked as ${PAYMENT_STATUS_LABELS[status] ?? status}`)
      onRefresh?.()
    } catch {
      toast.error('Could not update payment status')
    } finally {
      setSavingPayment(false)
    }
  }

  const buildWhatsAppMessage = () => {
    if (!order) return ''
    const lines = [
      `Assalam o Alaikum ${customerName}! 🛍️`,
      ``,
      `Your order *${order.orderNumber}* has been dispatched.`,
      ``,
      tracking
        ? `📦 Courier: ${courier || 'TCS'}\n🔖 Tracking: ${tracking}`
        : `Your order is on its way!`,
      ``,
      `Total: *${formatPKR(order.total)}* (${order.paymentMethod?.toUpperCase()})`,
      ``,
      `Deliver to: ${order.shippingAddress?.address ?? ''}, ${order.shippingAddress?.city ?? ''}`,
      ``,
      `Thank you for shopping with us! 🙏`
    ]
    return encodeURIComponent(lines.join('\n'))
  }

  const whatsappHref = customerPhone
    ? `https://wa.me/92${customerPhone.replace(/^0/, '').replace(/\D/g, '')}?text=${buildWhatsAppMessage()}`
    : null

  return (
    <>
      <Card>
        <CardContent>

          {/* ── Order status ─────────────────────────── */}
          <Typography variant='caption' sx={{ color: 'text.secondary', fontWeight: 600, textTransform: 'uppercase', letterSpacing: 1 }}>
            Order Status
          </Typography>
          <Box sx={{ mt: 1.5, mb: 1 }}>
            <Typography variant='body2' sx={{ fontWeight: 600, textTransform: 'capitalize', color: 'text.primary' }}>
              {STATUS_LABELS[currentStatus] ?? currentStatus}
            </Typography>
          </Box>
          {nextStatuses.length > 0 ? (
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 3.5 }}>
              {nextStatuses.map(s => (
                <Button
                  key={s}
                  size='small'
                  variant={s === 'cancelled' || s === 'returned' ? 'outlined' : 'contained'}
                  color={s === 'cancelled' || s === 'returned' ? 'error' : 'primary'}
                  onClick={() => onStatusChange(s)}
                  sx={{ textTransform: 'capitalize', flex: 1, minWidth: 80 }}
                >
                  {STATUS_LABELS[s]}
                </Button>
              ))}
            </Box>
          ) : (
            <Typography variant='caption' sx={{ color: 'text.secondary', display: 'block', mb: 3.5 }}>
              No further transitions
            </Typography>
          )}

          <Divider sx={{ mb: 3 }} />

          {/* ── Payment status ───────────────────────── */}
          <Typography variant='caption' sx={{ color: 'text.secondary', fontWeight: 600, textTransform: 'uppercase', letterSpacing: 1 }}>
            Payment
          </Typography>
          <Box sx={{ mt: 1, mb: 1.5, display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <Typography variant='body2' sx={{ fontWeight: 600, textTransform: 'capitalize', color: 'text.primary' }}>
              {PAYMENT_STATUS_LABELS[currentPayment] ?? currentPayment}
            </Typography>
            <Typography variant='caption' sx={{ color: 'text.secondary', textTransform: 'capitalize' }}>
              · {order?.paymentMethod ?? 'cod'}
            </Typography>
          </Box>

          {isCod && currentPayment === 'pending' && (
            <Alert severity='info' sx={{ mb: 2, py: 0.5 }} icon={<Icon icon='mdi:cash' fontSize={16} />}>
              Collect cash on delivery — mark paid after handoff
            </Alert>
          )}

          {needsReceiptReview && (
            <Alert severity='warning' sx={{ mb: 2, py: 0.5 }} icon={<Icon icon='mdi:receipt-outline' fontSize={16} />}>
              Waiting for customer to upload receipt
            </Alert>
          )}

          {hasReceipt && currentPayment === 'pending' && !isCod && (
            <Alert severity='success' sx={{ mb: 2, py: 0.5 }} icon={<Icon icon='mdi:receipt-check' fontSize={16} />}>
              Receipt uploaded — verify and mark paid
            </Alert>
          )}

          {nextPayments.length > 0 && (
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 2 }}>
              {nextPayments.map(s => (
                <Button
                  key={s}
                  size='small'
                  variant={s === 'refunded' || s === 'failed' ? 'outlined' : 'contained'}
                  color={s === 'refunded' ? 'warning' : s === 'failed' ? 'error' : 'success'}
                  disabled={savingPayment}
                  onClick={() => handlePaymentStatus(s)}
                  sx={{ textTransform: 'capitalize', flex: 1, minWidth: 80 }}
                >
                  {PAYMENT_STATUS_LABELS[s]}
                </Button>
              ))}
            </Box>
          )}

          {hasReceipt && (
            <Button
              fullWidth
              sx={{ mb: 3.5 }}
              variant='outlined'
              color='secondary'
              startIcon={<Icon icon='mdi:receipt-outline' />}
              onClick={() => setReceiptOpen(true)}
            >
              View Receipt
            </Button>
          )}

          <Divider sx={{ mb: 3 }} />

          {/* ── Tracking ─────────────────────────────── */}
          <Typography variant='caption' sx={{ color: 'text.secondary', fontWeight: 600, textTransform: 'uppercase', letterSpacing: 1 }}>
            Tracking
          </Typography>
          <FormControl fullWidth sx={{ mt: 2, mb: 2 }}>
            <InputLabel id='courier-label'>Courier</InputLabel>
            <Select size='small' label='Courier' labelId='courier-label' value={courier} onChange={e => setCourier(e.target.value)}>
              <MenuItem value=''>— Select Courier</MenuItem>
              {COURIERS.map(c => <MenuItem key={c} value={c}>{c}</MenuItem>)}
            </Select>
          </FormControl>
          <TextField
            fullWidth size='small' label='Tracking Number' placeholder='e.g. TCS-123456789'
            value={tracking} onChange={e => setTracking(e.target.value)} sx={{ mb: 2 }}
          />
          <Button
            fullWidth size='small' variant='contained' disabled={savingTracking}
            onClick={handleSaveTracking} startIcon={<Icon icon='mdi:truck-check-outline' />} sx={{ mb: 3.5 }}
          >
            {savingTracking ? 'Saving…' : 'Save Tracking'}
          </Button>

          <Divider sx={{ mb: 3 }} />

          {/* ── Actions ──────────────────────────────── */}
          {whatsappHref && (
            <Button fullWidth sx={{ mb: 2 }} component='a' href={whatsappHref} target='_blank' rel='noopener'
              variant='contained' color='success' startIcon={<Icon icon='mdi:whatsapp' />}>
              WhatsApp Customer
            </Button>
          )}

          <Button fullWidth sx={{ mb: 2 }} component={Link} href={`/sales/orders/packing/${id}`} target='_blank'
            color='secondary' variant='outlined' startIcon={<Icon icon='mdi:package-variant-closed' />}>
            Packing Slip
          </Button>

          <Button fullWidth target='_blank' sx={{ mb: 2 }} component={Link} color='secondary' variant='outlined'
            startIcon={<Icon icon='mdi:printer-outline' />} href={`/sales/orders/print/${id}`}>
            Print Invoice
          </Button>

          <Button fullWidth sx={{ mb: 2 }} component={Link} color='secondary' variant='outlined'
            href={`/sales/orders/edit/${id}`}>
            Edit Order
          </Button>

          {customerId && (
            <Button fullWidth sx={{ mb: 2 }} component={Link} color='secondary' variant='outlined'
              startIcon={<Icon icon='mdi:account-outline' />} href={`/customers/view/overview?id=${customerId}`}>
              View Customer
            </Button>
          )}

          {shipment ? (
            <Button fullWidth component={Link} color='secondary' variant='outlined'
              startIcon={<Icon icon='mdi:truck-outline' />} href={`/shipping/tracking/${shipment.id}`}>
              Shipment Details
            </Button>
          ) : (
            <Button fullWidth color='secondary' variant='outlined'
              startIcon={<Icon icon='mdi:truck-plus-outline' />} onClick={onCreateShipment}>
              Create Shipment
            </Button>
          )}
        </CardContent>
      </Card>

      <ReceiptDialog open={receiptOpen} path={order?.receiptPath} onClose={() => setReceiptOpen(false)} />
    </>
  )
}

export default PreviewActions
