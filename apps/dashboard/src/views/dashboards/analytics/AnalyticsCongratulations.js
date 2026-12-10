// ** Next Import
import Link from 'next/link'

// ** MUI Imports
import Box from '@mui/material/Box'
import Card from '@mui/material/Card'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import CardContent from '@mui/material/CardContent'
import Grid from '@mui/material/Grid'
import { styled, useTheme } from '@mui/material/styles'

// ** Utils
import { change, shortPKR } from 'src/views/dashboards/ecommerce/dashboardUtils'

// Styled Grid component
const StyledGrid = styled(Grid)(({ theme }) => ({
  [theme.breakpoints.down('sm')]: {
    order: -1,
    display: 'flex',
    justifyContent: 'center'
  }
}))

// Styled component for the image
const Img = styled('img')(({ theme }) => ({
  right: 0,
  bottom: 0,
  width: 298,
  position: 'absolute',
  [theme.breakpoints.down('sm')]: {
    width: 250,
    position: 'static'
  }
}))

const greeting = () => {
  const hour = Number(new Date().toLocaleString('en-US', { hour: 'numeric', hour12: false, timeZone: 'Asia/Karachi' }))
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'

  return 'Good evening'
}

/** Store welcome: revenue for the last 30 days against the 30 before, and a link to the orders waiting. */
const AnalyticsCongratulations = ({ data }) => {
  const theme = useTheme()
  const revenue = data.last30.revenue
  const delta = change(revenue, data.last30.prevRevenue)
  const pending = data.status.pending

  return (
    <Card sx={{ position: 'relative' }}>
      <CardContent sx={{ p: theme => `${theme.spacing(6.75, 7.5)} !important` }}>
        <Grid container spacing={6}>
          <Grid item xs={12} sm={6}>
            <Typography variant='h5' sx={{ mb: 4.5 }}>
              {greeting()}
            </Typography>
            <Typography variant='body2'>
              <Box component='span' sx={{ fontWeight: 600, color: 'text.primary' }}>
                {shortPKR(revenue)}
              </Box>{' '}
              in sales over the last 30 days
              {data.last30.prevRevenue ? (
                <>
                  ,{' '}
                  <Box component='span' sx={{ fontWeight: 600, color: delta.trend === 'positive' ? 'success.main' : 'error.main' }}>
                    {delta.text}
                  </Box>{' '}
                  on the 30 days before
                </>
              ) : null}
              .
            </Typography>
            <Typography sx={{ mb: 4.5 }} variant='body2'>
              {pending ? `${pending} ${pending === 1 ? 'order is' : 'orders are'} waiting to be confirmed.` : 'No orders are waiting.'}
            </Typography>
            <Button variant='contained' component={Link} href={pending ? '/sales/orders?status=pending' : '/sales/orders'}>
              {pending ? 'Review pending orders' : 'View orders'}
            </Button>
          </Grid>
          <StyledGrid item xs={12} sm={6}>
            <Img alt='' src={`/images/cards/illustration-john-${theme.palette.mode}.png`} />
          </StyledGrid>
        </Grid>
      </CardContent>
    </Card>
  )
}

export default AnalyticsCongratulations
