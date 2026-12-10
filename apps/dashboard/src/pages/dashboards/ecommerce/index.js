// ** React Imports
import { useCallback, useEffect, useState } from 'react'

// ** MUI Imports
import Box from '@mui/material/Box'
import Grid from '@mui/material/Grid'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import CircularProgress from '@mui/material/CircularProgress'

// ** Third Party
import axios from 'axios'

// ** Icon Imports
import Icon from 'src/@core/components/icon'

// ** Custom Components Imports
import CardStatisticsVertical from 'src/@core/components/card-statistics/card-stats-vertical'

// ** Styled Component Import
import ApexChartWrapper from 'src/@core/styles/libs/react-apexcharts'

// ** Dashboard widgets (template components converted to live store data)
import AnalyticsCongratulations from 'src/views/dashboards/analytics/AnalyticsCongratulations'
import AnalyticsWeeklySales from 'src/views/dashboards/analytics/AnalyticsWeeklySales'
import AnalyticsOverview from 'src/views/dashboards/analytics/AnalyticsOverview'
import AnalyticsTotalTransactions from 'src/views/dashboards/analytics/AnalyticsTotalTransactions'
import AnalyticsSalesCountry from 'src/views/dashboards/analytics/AnalyticsSalesCountry'
import AnalyticsProjectStatistics from 'src/views/dashboards/analytics/AnalyticsProjectStatistics'
import EcommerceTodaySummary from 'src/views/dashboards/ecommerce/EcommerceTodaySummary'
import EcommerceSalesOverview from 'src/views/dashboards/ecommerce/EcommerceSalesOverview'
import EcommerceImpressionsOrders from 'src/views/dashboards/ecommerce/EcommerceImpressionsOrders'
import EcommerceTable from 'src/views/dashboards/ecommerce/EcommerceTable'
import EcommerceActivityTimeline from 'src/views/dashboards/ecommerce/EcommerceActivityTimeline'
import EcommerceLiveVisitors from 'src/views/dashboards/ecommerce/EcommerceLiveVisitors'
import { change, shortPKR } from 'src/views/dashboards/ecommerce/dashboardUtils'

const REFRESH_MS = 60 * 1000

/** One store dashboard: every figure comes from GET /api/admin/dashboard and refreshes each minute. */
const StoreDashboard = () => {
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)

  const load = useCallback(() => {
    axios
      .get('/api/admin/dashboard')
      .then(res => {
        setData(res.data)
        setError(null)
      })
      .catch(err => setError(err?.response?.data?.error || err.message || 'Could not load the dashboard'))
  }, [])

  useEffect(() => {
    load()

    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') load()
    }, REFRESH_MS)

    return () => clearInterval(timer)
  }, [load])

  if (!data) {
    return error ? (
      <Alert severity='error' action={<Button color='inherit' size='small' onClick={load}>Try again</Button>}>
        {error}
      </Alert>
    ) : (
      <Box sx={{ py: 20, display: 'flex', justifyContent: 'center' }}>
        <CircularProgress />
      </Box>
    )
  }

  const ordersChange = change(data.last30.orders, data.last30.prevOrders)
  const aovChange = change(data.last30.aov, data.last30.prevAov)
  const customersChange = change(data.last30.newCustomers, data.last30.prevNewCustomers)

  return (
    <ApexChartWrapper>
      <Box sx={{ mb: 4, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2 }}>
        <Typography variant='h5'>Dashboard</Typography>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          {error ? (
            <Typography variant='caption' sx={{ color: 'error.main' }}>
              Refresh failed
            </Typography>
          ) : null}
          <Typography variant='caption' sx={{ color: 'text.secondary' }}>
            Updated {new Date(data.generatedAt).toLocaleTimeString('en-PK', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Karachi' })}
          </Typography>
          <Button size='small' variant='outlined' onClick={load} startIcon={<Icon icon='mdi:refresh' fontSize={18} />}>
            Refresh
          </Button>
        </Box>
      </Box>

      <Grid container spacing={6} className='match-height'>
        <Grid item xs={12} md={8}>
          <AnalyticsCongratulations data={data} />
        </Grid>
        <Grid item xs={6} md={2}>
          <CardStatisticsVertical
            stats={data.last30.orders.toLocaleString('en-PK')}
            color='primary'
            trend={ordersChange.trend}
            trendNumber={ordersChange.text}
            title='Orders'
            chipText='Last 30 days'
            icon={<Icon icon='mdi:cart-plus' />}
          />
        </Grid>
        <Grid item xs={6} md={2}>
          <CardStatisticsVertical
            stats={shortPKR(data.last30.aov)}
            color='success'
            trend={aovChange.trend}
            trendNumber={aovChange.text}
            title='Average order'
            chipText='Last 30 days'
            icon={<Icon icon='mdi:receipt-text-outline' />}
          />
        </Grid>

        <Grid item xs={12} md={4}>
          <EcommerceTodaySummary data={data} />
        </Grid>
        <Grid item xs={12} md={8}>
          <AnalyticsWeeklySales data={data} />
        </Grid>

        <Grid item xs={12} md={6}>
          <EcommerceSalesOverview data={data} />
        </Grid>
        <Grid item xs={6} md={3}>
          <AnalyticsOverview data={data} />
        </Grid>
        <Grid item xs={6} md={3}>
          <CardStatisticsVertical
            stats={data.last30.newCustomers.toLocaleString('en-PK')}
            color='info'
            trend={customersChange.trend}
            trendNumber={customersChange.text}
            title='New customers'
            chipText='Last 30 days'
            icon={<Icon icon='mdi:account-plus-outline' />}
          />
        </Grid>

        <Grid item xs={12} md={8}>
          <AnalyticsTotalTransactions data={data} />
        </Grid>
        <Grid item xs={12} md={4}>
          <EcommerceImpressionsOrders data={data} />
        </Grid>

        <Grid item xs={12} md={8}>
          <EcommerceTable data={data} />
        </Grid>
        <Grid item xs={12} md={4}>
          <AnalyticsSalesCountry data={data} />
        </Grid>

        <Grid item xs={12} md={4}>
          <AnalyticsProjectStatistics data={data} />
        </Grid>
        <Grid item xs={12} md={4}>
          <EcommerceActivityTimeline data={data} />
        </Grid>
        <Grid item xs={12} md={4}>
          <EcommerceLiveVisitors data={data} />
        </Grid>
      </Grid>
    </ApexChartWrapper>
  )
}

export default StoreDashboard
