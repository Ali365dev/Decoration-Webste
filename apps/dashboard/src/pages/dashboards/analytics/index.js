// The Analytics page was merged into the store dashboard; old links land there.
import { useEffect } from 'react'
import { useRouter } from 'next/router'

const AnalyticsRedirect = () => {
  const router = useRouter()

  useEffect(() => {
    router.replace('/dashboards/ecommerce')
  }, [router])

  return null
}

export default AnalyticsRedirect
