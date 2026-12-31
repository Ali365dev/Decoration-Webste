// ** Next Import
import Link from 'next/link'

// ** MUI Imports
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'

// ** Brand
import { Monogram } from 'src/layouts/components/BrandMark'

const ErrorPage = ({ code, title, text }) => (
  <Box className='content-center'>
    <Box sx={{ p: 5, display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
      <Monogram size={48} />
      <Typography sx={{ mt: 6, color: 'text.secondary' }}>{code}</Typography>
      <Typography variant='h5' component='h1' sx={{ mt: 1, mb: 2 }}>
        {title}
      </Typography>
      <Typography sx={{ mb: 6, color: 'text.secondary' }}>{text}</Typography>
      <Button href='/dashboards/ecommerce' component={Link} variant='contained'>
        Back to dashboard
      </Button>
    </Box>
  </Box>
)

export default ErrorPage
