// Vercel serverless function: stock name/symbol suggestions (typo-tolerant, no API key needed).
export default async function handler(req, res) {
  const q = String(req.query.q || '').trim().slice(0, 40);
  if (!q) return res.status(200).json({ quotes: [] });
  try {
    const url = `https://query1.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(q)}&quotesCount=8&newsCount=0&listsCount=0`;
    const r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
    if (!r.ok) return res.status(r.status).json({ error: 'Upstream error' });
    const data = await r.json();
    res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=120');
    return res.status(200).json({ quotes: data.quotes || [] });
  } catch (e) {
    return res.status(502).json({ error: 'Fetch failed' });
  }
}
