import type { Aspect, AspectType } from "@/types/sky";
import { normalizeDegrees } from "@/lib/astronomy/zodiac";

const majorAspects: Array<{ type: AspectType; angle: number }> = [
  { type: "conjunction", angle: 0 },
  { type: "sextile", angle: 60 },
  { type: "square", angle: 90 },
  { type: "trine", angle: 120 },
  { type: "opposition", angle: 180 }
];

function angularDifference(a: number, b: number): number {
  const difference = Math.abs(normalizeDegrees(a) - normalizeDegrees(b));
  return Math.min(difference, 360 - difference);
}

export function calculateAspects(
  longitudes: Record<string, number>,
  maxOrb = 6
): Aspect[] {
  const entries = Object.entries(longitudes);
  const aspects: Aspect[] = [];

  for (let i = 0; i < entries.length; i += 1) {
    for (let j = i + 1; j < entries.length; j += 1) {
      const [bodyA, longitudeA] = entries[i];
      const [bodyB, longitudeB] = entries[j];
      const angle = angularDifference(longitudeA, longitudeB);

      for (const aspect of majorAspects) {
        const orb = Math.abs(angle - aspect.angle);

        if (orb <= maxOrb) {
          aspects.push({
            bodyA,
            bodyB,
            angle: Number(angle.toFixed(2)),
            type: aspect.type,
            orb: Number(orb.toFixed(2)),
            strength: Number((1 - orb / maxOrb).toFixed(3))
          });
          break;
        }
      }
    }
  }

  return aspects.sort((a, b) => b.strength - a.strength);
}
