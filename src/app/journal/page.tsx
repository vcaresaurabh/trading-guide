import { ComingSoon } from "@/components/ui/bits";

export default function Page() {
  return (
    <ComingSoon
      title="Journal and stats"
      stage={5}
      summary="Every paper trade saved and graded on the rules you followed."
      items={[
        "Results in R, win rate, average win and loss, and edge per trade",
        "Rules followed against rules broken, and your most common mistakes",
        "A review page for each trade with the chart and your own notes",
      ]}
    />
  );
}
