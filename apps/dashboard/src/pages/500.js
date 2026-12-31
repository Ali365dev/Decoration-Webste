// ** Component Imports
import ErrorPage from 'src/views/ErrorPage'

// ** Layout Import
import BlankLayout from 'src/@core/layouts/BlankLayout'

const Error500 = () => <ErrorPage code='500' title='Something went wrong' text='Please try again in a moment.' />

Error500.getLayout = page => <BlankLayout>{page}</BlankLayout>

export default Error500
