// ** Component Imports
import ErrorPage from 'src/views/ErrorPage'

// ** Layout Import
import BlankLayout from 'src/@core/layouts/BlankLayout'

const Error401 = () => (
  <ErrorPage code='401' title='You can’t open this page' text='Your account does not have access to it.' />
)

Error401.getLayout = page => <BlankLayout>{page}</BlankLayout>

export default Error401
