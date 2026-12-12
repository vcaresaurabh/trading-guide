import { ComingSoon } from "@/components/ui/bits";

export default function Page() {
  return (
    <ComingSoon
      title="Playbooks"
      stage={4}
      summary="Six strategies, each written as a complete recipe with its tested numbers."
      items={[
        "Trend pullback, breakout and retest, range fade, VWAP reversion, liquidity sweep reversal, session breakout",
        "Rules matched to a real example replayed candle by candle",
        "Win rate, average win and edge from a backtest on two years of candles",
      ]}
    />
  );
}
