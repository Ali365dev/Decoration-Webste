export default function handler(req, res) {
  res.status(200).json({
    hasAdminKey: !!process.env.ADMIN_API_KEY,
    storefrontUrl: process.env.STOREFRONT_URL || '(not set)',
    nodeEnv: process.env.NODE_ENV,
  })
}
