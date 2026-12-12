// Admin JWTs are signed with Node's own crypto (HS256) instead of the
// `jsonwebtoken` package: its dependency `buffer-equal-constant-time` reads
// `buffer.SlowBuffer`, which Node 25 removed, so the API routes crashed on load.
const crypto = require('crypto')

/** @typedef {{ id: string; email: string; role: string }} AdminUser */

const TOKEN_TTL_SECONDS = 8 * 60 * 60

const HEADER = base64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))

function base64url(input) {
  return Buffer.from(input).toString('base64url')
}

function hmac(data, secret) {
  return crypto.createHmac('sha256', secret).update(data).digest('base64url')
}

function safeEqual(a, b) {
  const bufA = Buffer.from(a)
  const bufB = Buffer.from(b)
  return bufA.length === bufB.length && crypto.timingSafeEqual(bufA, bufB)
}

/**
 * Returns true when the submitted password matches the stored API key.
 * @param {string} password
 * @param {string} apiKey
 * @returns {boolean}
 */
function verifyAdminPassword(password, apiKey) {
  if (!password || !apiKey) return false
  return safeEqual(String(password), String(apiKey))
}

/**
 * Signs a short-lived JWT for a verified admin user.
 * @param {AdminUser} user
 * @param {string} secret
 * @returns {string}
 */
function signAdminToken(user, secret) {
  const iat = Math.floor(Date.now() / 1000)
  const payload = base64url(
    JSON.stringify({ id: user.id, email: user.email, role: user.role, iat, exp: iat + TOKEN_TTL_SECONDS })
  )
  const unsigned = `${HEADER}.${payload}`
  return `${unsigned}.${hmac(unsigned, secret)}`
}

/**
 * Verifies and decodes an admin JWT. Returns null on any error.
 * @param {string} token
 * @param {string} secret
 * @returns {AdminUser | null}
 */
function verifyAdminToken(token, secret) {
  try {
    if (typeof token !== 'string' || !secret) return null
    const parts = token.split('.')
    if (parts.length !== 3) return null
    const [header, payload, signature] = parts

    const { alg } = JSON.parse(Buffer.from(header, 'base64url').toString('utf8'))
    if (alg !== 'HS256') return null
    if (!safeEqual(signature, hmac(`${header}.${payload}`, secret))) return null

    const claims = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'))
    if (typeof claims.exp === 'number' && claims.exp <= Math.floor(Date.now() / 1000)) return null
    if (claims && typeof claims === 'object' && claims.email) {
      return { id: claims.id, email: claims.email, role: claims.role }
    }
    return null
  } catch {
    return null
  }
}

module.exports = { verifyAdminPassword, signAdminToken, verifyAdminToken }
