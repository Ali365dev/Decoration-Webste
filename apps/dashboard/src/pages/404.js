// ** Component Imports
import ErrorPage from 'src/views/ErrorPage'

// ** Layout Import
import BlankLayout from 'src/@core/layouts/BlankLayout'

const Error404 = () => (
  <ErrorPage code='404' title='Page not found' text='The link may be old, or the page has moved.' />
)

Error404.getLayout = page => <BlankLayout>{page}</BlankLayout>

export default Error404
