// ** MUI Imports
import Box from '@mui/material/Box'
import Card from '@mui/material/Card'
import Avatar from '@mui/material/Avatar'
import Typography from '@mui/material/Typography'
import CardHeader from '@mui/material/CardHeader'
import CardContent from '@mui/material/CardContent'

// ** Icon Imports
import Icon from 'src/@core/components/icon'

// ** Custom Components
import CustomChip from 'src/@core/components/mui/chip'

// ** Utils
import { shortPKR } from 'src/views/dashboards/ecommerce/dashboardUtils'

const headingSx = {
  lineHeight: 2,
  fontWeight: 500,
  fontSize: '0.75rem',
  letterSpacing: '0.17px',
  textTransform: 'uppercase'
}

/** Best-selling products by revenue over the last 90 days. */
const AnalyticsProjectStatistics = ({ data }) => {
  const products = data.topProducts.slice(0, 5)

  return (
    <Card>
      <CardHeader title='Top Products' subheader='By sales, last 90 days' subheaderTypographyProps={{ sx: { lineHeight: 1.429 } }} />
      <CardContent>
        {products.length ? (
          <>
            <Box sx={{ mb: 4, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <Typography sx={headingSx}>Product</Typography>
              <Typography sx={headingSx}>Sales</Typography>
            </Box>
            {products.map((item, index) => (
              <Box
                key={item.title}
                sx={{ display: 'flex', alignItems: 'center', mb: index !== products.length - 1 ? [4, 4, 5] : undefined }}
              >
                <Avatar variant='rounded' src={item.imageUrl ?? undefined} sx={{ mr: 3, width: 46, height: 46, backgroundColor: 'background.default' }}>
                  <Icon icon='mdi:image-outline' />
                </Avatar>
                <Box sx={{ width: '100%', minWidth: 0, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2 }}>
                  <Box sx={{ minWidth: 0, display: 'flex', flexDirection: 'column' }}>
                    <Typography variant='body2' noWrap sx={{ mb: 0.5, fontWeight: 600, color: 'text.primary' }}>
                      {item.title}
                    </Typography>
                    <Typography variant='caption'>{item.quantity} sold</Typography>
                  </Box>
                  <CustomChip
                    skin='light'
                    size='small'
                    color='primary'
                    label={shortPKR(item.revenue)}
                    sx={{ height: 20, fontSize: '0.75rem', fontWeight: 500, flexShrink: 0 }}
                  />
                </Box>
              </Box>
            ))}
          </>
        ) : (
          <Typography variant='body2' sx={{ color: 'text.secondary' }}>No sales in the last 90 days.</Typography>
        )}
      </CardContent>
    </Card>
  )
}

export default AnalyticsProjectStatistics
