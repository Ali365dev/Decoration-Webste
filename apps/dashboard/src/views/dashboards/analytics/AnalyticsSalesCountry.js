// ** MUI Imports
import Card from '@mui/material/Card'
import { useTheme } from '@mui/material/styles'
import CardHeader from '@mui/material/CardHeader'
import CardContent from '@mui/material/CardContent'

// ** Custom Components Imports
import ReactApexcharts from 'src/@core/components/react-apexcharts'

// ** Util Import
import { hexToRGBA } from 'src/@core/utils/hex-to-rgba'
import { formatPKR } from 'src/@core/utils/format'
import { shortPKR } from 'src/views/dashboards/ecommerce/dashboardUtils'
import Typography from '@mui/material/Typography'

/** Revenue by delivery city, top six, from live orders. */
const AnalyticsSalesCountry = ({ data }) => {
  const theme = useTheme()
  const cities = data.cities
  const series = [{ name: 'Sales', data: cities.map(c => c.revenue) }]
  const total = cities.reduce((sum, c) => sum + c.revenue, 0)

  const options = {
    chart: {
      parentHeightOffset: 0,
      toolbar: { show: false }
    },
    plotOptions: {
      bar: {
        borderRadius: 8,
        barHeight: '60%',
        horizontal: true,
        distributed: true,
        startingShape: 'rounded'
      }
    },
    tooltip: {
      y: { formatter: (v, { dataPointIndex }) => `${formatPKR(v)} · ${cities[dataPointIndex]?.orders ?? 0} orders` }
    },
    dataLabels: {
      formatter: v => shortPKR(v),
      offsetY: 8,
      style: {
        fontWeight: 500,
        fontSize: '0.875rem'
      }
    },
    grid: {
      strokeDashArray: 8,
      borderColor: theme.palette.divider,
      xaxis: {
        lines: { show: true }
      },
      yaxis: {
        lines: { show: false }
      },
      padding: {
        top: -18,
        left: 21,
        right: 33,
        bottom: 10
      }
    },
    colors: [
      hexToRGBA(theme.palette.primary.light, 1),
      hexToRGBA(theme.palette.success.light, 1),
      hexToRGBA(theme.palette.warning.light, 1),
      hexToRGBA(theme.palette.info.light, 1),
      hexToRGBA(theme.palette.error.light, 1),
      hexToRGBA(theme.palette.secondary.light, 1)
    ],
    legend: { show: false },
    states: {
      hover: {
        filter: { type: 'none' }
      },
      active: {
        filter: { type: 'none' }
      }
    },
    xaxis: {
      axisTicks: { show: false },
      axisBorder: { show: false },
      categories: cities.map(c => c.city),
      tickAmount: 3,
      labels: {
        formatter: val => shortPKR(val).replace('Rs. ', ''),
        style: {
          fontSize: '0.875rem',
          colors: theme.palette.text.disabled
        }
      }
    },
    yaxis: {
      labels: {
        align: theme.direction === 'rtl' ? 'right' : 'left',
        style: {
          fontWeight: 600,
          fontSize: '0.875rem',
          colors: theme.palette.text.primary
        }
      }
    }
  }

  return (
    <Card>
      <CardHeader
        title='Sales by City'
        subheader={`${formatPKR(total)} across the top ${cities.length} cities`}
        subheaderTypographyProps={{ sx: { lineHeight: 1.429 } }}
        titleTypographyProps={{ sx: { letterSpacing: '0.15px' } }}
      />
      <CardContent
        sx={{
          p: '0 !important',
          '& .apexcharts-canvas .apexcharts-yaxis-label': { fontSize: '0.875rem', fontWeight: 600 },
          '& .apexcharts-canvas .apexcharts-xaxis-label': { fontSize: '0.875rem', fill: theme.palette.text.disabled },
          '& .apexcharts-data-labels .apexcharts-datalabel': {
            fontWeight: 500,
            fontSize: '0.875rem',
            fill: theme.palette.common.white
          }
        }}
      >
        {cities.length ? (
          <ReactApexcharts type='bar' height={332} series={series} options={options} />
        ) : (
          <Typography variant='body2' sx={{ px: 5, pb: 5, color: 'text.secondary' }}>No orders with a delivery city yet.</Typography>
        )}
      </CardContent>
    </Card>
  )
}

export default AnalyticsSalesCountry
