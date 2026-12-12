import { ComingSoon } from "@/components/ui/bits";

export default function Page() {
  return (
    <ComingSoon
      title="Replay"
      stage={4}
      summary="Practise on past charts with the future hidden. Decide first, then see what happened."
      items={[
        "Step through real past sessions one candle at a time",
        "Choose Buy, Sell or Wait, then the chart plays forward and grades the decision",
        "A record of how often your decisions were good",
      ]}
    />
  );
}
