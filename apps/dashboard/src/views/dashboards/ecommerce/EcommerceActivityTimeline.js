// ** Next Import
import Link from 'next/link'

// ** MUI Imports
import Box from '@mui/material/Box'
import Card from '@mui/material/Card'
import { styled } from '@mui/material/styles'
import TimelineDot from '@mui/lab/TimelineDot'
import TimelineItem from '@mui/lab/TimelineItem'
import CardHeader from '@mui/material/CardHeader'
import Typography from '@mui/material/Typography'
import CardContent from '@mui/material/CardContent'
import TimelineContent from '@mui/lab/TimelineContent'
import TimelineSeparator from '@mui/lab/TimelineSeparator'
import TimelineConnector from '@mui/lab/TimelineConnector'
import MuiTimeline from '@mui/lab/Timeline'

// ** Utils
import { formatPKR } from 'src/@core/utils/format'
import { STATUS, timeAgo } from 'src/views/dashboards/ecommerce/dashboardUtils'

// Styled Timeline component
const Timeline = styled(MuiTimeline)({
  paddingLeft: 0,
  paddingRight: 0,
  '& .MuiTimelineItem-root': {
    width: '100%',
    '&:before': {
      display: 'none'
    }
  }
})

const LinkStyled = styled(Link)(({ theme }) => ({
  fontWeight: 600,
  textDecoration: 'none',
  color: theme.palette.primary.main
}))

const describe = item => {
  const to = STATUS[item.toStatus]?.label ?? item.toStatus
  if (item.kind === 'created' || (!item.fromStatus && item.toStatus === 'pending')) return 'placed'
  if (item.fromStatus && item.fromStatus !== item.toStatus) return `moved to ${to}`

  return to.toLowerCase()
}

/** Latest order events from the status history: new orders and status changes. */
const EcommerceActivityTimeline = ({ data }) => {
  const items = data.activity

  return (
    <Card>
      <CardHeader title='Order Activity' titleTypographyProps={{ variant: 'h6' }} />
      <CardContent sx={{ pt: theme => `${theme.spacing(2.5)} !important` }}>
        {items.length ? (
          <Timeline sx={{ my: 0, py: 0 }}>
            {items.map((item, index) => (
              <TimelineItem key={item.id}>
                <TimelineSeparator>
                  <TimelineDot color={STATUS[item.toStatus]?.color === 'secondary' ? 'grey' : STATUS[item.toStatus]?.color ?? 'primary'} />
                  {index < items.length - 1 ? <TimelineConnector /> : null}
                </TimelineSeparator>
                <TimelineContent sx={{ mt: 0, mb: theme => `${theme.spacing(index < items.length - 1 ? 3 : 0)} !important` }}>
                  <Box sx={{ mb: 1, display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 2 }}>
                    <Typography sx={{ fontWeight: 500 }} variant='body2'>
                      <LinkStyled href={`/sales/orders/preview/${item.orderId}`}>{item.number}</LinkStyled>{' '}
                      <Box component='span' sx={{ color: 'text.primary' }}>{describe(item)}</Box>
                    </Typography>
                    <Typography variant='caption' sx={{ color: 'text.disabled' }}>
                      {timeAgo(item.createdAt)}
                    </Typography>
                  </Box>
                  <Typography variant='caption' sx={{ color: 'text.secondary' }}>
                    {item.note || formatPKR(item.total)}
                  </Typography>
                </TimelineContent>
              </TimelineItem>
            ))}
          </Timeline>
        ) : (
          <Typography variant='body2' sx={{ color: 'text.secondary' }}>No order activity yet.</Typography>
        )}
      </CardContent>
    </Card>
  )
}

export default EcommerceActivityTimeline
