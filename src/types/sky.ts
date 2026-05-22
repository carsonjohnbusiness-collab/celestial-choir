export type PlanetName =
  | "Sun"
  | "Moon"
  | "Mercury"
  | "Venus"
  | "Mars"
  | "Jupiter"
  | "Saturn"
  | "Uranus"
  | "Neptune"
  | "Pluto";

export type MoonPhaseName =
  | "new"
  | "waxingCrescent"
  | "firstQuarter"
  | "waxingGibbous"
  | "full"
  | "waningGibbous"
  | "lastQuarter"
  | "waningCrescent";

export type ZodiacSign =
  | "Aries"
  | "Taurus"
  | "Gemini"
  | "Cancer"
  | "Leo"
  | "Virgo"
  | "Libra"
  | "Scorpio"
  | "Sagittarius"
  | "Capricorn"
  | "Aquarius"
  | "Pisces";

export type Season = "winter" | "spring" | "summer" | "autumn";

export type AspectType =
  | "conjunction"
  | "sextile"
  | "square"
  | "trine"
  | "opposition";

export type Aspect = {
  bodyA: string;
  bodyB: string;
  angle: number;
  type: AspectType;
  orb: number;
  strength: number;
};

export type EmotionalProfile = {
  calm: number;
  tension: number;
  expansion: number;
  introspection: number;
  brightness: number;
  mystery: number;
  grounding: number;
  movement: number;
  warmth: number;
};

export type SkyState = {
  timestamp: string;
  location: {
    lat: number;
    lng: number;
  };
  sunLongitude: number;
  moonLongitude: number;
  moonPhaseAngle: number;
  moonPhase: MoonPhaseName;
  sunSign: ZodiacSign;
  moonSign: ZodiacSign;
  season: Season;
  planetLongitudes: Record<string, number>;
  aspects: Aspect[];
  retrogrades: string[];
};
