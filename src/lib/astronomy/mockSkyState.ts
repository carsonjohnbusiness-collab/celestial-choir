import type { SkyState } from "@/types/sky";

export const mockSkyState: SkyState = {
  timestamp: new Date().toISOString(),
  location: {
    lat: 34.0522,
    lng: -118.2437
  },
  moonPhaseAngle: 134,
  moonPhase: "waxingGibbous",
  moonLongitude: 347,
  sunLongitude: 61,
  planetLongitudes: {
    Mercury: 75,
    Venus: 338,
    Mars: 143,
    Jupiter: 93,
    Saturn: 236,
    Uranus: 49,
    Neptune: 342,
    Pluto: 302
  },
  aspects: [
    {
      bodyA: "Venus",
      bodyB: "Neptune",
      angle: 120,
      type: "trine",
      orb: 2,
      strength: 0.78
    },
    {
      bodyA: "Mars",
      bodyB: "Saturn",
      angle: 90,
      type: "square",
      orb: 4,
      strength: 0.56
    }
  ],
  retrogrades: [],
  moonSign: "Pisces",
  sunSign: "Gemini",
  season: "spring"
};
