
const PERIODS = {
  "1D":  { range: "1d",  interval: "5m" },
  "5D":  { range: "5d",  interval: "15m" },
  "1M":  { range: "1mo", interval: "1d" },
  "6M":  { range: "6mo", interval: "1d" },
  "YTD": { range: "ytd", interval: "1d" },
  "1Y":  { range: "1y",  interval: "1d" },
  "5Y":  { range: "5y",  interval: "1wk" },
  "MAX": { range: "max", interval: "1mo" }
};

export default async function handler(req, res) {
  try {
    const symbol = String(req.query.symbol || "").trim();
    const period = String(req.query.period || "1D").toUpperCase();

    if (!symbol) {
      return res.status(400).json({ error: "Missing stock symbol" });
    }

    if (!PERIODS[period]) {
      return res.status(400).json({ error: "Invalid period" });
    }

    const { range, interval } = PERIODS[period];

    const url = new URL(
      `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}`
    );

    url.searchParams.set("range", range);
    url.searchParams.set("interval", interval);
    url.searchParams.set("events", "div,splits");

    const response = await fetch(url, {
      headers: { "User-Agent": "Mozilla/5.0" }
    });

    if (!response.ok) {
      return res.status(response.status).json({
        error: "Yahoo Finance request failed"
      });
    }

    const json = await response.json();
    const result = json?.chart?.result?.[0];

    if (!result) {
      return res.status(404).json({
        error: json?.chart?.error?.description || "No stock data found"
      });
    }

    const meta = result.meta || {};
    const quote = result.indicators?.quote?.[0] || {};
    const timestamps = result.timestamp || [];

    const points = timestamps
      .map((time, i) => ({
        time,
        price: quote.close?.[i] ?? null
      }))
      .filter(p =>
        Number.isFinite(p.time) &&
        Number.isFinite(p.price)
      );

    if (!points.length) {
      return res.status(404).json({ error: "No price history available" });
    }

    return res
      .setHeader("Cache-Control", "s-maxage=10, stale-while-revalidate=20")
      .status(200)
      .json({
        symbol: meta.symbol || symbol,
        name: meta.shortName || meta.longName || symbol,
        currency: meta.currency || "",
        price: meta.regularMarketPrice ?? points.at(-1).price,
        previousClose: meta.chartPreviousClose ?? meta.previousClose ?? null,
        dayHigh: meta.regularMarketDayHigh ?? null,
        dayLow: meta.regularMarketDayLow ?? null,
        period,
        points
      });

  } catch (error) {
    console.error("Quote API error:", error);

    return res.status(500).json({
      error: "Internal server error"
    });
  }
}
