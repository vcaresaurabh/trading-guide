import { ComingSoon } from "@/components/ui/bits";

export default function Page() {
  return (
    <ComingSoon
      title="Tools and glossary"
      stage={2}
      summary="Calculators for the maths you should never do by feel, and every trading word in one line."
      items={[
        "Position size, liquidation price and edge calculators",
        "A searchable glossary, with the same explanations shown as tooltips across the portal",
      ]}
    />
  );
}
