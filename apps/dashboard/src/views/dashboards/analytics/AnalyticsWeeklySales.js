// ** MUI Imports
import Box from '@mui/material/Box'
import Card from '@mui/material/Card'
import Grid from '@mui/material/Grid'
import { useTheme } from '@mui/material/styles'
import CardHeader from '@mui/material/CardHeader'
import Typography from '@mui/material/Typography'
import CardContent from '@mui/material/CardContent'

// ** Icon Imports
import Icon from 'src/@core/components/icon'

// ** Custom Components Imports
import CustomAvatar from 'src/@core/components/mui/avatar'
import ReactApexcharts from 'src/@core/components/react-apexcharts'

// ** Util Import
import { hexToRGBA } from 'src/@core/utils/hex-to-rgba'
import { formatPKR } from 'src/@core/utils/format'
import { change, shortPKR } from 'src/views/dashboards/ecommerce/dashboardUtils'

/** Daily sales for the last 30 days: revenue as columns, order count as a line. */
const AnalyticsWeeklySales = ({ data }) => {
  const theme = useTheme()
  const { daily, last30 } = data
  const revenueChange = change(last30.revenue, last30.prevRevenue)
  const ordersChange = change(last30.orders, last30.prevOrders)

  const series = [
    { type: 'column', name: 'Revenue', data: daily.map(d => d.revenue) },
    { type: 'line', name: 'Orders', data: daily.map(d => d.orders) }
  ]

  const options = {
    chart: {
      offsetY: -8,
      offsetX: -8,
      parentHeightOffset: 0,
      toolbar: { show: false }
    },
    plotOptions: {
      bar: { borderRadius: 4, columnWidth: '55%' }
    },
    dataLabels: { enabled: false },
    stroke: { width: [0, 3], curve: 'smooth' },
    markers: { size: 0, hover: { size: 5 } },
    legend: { show: false },
    colors: [hexToRGBA(theme.palette.primary.main, 0.85), theme.palette.warning.main],
    grid: {
      strokeDashArray: 7,
      borderColor: theme.palette.divider,
      padding: { left: 8, right: 0, bottom: -6 }
    },
    tooltip: {
      shared: true,
      intersect: false,
      y: [{ formatter: v => formatPKR(v) }, { formatter: v => `${v} ${v === 1 ? 'order' : 'orders'}` }]
    },
    states: {
      hover: { filter: { type: 'none' } },
      active: { filter: { type: 'none' } }
    },
    xaxis: {
      categories: daily.map(d => d.day),
      tickAmount: 6,
      axisTicks: { show: false },
      axisBorder: { show: false },
      labels: {
        rotate: 0,
        hideOverlappingLabels: true,
        formatter: v => (v ? new Date(`${v}T00:00:00`).toLocaleDateString('en-PK', { day: 'numeric', month: 'short' }) : v),
        style: { colors: theme.palette.text.disabled }
      }
    },
    yaxis: [
      { min: 0, labels: { formatter: v => shortPKR(v), style: { colors: theme.palette.text.disabled } } },
      { opposite: true, min: 0, forceNiceScale: true, labels: { formatter: v => Math.round(v), style: { colors: theme.palette.text.disabled } } }
    ]
  }

  return (
    <Card>
      <CardHeader
        title='Sales, last 30 days'
        subheader='Revenue each day, with the number of orders'
        subheaderTypographyProps={{ sx: { lineHeight: 1.429 } }}
        titleTypographyProps={{ sx: { letterSpacing: '0.15px' } }}
      />
      <CardContent sx={{ pt: `${theme.spacing(1)} !important` }}>
        <Grid container sx={{ mb: 5 }}>
          <Grid item xs={6}>
            <Box sx={{ display: 'flex', alignItems: 'center' }}>
              <CustomAvatar skin='light' sx={{ mr: 4 }} variant='rounded'>
                <Icon icon='mdi:cash-multiple' />
              </CustomAvatar>
              <Box sx={{ display: 'flex', flexDirection: 'column' }}>
                <Typography variant='caption'>Revenue</Typography>
                <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1.5 }}>
                  <Typography sx={{ fontWeight: 600 }}>{formatPKR(last30.revenue)}</Typography>
                  <Typography variant='caption' sx={{ color: revenueChange.trend === 'positive' ? 'success.main' : 'error.main', fontWeight: 600 }}>
                    {revenueChange.text}
                  </Typography>
                </Box>
              </Box>
            </Box>
          </Grid>
          <Grid item xs={6}>
            <Box sx={{ display: 'flex', alignItems: 'center' }}>
              <CustomAvatar skin='light' sx={{ mr: 4 }} color='warning' variant='rounded'>
                <Icon icon='mdi:cart-outline' />
              </CustomAvatar>
              <Box sx={{ display: 'flex', flexDirection: 'column' }}>
                <Typography variant='caption'>Orders</Typography>
                <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1.5 }}>
                  <Typography sx={{ fontWeight: 600 }}>{last30.orders}</Typography>
                  <Typography variant='caption' sx={{ color: ordersChange.trend === 'positive' ? 'success.main' : 'error.main', fontWeight: 600 }}>
                    {ordersChange.text}
                  </Typography>
                </Box>
              </Box>
            </Box>
          </Grid>
        </Grid>
        <ReactApexcharts type='line' height={240} series={series} options={options} />
      </CardContent>
    </Card>
  )
}

export default AnalyticsWeeklySales
