// Sends the signed-in admin's token with every dashboard data request.
import axios from 'axios'
import authConfig from '../configs/auth'

// Kept in memory too, so signing in without "Remember Me" works until the tab is closed or reloaded.
let currentToken = null

export const setSessionToken = token => {
  currentToken = token
}

const isDataRequest = url => typeof url === 'string' && url.startsWith('/api/admin/')

/** Adds the token to data requests, and calls onSignedOut when the server says the sign-in has ended. */
export const startSession = onSignedOut => {
  const onRequest = axios.interceptors.request.use(config => {
    const token = currentToken || window.localStorage.getItem(authConfig.storageTokenKeyName)
    if (token && isDataRequest(config.url)) config.headers.Authorization = `Bearer ${token}`

    return config
  })

  const onResponse = axios.interceptors.response.use(undefined, error => {
    if (error?.response?.status === 401 && error.response.data?.code === 'signin_required') onSignedOut()

    return Promise.reject(error)
  })

  return () => {
    axios.interceptors.request.eject(onRequest)
    axios.interceptors.response.eject(onResponse)
  }
}
