import { describe, expect, it } from "vitest";
import { calculateMarkups } from "@/components/app/markup-settings-panel";
import { DEFAULT_MARKUP_SETTINGS } from "@/hooks/use-markup-settings";

describe("markup calculations", () => {
  it("calculates fixed-cost weights and supplier multipliers from defaults", () => {
    const result = calculateMarkups(DEFAULT_MARKUP_SETTINGS);
    expect(result.fixedWeightJf).toBeCloseTo(12.12, 2);
    expect(result.fixedWeightRj).toBeCloseTo(14.12, 2);
    expect(result.markupJf).toBeCloseTo(1.418, 2);
    expect(result.markupRj).toBeCloseTo(1.4581, 2);
  });

  it("does not return an applicable multiplier when the total rate reaches 100%", () => {
    const result = calculateMarkups({ ...DEFAULT_MARKUP_SETTINGS, average_card_fee_percent: 90 });
    expect(result.markupJf).toBeNull();
    expect(result.markupRj).toBeNull();
  });
});
