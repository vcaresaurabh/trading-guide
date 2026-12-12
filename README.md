# Trading Academy

A learning portal for trading Bitcoin, Ethereum and Solana by hand. It reads live public prices from Bybit, explains what the chart is showing in plain words, and (in later stages) teaches lessons, strategy playbooks, replay, paper trading and a graded journal.

It is read-only. There is no exchange API key anywhere in this project and no code that can place an order.

## Run it on your computer

You need [Node.js](https://nodejs.org) 20.9 or newer.

On Windows, double-click `start.bat`. It installs the packages, starts the portal and opens it in your browser.

Or from a terminal:

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

If Bybit cannot be reached, the page says so and offers **demo data**: generated candles that behave like a market but are not real prices. You can also force it with http://localhost:3000/?demo=1 and switch back with `?demo=0`.

## What works now (stage 3 of 6, in progress)

| Page | State |
| --- | --- |
| Today (`/`) | Live. Verdict light from three fixed checks, three coin cards with trend per timeframe, funding, open interest, live liquidations, fear and greed, sessions in your local time, key levels, plain-words summary |
| Live chart (`/chart`) | Live. Candles with EMA 20, VWAP, labelled tops and bottoms, breaks of structure, open gaps, floors and ceilings, numbered notes, two "what next" paths |
| Tools and glossary (`/tools`) | Working. Position size, liquidation price and edge calculators, searchable glossary |
| Academy | The level map for all 8 levels and 64 lessons, and Level 1 (9 lessons) fully written: diagrams, a worked example, a three-question check and a live exercise each. Finished lessons are saved in `data/portal.json` on this computer |
| Playbooks, Replay, Paper trading, Journal, Settings | Placeholder pages that say what is planned. The designs are final on the design canvas |

## Build stages

1. Live data, analysis engine, Today, Live chart (done)
2. Tools and glossary (done)
3. Academy: 8 levels, 64 lessons
4. Playbooks, backtest numbers, Replay
5. Paper trading and Journal
6. AI coach (Claude API) and Settings

## How it is put together

```
src/app/                  pages and API routes (Next.js App Router)
src/app/api/bybit/        server-side calls to Bybit's public REST API
src/app/api/sentiment/    Fear & Greed Index from alternative.me
src/lib/market/           live data: WebSocket feed, hooks, demo data
src/lib/engine/           analysis: EMA, ATR, VWAP, swings, structure, gaps, levels, verdict
src/components/           screens and shared UI
tests/                    unit tests for the engine
```

Data sources:

- Candles history: `GET /v5/market/kline` (Bybit public REST), through `/api/bybit/kline`
- Live prices, candles and liquidations: `wss://stream.bybit.com/v5/public/linear`, straight from the browser
- Open interest: `GET /v5/market/open-interest`, through `/api/bybit/open-interest`
- Fear and greed: `https://api.alternative.me/fng/`, through `/api/sentiment`

The explanations on screen come from fixed rules in `src/lib/engine/analysis.ts`, not from an AI. Each rule is documented where it is defined.

## Commands

```bash
npm run dev        # development server
npm run build      # production build
npm start          # run the production build
npm test           # engine unit tests
npm run typecheck  # TypeScript
npm run lint       # ESLint
```

## Notes

- For learning only. Nothing in this project is financial advice.
- Session times ignore daylight saving in Europe and the US, so London and New York can be off by one hour for part of the year.
- Liquidations are counted from the moment the page is opened. Bybit does not publish a 24-hour total on its public feed.
