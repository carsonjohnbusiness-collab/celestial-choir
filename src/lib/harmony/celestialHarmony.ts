import type { Aspect, SkyState, ZodiacSign } from "@/types/sky";
import { longitudeToZodiacSign, normalizeDegrees } from "@/lib/astronomy/zodiac";

export type ElementName = "fire" | "earth" | "air" | "water";

export type ModalityName = "cardinal" | "fixed" | "mutable";

export type TonicResolutionDetails = {
  weightedLongitude: number;
  pitchClass: string;
  contributingBodies: Array<{
    body: string;
    longitude: number;
    weight: number;
  }>;
};

export type ModeResolutionDetails = {
  mode: string;
  dominantElement: ElementName;
  elementBalance: Record<ElementName, number>;
  sunModality: ModalityName;
};

const pitchClasses = [
  "C",
  "C#",
  "D",
  "D#",
  "E",
  "F",
  "F#",
  "G",
  "G#",
  "A",
  "A#",
  "B"
];

const baseBodyWeights: Record<string, number> = {
  Moon: 0.35,
  Sun: 0.2,
  Venus: 0.12,
  Jupiter: 0.1,
  Saturn: 0.08,
  Mars: 0.05,
  Mercury: 0.05,
  Uranus: 0.04,
  Neptune: 0.04,
  Pluto: 0.03
};

const signElements: Record<ZodiacSign, ElementName> = {
  Aries: "fire",
  Leo: "fire",
  Sagittarius: "fire",
  Taurus: "earth",
  Virgo: "earth",
  Capricorn: "earth",
  Gemini: "air",
  Libra: "air",
  Aquarius: "air",
  Cancer: "water",
  Scorpio: "water",
  Pisces: "water"
};

const signModalities: Record<ZodiacSign, ModalityName> = {
  Aries: "cardinal",
  Cancer: "cardinal",
  Libra: "cardinal",
  Capricorn: "cardinal",
  Taurus: "fixed",
  Leo: "fixed",
  Scorpio: "fixed",
  Aquarius: "fixed",
  Gemini: "mutable",
  Virgo: "mutable",
  Sagittarius: "mutable",
  Pisces: "mutable"
};

function longitudeToPitchClass(longitude: number): string {
  return pitchClasses[Math.floor(normalizeDegrees(longitude) / 30)] ?? "C";
}

function allLongitudes(skyState: SkyState): Record<string, number> {
  return {
    Sun: skyState.sunLongitude,
    Moon: skyState.moonLongitude,
    ...skyState.planetLongitudes
  };
}

function adjustedWeights(skyState: SkyState): Record<string, number> {
  const weights = { ...baseBodyWeights };

  if (skyState.moonPhase === "full") {
    weights.Moon += 0.1;
  }

  if (skyState.moonPhase === "new") {
    weights.Moon += 0.04;
    weights.Sun += 0.06;
  }

  return weights;
}

export function resolveTonicFromSky(skyState: SkyState): TonicResolutionDetails {
  const longitudes = allLongitudes(skyState);
  const weights = adjustedWeights(skyState);
  let x = 0;
  let y = 0;
  const contributingBodies: TonicResolutionDetails["contributingBodies"] = [];

  for (const [body, longitude] of Object.entries(longitudes)) {
    const weight = weights[body] ?? 0;

    if (weight <= 0) {
      continue;
    }

    const radians = normalizeDegrees(longitude) * (Math.PI / 180);
    x += Math.cos(radians) * weight;
    y += Math.sin(radians) * weight;
    contributingBodies.push({
      body,
      longitude: Number(normalizeDegrees(longitude).toFixed(3)),
      weight: Number(weight.toFixed(3))
    });
  }

  const weightedLongitude = normalizeDegrees(Math.atan2(y, x) * (180 / Math.PI));

  return {
    weightedLongitude: Number(weightedLongitude.toFixed(3)),
    pitchClass: longitudeToPitchClass(weightedLongitude),
    contributingBodies
  };
}

export function resolveModeFromSky(skyState: SkyState): ModeResolutionDetails {
  const elementBalance: Record<ElementName, number> = {
    fire: 0,
    earth: 0,
    air: 0,
    water: 0
  };
  const weights = adjustedWeights(skyState);

  for (const [body, longitude] of Object.entries(allLongitudes(skyState))) {
    const sign = longitudeToZodiacSign(longitude);
    const element = signElements[sign];
    elementBalance[element] += weights[body] ?? 0.04;
  }

  const dominantElement = (Object.entries(elementBalance).sort(
    (a, b) => b[1] - a[1]
  )[0]?.[0] ?? "water") as ElementName;
  const sunModality = signModalities[skyState.sunSign];
  const modeByElement: Record<ElementName, string> = {
    fire: "major",
    earth: sunModality === "fixed" ? "naturalMinor" : "major",
    air: "major",
    water: sunModality === "mutable" ? "naturalMinor" : "harmonicMinor"
  };

  return {
    mode: modeByElement[dominantElement],
    dominantElement,
    elementBalance: {
      fire: Number(elementBalance.fire.toFixed(3)),
      earth: Number(elementBalance.earth.toFixed(3)),
      air: Number(elementBalance.air.toFixed(3)),
      water: Number(elementBalance.water.toFixed(3))
    },
    sunModality
  };
}

function longitudeToScaleDegree(longitude: number, tonicLongitude: number): number {
  const relative = normalizeDegrees(longitude - tonicLongitude);
  return Math.max(1, Math.min(7, Math.round(relative / (360 / 7)) + 1));
}

export function aspectToScaleDegrees(
  aspect: Aspect,
  tonicLongitude: number,
  skyState: SkyState
): number[] {
  const longitudes = allLongitudes(skyState);
  const degreeA = longitudeToScaleDegree(longitudes[aspect.bodyA] ?? 0, tonicLongitude);
  const degreeB = longitudeToScaleDegree(longitudes[aspect.bodyB] ?? 0, tonicLongitude);

  if (aspect.type === "conjunction") {
    return [degreeA, degreeB];
  }

  if (aspect.type === "sextile") {
    return [degreeA, ((degreeA + 1) % 7) + 1, degreeB];
  }

  if (aspect.type === "trine") {
    return [degreeA, 4, 5, degreeB];
  }

  if (aspect.type === "square") {
    return [degreeA, 2, 4, degreeB];
  }

  return [degreeA, degreeB, 1];
}
