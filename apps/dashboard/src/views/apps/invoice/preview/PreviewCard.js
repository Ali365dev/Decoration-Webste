// ** Next Import
import Link from 'next/link'

// ** MUI Imports
import Grid from '@mui/material/Grid'
import Card from '@mui/material/Card'
import Table from '@mui/material/Table'
import Divider from '@mui/material/Divider'
import TableRow from '@mui/material/TableRow'
import TableHead from '@mui/material/TableHead'
import TableBody from '@mui/material/TableBody'
import Typography from '@mui/material/Typography'
import Box from '@mui/material/Box'
import CardContent from '@mui/material/CardContent'
import { styled, useTheme } from '@mui/material/styles'
import TableContainer from '@mui/material/TableContainer'
import TableCell from '@mui/material/TableCell'

// ** Custom Components Imports
import CustomChip from 'src/@core/components/mui/chip'

// ** Configs
import themeConfig from 'src/configs/themeConfig'

// ** Utils Import
import { formatPKR, formatKarachiDate } from 'src/@core/utils/format'

const orderStatusColors = {
  pending: 'warning',
  processing: 'info',
  shipped: 'primary',
  delivered: 'success',
  cancelled: 'error',
  returned: 'secondary'
}

const paymentStatusColors = {
  paid: 'success',
  pending: 'warning',
  failed: 'error',
  refunded: 'secondary'
}

const MUITableCell = styled(TableCell)(({ theme }) => ({
  borderBottom: 0,
  padding: `${theme.spacing(1, 0)} !important`
}))

const CalcWrapper = styled(Box)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  '&:not(:last-of-type)': {
    marginBottom: theme.spacing(2)
  }
}))

const PreviewCard = ({ order }) => {
  const theme = useTheme()
  if (!order) return null

  const customerName = order.customer?.name ?? order.customerName ?? 'Guest'
  const customerEmail = order.customer?.email ?? order.customerEmail ?? order.email ?? ''
  const customerPhone = order.customer?.phone ?? order.customerPhone ?? order.contactPhone ?? ''
  const customerId = order.customer?.id ?? order.customerId

  const addr = order.shippingAddress

  return (
    <Card>
      <CardContent>
        <Grid container>
          <Grid item sm={6} xs={12} sx={{ mb: { sm: 0, xs: 4 } }}>
            <Box sx={{ display: 'flex', flexDirection: 'column' }}>
              <Box sx={{ mb: 6, display: 'flex', alignItems: 'center' }}>
                <svg width={40} fill='none' height={22} viewBox='0 0 268 150' xmlns='http://www.w3.org/2000/svg'>
                  <rect rx='25.1443' width='50.2886' height='143.953' fill={theme.palette.primary.main} transform='matrix(-0.865206 0.501417 0.498585 0.866841 195.571 0)' />
                  <rect rx='25.1443' width='50.2886' height='143.953' fillOpacity='0.4' fill='url(#paint0_linear_7821_79167)' transform='matrix(-0.865206 0.501417 0.498585 0.866841 196.084 0)' />
                  <rect rx='25.1443' width='50.2886' height='143.953' fill={theme.palette.primary.main} transform='matrix(0.865206 0.501417 -0.498585 0.866841 173.147 0)' />
                  <rect rx='25.1443' width='50.2886' height='143.953' fill={theme.palette.primary.main} transform='matrix(-0.865206 0.501417 0.498585 0.866841 94.1973 0)' />
                  <rect rx='25.1443' width='50.2886' height='143.953' fillOpacity='0.4' fill='url(#paint1_linear_7821_79167)' transform='matrix(-0.865206 0.501417 0.498585 0.866841 94.1973 0)' />
                  <rect rx='25.1443' width='50.2886' height='143.953' fill={theme.palette.primary.main} transform='matrix(0.865206 0.501417 -0.498585 0.866841 71.7728 0)' />
                  <defs>
                    <linearGradient y1='0' x1='25.1443' x2='25.1443' y2='143.953' id='paint0_linear_7821_79167' gradientUnits='userSpaceOnUse'>
                      <stop /><stop offset='1' stopOpacity='0' />
                    </linearGradient>
                    <linearGradient y1='0' x1='25.1443' x2='25.1443' y2='143.953' id='paint1_linear_7821_79167' gradientUnits='userSpaceOnUse'>
                      <stop /><stop offset='1' stopOpacity='0' />
                    </linearGradient>
                  </defs>
                </svg>
                <Typography variant='h6' sx={{ ml: 2, fontWeight: 700, lineHeight: 1.2 }}>
                  {themeConfig.templateName}
                </Typography>
              </Box>
            </Box>
          </Grid>
          <Grid item sm={6} xs={12}>
            <Box sx={{ display: 'flex', justifyContent: { xs: 'flex-start', sm: 'flex-end' } }}>
              <Table sx={{ maxWidth: '220px' }}>
                <TableBody>
                  <TableRow>
                    <MUITableCell><Typography variant='h6'>Order</Typography></MUITableCell>
                    <MUITableCell><Typography variant='h6'>{order.orderNumber}</Typography></MUITableCell>
                  </TableRow>
                  <TableRow>
                    <MUITableCell><Typography variant='body2'>Date Placed:</Typography></MUITableCell>
                    <MUITableCell><Typography variant='body2'>{formatKarachiDate(order.createdAt)}</Typography></MUITableCell>
                  </TableRow>
                  <TableRow>
                    <MUITableCell><Typography variant='body2'>Status:</Typography></MUITableCell>
                    <MUITableCell>
                      <CustomChip skin='light' size='small' label={order.status} color={orderStatusColors[order.status] ?? 'primary'} sx={{ textTransform: 'capitalize' }} />
                    </MUITableCell>
                  </TableRow>
                  <TableRow>
                    <MUITableCell><Typography variant='body2'>Payment:</Typography></MUITableCell>
                    <MUITableCell>
                      <CustomChip skin='light' size='small' label={order.paymentStatus ?? 'pending'} color={paymentStatusColors[order.paymentStatus] ?? 'warning'} sx={{ textTransform: 'capitalize' }} />
                    </MUITableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </Box>
          </Grid>
        </Grid>
      </CardContent>

      <Divider sx={{ mt: t => `${t.spacing(6.5)} !important`, mb: t => `${t.spacing(5.5)} !important` }} />

      <CardContent>
        <Grid container>
          {/* Customer */}
          <Grid item xs={12} sm={6} sx={{ mb: { lg: 0, xs: 4 } }}>
            <Typography variant='subtitle2' sx={{ mb: 2, color: 'text.primary', fontWeight: 600 }}>Customer</Typography>
            {customerId ? (
              <Link href={`/customers/view/overview?id=${customerId}`} style={{ textDecoration: 'none' }}>
                <Typography variant='body2' sx={{ mb: 1, color: 'primary.main', fontWeight: 600 }}>{customerName}</Typography>
              </Link>
            ) : (
              <Typography variant='body2' sx={{ mb: 1, fontWeight: 600 }}>{customerName}</Typography>
            )}
            {customerEmail && <Typography variant='body2' sx={{ mb: 1, color: 'text.secondary' }}>{customerEmail}</Typography>}
            {customerPhone && <Typography variant='body2' sx={{ color: 'text.secondary' }}>{customerPhone}</Typography>}
          </Grid>

          {/* Ship To */}
          <Grid item xs={12} sm={6} sx={{ display: 'flex', justifyContent: ['flex-start', 'flex-end'] }}>
            <div>
              <Typography variant='subtitle2' sx={{ mb: 2, color: 'text.primary', fontWeight: 600 }}>Ship To</Typography>
              {addr ? (
                <TableContainer>
                  <Table>
                    <TableBody>
                      {addr.fullName && (
                        <TableRow>
                          <MUITableCell><Typography variant='body2' sx={{ color: 'text.secondary' }}>Name:</Typography></MUITableCell>
                          <MUITableCell><Typography variant='body2'>{addr.fullName}</Typography></MUITableCell>
                        </TableRow>
                      )}
                      <TableRow>
                        <MUITableCell><Typography variant='body2' sx={{ color: 'text.secondary' }}>Address:</Typography></MUITableCell>
                        <MUITableCell><Typography variant='body2'>{addr.address}</Typography></MUITableCell>
                      </TableRow>
                      <TableRow>
                        <MUITableCell><Typography variant='body2' sx={{ color: 'text.secondary' }}>City:</Typography></MUITableCell>
                        <MUITableCell><Typography variant='body2'>{addr.city}{addr.region ? `, ${addr.region}` : ''}</Typography></MUITableCell>
                      </TableRow>
                      {addr.phone && (
                        <TableRow>
                          <MUITableCell><Typography variant='body2' sx={{ color: 'text.secondary' }}>Phone:</Typography></MUITableCell>
                          <MUITableCell><Typography variant='body2'>{addr.phone}</Typography></MUITableCell>
                        </TableRow>
                      )}
                      {addr.instructions && (
                        <TableRow>
                          <MUITableCell><Typography variant='body2' sx={{ color: 'text.secondary' }}>Note:</Typography></MUITableCell>
                          <MUITableCell><Typography variant='body2'>{addr.instructions}</Typography></MUITableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </TableContainer>
              ) : (
                <Typography variant='body2' sx={{ color: 'text.secondary' }}>No address on record</Typography>
              )}
            </div>
          </Grid>
        </Grid>
      </CardContent>

      <Divider sx={{ mt: t => `${t.spacing(6.5)} !important`, mb: '0 !important' }} />

      {/* Items table */}
      <TableContainer>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Item</TableCell>
              <TableCell>Unit Price</TableCell>
              <TableCell>Qty</TableCell>
              <TableCell align='right'>Total</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {(order.items ?? []).map((item, i) => (
              <TableRow key={item.id ?? i}>
                <TableCell>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                    {item.imageUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={item.imageUrl} alt={item.name} style={{ width: 36, height: 36, objectFit: 'cover', borderRadius: 4, flexShrink: 0 }} />
                    )}
                    <Box>
                      <Typography variant='body2' sx={{ fontWeight: 500 }}>{item.name}</Typography>
                      {item.sku && <Typography variant='caption' sx={{ color: 'text.secondary' }}>SKU: {item.sku}</Typography>}
                    </Box>
                  </Box>
                </TableCell>
                <TableCell><Typography variant='body2' sx={{ fontVariantNumeric: 'tabular-nums' }}>{formatPKR(item.price)}</Typography></TableCell>
                <TableCell><Typography variant='body2'>{item.qty}</Typography></TableCell>
                <TableCell align='right'><Typography variant='body2' sx={{ fontVariantNumeric: 'tabular-nums', fontWeight: 500 }}>{formatPKR(item.price * item.qty)}</Typography></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Totals */}
      <CardContent sx={{ pt: 6 }}>
        <Grid container>
          <Grid item xs={12} sm={7} lg={9} sx={{ order: { sm: 1, xs: 2 } }}>
            <Box sx={{ mb: 2 }}>
              <Typography variant='body2' component='span' sx={{ mr: 1, fontWeight: 600, color: 'text.primary' }}>Payment method:</Typography>
              <Typography variant='body2' component='span' sx={{ textTransform: 'capitalize' }}>{order.paymentMethod}</Typography>
            </Box>
            {order.couponCode && (
              <Box sx={{ mb: 2 }}>
                <Typography variant='body2' component='span' sx={{ mr: 1, fontWeight: 600, color: 'text.primary' }}>Coupon:</Typography>
                <Typography variant='body2' component='span'>{order.couponCode}</Typography>
              </Box>
            )}
            {order.trackingNumber && (
              <Box sx={{ mb: 2 }}>
                <Typography variant='body2' component='span' sx={{ mr: 1, fontWeight: 600, color: 'text.primary' }}>Tracking:</Typography>
                <Typography variant='body2' component='span' sx={{ color: 'primary.main', fontWeight: 600 }}>{order.courier ? `${order.courier} · ` : ''}{order.trackingNumber}</Typography>
              </Box>
            )}
          </Grid>
          <Grid item xs={12} sm={5} lg={3} sx={{ mb: { sm: 0, xs: 4 }, order: { sm: 2, xs: 1 } }}>
            <CalcWrapper>
              <Typography variant='body2'>Subtotal:</Typography>
              <Typography variant='body2' sx={{ color: 'text.primary', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>{formatPKR(order.subtotal)}</Typography>
            </CalcWrapper>
            {order.discount > 0 && (
              <CalcWrapper>
                <Typography variant='body2'>Discount:</Typography>
                <Typography variant='body2' sx={{ color: 'success.main', fontWeight: 600 }}>−{formatPKR(order.discount)}</Typography>
              </CalcWrapper>
            )}
            <CalcWrapper>
              <Typography variant='body2'>Shipping:</Typography>
              <Typography variant='body2' sx={{ color: 'text.primary', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>{formatPKR(order.shipping)}</Typography>
            </CalcWrapper>
            <Divider sx={{ mt: t => `${t.spacing(5)} !important`, mb: t => `${t.spacing(3)} !important` }} />
            <CalcWrapper>
              <Typography variant='body2' sx={{ fontWeight: 600 }}>Total:</Typography>
              <Typography variant='body2' sx={{ color: 'text.primary', fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>{formatPKR(order.total)}</Typography>
            </CalcWrapper>
          </Grid>
        </Grid>
      </CardContent>

      <Divider sx={{ mt: t => `${t.spacing(4.5)} !important`, mb: '0 !important' }} />
    </Card>
  )
}

export default PreviewCard
