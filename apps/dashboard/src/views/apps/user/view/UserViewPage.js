// ** React Imports
import { useState, useEffect } from 'react'

// ** Next Import
import Link from 'next/link'
import { useRouter } from 'next/router'

// ** MUI Imports
import Box from '@mui/material/Box'
import Grid from '@mui/material/Grid'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'

// ** Services Import
import { getCustomerById } from 'src/services/customers'

// ** Demo Components Imports
import UserViewLeft from 'src/views/apps/user/view/UserViewLeft'
import UserViewOverview from 'src/views/apps/user/view/UserViewOverview'

const UserView = () => {
  // ** Router - the customer is selected via ?id= so this one static page
  // ** serves every customer's detail view, same pattern as the Orders status filter
  const router = useRouter()
  const { id } = router.query

  // ** State
  const [customer, setCustomer] = useState(null)
  const [problem, setProblem] = useState(null)

  const fetchCustomer = () => {
    setCustomer(null)
    setProblem(null)
    if (!router.isReady) return
    if (!id) {
      setProblem('missing')

      return
    }
    getCustomerById(id)
      .then(setCustomer)
      .catch(err => setProblem(err?.response?.status === 404 ? 'missing' : 'failed'))
  }

  useEffect(() => {
    fetchCustomer()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router.isReady, id])

  if (problem) {
    return (
      <Alert
        severity='error'
        action={
          problem === 'failed' ? (
            <Button color='inherit' size='small' onClick={fetchCustomer}>
              Try again
            </Button>
          ) : null
        }
      >
        {problem === 'missing' ? 'This customer was not found.' : 'Could not load this customer.'}{' '}
        <Link href='/customers'>Back to customers</Link>
      </Alert>
    )
  }

  if (!customer) {
    return (
      <Box sx={{ py: 20, display: 'flex', justifyContent: 'center' }}>
        <CircularProgress />
      </Box>
    )
  }

  return (
    <Grid container spacing={6}>
      <Grid item xs={12} md={5} lg={4}>
        <UserViewLeft customer={customer} />
      </Grid>
      <Grid item xs={12} md={7} lg={8}>
        <UserViewOverview customer={customer} />
      </Grid>
    </Grid>
  )
}

export default UserView
