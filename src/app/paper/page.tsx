import { ComingSoon } from "@/components/ui/bits";

export default function Page() {
  return (
    <ComingSoon
      title="Paper trading"
      stage={5}
      summary="Practise with pretend money on live prices, under strict rules."
      items={[
        "Order ticket that works out position size from your risk and stop distance",
        "A four-point checklist that must be ticked before an order is accepted",
        "Daily limits: 3 trades a day, and trading closes after 2 losses",
      ]}
    />
  );
}
