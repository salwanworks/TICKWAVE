// Vercel serverless function: proxies Yahoo Finance so the browser can read it (no API key needed).
export default async function handler(req, res) {
  const symbol = String(req.query.symbol || '');
  if (!/^[A-Za-z0-9.^&=-]{1,20}$/.test(symbol)) {
    return res.status(400).json({ error: 'Invalid symbol' });
  }
  try {
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?interval=5m&range=1d`;
    const r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
    if (!r.ok) return res.status(r.status).json({ error: 'Upstream error' });
    const data = await r.json();
    res.setHeader('Cache-Control', 's-maxage=10, stale-while-revalidate=20');
    return res.status(200).json(data);
  } catch (e) {
    return res.status(502).json({ error: 'Fetch failed' });
  }
}
