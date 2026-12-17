// ** React Imports
import { useState, useEffect, useCallback, useMemo } from 'react'

// ** Next Import
import Link from 'next/link'
import { useRouter } from 'next/router'

// ** MUI Imports
import Box from '@mui/material/Box'
import Grid from '@mui/material/Grid'
import Card from '@mui/material/Card'
import Tooltip from '@mui/material/Tooltip'
import MenuItem from '@mui/material/MenuItem'
import CardHeader from '@mui/material/CardHeader'
import IconButton from '@mui/material/IconButton'
import InputLabel from '@mui/material/InputLabel'
import Typography from '@mui/material/Typography'
import FormControl from '@mui/material/FormControl'
import CardContent from '@mui/material/CardContent'
import Select from '@mui/material/Select'
import Dialog from '@mui/material/Dialog'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import DialogActions from '@mui/material/DialogActions'
import Button from '@mui/material/Button'
import Menu from '@mui/material/Menu'
import Divider from '@mui/material/Divider'
import { styled } from '@mui/material/styles'
import { DataGrid } from '@mui/x-data-grid'

// ** Third Party Imports
import axios from 'axios'
import toast from 'react-hot-toast'

// ** Icon Imports
import Icon from 'src/@core/components/icon'

// ** Services Import
import { getOrders, deleteOrder, updateOrder, updatePaymentStatus } from 'src/services/orders'

// ** Utils
import { unpaidShipments } from 'src/utils/orderGuards'

// ** Export Util
import exportToCSV from 'src/@core/utils/exportCsv'

// ** Utils Import
import { getInitials } from 'src/@core/utils/get-initials'
import { formatPKR, formatKarachiDate } from 'src/@core/utils/format'

// ** Custom Components
import CustomChip from 'src/@core/components/mui/chip'
import CustomAvatar from 'src/@core/components/mui/avatar'
import OptionsMenu from 'src/@core/components/option-menu'
import ConfirmDialog from 'src/views/apps/invoice/ConfirmDialog'
import TableHeader from 'src/views/apps/invoice/list/TableHeader'

const LinkStyled = styled(Link)(({ theme }) => ({
  textDecoration: 'none',
  color: theme.palette.primary.main,
  fontWeight: 500,
}))

const orderStatusObj = {
  pending:    { color: 'warning',   icon: 'mdi:clock-outline' },
  processing: { color: 'info',      icon: 'mdi:progress-clock' },
  shipped:    { color: 'primary',   icon: 'mdi:truck-fast-outline' },
  delivered:  { color: 'success',   icon: 'mdi:check' },
  cancelled:  { color: 'error',     icon: 'mdi:close-circle-outline' },
  returned:   { color: 'secondary', icon: 'mdi:undo-variant' },
}

const paymentStatusObj = {
  paid:     { color: 'success', label: 'Paid' },
  pending:  { color: 'warning', label: 'Pending' },
  failed:   { color: 'error',   label: 'Failed' },
  refunded: { color: 'secondary', label: 'Refunded' },
}

const avatarColors = ['primary', 'success', 'error', 'warning', 'info', 'secondary']

// ── Receipt viewer dialog ────────────────────────────────────────
// receiptPath is a Supabase storage path; we fetch a fresh signed URL when the dialog opens
function ReceiptDialog({ open, path, onClose }) {
  const [signedUrl, setSignedUrl] = useState(null)
  const [urlLoading, setUrlLoading] = useState(false)

  useEffect(() => {
    if (!open || !path) { setSignedUrl(null); return }
    // If it's already a full URL (http/https), use it directly
    if (path.startsWith('http')) { setSignedUrl(path); return }
    setUrlLoading(true)
    axios.get('/api/admin/receipts', { params: { path } })
      .then(res => setSignedUrl(res.data?.url ?? null))
      .catch(() => setSignedUrl(null))
      .finally(() => setUrlLoading(false))
  }, [open, path])

  const isPdf = signedUrl?.toLowerCase().includes('.pdf') || path?.toLowerCase().endsWith('.pdf')

  return (
    <Dialog open={open} onClose={onClose} maxWidth='md' fullWidth>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        Payment Receipt
        <IconButton size='small' onClick={onClose}><Icon icon='mdi:close' /></IconButton>
      </DialogTitle>
      <DialogContent dividers sx={{ p: 2, minHeight: 400, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f4f4f4' }}>
        {urlLoading ? (
          <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
            <Icon icon='mdi:loading' style={{ animation: 'spin 1s linear infinite' }} fontSize={32} />
            <Typography color='text.secondary' variant='body2'>Loading receipt…</Typography>
          </Box>
        ) : signedUrl ? (
          isPdf ? (
            <iframe src={signedUrl} title='receipt' style={{ width: '100%', height: 560, border: 'none', borderRadius: 6 }} />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={signedUrl} alt='payment receipt' style={{ maxWidth: '100%', maxHeight: 560, borderRadius: 6, boxShadow: '0 2px 12px rgba(0,0,0,.12)' }} />
          )
        ) : (
          <Typography color='text.secondary'>Could not load receipt</Typography>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2, gap: 1 }}>
        {signedUrl && (
          <Button variant='outlined' size='small' href={signedUrl} target='_blank' rel='noopener' startIcon={<Icon icon='mdi:open-in-new' />}>
            Open
          </Button>
        )}
        <Button variant='contained' size='small' onClick={onClose}>Close</Button>
      </DialogActions>
    </Dialog>
  )
}

// ── Payment status cell ──────────────────────────────────────────
function PaymentStatusCell({ row, onUpdatePaymentStatus }) {
  const [anchor, setAnchor] = useState(null)
  const [loading, setLoading] = useState(false)
  const ps = row.paymentStatus ?? 'pending'
  const cfg = paymentStatusObj[ps] ?? paymentStatusObj.pending

  const handleChange = async status => {
    setAnchor(null)
    if (!row.paymentId) { toast.error('No payment record found'); return }
    setLoading(true)
    try {
      await onUpdatePaymentStatus(row.paymentId, status)
      toast.success(`Payment marked as ${status}`)
    } catch {
      toast.error('Could not update payment status')
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <CustomChip
        skin='light'
        size='small'
        label={cfg.label}
        color={cfg.color}
        onClick={e => setAnchor(e.currentTarget)}
        sx={{ cursor: 'pointer', fontWeight: 500, '& .MuiChip-label': { px: 1.5 } }}
      />
      <Menu
        anchorEl={anchor}
        open={Boolean(anchor)}
        onClose={() => setAnchor(null)}
        transformOrigin={{ horizontal: 'left', vertical: 'top' }}
        anchorOrigin={{ horizontal: 'left', vertical: 'bottom' }}
      >
        <Typography variant='caption' sx={{ px: 2, py: 0.5, display: 'block', color: 'text.secondary', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.5px' }}>
          Change Status
        </Typography>
        <Divider sx={{ my: 0.5 }} />
        {Object.entries(paymentStatusObj).map(([key, val]) => (
          <MenuItem key={key} selected={ps === key} onClick={() => handleChange(key)} sx={{ gap: 2, minWidth: 160 }}>
            <CustomChip skin='light' size='small' color={val.color} label={val.label} sx={{ pointerEvents: 'none' }} />
          </MenuItem>
        ))}
      </Menu>
    </>
  )
}

const statusOptions = [
  { value: '', label: 'All Statuses' },
  { value: 'pending', label: 'Pending' },
  { value: 'processing', label: 'Processing' },
  { value: 'shipped', label: 'Shipped' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'cancelled', label: 'Cancelled' },
  { value: 'returned', label: 'Returned' },
]

const OrderList = () => {
  const router = useRouter()
  const statusFromQuery = typeof router.query.status === 'string' ? router.query.status : ''

  const [rows, setRows] = useState([])
  const [allRows, setAllRows] = useState([])
  const [value, setValue] = useState('')
  const [selectedRows, setSelectedRows] = useState([])
  const [statusValue, setStatusValue] = useState(statusFromQuery)
  const [paginationModel, setPaginationModel] = useState({ page: 0, pageSize: 10 })
  const [orderToDelete, setOrderToDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [unpaidBulk, setUnpaidBulk] = useState(null)
  const [receiptDialog, setReceiptDialog] = useState({ open: false, path: null })

  useEffect(() => {
    getOrders().then(res => setAllRows(res.orders)).catch(() => {})
  }, [])

  const stats = useMemo(() => {
    const count = s => allRows.filter(o => o.status === s).length
    return {
      all: allRows.length,
      pending: count('pending'),
      processing: count('processing'),
      shipped: count('shipped'),
      delivered: count('delivered'),
      cancelled: count('cancelled'),
    }
  }, [allRows])

  useEffect(() => { setStatusValue(statusFromQuery) }, [statusFromQuery])

  const fetchOrders = useCallback(() => {
    getOrders({ q: value, status: statusValue })
      .then(res => setRows(res.orders))
      .catch(() => toast.error('Unable to load orders'))
  }, [value, statusValue])

  useEffect(() => { fetchOrders() }, [fetchOrders])

  const handleFilter = val => setValue(val)

  const handleStatusValue = e => {
    const next = e.target.value
    setStatusValue(next)
    router.replace({ pathname: '/sales/orders', query: next ? { status: next } : {} }, undefined, { shallow: true })
  }

  const handleDelete = () => {
    setDeleting(true)
    deleteOrder(orderToDelete.id)
      .then(() => { toast.success('Order deleted'); setOrderToDelete(null); fetchOrders() })
      .catch(() => toast.error('Unable to delete order'))
      .finally(() => setDeleting(false))
  }

  const handleExport = () => {
    const date = new Date().toISOString().slice(0, 10)
    exportToCSV(`orders-${date}.csv`, rows, [
      { label: 'Order #',      value: r => r.orderNumber },
      { label: 'Customer',     value: r => r.customerName },
      { label: 'Email',        value: r => r.customerEmail },
      { label: 'Total (PKR)',  value: r => r.total },
      { label: 'Status',       value: r => r.status },
      { label: 'Payment',      value: r => r.paymentMethod },
      { label: 'Paid',         value: r => r.paymentStatus },
      { label: 'Date',         value: r => r.createdAt?.slice(0, 10) ?? '' },
    ])
  }

  const handleStatClick = status => {
    setStatusValue(status)
    router.replace({ pathname: '/sales/orders', query: status ? { status } : {} }, undefined, { shallow: true })
  }

  const saveBulkStatus = async status => {
    const results = await Promise.allSettled(selectedRows.map(id => updateOrder(id, { status })))
    const failed = results.filter(r => r.status === 'rejected').length
    const done = results.length - failed
    if (done) toast.success(`${done} order${done > 1 ? 's' : ''} marked as ${status}`)
    if (failed) toast.error(`${failed} order${failed > 1 ? 's' : ''} could not be moved to ${status}`)
    setSelectedRows([])
    fetchOrders()
  }

  // Prepaid orders that are not paid yet need a second look before they go out.
  const handleBulkStatusChange = status => {
    if (!selectedRows.length) return
    const unpaid = unpaidShipments(rows.filter(r => selectedRows.includes(r.id)), status)
    if (unpaid.length) setUnpaidBulk({ status, numbers: unpaid.map(o => o.orderNumber) })
    else saveBulkStatus(status)
  }

  const handleUpdatePaymentStatus = async (paymentId, paymentStatus) => {
    await updatePaymentStatus(paymentId, paymentStatus)
    fetchOrders()
  }

  const columns = [
    {
      flex: 0.13,
      field: 'orderNumber',
      minWidth: 130,
      headerName: 'Order #',
      renderCell: ({ row }) => <LinkStyled href={`/sales/orders/preview/${row.id}`}>{row.orderNumber}</LinkStyled>,
    },
    {
      flex: 0.07,
      minWidth: 60,
      field: 'status',
      headerName: 'Status',
      renderHeader: () => (
        <Box sx={{ display: 'flex', color: 'action.active' }}>
          <Icon icon='mdi:trending-up' fontSize={20} />
        </Box>
      ),
      renderCell: ({ row }) => {
        const color = orderStatusObj[row.status]?.color ?? 'primary'
        return (
          <Tooltip title={<span style={{ textTransform: 'capitalize' }}>{row.status}</span>}>
            <CustomAvatar skin='light' color={color} sx={{ width: 32, height: 32 }}>
              <Icon icon={orderStatusObj[row.status]?.icon ?? 'mdi:help'} fontSize='1.1rem' />
            </CustomAvatar>
          </Tooltip>
        )
      },
    },
    {
      flex: 0.22,
      field: 'customerName',
      minWidth: 200,
      headerName: 'Customer',
      renderCell: ({ row }) => {
        const color = avatarColors[(row.customerName?.charCodeAt(0) ?? 0) % avatarColors.length]
        return (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2.5 }}>
            <CustomAvatar skin='light' color={color} sx={{ width: 32, height: 32, fontSize: '.85rem', flexShrink: 0 }}>
              {getInitials(row.customerName || 'G')}
            </CustomAvatar>
            <Box sx={{ minWidth: 0 }}>
              <Typography noWrap variant='body2' sx={{ fontWeight: 500, color: 'text.primary', lineHeight: 1.4 }}>
                {row.customerName}
              </Typography>
              <Typography noWrap variant='caption' sx={{ color: 'text.secondary' }}>
                {row.customerEmail}
              </Typography>
            </Box>
          </Box>
        )
      },
    },
    {
      flex: 0.11,
      minWidth: 100,
      field: 'total',
      headerName: 'Total',
      renderCell: ({ row }) => (
        <Typography variant='body2' sx={{ fontVariantNumeric: 'tabular-nums', fontWeight: 500 }}>
          {formatPKR(row.total || 0)}
        </Typography>
      ),
    },
    {
      flex: 0.13,
      minWidth: 120,
      field: 'createdAt',
      headerName: 'Placed On',
      renderCell: ({ row }) => (
        <Typography variant='body2' sx={{ color: 'text.secondary' }}>
          {formatKarachiDate(row.createdAt)}
        </Typography>
      ),
    },
    {
      flex: 0.14,
      minWidth: 130,
      field: 'paymentStatus',
      headerName: 'Payment',
      renderCell: ({ row }) => (
        <PaymentStatusCell row={row} onUpdatePaymentStatus={handleUpdatePaymentStatus} />
      ),
    },
    {
      flex: 0.14,
      minWidth: 140,
      sortable: false,
      field: 'actions',
      headerName: 'Actions',
      renderCell: ({ row }) => (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
          <Tooltip title='Delete'>
            <IconButton size='small' onClick={() => setOrderToDelete(row)}>
              <Icon icon='mdi:delete-outline' fontSize={18} />
            </IconButton>
          </Tooltip>
          <Tooltip title='View order'>
            <IconButton size='small' component={Link} href={`/sales/orders/preview/${row.id}`}>
              <Icon icon='mdi:eye-outline' fontSize={18} />
            </IconButton>
          </Tooltip>
          <Tooltip title={row.receiptPath ? 'View receipt' : 'No receipt uploaded'}>
            <span>
              <IconButton
                size='small'
                disabled={!row.receiptPath}
                onClick={() => setReceiptDialog({ open: true, path: row.receiptPath })}
              >
                <Icon icon='mdi:receipt-outline' fontSize={18} />
              </IconButton>
            </span>
          </Tooltip>
          <OptionsMenu
            iconProps={{ fontSize: 18 }}
            iconButtonProps={{ size: 'small' }}
            menuProps={{ sx: { '& .MuiMenuItem-root svg': { mr: 2 } } }}
            options={[
              {
                text: 'View Customer',
                href: `/customers/view/overview?id=${row.customerId}`,
                icon: <Icon icon='mdi:account-outline' fontSize={18} />,
              },
              {
                text: 'Edit Order',
                href: `/sales/orders/edit/${row.id}`,
                icon: <Icon icon='mdi:pencil-outline' fontSize={18} />,
              },
            ]}
          />
        </Box>
      ),
    },
  ]

  const statCards = [
    { label: 'All Orders',   value: stats.all,        status: '',            icon: 'mdi:cart-outline',         color: 'primary' },
    { label: 'Pending',      value: stats.pending,    status: 'pending',     icon: 'mdi:clock-outline',        color: 'warning' },
    { label: 'Processing',   value: stats.processing, status: 'processing',  icon: 'mdi:progress-clock',       color: 'info'    },
    { label: 'Shipped',      value: stats.shipped,    status: 'shipped',     icon: 'mdi:truck-fast-outline',   color: 'primary' },
    { label: 'Delivered',    value: stats.delivered,  status: 'delivered',   icon: 'mdi:check-circle-outline', color: 'success' },
    { label: 'Cancelled',    value: stats.cancelled,  status: 'cancelled',   icon: 'mdi:close-circle-outline', color: 'error'   },
  ]

  return (
    <>
      <Grid container spacing={6}>
        {statCards.map(stat => (
          <Grid item xs={12} sm={6} md={4} key={stat.label}>
            <Card
              onClick={() => handleStatClick(stat.status)}
              sx={{
                cursor: 'pointer',
                transition: 'box-shadow 150ms ease',
                outline: statusValue === stat.status ? '2px solid' : '2px solid transparent',
                outlineColor: statusValue === stat.status ? `${stat.color}.main` : 'transparent',
                '&:hover': { boxShadow: 4 },
              }}
            >
              <CardContent sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', py: '20px !important' }}>
                <Box>
                  <Typography variant='body2' sx={{ color: 'text.secondary', mb: 1 }}>{stat.label}</Typography>
                  <Typography variant='h4' sx={{ fontWeight: 500, fontVariantNumeric: 'tabular-nums' }}>{stat.value}</Typography>
                </Box>
                <CustomAvatar skin='light' color={stat.color} variant='rounded' sx={{ width: 52, height: 52 }}>
                  <Icon icon={stat.icon} fontSize='1.75rem' />
                </CustomAvatar>
              </CardContent>
            </Card>
          </Grid>
        ))}

        <Grid item xs={12}>
          <Card>
            <CardHeader title='Filters' sx={{ pb: 0 }} />
            <CardContent sx={{ pt: 4 }}>
              <FormControl size='small' sx={{ minWidth: 220 }}>
                <InputLabel id='order-status-select'>Order Status</InputLabel>
                <Select
                  value={statusValue}
                  label='Order Status'
                  onChange={handleStatusValue}
                  labelId='order-status-select'
                >
                  {statusOptions.map(opt => (
                    <MenuItem key={opt.value} value={opt.value}>{opt.label}</MenuItem>
                  ))}
                </Select>
              </FormControl>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12}>
          <Card>
            <TableHeader
              value={value}
              selectedRows={selectedRows}
              handleFilter={handleFilter}
              onBulkStatusChange={handleBulkStatusChange}
              onExport={handleExport}
            />
            <DataGrid
              autoHeight
              pagination
              rows={rows}
              columns={columns}
              checkboxSelection
              disableRowSelectionOnClick
              pageSizeOptions={[10, 25, 50]}
              paginationModel={paginationModel}
              onPaginationModelChange={setPaginationModel}
              onRowSelectionModelChange={rows => setSelectedRows(rows)}
            />
          </Card>
        </Grid>
      </Grid>

      <ReceiptDialog
        open={receiptDialog.open}
        path={receiptDialog.path}
        onClose={() => setReceiptDialog({ open: false, path: null })}
      />

      <ConfirmDialog
        open={Boolean(orderToDelete)}
        title={`Delete order ${orderToDelete?.orderNumber ?? ''}?`}
        confirmLabel='Delete order'
        busy={deleting}
        onConfirm={handleDelete}
        onClose={() => setOrderToDelete(null)}
      >
        This permanently removes the order with its items, address and payment record. It cannot be undone. To stop an order but keep its record, cancel it instead.
      </ConfirmDialog>

      <ConfirmDialog
        open={Boolean(unpaidBulk)}
        title='Some orders are not paid'
        confirmLabel={`Mark ${unpaidBulk?.status ?? ''} anyway`}
        onConfirm={() => { saveBulkStatus(unpaidBulk.status); setUnpaidBulk(null) }}
        onClose={() => setUnpaidBulk(null)}
      >
        These prepaid orders are not marked paid: {unpaidBulk?.numbers.join(', ')}. Check their payments before sending them.
      </ConfirmDialog>
    </>
  )
}

export default OrderList
