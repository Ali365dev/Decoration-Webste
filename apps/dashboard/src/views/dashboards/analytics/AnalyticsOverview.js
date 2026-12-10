// ** MUI Imports
import Box from '@mui/material/Box'
import Card from '@mui/material/Card'
import { useTheme } from '@mui/material/styles'
import Typography from '@mui/material/Typography'
import CardContent from '@mui/material/CardContent'

// ** Custom Components Imports
import ReactApexcharts from 'src/@core/components/react-apexcharts'

// ** Util Import
import { hexToRGBA } from 'src/@core/utils/hex-to-rgba'

/** Share of live orders (not cancelled or refunded) that have been fulfilled. */
const AnalyticsOverview = ({ data }) => {
  const theme = useTheme()
  const { status } = data
  const live = status.pending + status.paid + status.fulfilled
  const rate = live ? Math.round((status.fulfilled / live) * 100) : 0

  const options = {
    chart: {
      sparkline: { enabled: true }
    },
    stroke: { lineCap: 'round' },
    colors: [hexToRGBA(theme.palette.success.main, 1)],
    plotOptions: {
      radialBar: {
        hollow: { size: '55%' },
        track: {
          background: theme.palette.customColors.trackBg
        },
        dataLabels: {
          name: { show: false },
          value: {
            offsetY: 5,
            fontWeight: 600,
            fontSize: '1rem',
            color: theme.palette.text.primary
          }
        }
      }
    },
    grid: {
      padding: {
        bottom: -12
      }
    },
    states: {
      hover: {
        filter: { type: 'none' }
      },
      active: {
        filter: { type: 'none' }
      }
    }
  }

  return (
    <Card>
      <CardContent>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline' }}>
          <Typography variant='h6' sx={{ mr: 1.5 }}>
            {status.fulfilled}
          </Typography>
          <Typography variant='caption' sx={{ color: 'text.secondary' }}>
            of {live} orders
          </Typography>
        </Box>
        <Typography variant='body2'>Fulfilled</Typography>
        <ReactApexcharts type='radialBar' height={119} series={[rate]} options={options} />
      </CardContent>
    </Card>
  )
}

export default AnalyticsOverview
