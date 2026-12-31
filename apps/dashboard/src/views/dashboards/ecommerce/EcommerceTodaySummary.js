// ** MUI Imports
import Box from '@mui/material/Box'
import Card from '@mui/material/Card'
import Grid from '@mui/material/Grid'
import Divider from '@mui/material/Divider'
import Typography from '@mui/material/Typography'
import CardContent from '@mui/material/CardContent'
import { useTheme } from '@mui/material/styles'

// ** Icon Imports
import Icon from 'src/@core/components/icon'

// ** Custom Components
import CustomAvatar from 'src/@core/components/mui/avatar'

// ** Utils
import { formatPKR } from 'src/@core/utils/format'
import { labelTextColor } from 'src/@core/utils/label-text-color'

const StatTile = ({ icon, color, label, value, sub }) => {
  const theme = useTheme()

  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 3 }}>
      <CustomAvatar skin='light' color={color} variant='rounded' sx={{ width: 46, height: 46 }}>
        <Icon icon={icon} fontSize={22} />
      </CustomAvatar>
      <Box>
        <Typography variant='h6' sx={{ fontWeight: 700, lineHeight: 1.2 }}>{value}</Typography>
        <Typography variant='caption' sx={{ color: 'text.secondary' }}>{label}</Typography>
        {sub && (
          <Typography variant='caption' sx={{ display: 'block', color: labelTextColor(theme.palette, color), fontWeight: 600 }}>
            {sub}
          </Typography>
        )}
      </Box>
    </Box>
  )
}

/** What needs doing today: new orders, orders to confirm, paid orders to ship and reviews to approve. */
const EcommerceTodaySummary = ({ data }) => {
  const { today, status, totals } = data

  return (
    <Card>
      <CardContent sx={{ pb: '16px !important' }}>
        <Box sx={{ mb: 3, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Box>
            <Typography variant='h6' sx={{ fontWeight: 700 }}>Today&apos;s Summary</Typography>
            <Typography variant='caption' sx={{ color: 'text.secondary' }}>
              {new Date().toLocaleDateString('en-PK', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Asia/Karachi' })}
            </Typography>
          </Box>
          <CustomAvatar skin='light' color='primary' variant='rounded'>
            <Icon icon='mdi:calendar-today' />
          </CustomAvatar>
        </Box>

        <Grid container spacing={4}>
          <Grid item xs={6}>
            <StatTile
              icon='mdi:shopping-outline'
              color='primary'
              label="Today's orders"
              value={today.orders}
              sub={today.orders > 0 ? formatPKR(today.revenue) : 'No orders yet'}
            />
          </Grid>
          <Grid item xs={6}>
            <StatTile
              icon='mdi:clock-outline'
              color='warning'
              label='Pending'
              value={status.pending}
              sub={status.pending ? 'To confirm' : 'All confirmed'}
            />
          </Grid>
        </Grid>

        <Divider sx={{ my: 3 }} />

        <Grid container spacing={4}>
          <Grid item xs={6}>
            <StatTile
              icon='mdi:package-variant-closed'
              color='info'
              label='Paid'
              value={status.paid}
              sub={status.paid ? 'To pack and ship' : 'Nothing to ship'}
            />
          </Grid>
          <Grid item xs={6}>
            <StatTile
              icon='mdi:star-outline'
              color='success'
              label='Reviews'
              value={totals.reviewsWaiting}
              sub={totals.reviewsWaiting ? 'To approve' : 'None waiting'}
            />
          </Grid>
        </Grid>
      </CardContent>
    </Card>
  )
}

export default EcommerceTodaySummary
