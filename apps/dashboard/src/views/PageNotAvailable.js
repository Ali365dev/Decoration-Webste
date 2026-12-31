// ** Next Import
import Link from 'next/link'

// ** MUI Imports
import Card from '@mui/material/Card'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import CardContent from '@mui/material/CardContent'

/** Shown in place of a page that has no real shop data behind it yet. */
const PageNotAvailable = () => (
  <Card>
    <CardContent sx={{ py: 16, textAlign: 'center' }}>
      <Typography variant='h5' component='h1' sx={{ mb: 2 }}>
        This page is not available yet
      </Typography>
      <Typography sx={{ mb: 6, color: 'text.secondary' }}>It is not connected to your shop’s data.</Typography>
      <Button component={Link} href='/dashboards/ecommerce' variant='contained'>
        Back to dashboard
      </Button>
    </CardContent>
  </Card>
)

export default PageNotAvailable
