
export default async function handler(req, res) {
  try {
    const query = String(req.query.q || "").trim();

    if (query.length < 2) {
      return res.status(200).json({ quotes: [] });
    }

    const url = new URL(
      "https://query1.finance.yahoo.com/v1/finance/search"
    );

    url.searchParams.set("q", query);
    url.searchParams.set("quotesCount", "10");
    url.searchParams.set("newsCount", "0");

    const response = await fetch(url, {
      headers: { "User-Agent": "Mozilla/5.0" }
    });

    if (!response.ok) {
      return res.status(response.status).json({
        error: "Stock search failed"
      });
    }

    const data = await response.json();

    const quotes = (data.quotes || [])
      .filter(item =>
        item.symbol &&
        ["EQUITY", "INDEX", "ETF"].includes(item.quoteType)
      )
      .map(item => ({
        symbol: item.symbol,
        shortname: item.shortname || item.longname || item.symbol,
        longname: item.longname || "",
        exchDisp: item.exchDisp || item.exchange || "",
        quoteType: item.quoteType
      }));

    return res
      .setHeader("Cache-Control", "s-maxage=60, stale-while-revalidate=120")
      .status(200)
      .json({ quotes });

  } catch (error) {
    console.error("Search API error:", error);

    return res.status(500).json({
      error: "Internal server error",
      quotes: []
    });
  }
}
