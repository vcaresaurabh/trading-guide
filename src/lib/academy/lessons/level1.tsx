import Link from "next/link";
import { Callout, Facts, Fig, LiveCandle, P } from "@/components/academy/parts";
import type { LessonContent } from "../types";

const INK = "#1B1830";
const BODY = "#4A4664";
const UP = "#1FA97A";
const UP_TEXT = "#0B7A53";
const DOWN = "#B3263E";
const ACCENT = "#5B3FD9";
const T = { fontSize: 13, fontWeight: 600 } as const;

function OrderBook() {
  const asks = [
    ["46,904", "1.20"],
    ["46,903", "0.45"],
    ["46,902", "2.10"],
    ["46,901", "0.80"],
  ];
  const bids = [
    ["46,900", "1.50"],
    ["46,899", "0.60"],
    ["46,898", "3.00"],
    ["46,897", "0.90"],
  ];
  return (
    <svg viewBox="0 0 520 300" role="img" aria-label="An order book: sellers' asking prices stacked above buyers' bid prices, with a small gap between them" className="h-auto w-full">
      {asks.map(([p, q], i) => (
        <g key={p}>
          <rect x="150" y={20 + i * 30} width={Number(q) * 60} height="24" rx="4" fill="#F7C9D1" />
          <text x="140" y={37 + i * 30} textAnchor="end" {...T} fill={DOWN}>
            {p}
          </text>
          <text x={158} y={37 + i * 30} fontSize="12" fill={BODY}>
            {q} BTC for sale
          </text>
        </g>
      ))}
      <line x1="60" x2="460" y1="148" y2="148" stroke={BODY} strokeDasharray="4 4" />
      <text x="470" y="152" {...T} fill={BODY}>
        Spread
      </text>
      {bids.map(([p, q], i) => (
        <g key={p}>
          <rect x="150" y={160 + i * 30} width={Number(q) * 60} height="24" rx="4" fill="#BFEBD6" />
          <text x="140" y={177 + i * 30} textAnchor="end" {...T} fill={UP_TEXT}>
            {p}
          </text>
          <text x={158} y={177 + i * 30} fontSize="12" fill={BODY}>
            {q} BTC wanted
          </text>
        </g>
      ))}
      <text x="10" y="37" {...T} fill={DOWN}>
        Sellers
      </text>
      <text x="10" y="267" {...T} fill={UP_TEXT}>
        Buyers
      </text>
      <text x="330" y="126" {...T} fill={INK}>
        Best ask: cheapest seller
      </text>
      <text x="330" y="177" {...T} fill={INK}>
        Best bid: highest buyer
      </text>
    </svg>
  );
}

function CandleAnatomy() {
  return (
    <svg viewBox="0 0 560 280" role="img" aria-label="A green candle and a red candle with open, high, low and close labelled" className="h-auto w-full">
      <text x="140" y="24" textAnchor="middle" {...T} fill={UP_TEXT}>
        Closed higher (green)
      </text>
      <line x1="140" x2="140" y1="44" y2="250" stroke={UP} strokeWidth="3" />
      <rect x="112" y="90" width="56" height="110" rx="4" fill={UP} />
      <g {...T} fill={INK}>
        <text x="186" y="49">High</text>
        <text x="186" y="95">Close</text>
        <text x="186" y="204">Open</text>
        <text x="186" y="254">Low</text>
      </g>
      <g fontSize="12" fill={BODY}>
        <text x="20" y="70">Upper wick</text>
        <text x="20" y="150">Body</text>
        <text x="20" y="230">Lower wick</text>
      </g>
      <text x="410" y="24" textAnchor="middle" {...T} fill={DOWN}>
        Closed lower (red)
      </text>
      <line x1="410" x2="410" y1="44" y2="250" stroke={DOWN} strokeWidth="3" />
      <rect x="382" y="90" width="56" height="110" rx="4" fill={DOWN} />
      <g {...T} fill={INK}>
        <text x="456" y="49">High</text>
        <text x="456" y="95">Open</text>
        <text x="456" y="204">Close</text>
        <text x="456" y="254">Low</text>
      </g>
    </svg>
  );
}

function TimeframeStack() {
  // Four 15m candles on the left add up to the single 1H candle on the right.
  const small = [
    { x: 60, o: 190, c: 150, h: 140, l: 200 },
    { x: 110, o: 150, c: 170, h: 142, l: 178 },
    { x: 160, o: 170, c: 110, h: 100, l: 176 },
    { x: 210, o: 110, c: 90, h: 70, l: 118 },
  ];
  return (
    <svg viewBox="0 0 620 250" role="img" aria-label="Four 15 minute candles that together make one 1 hour candle" className="h-auto w-full">
      {small.map((c) => {
        const up = c.c < c.o;
        return (
          <g key={c.x}>
            <line x1={c.x} x2={c.x} y1={c.h} y2={c.l} stroke={up ? UP : DOWN} strokeWidth="2.5" />
            <rect x={c.x - 14} y={Math.min(c.o, c.c)} width="28" height={Math.abs(c.o - c.c)} rx="3" fill={up ? UP : DOWN} />
          </g>
        );
      })}
      <text x="135" y="232" textAnchor="middle" {...T} fill={INK}>
        Four 15m candles
      </text>
      <path d="M260 140H340M330 132l10 8-10 8" fill="none" stroke={BODY} strokeWidth="2" />
      <line x1="430" x2="430" y1="70" y2="200" stroke={UP} strokeWidth="3" />
      <rect x="402" y="90" width="56" height="100" rx="4" fill={UP} />
      <text x="430" y="232" textAnchor="middle" {...T} fill={INK}>
        One 1H candle
      </text>
      <g fontSize="12" fill={BODY}>
        <text x="472" y="74">High of the four</text>
        <text x="472" y="94">Close of the last</text>
        <text x="472" y="190">Open of the first</text>
        <text x="472" y="210">Low of the four</text>
      </g>
    </svg>
  );
}

function OrderTypes() {
  return (
    <svg viewBox="0 0 560 260" role="img" aria-label="A price line with a limit buy below it, a stop-loss below that, and a take-profit above" className="h-auto w-full">
      <path d="M20 120L80 100L130 128L190 96L250 122" fill="none" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      <circle cx="250" cy="122" r="5" fill={INK} />
      <text x="262" y="118" {...T} fill={INK}>
        Price now 46,900
      </text>
      <line x1="20" x2="540" y1="50" y2="50" stroke={UP_TEXT} strokeDasharray="6 4" strokeWidth="1.5" />
      <text x="24" y="42" {...T} fill={UP_TEXT}>
        Take-profit 47,100: a limit order that closes the trade in profit
      </text>
      <line x1="20" x2="540" y1="170" y2="170" stroke={ACCENT} strokeDasharray="6 4" strokeWidth="1.5" />
      <text x="24" y="188" {...T} fill="#4329B8">
        Limit buy 46,500: waits here, fills only if price comes down
      </text>
      <line x1="20" x2="540" y1="220" y2="220" stroke={DOWN} strokeDasharray="6 4" strokeWidth="1.5" />
      <text x="24" y="238" {...T} fill={DOWN}>
        Stop-loss 46,200: closes the trade if the idea is wrong
      </text>
    </svg>
  );
}

function LongShort() {
  return (
    <svg viewBox="0 0 560 240" role="img" aria-label="Two small charts: a long trade that profits as price rises, and a short trade that profits as price falls" className="h-auto w-full">
      <rect x="10" y="10" width="260" height="220" rx="12" fill="#F1FAF5" />
      <text x="26" y="36" {...T} fill={UP_TEXT}>
        Long: buy first, sell later
      </text>
      <path d="M30 180L80 160L120 170L180 110L240 70" fill="none" stroke={UP_TEXT} strokeWidth="2.5" strokeLinejoin="round" />
      <circle cx="80" cy="160" r="6" fill="#fff" stroke={INK} strokeWidth="2" />
      <circle cx="240" cy="70" r="6" fill={INK} />
      <text x="70" y="196" fontSize="12" fill={INK}>
        Buy at 100
      </text>
      <text x="254" y="60" textAnchor="end" fontSize="12" fill={INK}>
        Sell at 110
      </text>
      <text x="26" y="218" {...T} fill={UP_TEXT}>
        Price up 10% = you make 10%
      </text>
      <rect x="290" y="10" width="260" height="220" rx="12" fill="#FDF2F4" />
      <text x="306" y="36" {...T} fill={DOWN}>
        Short: sell first, buy back later
      </text>
      <path d="M310 70L360 90L400 80L460 140L520 180" fill="none" stroke={DOWN} strokeWidth="2.5" strokeLinejoin="round" />
      <circle cx="360" cy="90" r="6" fill="#fff" stroke={INK} strokeWidth="2" />
      <circle cx="520" cy="180" r="6" fill={INK} />
      <text x="350" y="72" fontSize="12" fill={INK}>
        Sell at 100
      </text>
      <text x="534" y="204" textAnchor="end" fontSize="12" fill={INK}>
        Buy back at 90
      </text>
      <text x="306" y="218" {...T} fill={DOWN}>
        Price down 10% = you make 10%
      </text>
    </svg>
  );
}

function LiquidationLine() {
  // A long from 100. Distance to liquidation shrinks as leverage rises.
  const x = (pct: number) => 500 - pct * 22; // 0% at the right, 20% at x=60
  const marks = [
    { pct: 19.5, label: "5× is closed here", sub: "19.5% down" },
    { pct: 9.5, label: "10×", sub: "9.5% down" },
    { pct: 3.5, label: "25×", sub: "3.5%" },
  ];
  return (
    <svg viewBox="0 0 560 196" role="img" aria-label="A number line showing that liquidation sits closer to the entry price as leverage rises" className="h-auto w-full">
      <rect x={x(5)} y="84" width={x(3) - x(5)} height="32" fill="#FFF1CF" />
      <text x={(x(5) + x(3)) / 2} y="180" textAnchor="middle" fontSize="12" fill="#7A4F00">
        A normal BTC day moves 3 to 5%
      </text>
      <line x1="40" x2="520" y1="100" y2="100" stroke={BODY} strokeWidth="2" />
      <circle cx={x(0)} cy="100" r="7" fill={INK} />
      <text x={x(0)} y="136" textAnchor="middle" {...T} fill={INK}>
        Entry
      </text>
      <line x1={x(2)} x2={x(2)} y1="88" y2="112" stroke={UP_TEXT} strokeWidth="3" />
      <text x={x(2)} y="156" textAnchor="middle" {...T} fill={UP_TEXT}>
        Stop-loss, 2%
      </text>
      {marks.map((m) => (
        <g key={m.pct}>
          <line x1={x(m.pct)} x2={x(m.pct)} y1="84" y2="116" stroke={DOWN} strokeWidth="3" />
          <text x={x(m.pct)} y="46" textAnchor="middle" {...T} fill={DOWN}>
            {m.label}
          </text>
          <text x={x(m.pct)} y="62" textAnchor="middle" fontSize="12" fill={BODY}>
            {m.sub}
          </text>
        </g>
      ))}
      <text x="40" y="136" fontSize="12" fill={BODY}>
        Price falling, for a buy trade
      </text>
      <path d="M210 132H250M218 126l-8 6 8 6" fill="none" stroke={BODY} strokeWidth="1.5" />
    </svg>
  );
}

export const LEVEL_1: Record<string, LessonContent> = {
  "1-1": {
    idea: "Price is the last amount a buyer and a seller agreed on. It moves when one side is more eager than the other.",
    learn: (
      <>
        <P>
          A market is a list of people who want to buy and a list of people who want to sell. Buyers post the price they are willing to pay, called a <strong>bid</strong>. Sellers post the price they will accept, called an{" "}
          <strong>ask</strong>. The list of all of them is the order book.
        </P>
        <Fig caption="Sellers sit above, buyers below. The small gap between the best ask and the best bid is the spread.">
          <OrderBook />
        </Fig>
        <P>
          Nothing happens while both sides wait. A trade happens when someone stops waiting and accepts the other side&apos;s price. If a buyer wants in right now, they pay the best ask. That trade is the new price.
        </P>
        <P>
          When eager buyers keep taking the asks, the cheap sellers run out and the next trade happens higher. That is all a rising price is. A falling price is the same thing with eager sellers. News, tweets and reports only matter
          because they make one side more eager.
        </P>
      </>
    ),
    example: {
      title: "A worked example",
      body: (
        <>
          <P>
            The best ask is 46,901 with 0.80 BTC for sale. A buyer sends a market order for 1.00 BTC. They take all 0.80 at 46,901 and the remaining 0.20 from the next seller at 46,902. The last trade, and so the price on your
            screen, is now 46,902.
          </P>
          <Callout>Nobody decided that Bitcoin was worth one dollar more. One buyer was in a hurry, and the cheapest seller ran out.</Callout>
        </>
      ),
    },
    mistakes: ["Thinking price moves because of news itself. It moves because of orders that the news triggers.", "Believing someone knows the correct price. The price is only the last agreement."],
    quiz: [
      {
        q: "What makes the price go up?",
        options: ["There are more buyers than sellers in the world", "Buyers are more eager, and keep accepting higher asking prices", "The exchange raises it"],
        answer: 1,
        why: "Every trade has one buyer and one seller. Price rises when buyers stop waiting and pay what sellers ask.",
      },
      {
        q: "What is the spread?",
        options: ["The gap between the best bid and the best ask", "The fee the exchange charges", "The difference between today's high and low"],
        answer: 0,
        why: "It is the small gap between the highest buyer and the cheapest seller.",
      },
      {
        q: "Best bid is 46,900 and best ask is 46,901. You buy right now with a market order. About what do you pay?",
        options: ["46,900", "46,900.5", "46,901"],
        answer: 2,
        why: "A market buy accepts the sellers' price, so you pay the ask.",
      },
    ],
    live: { text: "Open the live chart and watch the price number for half a minute. Every change you see is one trade between a buyer and a seller.", href: "/chart", cta: "Open the live chart" },
    words: [
      { term: "Bid", meaning: "The price a buyer is offering." },
      { term: "Ask", meaning: "The price a seller will accept." },
      { term: "Spread", meaning: "The gap between the best bid and the best ask." },
      { term: "Order book", meaning: "The list of all waiting buy and sell orders." },
    ],
  },

  "1-2": {
    idea: "Spot means owning the coin. A perpetual future is a contract that follows the coin's price, lets you bet on a fall, and lets you use leverage.",
    learn: (
      <>
        <P>There are two ways to trade Bitcoin on an exchange, and they behave very differently.</P>
        <Facts
          head={["", "Spot", "Perpetual future"]}
          rows={[
            ["What you hold", "The coin itself", "A contract that tracks the price"],
            ["Profit when price falls", "No", "Yes, by going short"],
            ["Leverage", "No", "Yes"],
            ["Can be liquidated", "No", "Yes"],
            ["Extra cost", "None", "Funding fee, usually every 8 hours"],
          ]}
        />
        <P>
          A perpetual has no expiry date. To keep its price close to the real coin price, buyers and sellers pay each other a small <strong>funding fee</strong>. When too many people are long, longs pay shorts, which makes being long
          less attractive and pulls the price back in line.
        </P>
        <P>Every chart in this portal is a Bybit USDT perpetual: BTCUSDT, ETHUSDT and SOLUSDT. That is where most short-term crypto trading happens, so it is what you will practise on.</P>
      </>
    ),
    example: {
      title: "The same move, two results",
      body: (
        <>
          <P>Bitcoin falls from 50,000 to 48,000, a drop of 4%.</P>
          <Facts
            head={["", "What you did", "Result"]}
            rows={[
              ["Spot holder", "Bought at 50,000", "Down 4%"],
              ["Perpetual, short, no leverage", "Sold at 50,000", "Up 4%"],
              ["Perpetual, long, 10× leverage", "Bought at 50,000", "Down 40% of the margin"],
            ]}
          />
          <Callout tone="warn">The contract gives you more options. It also gives you more ways to lose quickly. The next lessons cover each of them.</Callout>
        </>
      ),
    },
    mistakes: ["Using leverage because it is offered. Beginners should practise at 1× to 2×.", "Holding a leveraged trade for days without checking the funding fee."],
    quiz: [
      { q: "Which one lets you profit from a falling price?", options: ["Spot", "A perpetual future", "Neither"], answer: 1, why: "With a perpetual you can sell first and buy back lower. That is a short." },
      {
        q: "What keeps a perpetual's price close to the real coin price?",
        options: ["The exchange sets it by hand", "It expires every month", "Funding payments between longs and shorts"],
        answer: 2,
        why: "Funding makes the crowded side pay the other side, which pulls the contract back towards the coin price.",
      },
      {
        q: "You buy spot with your own money and no borrowing. What is the most you can lose?",
        options: ["What you paid", "More than you paid", "Nothing, spot is safe"],
        answer: 0,
        why: "Spot cannot be liquidated and you cannot owe more. But the coin can still fall a long way.",
      },
    ],
    live: { text: "On the Today page, find the Funding rate tile. Check whether longs or shorts are paying right now.", href: "/", cta: "Open Today" },
    words: [
      { term: "Spot", meaning: "Buying or selling the actual coin." },
      { term: "Perpetual future", meaning: "A contract that follows the coin's price and never expires." },
      { term: "Funding fee", meaning: "A small payment between longs and shorts that keeps the contract near the coin price." },
    ],
  },

  "1-3": {
    idea: "A candle packs four prices from one period of time: open, high, low and close. The body shows who won. The wicks show what was rejected.",
    learn: (
      <>
        <P>
          A chart is a row of candles. Each candle covers one period, for example 15 minutes. It records where price <strong>opened</strong>, the <strong>highest</strong> and <strong>lowest</strong> prices traded, and where it{" "}
          <strong>closed</strong>.
        </P>
        <Fig caption="The thick part is the body, between open and close. The thin lines are wicks, reaching to the high and the low.">
          <CandleAnatomy />
        </Fig>
        <P>
          <strong>Colour.</strong> Green means the close is above the open: buyers won that period. Red means the close is below the open: sellers won.
        </P>
        <P>
          <strong>Body.</strong> A long body means one side was clearly in control. A tiny body means neither side won.
        </P>
        <P>
          <strong>Wicks.</strong> A wick is a price that was tried and rejected. A long upper wick says price went up there and sellers pushed it back down. A long lower wick says price dropped and buyers bought it back.
        </P>
      </>
    ),
    example: { title: "See it on the live market", body: <LiveCandle /> },
    mistakes: ["Reading a candle before it closes. A candle can change completely in its last minute.", "Treating one candle as a trend. One candle is one period."],
    quiz: [
      { q: "Open 100, high 110, low 95, close 108. What colour is the candle?", options: ["Green", "Red", "It depends on the wicks"], answer: 0, why: "The close (108) is above the open (100), so it is green." },
      {
        q: "A candle has a long upper wick. What happened?",
        options: ["Price never went up", "Price went higher, then was pushed back down", "Buyers were in full control at the close"],
        answer: 1,
        why: "The wick marks prices that traded but did not hold. Sellers rejected them.",
      },
      { q: "The body of a candle is the distance between which two prices?", options: ["High and low", "Open and high", "Open and close"], answer: 2, why: "Body is open to close. High and low are the ends of the wicks." },
    ],
    live: { text: "On the live chart, look at the Latest candle strip under the chart. Say out loud whether buyers or sellers are ahead, before you read the sentence beside it.", href: "/chart", cta: "Open the live chart" },
    words: [
      { term: "Open, close", meaning: "The first and last prices of the period." },
      { term: "Body", meaning: "The thick part of the candle, between open and close." },
      { term: "Wick", meaning: "The thin line to the high or the low. A price that was rejected." },
    ],
  },

  "1-4": {
    idea: "The same market looks different on each timeframe. A 1-hour candle is simply four 15-minute candles added together.",
    learn: (
      <>
        <P>
          A timeframe is how much time one candle covers. On the 15m chart each candle is 15 minutes. On the 1H chart each candle is one hour. They show the same trades, grouped differently.
        </P>
        <Fig caption="The 1H candle opens where the first 15m candle opened, closes where the last one closed, and its wicks reach the highest high and lowest low of the four.">
          <TimeframeStack />
        </Fig>
        <P>
          <strong>Bigger timeframes show direction.</strong> The 1H and 4H charts filter out noise and show which way the market is really heading.
        </P>
        <P>
          <strong>Smaller timeframes show detail.</strong> The 15m chart shows where exactly to get in and where the stop belongs.
        </P>
        <Callout>The working rule in this portal: decide the direction on the 1H chart, then look for an entry on the 15m chart in that same direction.</Callout>
        <P>The 1m and 5m charts are locked for now. They are mostly noise, fees take a larger share of every trade, and decisions have to be made in seconds. They open once your paper trading shows an edge.</P>
      </>
    ),
    example: {
      title: "When two charts disagree",
      body: (
        <>
          <P>The 1H chart is making lower highs and lower lows: a downtrend. On the 5m chart, price has just bounced and looks like it is rising.</P>
          <P>The 5m rise is very often just a pause inside the bigger fall. A buyer on the 5m chart is betting against the 1H trend. Most of the time the bigger chart wins.</P>
          <P>That is why the Today page shows the trend on four timeframes side by side, and why the verdict turns to caution when 15m and 1H point in different directions.</P>
        </>
      ),
    },
    mistakes: ["Switching timeframes until one of them agrees with the trade you already want.", "Trading the 1m chart because it seems to offer more chances. It offers more fees and more noise."],
    quiz: [
      { q: "How many 15m candles make one 1H candle?", options: ["2", "4", "15"], answer: 1, why: "60 minutes divided by 15 minutes is 4." },
      { q: "The 1H chart is going up. The 5m chart is going down. Which matters more for direction?", options: ["The 5m chart, it is more recent", "The 1H chart", "Neither"], answer: 1, why: "The bigger timeframe shows the real direction. The small one is often a pause inside it." },
      {
        q: "Why is the 1m chart harder for a beginner?",
        options: ["It shows different prices", "More noise, fees matter more, and decisions must be instant", "It has fewer candles"],
        answer: 1,
        why: "Small moves are mostly random, and costs eat a big part of small targets.",
      },
    ],
    live: { text: "On the live chart, switch between 15m, 1H and 4H. Then look at the Other charts row at the bottom and see whether the three agree.", href: "/chart", cta: "Open the live chart" },
    words: [
      { term: "Timeframe", meaning: "How much time one candle covers." },
      { term: "Higher timeframe", meaning: "A chart with bigger candles, such as 1H or 4H. It shows direction." },
    ],
  },

  "1-5": {
    idea: "A market order trades now at whatever price is available. A limit order trades only at your price. A stop order waits, then acts when price reaches a level.",
    learn: (
      <>
        <Facts
          head={["Order", "What it does", "Use it for"]}
          rows={[
            ["Market", "Fills immediately at the best available price", "Getting in or out right now"],
            ["Limit", "Waits at your price, fills only if price gets there", "Entering at a planned level, taking profit"],
            ["Stop", "Sleeps until price touches a level, then sends an order", "The stop-loss that ends a losing trade"],
          ]}
        />
        <Fig caption="A complete plan for a buy trade uses all three levels: an entry, a stop-loss below it and a take-profit above it.">
          <OrderTypes />
        </Fig>
        <P>
          A limit order that waits in the book usually pays a lower fee (the &quot;maker&quot; fee). A market order always pays the higher &quot;taker&quot; fee, and in a fast market it can fill at a worse price than you saw. That
          difference is called slippage.
        </P>
        <Callout tone="warn">A trade without a stop-loss is not a plan. The paper trading page will not accept an order without one.</Callout>
      </>
    ),
    example: {
      title: "A plan, in orders",
      body: (
        <>
          <P>Price is 46,900 and you expect a dip to a floor at 46,500 before the rise continues.</P>
          <Facts
            head={["Step", "Order", "Price"]}
            rows={[
              ["Entry", "Limit buy", "46,500"],
              ["If wrong", "Stop-loss (sell)", "46,200"],
              ["If right", "Take-profit (limit sell)", "47,100"],
            ]}
          />
          <P>The risk is 300 per coin and the reward is 600: a plan that risks 1 to make 2. If price never dips to 46,500, the limit order simply does not fill and you have lost nothing.</P>
        </>
      ),
    },
    mistakes: ["Using market orders in a fast market and being surprised by the fill price.", "Skipping the stop-loss because you are watching the screen. You will look away."],
    quiz: [
      { q: "You want to buy only if price drops to 46,500. Which order?", options: ["Market buy", "Limit buy at 46,500", "Stop-loss at 46,500"], answer: 1, why: "A limit buy waits at your price and fills only if price comes down to it." },
      { q: "You must get out of a trade this second. Which order?", options: ["Market", "Limit", "None, just wait"], answer: 0, why: "A market order fills at once. You accept whatever price is available." },
      { q: "You bought (went long). Where does the stop-loss go?", options: ["Above the entry", "At the entry", "Below the entry"], answer: 2, why: "A long loses when price falls, so the stop sits below. For a short it sits above." },
    ],
    live: { text: "Open Tools and use the position size calculator. Enter an entry and a stop-loss and see how the distance between them changes the size.", href: "/tools", cta: "Open Tools" },
    words: [
      { term: "Market order", meaning: "Fills now, at the best available price." },
      { term: "Limit order", meaning: "Waits at your price and fills only there or better." },
      { term: "Stop-loss", meaning: "Closes the trade at the price where your idea is proven wrong." },
      { term: "Slippage", meaning: "Getting a worse fill than the price you saw." },
    ],
  },

  "1-6": {
    idea: "Long means buy first and sell later: you profit if price rises. Short means sell first and buy back later: you profit if price falls.",
    learn: (
      <>
        <Fig caption="Both trades can make money. They need opposite price moves.">
          <LongShort />
        </Fig>
        <P>
          <strong>Long.</strong> You buy at 100 and sell at 110. You made 10. If price falls to 95 instead, you lost 5. The stop-loss of a long goes <em>below</em> the entry.
        </P>
        <P>
          <strong>Short.</strong> With a perpetual you can sell first. You sell at 100 and buy back at 90. You made 10. If price rises to 105 instead, you lost 5. The stop-loss of a short goes <em>above</em> the entry.
        </P>
        <Callout>Being able to short means there is always a trade that goes with the trend. In a downtrend, the trade with the trend is a short.</Callout>
      </>
    ),
    example: {
      title: "The arithmetic of a short",
      body: (
        <>
          <P>You short 0.1 BTC at 50,000 with no leverage. Your position is worth 5,000.</P>
          <Facts
            head={["Price goes to", "Move", "Your result"]}
            rows={[
              ["48,000", "Down 4%", "+200"],
              ["50,000", "Unchanged", "0, minus fees"],
              ["51,000", "Up 2%", "−100"],
            ]}
          />
          <P>The result is always the size (0.1 BTC) times the price change, with the sign flipped compared with a long.</P>
        </>
      ),
    },
    mistakes: ["Shorting only because price has gone up a lot. A strong trend can go much further.", "Putting the stop of a short below the entry. It belongs above."],
    quiz: [
      { q: "You short at 50,000 and close at 48,000, with no leverage. What is the result?", options: ["A loss of 4%", "A profit of 4%", "Nothing"], answer: 1, why: "A short profits when price falls. 2,000 on 50,000 is 4%." },
      { q: "Where does the stop-loss of a short go?", options: ["Above the entry", "Below the entry", "A short has no stop"], answer: 0, why: "A short loses when price rises, so the stop sits above the entry." },
      { q: "The 1H trend is down. Which trade goes with the trend?", options: ["A long", "A short", "Either"], answer: 1, why: "With the trend means betting on more of the same direction. In a downtrend that is a short." },
    ],
    live: { text: "On Today, look at the 1H trend chip for each coin. For each one, say whether the trade with the trend would be a long or a short.", href: "/", cta: "Open Today" },
    words: [
      { term: "Long", meaning: "A buy that profits when price rises." },
      { term: "Short", meaning: "A sell that profits when price falls." },
    ],
  },

  "1-7": {
    idea: "Leverage lets a small deposit control a bigger position. It multiplies the result of every price move, in both directions. It does not make a trade any better.",
    learn: (
      <>
        <P>
          The money you put up for a trade is the <strong>margin</strong>. Leverage is how many times bigger than the margin your position is. With 1,000 of margin:
        </P>
        <Facts
          head={["Leverage", "Position size", "A 2% move against you", "As a share of your margin"]}
          rows={[
            ["1×", "1,000", "−20", "−2%"],
            ["5×", "5,000", "−100", "−10%"],
            ["10×", "10,000", "−200", "−20%"],
            ["25×", "25,000", "−500", "−50%"],
          ]}
        />
        <P>The market moved the same 2% in every row. Leverage only changed how hard it hit you.</P>
        <Callout>
          <strong>The idea to keep.</strong> Your risk is decided by position size and the distance to your stop-loss. Leverage is only the tool that lets a small account hold that size. Decide the size first. The leverage follows.
        </Callout>
        <P>Careful traders often end up at 1× to 3× without trying, because they size the trade from the money they are willing to lose, not from the largest number the exchange offers.</P>
      </>
    ),
    example: {
      title: "Size first, leverage second",
      body: (
        <>
          <P>Account 10,000. You decide to risk 1%, which is 100. Entry 46,650, stop-loss 46,950, a distance of 300.</P>
          <P>
            Size = 100 ÷ 300 = 0.3333 BTC, worth about 15,550. That is 1.6 times the account, so the leverage needed is about 1.6×. Nobody chose 1.6×. It fell out of the risk and the stop. The{" "}
            <Link href="/tools">position size calculator</Link> does exactly this sum.
          </P>
        </>
      ),
    },
    mistakes: ["Choosing the leverage first and the position size second.", "Using 25× because the stop is tight. A normal wiggle will hit it."],
    quiz: [
      { q: "500 of margin at 10× leverage controls a position of:", options: ["500", "5,000", "50,000"], answer: 1, why: "Position = margin × leverage = 500 × 10." },
      { q: "At 10× leverage, a 1% move against you costs about what share of the margin?", options: ["1%", "10%", "100%"], answer: 1, why: "Leverage multiplies the move: 1% × 10 = 10% of the margin." },
      {
        q: "What decides how much you lose when the stop-loss is hit?",
        options: ["The leverage number alone", "Position size times the distance to the stop", "The exchange"],
        answer: 1,
        why: "Loss = size × stop distance. Leverage only decides how much margin that size ties up.",
      },
    ],
    live: { text: "In Tools, keep the entry and stop the same and change the risk from 1% to 2%. Watch the position size and the leverage change together.", href: "/tools", cta: "Open Tools" },
    words: [
      { term: "Margin", meaning: "The money you put up to hold a position." },
      { term: "Leverage", meaning: "How many times bigger than the margin the position is." },
    ],
  },

  "1-8": {
    idea: "When losses eat almost all of your margin, the exchange closes the trade by force. The higher the leverage, the closer that price sits to your entry.",
    learn: (
      <>
        <P>
          The exchange lent you most of the position, and it will not let your loss touch its money. When your loss gets close to your whole margin, it closes the trade and keeps what is left. That is <strong>liquidation</strong>.
        </P>
        <Fig caption="For a buy trade: where liquidation sits at three leverage levels, next to a stop-loss placed 2% away.">
          <LiquidationLine />
        </Fig>
        <P>A rough rule: liquidation is about 100 divided by the leverage, in percent, minus a small safety buffer the exchange keeps.</P>
        <Facts
          head={["Leverage", "Liquidation is about", "Compared with a normal BTC day"]}
          rows={[
            ["5×", "19.5% away", "Far outside it"],
            ["10×", "9.5% away", "Outside it"],
            ["25×", "3.5% away", "Inside it"],
            ["50×", "1.5% away", "Hit by ordinary noise"],
          ]}
        />
        <Callout tone="warn">
          <strong>The rule.</strong> Your stop-loss must always be hit long before the liquidation price. If liquidation is closer than your stop, the trade is built wrong: lower the leverage.
        </Callout>
      </>
    ),
    example: {
      title: "A trade built wrong",
      body: (
        <>
          <P>You buy at 46,650 with 50× leverage and put the stop-loss 2% below, at 45,717. Liquidation at 50× is about 1.5% below the entry, near 45,950.</P>
          <P>Price dips 1.6%, the kind of move that happens most days. Your stop never triggers, because liquidation came first. The margin is gone, and price may well turn back up a minute later.</P>
          <P>
            The <Link href="/tools">liquidation calculator</Link> shows this distance for any leverage.
          </P>
        </>
      ),
    },
    mistakes: ["Adding more margin to a losing trade to push liquidation away. That is moving the stop with extra money.", "Never checking where liquidation is before entering."],
    quiz: [
      { q: "Roughly how far from the entry is liquidation at 10× leverage?", options: ["About 1%", "About 9.5%", "About 50%"], answer: 1, why: "100 ÷ 10 = 10%, minus the exchange's small buffer." },
      { q: "Which is closer to the entry price?", options: ["Liquidation at 5×", "Liquidation at 25×", "They are the same"], answer: 1, why: "More leverage means less room: about 3.5% at 25× against 19.5% at 5×." },
      {
        q: "Your stop-loss is 2% away and liquidation is 1.5% away. What happens if price moves against you?",
        options: ["The stop-loss closes the trade", "Liquidation happens first", "Nothing"],
        answer: 1,
        why: "Price reaches the closer level first. The stop is useless, so the leverage is too high.",
      },
    ],
    live: { text: "In Tools, set the liquidation calculator to 25× and read how far price has to move. Then compare that with today's 24h range on the Today page.", href: "/tools", cta: "Open Tools" },
    words: [
      { term: "Liquidation", meaning: "The exchange force-closing a leveraged trade that ran out of margin." },
      { term: "Liquidation price", meaning: "The price at which that happens." },
    ],
  },

  "1-9": {
    idea: "Three costs take a slice of every trade: fees, funding and slippage. Each is small. Together, over many trades, they decide whether a strategy survives.",
    learn: (
      <>
        <P>
          <strong>Fees.</strong> The exchange charges a percentage of the <em>full position size</em>, not of your margin, once when you enter and once when you exit. On Bybit a market order on a perpetual costs roughly 0.055% each way
          at the basic tier. Rates change, so check the exchange&apos;s fee page for yours.
        </P>
        <Facts
          head={["Position size", "Fee in", "Fee out", "Round trip"]}
          rows={[
            ["10,000", "5.50", "5.50", "11.00"],
            ["15,550", "8.55", "8.55", "17.10"],
            ["50,000", "27.50", "27.50", "55.00"],
          ]}
        />
        <P>
          <strong>Funding.</strong> About every 8 hours, longs and shorts pay each other a small fee on the full position. When the rate is positive, longs pay shorts. Holding a leveraged trade through several funding times adds up.
        </P>
        <P>
          <strong>Slippage.</strong> A market order in a fast market fills a little worse than the price you saw. It is small on BTC in calm hours and larger during sharp moves.
        </P>
        <Callout>
          <strong>Why this matters for scalping.</strong> If you risk 100 to make 200, a round-trip fee of 17 is a small slice. If you scalp for a target of 30, the same 17 is more than half of it. This is the main reason the 1m and 5m
          charts stay locked at first.
        </Callout>
      </>
    ),
    example: {
      title: "The same trade, before and after costs",
      body: (
        <>
          <P>Position 15,550. You win 2R on a risk of 100.</P>
          <Facts
            head={["", "Amount"]}
            rows={[
              ["Profit before costs", "+200.00"],
              ["Fees, in and out", "−17.10"],
              ["One funding payment at 0.01%", "−1.56"],
              ["Profit after costs", "+181.34"],
            ]}
          />
          <P>And when the same trade loses, the costs are added to the loss: 100 becomes about 118.66. Over a hundred trades this gap is real money, so the tested numbers in the Playbooks will include costs.</P>
        </>
      ),
    },
    mistakes: ["Planning trades as if fees did not exist.", "Holding a leveraged position through many funding times without looking at the rate."],
    quiz: [
      { q: "Trading fees are calculated on:", options: ["Your margin only", "The full position size", "Your profit only"], answer: 1, why: "The fee is a percentage of the whole position, so leverage makes fees larger relative to your margin." },
      { q: "The funding rate is positive. Who pays whom?", options: ["Shorts pay longs", "Longs pay shorts", "Both pay the exchange"], answer: 1, why: "Positive funding means longs pay shorts. Negative is the reverse." },
      { q: "Which style of trading is hurt most by fees?", options: ["Scalping with small targets", "Trades held for several hours with larger targets", "They are hurt equally"], answer: 0, why: "The fee is the same size, but it is a much larger share of a small target." },
    ],
    live: { text: "On Today, read the Funding rate tile for BTC. Work out who is paying right now, and whether the crowd is leaning long or short.", href: "/", cta: "Open Today" },
    words: [
      { term: "Taker fee", meaning: "The fee for an order that fills immediately." },
      { term: "Maker fee", meaning: "The lower fee for an order that waits in the book." },
      { term: "Funding", meaning: "A fee paid between longs and shorts on a perpetual, usually every 8 hours." },
    ],
  },
};
