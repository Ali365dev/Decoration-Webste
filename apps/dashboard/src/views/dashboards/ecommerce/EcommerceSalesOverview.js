// ** MUI Imports
import Box from '@mui/material/Box'
import Grid from '@mui/material/Grid'
import Card from '@mui/material/Card'
import CardHeader from '@mui/material/CardHeader'
import Typography from '@mui/material/Typography'
import CardContent from '@mui/material/CardContent'

// ** Icon Imports
import Icon from 'src/@core/components/icon'

// ** Custom Components Imports
import CustomAvatar from 'src/@core/components/mui/avatar'

// ** Utils
import { shortPKR } from 'src/views/dashboards/ecommerce/dashboardUtils'

/** All-time store totals: customers, products live on the shop, and orders. */
const EcommerceSalesOverview = ({ data }) => {
  const { totals } = data

  const stats = [
    { stats: totals.customers.toLocaleString('en-PK'), color: 'primary', title: 'Customers', icon: 'mdi:account-outline' },
    {
      stats: totals.publishedProducts.toLocaleString('en-PK'),
      color: 'warning',
      title: totals.products > totals.publishedProducts ? `Products live of ${totals.products}` : 'Products live',
      icon: 'mdi:tag-outline'
    },
    { stats: totals.orders.toLocaleString('en-PK'), color: 'info', title: 'Orders', icon: 'mdi:cart-outline' }
  ]

  return (
    <Card>
      <CardHeader
        sx={{ pb: 3.25 }}
        title='Store Overview'
        titleTypographyProps={{ variant: 'h6' }}
        subheader={
          <Typography variant='caption'>
            {shortPKR(totals.revenue)} in sales since the store opened
          </Typography>
        }
      />
      <CardContent>
        <Grid container spacing={6}>
          {stats.map(item => (
            <Grid item xs={12} sm={4} key={item.title}>
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <CustomAvatar skin='light' variant='rounded' color={item.color} sx={{ mr: 4 }}>
                  <Icon icon={item.icon} />
                </CustomAvatar>
                <Box sx={{ display: 'flex', flexDirection: 'column' }}>
                  <Typography variant='h6' sx={{ fontWeight: 600 }}>
                    {item.stats}
                  </Typography>
                  <Typography variant='caption'>{item.title}</Typography>
                </Box>
              </Box>
            </Grid>
          ))}
        </Grid>
      </CardContent>
    </Card>
  )
}

export default EcommerceSalesOverview
