export type UniverseSymbol = {
  symbol: string;
  name: string;
  sector: string;
};

// Curated list of ~200 liquid U.S. stocks across sectors.
// Kept compact so screener scans complete in ~5-10s during dev.
export const UNIVERSE: UniverseSymbol[] = [
  // Mega-cap tech
  { symbol: "AAPL", name: "Apple Inc.", sector: "Technology" },
  { symbol: "MSFT", name: "Microsoft Corporation", sector: "Technology" },
  { symbol: "GOOGL", name: "Alphabet Inc. Class A", sector: "Communication" },
  { symbol: "GOOG", name: "Alphabet Inc. Class C", sector: "Communication" },
  { symbol: "AMZN", name: "Amazon.com Inc.", sector: "Consumer Discretionary" },
  { symbol: "META", name: "Meta Platforms Inc.", sector: "Communication" },
  { symbol: "NVDA", name: "NVIDIA Corporation", sector: "Technology" },
  { symbol: "TSLA", name: "Tesla Inc.", sector: "Consumer Discretionary" },
  { symbol: "AVGO", name: "Broadcom Inc.", sector: "Technology" },
  { symbol: "ORCL", name: "Oracle Corporation", sector: "Technology" },
  { symbol: "CRM", name: "Salesforce Inc.", sector: "Technology" },
  { symbol: "ADBE", name: "Adobe Inc.", sector: "Technology" },
  { symbol: "NFLX", name: "Netflix Inc.", sector: "Communication" },
  { symbol: "CSCO", name: "Cisco Systems Inc.", sector: "Technology" },
  { symbol: "INTC", name: "Intel Corporation", sector: "Technology" },
  { symbol: "AMD", name: "Advanced Micro Devices", sector: "Technology" },
  { symbol: "QCOM", name: "Qualcomm Incorporated", sector: "Technology" },
  { symbol: "TXN", name: "Texas Instruments", sector: "Technology" },
  { symbol: "IBM", name: "IBM Corporation", sector: "Technology" },
  { symbol: "NOW", name: "ServiceNow Inc.", sector: "Technology" },
  { symbol: "INTU", name: "Intuit Inc.", sector: "Technology" },
  { symbol: "AMAT", name: "Applied Materials", sector: "Technology" },
  { symbol: "MU", name: "Micron Technology", sector: "Technology" },
  { symbol: "LRCX", name: "Lam Research", sector: "Technology" },
  { symbol: "KLAC", name: "KLA Corporation", sector: "Technology" },
  { symbol: "ASML", name: "ASML Holding", sector: "Technology" },
  { symbol: "ARM", name: "Arm Holdings", sector: "Technology" },
  { symbol: "PANW", name: "Palo Alto Networks", sector: "Technology" },
  { symbol: "CRWD", name: "CrowdStrike Holdings", sector: "Technology" },
  { symbol: "SNOW", name: "Snowflake Inc.", sector: "Technology" },
  { symbol: "PLTR", name: "Palantir Technologies", sector: "Technology" },
  { symbol: "MDB", name: "MongoDB Inc.", sector: "Technology" },
  { symbol: "DDOG", name: "Datadog Inc.", sector: "Technology" },
  { symbol: "NET", name: "Cloudflare Inc.", sector: "Technology" },
  { symbol: "ZS", name: "Zscaler Inc.", sector: "Technology" },
  { symbol: "SMCI", name: "Super Micro Computer", sector: "Technology" },
  { symbol: "ANET", name: "Arista Networks", sector: "Technology" },
  { symbol: "MRVL", name: "Marvell Technology", sector: "Technology" },
  { symbol: "ON", name: "ON Semiconductor", sector: "Technology" },
  { symbol: "SHOP", name: "Shopify Inc.", sector: "Technology" },
  { symbol: "UBER", name: "Uber Technologies", sector: "Industrials" },
  { symbol: "ABNB", name: "Airbnb Inc.", sector: "Consumer Discretionary" },
  { symbol: "DASH", name: "DoorDash Inc.", sector: "Consumer Discretionary" },

  // Financials
  { symbol: "JPM", name: "JPMorgan Chase", sector: "Financials" },
  { symbol: "BAC", name: "Bank of America", sector: "Financials" },
  { symbol: "WFC", name: "Wells Fargo", sector: "Financials" },
  { symbol: "GS", name: "Goldman Sachs", sector: "Financials" },
  { symbol: "MS", name: "Morgan Stanley", sector: "Financials" },
  { symbol: "C", name: "Citigroup", sector: "Financials" },
  { symbol: "BLK", name: "BlackRock", sector: "Financials" },
  { symbol: "SCHW", name: "Charles Schwab", sector: "Financials" },
  { symbol: "AXP", name: "American Express", sector: "Financials" },
  { symbol: "V", name: "Visa Inc.", sector: "Financials" },
  { symbol: "MA", name: "Mastercard Inc.", sector: "Financials" },
  { symbol: "PYPL", name: "PayPal Holdings", sector: "Financials" },
  { symbol: "COIN", name: "Coinbase Global", sector: "Financials" },
  { symbol: "HOOD", name: "Robinhood Markets", sector: "Financials" },
  { symbol: "SOFI", name: "SoFi Technologies", sector: "Financials" },
  { symbol: "SQ", name: "Block Inc.", sector: "Financials" },

  // Healthcare
  { symbol: "JNJ", name: "Johnson & Johnson", sector: "Healthcare" },
  { symbol: "LLY", name: "Eli Lilly", sector: "Healthcare" },
  { symbol: "UNH", name: "UnitedHealth Group", sector: "Healthcare" },
  { symbol: "PFE", name: "Pfizer Inc.", sector: "Healthcare" },
  { symbol: "MRK", name: "Merck & Co.", sector: "Healthcare" },
  { symbol: "ABBV", name: "AbbVie Inc.", sector: "Healthcare" },
  { symbol: "TMO", name: "Thermo Fisher Scientific", sector: "Healthcare" },
  { symbol: "ABT", name: "Abbott Laboratories", sector: "Healthcare" },
  { symbol: "DHR", name: "Danaher Corporation", sector: "Healthcare" },
  { symbol: "AMGN", name: "Amgen Inc.", sector: "Healthcare" },
  { symbol: "GILD", name: "Gilead Sciences", sector: "Healthcare" },
  { symbol: "BMY", name: "Bristol-Myers Squibb", sector: "Healthcare" },
  { symbol: "CVS", name: "CVS Health", sector: "Healthcare" },
  { symbol: "ISRG", name: "Intuitive Surgical", sector: "Healthcare" },
  { symbol: "MDT", name: "Medtronic plc", sector: "Healthcare" },
  { symbol: "REGN", name: "Regeneron Pharmaceuticals", sector: "Healthcare" },
  { symbol: "VRTX", name: "Vertex Pharmaceuticals", sector: "Healthcare" },
  { symbol: "MRNA", name: "Moderna Inc.", sector: "Healthcare" },

  // Consumer
  { symbol: "WMT", name: "Walmart Inc.", sector: "Consumer Staples" },
  { symbol: "COST", name: "Costco Wholesale", sector: "Consumer Staples" },
  { symbol: "PG", name: "Procter & Gamble", sector: "Consumer Staples" },
  { symbol: "KO", name: "Coca-Cola", sector: "Consumer Staples" },
  { symbol: "PEP", name: "PepsiCo", sector: "Consumer Staples" },
  { symbol: "MCD", name: "McDonald's", sector: "Consumer Discretionary" },
  { symbol: "SBUX", name: "Starbucks", sector: "Consumer Discretionary" },
  { symbol: "NKE", name: "Nike Inc.", sector: "Consumer Discretionary" },
  { symbol: "HD", name: "Home Depot", sector: "Consumer Discretionary" },
  { symbol: "LOW", name: "Lowe's Companies", sector: "Consumer Discretionary" },
  { symbol: "TGT", name: "Target Corporation", sector: "Consumer Discretionary" },
  { symbol: "BKNG", name: "Booking Holdings", sector: "Consumer Discretionary" },
  { symbol: "DIS", name: "Walt Disney", sector: "Communication" },
  { symbol: "CMCSA", name: "Comcast Corporation", sector: "Communication" },
  { symbol: "T", name: "AT&T Inc.", sector: "Communication" },
  { symbol: "VZ", name: "Verizon Communications", sector: "Communication" },
  { symbol: "TMUS", name: "T-Mobile US", sector: "Communication" },
  { symbol: "EA", name: "Electronic Arts", sector: "Communication" },
  { symbol: "TTWO", name: "Take-Two Interactive", sector: "Communication" },
  { symbol: "RBLX", name: "Roblox Corporation", sector: "Communication" },
  { symbol: "SPOT", name: "Spotify Technology", sector: "Communication" },

  // Energy
  { symbol: "XOM", name: "Exxon Mobil", sector: "Energy" },
  { symbol: "CVX", name: "Chevron Corporation", sector: "Energy" },
  { symbol: "COP", name: "ConocoPhillips", sector: "Energy" },
  { symbol: "SLB", name: "Schlumberger", sector: "Energy" },
  { symbol: "EOG", name: "EOG Resources", sector: "Energy" },
  { symbol: "MPC", name: "Marathon Petroleum", sector: "Energy" },
  { symbol: "PSX", name: "Phillips 66", sector: "Energy" },
  { symbol: "OXY", name: "Occidental Petroleum", sector: "Energy" },

  // Industrials
  { symbol: "BA", name: "Boeing Company", sector: "Industrials" },
  { symbol: "CAT", name: "Caterpillar Inc.", sector: "Industrials" },
  { symbol: "DE", name: "Deere & Company", sector: "Industrials" },
  { symbol: "GE", name: "General Electric", sector: "Industrials" },
  { symbol: "HON", name: "Honeywell International", sector: "Industrials" },
  { symbol: "RTX", name: "RTX Corporation", sector: "Industrials" },
  { symbol: "LMT", name: "Lockheed Martin", sector: "Industrials" },
  { symbol: "UPS", name: "United Parcel Service", sector: "Industrials" },
  { symbol: "FDX", name: "FedEx Corporation", sector: "Industrials" },
  { symbol: "MMM", name: "3M Company", sector: "Industrials" },
  { symbol: "UNP", name: "Union Pacific", sector: "Industrials" },
  { symbol: "CSX", name: "CSX Corporation", sector: "Industrials" },
  { symbol: "DAL", name: "Delta Air Lines", sector: "Industrials" },
  { symbol: "UAL", name: "United Airlines", sector: "Industrials" },
  { symbol: "AAL", name: "American Airlines", sector: "Industrials" },

  // EV / Mobility
  { symbol: "RIVN", name: "Rivian Automotive", sector: "Consumer Discretionary" },
  { symbol: "LCID", name: "Lucid Group", sector: "Consumer Discretionary" },
  { symbol: "NIO", name: "NIO Inc.", sector: "Consumer Discretionary" },
  { symbol: "F", name: "Ford Motor", sector: "Consumer Discretionary" },
  { symbol: "GM", name: "General Motors", sector: "Consumer Discretionary" },

  // Crypto / Mining
  { symbol: "MSTR", name: "MicroStrategy", sector: "Technology" },
  { symbol: "MARA", name: "Marathon Digital", sector: "Technology" },
  { symbol: "RIOT", name: "Riot Platforms", sector: "Technology" },
  { symbol: "CLSK", name: "CleanSpark", sector: "Technology" },

  // Materials / Real Estate / Utilities (sparse — low day-trade interest)
  { symbol: "LIN", name: "Linde plc", sector: "Materials" },
  { symbol: "FCX", name: "Freeport-McMoRan", sector: "Materials" },
  { symbol: "NEM", name: "Newmont Corporation", sector: "Materials" },
  { symbol: "AMT", name: "American Tower", sector: "Real Estate" },
  { symbol: "PLD", name: "Prologis Inc.", sector: "Real Estate" },
  { symbol: "NEE", name: "NextEra Energy", sector: "Utilities" },
  { symbol: "DUK", name: "Duke Energy", sector: "Utilities" },

  // Meme / retail favorites
  { symbol: "GME", name: "GameStop Corp.", sector: "Consumer Discretionary" },
  { symbol: "AMC", name: "AMC Entertainment", sector: "Communication" },
  { symbol: "BB", name: "BlackBerry Limited", sector: "Technology" },

  // High-momentum names
  { symbol: "TSM", name: "Taiwan Semiconductor", sector: "Technology" },
  { symbol: "BABA", name: "Alibaba Group", sector: "Consumer Discretionary" },
  { symbol: "PDD", name: "PDD Holdings", sector: "Consumer Discretionary" },
  { symbol: "JD", name: "JD.com Inc.", sector: "Consumer Discretionary" },
];

export const SYMBOL_MAP: Record<string, UniverseSymbol> = Object.fromEntries(
  UNIVERSE.map((u) => [u.symbol, u]),
);

// Day-trading focus: high ATR%, high volume, retail-favorite names.
export const DAY_TRADE_FOCUS: string[] = [
  "NVDA", "TSLA", "AMD", "META", "AAPL", "MSFT", "AMZN", "GOOGL", "NFLX",
  "AVGO", "MU", "MRVL", "ARM", "SMCI", "PLTR", "SNOW", "CRWD", "PANW", "NET",
  "SHOP", "UBER", "ABNB", "COIN", "HOOD", "SOFI", "SQ", "PYPL", "MSTR",
  "MARA", "RIOT", "CLSK", "RIVN", "LCID", "NIO", "F", "GM", "BABA", "PDD",
  "GME", "AMC", "BB", "DIS", "BA", "BAC", "WFC", "JPM", "DAL", "UAL", "AAL",
  "ORCL", "INTC", "QCOM", "TSM", "DDOG", "MDB", "ZS", "ANET", "ON", "SPOT",
  "RBLX", "DASH", "MRNA", "OXY", "FCX", "NEM",
];

// Swing-trading focus: trending large-caps + select mid-caps.
export const SWING_FOCUS: string[] = [
  ...UNIVERSE.map((u) => u.symbol),
];

export const INDEX_ETFS = ["SPY", "QQQ", "DIA", "IWM"];
export const VIX_SYMBOL = "^VIX";
