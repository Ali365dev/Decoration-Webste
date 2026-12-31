// ** Demo Components Imports
import UserViewPage from 'src/views/apps/user/view/UserViewPage'

const CustomerView = () => <UserViewPage />

export const getStaticPaths = () => {
  return {
    paths: [{ params: { tab: 'overview' } }],
    fallback: false
  }
}

export const getStaticProps = () => ({ props: {} })

export default CustomerView
