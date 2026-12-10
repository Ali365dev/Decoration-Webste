// ** Next Import
import Link from 'next/link'

// ** MUI Imports
import Box from '@mui/material/Box'
import Card from '@mui/material/Card'
import Button from '@mui/material/Button'
import CardHeader from '@mui/material/CardHeader'
import Typography from '@mui/material/Typography'
import CardContent from '@mui/material/CardContent'

// ** Icon Imports
import Icon from 'src/@core/components/icon'

// ** Custom Components
import CustomChip from 'src/@core/components/mui/chip'
import CustomAvatar from 'src/@core/components/mui/avatar'

/** Live product sizes with five or fewer in stock, lowest first. */
const EcommerceLiveVisitors = ({ data }) => {
  const items = data.lowStock

  return (
    <Card>
      <CardHeader
        title='Low Stock'
        subheader={
          data.lowStockCount
            ? `${data.outOfStockCount} out of stock, ${data.lowStockCount - data.outOfStockCount} with 5 or fewer left`
            : 'Sizes with 5 or fewer left'
        }
        subheaderTypographyProps={{ sx: { lineHeight: 1.429 } }}
        titleTypographyProps={{ variant: 'h6' }}
        action={
          <Button size='small' component={Link} href='/inventory'>
            Inventory
          </Button>
        }
      />
      <CardContent>
        {items.length ? (
          <Box sx={{ display: 'grid', gap: 4 }}>
            {items.map(item => (
              <Box key={`${item.sku}-${item.variant}`} sx={{ display: 'flex', alignItems: 'center', gap: 3 }}>
                <CustomAvatar skin='light' variant='rounded' color={item.quantity <= 0 ? 'error' : 'warning'} sx={{ width: 38, height: 38 }}>
                  <Icon icon='mdi:package-variant' fontSize={20} />
                </CustomAvatar>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography variant='body2' noWrap sx={{ fontWeight: 600, color: 'text.primary' }}>
                    {item.title}
                  </Typography>
                  {item.variant && !/^default/i.test(item.variant) ? (
                    <Typography variant='caption' noWrap sx={{ display: 'block' }}>
                      {item.variant}
                    </Typography>
                  ) : null}
                </Box>
                <CustomChip
                  skin='light'
                  size='small'
                  color={item.quantity <= 0 ? 'error' : 'warning'}
                  label={item.quantity <= 0 ? 'Out of stock' : `${item.quantity} left`}
                  sx={{ height: 22, fontSize: '0.75rem', fontWeight: 500, flexShrink: 0 }}
                />
              </Box>
            ))}
          </Box>
        ) : (
          <Typography variant='body2' sx={{ color: 'text.secondary' }}>Every live size has more than 5 in stock.</Typography>
        )}
      </CardContent>
    </Card>
  )
}

export default EcommerceLiveVisitors
