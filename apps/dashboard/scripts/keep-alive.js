// Pings both services every 14 minutes to prevent Render free tier sleep.
// Runs as a background process alongside the Next.js server.
// Set STOREFRONT_URL and DASHBOARD_URL in Render environment variables.

const INTERVAL_MS = 14 * 60 * 1000;

const urls = [
  process.env.STOREFRONT_URL && `${process.env.STOREFRONT_URL}/api/ping`,
  process.env.DASHBOARD_URL && `${process.env.DASHBOARD_URL}/api/ping`,
].filter(Boolean);

if (urls.length === 0) {
  console.log("[keep-alive] No URLs configured — set STOREFRONT_URL / DASHBOARD_URL");
  process.exit(0);
}

async function ping() {
  for (const url of urls) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(10000) });
      console.log(`[keep-alive] ${url} → ${res.status}`);
    } catch (err) {
      console.error(`[keep-alive] ${url} failed:`, err.message);
    }
  }
}

ping();
setInterval(ping, INTERVAL_MS);
console.log(`[keep-alive] Pinging ${urls.join(", ")} every 14 min`);
