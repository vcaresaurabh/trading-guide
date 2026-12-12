import { ComingSoon } from "@/components/ui/bits";

export default function Page() {
  return (
    <ComingSoon
      title="Academy"
      stage={3}
      summary="Eight levels and 64 short lessons, from your first candle to testing your own rules."
      items={[
        "Level map with all 8 levels and your progress",
        "Each lesson in four steps: learn the idea, see it on a real chart, quick check, spot it on the live chart",
        "A level test that opens the next level",
      ]}
    />
  );
}
