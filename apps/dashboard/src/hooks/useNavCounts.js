// ** React Imports
import { useEffect, useState } from 'react'

// ** Next Import
import { useRouter } from 'next/router'

// ** Third Party
import axios from 'axios'

const REFRESH_MS = 60 * 1000

/**
 * Counts of work waiting (pending orders, payments to verify, reviews to approve) for the sidebar.
 * Refreshes after each page change and once a minute while the tab is visible; failures keep the last counts.
 */
const useNavCounts = () => {
  const router = useRouter()
  const [counts, setCounts] = useState({})

  useEffect(() => {
    let alive = true

    const load = () => {
      if (document.visibilityState !== 'visible') return
      axios
        .get('/api/admin/nav-counts')
        .then(res => {
          if (alive && res.data && !res.data.error) setCounts(res.data)
        })
        .catch(() => {})
    }

    load()
    const timer = setInterval(load, REFRESH_MS)

    return () => {
      alive = false
      clearInterval(timer)
    }
  }, [router.asPath])

  return counts
}

export default useNavCounts
