import { interpretSky } from "@/lib/astrology/interpretSky";
import type { SkyState } from "@/types/sky";

const baseSkyState: SkyState = {
  timestamp: "2026-05-21T18:00:00.000Z",
  location: {
    lat: 38.73,
    lng: -120.8
  },
  sunLongitude: 61,
  moonLongitude: 347,
  moonPhaseAngle: 134,
  moonPhase: "waxingGibbous",
  sunSign: "Gemini",
  moonSign: "Pisces",
  season: "spring",
  planetLongitudes: {
    Venus: 338,
    Mars: 143,
    Saturn: 236,
    Neptune: 342
  },
  aspects: [
    {
      bodyA: "Mars",
      bodyB: "Saturn",
      angle: 90,
      type: "square",
      orb: 2,
      strength: 0.67
    },
    {
      bodyA: "Venus",
      bodyB: "Neptune",
      angle: 120,
      type: "trine",
      orb: 1,
      strength: 0.83
    }
  ],
  retrogrades: []
};

export function runAstrologySanityChecks(): boolean {
  const interpretation = interpretSky(baseSkyState);
  const profile = interpretation.emotionalProfile;
  const values = Object.values(profile);

  return (
    interpretation.moonSign === "Pisces" &&
    interpretation.chineseYearAnimal === "Horse" &&
    profile.mystery > 0.6 &&
    profile.calm > 0.45 &&
    profile.tension > 0.35 &&
    profile.warmth > 0.55 &&
    interpretation.aspectSummary.consonance > 0 &&
    interpretation.aspectSummary.dissonance > 0 &&
    interpretation.soundArchetypes.primarySynthType === "pluck" &&
    profile.movement > 0.45 &&
    values.every((value) => value >= 0 && value <= 1)
  );
}
