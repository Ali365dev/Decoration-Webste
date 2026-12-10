// ** Next Import
import Link from 'next/link'

// ** MUI Imports
import Box from '@mui/material/Box'
import Card from '@mui/material/Card'
import Button from '@mui/material/Button'
import CardHeader from '@mui/material/CardHeader'
import Typography from '@mui/material/Typography'
import { styled } from '@mui/material/styles'
import { DataGrid } from '@mui/x-data-grid'

// ** Custom Components
import CustomChip from 'src/@core/components/mui/chip'
import CustomAvatar from 'src/@core/components/mui/avatar'

// ** Utils Import
import { getInitials } from 'src/@core/utils/get-initials'
import { formatPKR } from 'src/@core/utils/format'
import { STATUS, methodLabel, timeAgo } from 'src/views/dashboards/ecommerce/dashboardUtils'

const LinkStyled = styled(Link)(({ theme }) => ({
  fontWeight: 600,
  textDecoration: 'none',
  color: theme.palette.primary.main
}))

const columns = [
  {
    flex: 0.25,
    minWidth: 180,
    field: 'number',
    headerName: 'Order',
    renderCell: ({ row }) => (
      <Box sx={{ display: 'flex', flexDirection: 'column' }}>
        <LinkStyled href={`/sales/orders/preview/${row.id}`}>{row.number}</LinkStyled>
        <Typography variant='caption'>{timeAgo(row.createdAt)}</Typography>
      </Box>
    )
  },
  {
    flex: 0.25,
    minWidth: 190,
    field: 'name',
    headerName: 'Customer',
    renderCell: ({ row }) => (
      <Box sx={{ display: 'flex', alignItems: 'center', minWidth: 0 }}>
        <CustomAvatar skin='light' sx={{ mr: 3, width: 34, height: 34, fontSize: '.8rem' }}>
          {getInitials(row.name || 'Customer')}
        </CustomAvatar>
        <Box sx={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
          <Typography variant='subtitle2' noWrap sx={{ color: 'text.primary' }}>
            {row.name || row.email}
          </Typography>
          <Typography variant='caption' noWrap>
            {row.city || row.email}
          </Typography>
        </Box>
      </Box>
    )
  },
  {
    flex: 0.2,
    minWidth: 140,
    field: 'method',
    headerName: 'Payment',
    renderCell: ({ row }) => <Typography variant='body2'>{methodLabel(row.method)}</Typography>
  },
  {
    flex: 0.15,
    minWidth: 120,
    field: 'total',
    headerName: 'Total',
    renderCell: ({ row }) => (
      <Box sx={{ display: 'flex', flexDirection: 'column' }}>
        <Typography variant='body2' sx={{ fontWeight: 600, color: 'text.primary' }}>
          {formatPKR(row.total)}
        </Typography>
        <Typography variant='caption'>
          {row.items} {row.items === 1 ? 'item' : 'items'}
        </Typography>
      </Box>
    )
  },
  {
    flex: 0.15,
    minWidth: 110,
    field: 'status',
    headerName: 'Status',
    renderCell: ({ row }) => (
      <CustomChip
        skin='light'
        size='small'
        label={STATUS[row.status]?.label ?? row.status}
        color={STATUS[row.status]?.color ?? 'secondary'}
        sx={{ '& .MuiChip-label': { px: 2.5, lineHeight: 1.385 } }}
      />
    )
  }
]

/** The latest orders, newest first, each linking to its order page. */
const EcommerceTable = ({ data }) => {
  return (
    <Card>
      <CardHeader
        title='Recent Orders'
        titleTypographyProps={{ variant: 'h6' }}
        action={
          <Button size='small' component={Link} href='/sales/orders'>
            View all
          </Button>
        }
      />
      {data.recentOrders.length ? (
        <DataGrid autoHeight hideFooter rows={data.recentOrders} columns={columns} disableRowSelectionOnClick rowHeight={58} />
      ) : (
        <Typography variant='body2' sx={{ px: 5, pb: 5, color: 'text.secondary' }}>
          No orders yet.
        </Typography>
      )}
    </Card>
  )
}

export default EcommerceTable
