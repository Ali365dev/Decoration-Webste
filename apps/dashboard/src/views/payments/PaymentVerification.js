// ** React Imports
import { useState, useEffect, useCallback } from 'react'

// ** Next Import
import Link from 'next/link'

// ** MUI Imports
import Box from '@mui/material/Box'
import Card from '@mui/material/Card'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import CardHeader from '@mui/material/CardHeader'
import Typography from '@mui/material/Typography'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import DialogActions from '@mui/material/DialogActions'
import { DataGrid } from '@mui/x-data-grid'

// ** Third Party Imports
import toast from 'react-hot-toast'

// ** Custom Components Imports
import CustomChip from 'src/@core/components/mui/chip'

// ** Services Import
import { getPaymentsToVerify, decidePayment, getReceiptUrl } from 'src/services/payments'

// ** Utils Import
import { formatPKR, formatKarachiDate } from 'src/@core/utils/format'

const METHOD_LABELS = { bank: 'Bank transfer', jazzcash: 'JazzCash', easypaisa: 'Easypaisa' }
const methodLabel = method => METHOD_LABELS[method] ?? method

const Receipt = ({ path }) => {
  const [state, setState] = useState({ url: null, failed: false })

  useEffect(() => {
    let alive = true
    getReceiptUrl(path)
      .then(url => alive && setState({ url, failed: !url }))
      .catch(() => alive && setState({ url: null, failed: true }))

    return () => {
      alive = false
    }
  }, [path])

  if (state.failed) return <Alert severity='error'>The receipt could not be loaded. Close this and try again.</Alert>
  if (!state.url) return <Typography color='text.secondary'>Loading receipt…</Typography>

  return (
    <>
      {path.toLowerCase().endsWith('.pdf') ? (
        <Box component='iframe' src={state.url} title='Payment receipt' sx={{ width: '100%', height: 440, border: 0 }} />
      ) : (
        <Box
          component='img'
          src={state.url}
          alt='Payment receipt'
          sx={{ display: 'block', width: '100%', maxHeight: 440, objectFit: 'contain', bgcolor: 'action.hover', borderRadius: 1 }}
        />
      )}
      <Button size='small' href={state.url} target='_blank' rel='noopener' sx={{ mt: 2 }}>
        Open full size
      </Button>
    </>
  )
}

const Detail = ({ label, children }) => (
  <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 4, mb: 2 }}>
    <Typography variant='body2'>{label}</Typography>
    <Typography variant='body2' sx={{ fontWeight: 600, color: 'text.primary', textAlign: 'right', wordBreak: 'break-word' }}>
      {children}
    </Typography>
  </Box>
)

const PaymentVerification = () => {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [selected, setSelected] = useState(null)
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [paginationModel, setPaginationModel] = useState({ page: 0, pageSize: 10 })

  const load = useCallback(() => {
    setLoading(true)

    return getPaymentsToVerify()
      .then(data => {
        setRows(data)
        setError(false)
      })
      .catch(() => setError(true))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const review = row => {
    setSelected(row)
    setOpen(true)
  }

  const decide = async status => {
    setSaving(true)
    try {
      await decidePayment(selected.id, status)
      toast.success(`${selected.orderNumber}: payment ${status === 'paid' ? 'approved' : 'rejected'}`)
      setOpen(false)
      window.dispatchEvent(new Event('nav-counts:refresh'))
      load()
    } catch (err) {
      toast.error(err?.response?.data?.error ?? 'Could not save your decision. Try again.')
      if (err?.response?.status === 409) {
        setOpen(false)
        load()
      }
    } finally {
      setSaving(false)
    }
  }

  const columns = [
    { flex: 0.16, minWidth: 140, field: 'orderNumber', headerName: 'Order #' },
    { flex: 0.2, minWidth: 160, field: 'customerName', headerName: 'Customer' },
    { flex: 0.14, minWidth: 120, field: 'method', headerName: 'Method', valueGetter: ({ row }) => methodLabel(row.method) },
    { flex: 0.13, minWidth: 110, field: 'amount', headerName: 'Amount', renderCell: ({ row }) => formatPKR(row.amount) },
    {
      flex: 0.15,
      minWidth: 130,
      field: 'receiptPath',
      headerName: 'Receipt',
      sortable: false,
      renderCell: ({ row }) => (
        <CustomChip
          size='small'
          skin='light'
          color={row.receiptPath ? 'success' : 'warning'}
          label={row.receiptPath ? 'Uploaded' : 'Missing'}
        />
      )
    },
    { flex: 0.14, minWidth: 130, field: 'createdAt', headerName: 'Placed on', renderCell: ({ row }) => formatKarachiDate(row.createdAt) },
    {
      flex: 0.1,
      minWidth: 110,
      field: 'actions',
      headerName: '',
      sortable: false,
      renderCell: ({ row }) => (
        <Button size='small' variant='outlined' onClick={() => review(row)}>
          Review
        </Button>
      )
    }
  ]

  return (
    <>
      <Card>
        <CardHeader title='Verify payments' subheader='Bank transfer, JazzCash and Easypaisa payments waiting for your check, oldest first' />
        {error ? (
          <Alert severity='error' sx={{ m: 5, mt: 0 }} action={<Button color='inherit' size='small' onClick={load}>Try again</Button>}>
            Payments could not be loaded.
          </Alert>
        ) : (
          <DataGrid
            autoHeight
            rows={rows}
            columns={columns}
            loading={loading}
            disableRowSelectionOnClick
            pageSizeOptions={[10, 25, 50]}
            paginationModel={paginationModel}
            onPaginationModelChange={setPaginationModel}
            localeText={{ noRowsLabel: 'No payments waiting' }}
          />
        )}
      </Card>

      <Dialog fullWidth maxWidth='sm' open={open} onClose={() => !saving && setOpen(false)}>
        {selected && (
          <>
            <DialogTitle>Check payment for {selected.orderNumber}</DialogTitle>
            <DialogContent>
              <Detail label='Amount to receive'>{formatPKR(selected.amount)}</Detail>
              <Detail label='Method'>{methodLabel(selected.method)}</Detail>
              <Detail label='Transaction ID'>{selected.transactionId || 'Not given'}</Detail>
              <Detail label='Customer'>{[selected.customerName, selected.phone].filter(Boolean).join(', ')}</Detail>
              <Detail label='Order'>
                <Link href={`/sales/orders/preview/${selected.orderId}`}>View order</Link>
              </Detail>
              <Alert severity={selected.receiptPath ? 'info' : 'warning'} sx={{ my: 4 }}>
                {selected.receiptPath
                  ? 'Approve only after you see this exact amount in your bank or wallet app. A receipt image can be faked.'
                  : 'This customer did not upload a receipt. Approve only if you can see the money in your bank or wallet app.'}
              </Alert>
              {selected.receiptPath && <Receipt key={selected.id} path={selected.receiptPath} />}
            </DialogContent>
            <DialogActions>
              <Button color='secondary' disabled={saving} onClick={() => setOpen(false)}>
                Close
              </Button>
              <Button variant='outlined' color='error' disabled={saving} onClick={() => decide('failed')}>
                Reject
              </Button>
              <Button variant='contained' color='success' disabled={saving} onClick={() => decide('paid')}>
                Approve payment
              </Button>
            </DialogActions>
          </>
        )}
      </Dialog>
    </>
  )
}

export default PaymentVerification
