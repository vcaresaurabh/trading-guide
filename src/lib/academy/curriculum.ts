export interface LevelInfo {
  n: number;
  name: string;
  minutes: number;
  /** Completes the sentence "After this level you can ...". */
  goal: string;
  lessons: string[];
}

/** The full Academy: 8 levels, 64 lessons. Lesson ids are "<level>-<position>", for example "2-4". */
export const LEVELS: LevelInfo[] = [
  {
    n: 1,
    name: "Foundations",
    minutes: 70,
    goal: "place any order type, explain leverage, and work out where a trade gets liquidated.",
    lessons: [
      "What a market is: buyers, sellers, price",
      "Spot and perpetual futures",
      "Reading a candle: open, high, low, close",
      "Timeframes, from 1m to 1D",
      "Order types: market, limit, stop",
      "Long and short: profit both ways",
      "Leverage and margin, without the hype",
      "Liquidation: how accounts get wiped",
      "Fees, funding and slippage",
    ],
  },
  {
    n: 2,
    name: "Price action",
    minutes: 75,
    goal: "tell the trend on any chart and mark the floors and ceilings that matter.",
    lessons: [
      "What a candle tells you",
      "Wicks and bodies",
      "Swing highs and swing lows",
      "Higher highs and higher lows",
      "Break of structure",
      "Floors and ceilings (support, resistance)",
      "Trendlines and channels",
      "Ranges: when price goes sideways",
      "Level test: read 10 charts",
    ],
  },
  {
    n: 3,
    name: "Indicators",
    minutes: 65,
    goal: "use four tools to confirm what price is already telling you, and ignore the rest.",
    lessons: [
      "What indicators can and cannot do",
      "Moving averages: EMA 20, 50, 200",
      "VWAP: the day's fair price",
      "RSI: momentum and divergence",
      "ATR: sizing stops to volatility",
      "Volume: is the move real?",
      "Bollinger Bands and squeezes",
      "Combining two tools without clutter",
    ],
  },
  {
    n: 4,
    name: "Liquidity and smart money",
    minutes: 80,
    goal: "see where stop-losses are sitting and why price so often goes there first.",
    lessons: [
      "Where stop-losses sit, and why",
      "Equal highs and lows: liquidity pools",
      "Liquidity sweeps (stop hunts)",
      "Fair value gaps",
      "Order blocks: supply and demand",
      "Change of character",
      "Premium and discount in a range",
      "Session highs and lows",
      "A full sweep-and-reverse trade",
    ],
  },
  {
    n: 5,
    name: "Funding, open interest, liquidations",
    minutes: 60,
    goal: "read what leveraged traders are doing behind the price, and when the crowd is trapped.",
    lessons: [
      "Funding rate: who pays whom",
      "Open interest: money in, money out",
      "Price plus open interest: four cases",
      "Liquidations and cascades",
      "Long/short ratio and the crowd",
      "Order book and CVD",
      "Fear and greed, news, the calendar",
    ],
  },
  {
    n: 6,
    name: "Risk and position size",
    minutes: 65,
    goal: "size every trade so that no single loss, or losing streak, can hurt the account.",
    lessons: [
      "The 1% rule",
      "Where a stop-loss belongs",
      "Position size from risk, not feel",
      "Risk to reward and break-even",
      "Daily loss limit: when to stop",
      "Leverage is a tool, size is the risk",
      "Scaling out, moving to break-even",
      "BTC, ETH and SOL move together",
    ],
  },
  {
    n: 7,
    name: "Psychology",
    minutes: 45,
    goal: "name the habit that is costing you money and follow a routine that stops it.",
    lessons: [
      "Why beginners lose: the usual pattern",
      "FOMO and chasing price",
      "Revenge trading after a loss",
      "Moving the stop: the costliest habit",
      "A routine and a checklist",
      "Reviewing trades without ego",
    ],
  },
  {
    n: 8,
    name: "Quant basics: testing a rule",
    minutes: 70,
    goal: "turn an idea into a rule, test it on past data, and tell a real edge from a lucky one.",
    lessons: [
      "What an edge is: expectancy",
      "Win rate against reward",
      "A rule a computer could follow",
      "Backtesting, honest and dishonest",
      "Overfitting: great tests, bad results",
      "Sample size and losing streaks",
      "Equity curves and drawdown",
      "From paper to small real size",
    ],
  },
];

export const TOTAL_LESSONS = LEVELS.reduce((sum, l) => sum + l.lessons.length, 0);

export interface LessonRef {
  id: string;
  level: LevelInfo;
  position: number;
  title: string;
}

export const ALL_LESSONS: LessonRef[] = LEVELS.flatMap((level) => level.lessons.map((title, i) => ({ id: `${level.n}-${i + 1}`, level, position: i + 1, title })));

export function findLesson(id: string): LessonRef | undefined {
  return ALL_LESSONS.find((l) => l.id === id);
}

export function neighbours(id: string): { prev?: LessonRef; next?: LessonRef } {
  const i = ALL_LESSONS.findIndex((l) => l.id === id);
  return { prev: i > 0 ? ALL_LESSONS[i - 1] : undefined, next: i >= 0 && i < ALL_LESSONS.length - 1 ? ALL_LESSONS[i + 1] : undefined };
}
