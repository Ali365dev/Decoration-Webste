import { verifyAdminToken } from '../../../lib/admin-auth'

/**
 * Proxy route: forwards /api/admin/* requests from the dashboard to the
 * storefront with the ADMIN_API_KEY header added. Only for signed-in admins: the key opens
 * every order and customer, so nothing is forwarded without a valid token from /api/auth/login.
 *
 * Set in Render environment (and apps/dashboard/.env.local for dev):
 *   ADMIN_API_KEY=<same value as in storefront env>
 *   STOREFRONT_URL=https://your-storefront.onrender.com  (prod)
 *                  http://127.0.0.1:3000                 (dev)
 */

export const config = { api: { bodyParser: false } }

export default async function handler(req, res) {
  const adminKey = process.env.ADMIN_API_KEY
  if (!adminKey) {
    return res.status(503).json({ error: 'ADMIN_API_KEY not set in dashboard env' })
  }

  const secret = process.env.NEXT_PUBLIC_JWT_SECRET
  if (!secret) return res.status(503).json({ error: 'Auth not configured' })

  const token = (req.headers.authorization ?? '').replace(/^Bearer /, '')
  if (!verifyAdminToken(token, secret)) {
    // The code tells the dashboard to show the login page; a 401 from the storefront has none.
    return res.status(401).json({ error: 'Sign in to continue', code: 'signin_required' })
  }

  const storefrontUrl = process.env.STOREFRONT_URL || 'http://127.0.0.1:3000'
  const path = req.query.path?.join('/') ?? ''
  const targetUrl = `${storefrontUrl}/api/admin/${path}${req.url.includes('?') ? '?' + req.url.split('?')[1] : ''}`

  // Read body for POST/PUT
  let body = undefined
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    body = await new Promise((resolve, reject) => {
      const chunks = []
      req.on('data', chunk => chunks.push(chunk))
      req.on('end', () => resolve(Buffer.concat(chunks)))
      req.on('error', reject)
    })
  }

  try {
    const response = await fetch(targetUrl, {
      method: req.method,
      headers: {
        'content-type': req.headers['content-type'] || 'application/json',
        'x-admin-key': adminKey,
      },
      body: body && body.length ? body : undefined,
    })

    const data = await response.json()
    res.status(response.status).json(data)
  } catch (err) {
    res.status(502).json({ error: 'Could not reach storefront', detail: err?.message })
  }
}
