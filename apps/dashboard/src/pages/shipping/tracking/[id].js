// ** Third Party Imports
import axios from 'axios'

// ** Demo Components Imports
import Tracking from 'src/views/shipping/Tracking'

const ShipmentTrackingPage = ({ id }) => {
  return <Tracking id={id} />
}

export const getStaticPaths = () => {
  return { paths: [], fallback: 'blocking' }
}

export const getStaticProps = ({ params }) => {
  return {
    props: {
      id: params?.id
    }
  }
}

export default ShipmentTrackingPage
