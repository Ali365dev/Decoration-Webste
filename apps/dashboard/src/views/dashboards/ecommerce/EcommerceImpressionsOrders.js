// ** MUI Imports
import Box from '@mui/material/Box'
import Card from '@mui/material/Card'
import CardHeader from '@mui/material/CardHeader'
import Typography from '@mui/material/Typography'
import CardContent from '@mui/material/CardContent'
import { useTheme } from '@mui/material/styles'

// ** Custom Components Imports
import ReactApexcharts from 'src/@core/components/react-apexcharts'

// ** Utils
import { formatPKR } from 'src/@core/utils/format'
import { methodLabel } from 'src/views/dashboards/ecommerce/dashboardUtils'

/** How customers pay: orders per payment method (cancelled and refunded orders left out). */
const EcommerceImpressionsOrders = ({ data }) => {
  const theme = useTheme()
  const payments = data.payments
  const total = payments.reduce((sum, p) => sum + p.orders, 0)
  const colors = [theme.palette.primary.main, theme.palette.success.main, theme.palette.warning.main, theme.palette.info.main, theme.palette.error.main]

  const options = {
    legend: { show: false },
    stroke: { width: 3, colors: [theme.palette.background.paper] },
    labels: payments.map(p => methodLabel(p.method)),
    colors,
    dataLabels: { enabled: false },
    tooltip: { y: { formatter: v => `${v} ${v === 1 ? 'order' : 'orders'}` } },
    states: {
      hover: { filter: { type: 'none' } },
      active: { filter: { type: 'none' } }
    },
    plotOptions: {
      pie: {
        donut: {
          size: '72%',
          labels: {
            show: true,
            name: { offsetY: 20, fontSize: '0.8rem', color: theme.palette.text.secondary },
            value: { offsetY: -14, fontWeight: 600, fontSize: '1.4rem', color: theme.palette.text.primary },
            total: { show: true, label: 'Orders', color: theme.palette.text.secondary, formatter: () => String(total) }
          }
        }
      }
    }
  }

  return (
    <Card>
      <CardHeader title='Payment Methods' subheader='How customers chose to pay' titleTypographyProps={{ variant: 'h6' }} />
      <CardContent>
        {total ? (
          <>
            <ReactApexcharts type='donut' height={200} series={payments.map(p => p.orders)} options={options} />
            <Box sx={{ mt: 4, display: 'grid', gap: 2.5 }}>
              {payments.map((p, i) => (
                <Box key={p.method} sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                  <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: colors[i % colors.length], flexShrink: 0 }} />
                  <Typography variant='body2' sx={{ flex: 1, color: 'text.primary' }}>
                    {methodLabel(p.method)}
                  </Typography>
                  <Typography variant='body2' sx={{ color: 'text.secondary', mr: 2 }}>
                    {p.orders}
                  </Typography>
                  <Typography variant='body2' sx={{ fontWeight: 600, minWidth: 96, textAlign: 'right' }}>
                    {formatPKR(p.revenue)}
                  </Typography>
                </Box>
              ))}
            </Box>
          </>
        ) : (
          <Typography variant='body2' sx={{ color: 'text.secondary' }}>No paid orders yet.</Typography>
        )}
      </CardContent>
    </Card>
  )
}

export default EcommerceImpressionsOrders
