export interface Term {
  term: string;
  meaning: string;
}

/** Every trading word the portal uses, in one line each. Alphabetical. */
export const GLOSSARY: Term[] = [
  { term: "ATR", meaning: "Average size of recent candles. Used to set a stop that fits the volatility." },
  { term: "Break of structure (BOS)", meaning: "A candle close beyond the last swing high or low." },
  { term: "Candle", meaning: "One bar of price: where it opened, its high, its low, where it closed." },
  { term: "CVD", meaning: "Running total of market buys minus market sells. Shows who is more aggressive." },
  { term: "Edge (expectancy)", meaning: "The average result of one trade, measured in R, over many trades." },
  { term: "EMA", meaning: "A moving average of price that gives more weight to recent candles." },
  { term: "Fair value gap (FVG)", meaning: "A gap left by a very fast move. Price often returns to fill it." },
  { term: "Floor and ceiling", meaning: "Support and resistance. Prices where buyers or sellers stepped in before." },
  { term: "Funding rate", meaning: "A small fee paid between buyers and sellers of futures every eight hours." },
  { term: "Higher high, higher low", meaning: "Tops and bottoms that keep rising. Together they make an uptrend." },
  { term: "Leverage", meaning: "Borrowed size. It multiplies both the profit and the loss." },
  { term: "Limit order", meaning: "An order that waits at your price and fills only if price gets there." },
  { term: "Liquidation", meaning: "The exchange force-closing a leveraged trade that ran out of margin." },
  { term: "Liquidity", meaning: "Orders waiting at a price. Stop-losses bunch above tops and below bottoms." },
  { term: "Long and short", meaning: "Long is a buy that profits when price rises. Short is a sell that profits when it falls." },
  { term: "Lower high, lower low", meaning: "Tops and bottoms that keep falling. Together they make a downtrend." },
  { term: "Market order", meaning: "An order that fills right now, at the best price available." },
  { term: "Open interest", meaning: "The total of futures positions still open. Rising means new money is entering." },
  { term: "Order block", meaning: "The last candle before a strong move. Price often reacts there again." },
  { term: "R", meaning: "Your risk on one trade. A 2R win earned twice what you risked." },
  { term: "Risk to reward", meaning: "Distance to the target compared with distance to the stop." },
  { term: "Slippage", meaning: "Getting a worse fill than expected because price moved or the book was thin." },
  { term: "Stop-loss", meaning: "An order that closes the trade at the price where your idea is proven wrong." },
  { term: "Sweep", meaning: "A quick push through a level that triggers stop-losses, then reverses." },
  { term: "VWAP", meaning: "The average price paid today, weighted by volume. A fair-price line." },
];
