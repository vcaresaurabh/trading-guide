import { ComingSoon } from "@/components/ui/bits";

export default function Page() {
  return (
    <ComingSoon
      title="Settings"
      stage={6}
      summary="Data source, the AI coach key, the paper account and the learning guard rails."
      items={[
        "Claude API key for the AI coach, stored on this computer only",
        "Paper balance, risk per trade and daily limits",
        "Export or delete your journal and progress",
      ]}
    />
  );
}
