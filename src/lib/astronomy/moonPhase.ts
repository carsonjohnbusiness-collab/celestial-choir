import type { MoonPhaseName } from "@/types/sky";
import { normalizeDegrees } from "@/lib/astronomy/zodiac";

const phases: MoonPhaseName[] = [
  "new",
  "waxingCrescent",
  "firstQuarter",
  "waxingGibbous",
  "full",
  "waningGibbous",
  "lastQuarter",
  "waningCrescent"
];

export function getMoonPhaseName(phaseAngle: number): MoonPhaseName {
  const normalized = normalizeDegrees(phaseAngle);
  const index = Math.floor(((normalized + 22.5) % 360) / 45);
  return phases[index] ?? "new";
}
