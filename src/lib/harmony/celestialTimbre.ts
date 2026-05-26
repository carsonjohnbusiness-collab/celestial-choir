import { normalizeDegrees } from "@/lib/astronomy/zodiac";
import type { Aspect, SkyState } from "@/types/sky";

export type CelestialTimbreState = {
  padWarmth: number;
  padBrightness: number;
  padDetune: number;
  filterCutoff: number;
  filterMovement: number;
  reverbWet: number;
  reverbDecay: number;
  delayWet: number;
  shimmerAmount: number;
  noiseTexture: number;
  stereoWidth: number;
  distortionAmount: number;
  leadActivity: number;
  leadRegister: "low" | "mid" | "high";
  leadTone: "soft" | "bell" | "breathy" | "thin" | "dark";
};

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

function longitudeIntensity(longitude: number, phaseOffset = 0): number {
  const radians = normalizeDegrees(longitude + phaseOffset) * (Math.PI / 180);
  return (Math.sin(radians) + 1) / 2;
}

function aspectStrength(aspects: Aspect[], body: string): number {
  return clamp01(
    aspects.reduce((total, aspect) => {
      if (aspect.bodyA === body || aspect.bodyB === body) {
        return total + aspect.strength * 0.2;
      }

      return total;
    }, 0)
  );
}

function aspectTension(aspects: Aspect[]): number {
  return clamp01(
    aspects.reduce((total, aspect) => {
      if (aspect.type === "square") {
        return total + aspect.strength * 0.28;
      }

      if (aspect.type === "opposition") {
        return total + aspect.strength * 0.18;
      }

      return total;
    }, 0)
  );
}

function getLongitude(skyState: SkyState, body: string): number {
  if (body === "Sun") {
    return skyState.sunLongitude;
  }

  if (body === "Moon") {
    return skyState.moonLongitude;
  }

  return skyState.planetLongitudes[body] ?? 0;
}

function chooseLeadRegister(saturn: number, jupiter: number, sun: number): CelestialTimbreState["leadRegister"] {
  if (saturn > 0.6) {
    return "low";
  }

  if (jupiter > 0.62 || sun > 0.68) {
    return "high";
  }

  return "mid";
}

function chooseLeadTone(values: {
  moon: number;
  venus: number;
  mercury: number;
  uranus: number;
  saturn: number;
  pluto: number;
  neptune: number;
}): CelestialTimbreState["leadTone"] {
  if (values.saturn > 0.62 || values.pluto > 0.62) {
    return "dark";
  }

  if (values.mercury > 0.64 || values.uranus > 0.62) {
    return values.neptune > 0.48 || values.venus > 0.5 ? "breathy" : "soft";
  }

  if (values.neptune > 0.62) {
    return "breathy";
  }

  if (values.moon > 0.58 || values.venus > 0.58) {
    return "soft";
  }

  return "thin";
}

export function resolveCelestialTimbre(
  skyState: SkyState,
  aspects = skyState.aspects
): CelestialTimbreState {
  const moon = longitudeIntensity(getLongitude(skyState, "Moon"));
  const sun = longitudeIntensity(getLongitude(skyState, "Sun"), 30);
  const mercury = longitudeIntensity(getLongitude(skyState, "Mercury"), 90);
  const venus = longitudeIntensity(getLongitude(skyState, "Venus"), 45);
  const mars = longitudeIntensity(getLongitude(skyState, "Mars"), 120);
  const jupiter = longitudeIntensity(getLongitude(skyState, "Jupiter"), 180);
  const saturn = longitudeIntensity(getLongitude(skyState, "Saturn"), 210);
  const uranus = longitudeIntensity(getLongitude(skyState, "Uranus"), 270);
  const neptune = longitudeIntensity(getLongitude(skyState, "Neptune"), 300);
  const pluto = longitudeIntensity(getLongitude(skyState, "Pluto"), 330);
  const tension = aspectTension(aspects);

  const mercuryAspects = aspectStrength(aspects, "Mercury");
  const venusAspects = aspectStrength(aspects, "Venus");
  const marsAspects = aspectStrength(aspects, "Mars");
  const neptuneAspects = aspectStrength(aspects, "Neptune");
  const uranusAspects = aspectStrength(aspects, "Uranus");

  return {
    padWarmth: clamp01(0.48 + moon * 0.26 + venus * 0.24 + saturn * 0.06),
    padBrightness: clamp01(0.16 + sun * 0.22 + mercury * 0.06 - saturn * 0.16 - neptune * 0.08),
    padDetune: clamp01(0.16 + venus * 0.24 + uranus * 0.08 + jupiter * 0.08),
    filterCutoff: clamp01(0.14 + sun * 0.24 + mercury * 0.05 - saturn * 0.2 - pluto * 0.12),
    filterMovement: clamp01(0.03 + mercury * 0.1 + uranus * 0.12 + neptune * 0.08),
    reverbWet: clamp01(0.42 + venus * 0.18 + neptune * 0.3 + jupiter * 0.12),
    reverbDecay: clamp01(0.48 + neptune * 0.34 + jupiter * 0.18 + saturn * 0.1),
    delayWet: clamp01(0.12 + mercury * 0.08 + uranus * 0.06 + neptune * 0.12),
    shimmerAmount: clamp01(0.03 + neptune * 0.16 + uranus * 0.08 + sun * 0.04),
    noiseTexture: clamp01(0.04 + neptune * 0.14 + pluto * 0.1 + uranus * 0.04),
    stereoWidth: clamp01(0.46 + jupiter * 0.26 + venus * 0.18 + uranus * 0.04),
    distortionAmount: clamp01(0.005 + mars * 0.035 + tension * 0.035 + pluto * 0.02),
    leadActivity: clamp01(
      0.08 +
        mercury * 0.24 +
        moon * 0.12 +
        venus * 0.1 +
        mercuryAspects * 0.18 +
        uranusAspects * 0.08 -
        saturn * 0.14
    ),
    leadRegister: chooseLeadRegister(saturn, jupiter, sun),
    leadTone: chooseLeadTone({
      moon,
      venus: venus + venusAspects,
      mercury: mercury + mercuryAspects,
      uranus: uranus + uranusAspects,
      saturn,
      pluto,
      neptune: neptune + neptuneAspects + marsAspects * 0.2
    })
  };
}
