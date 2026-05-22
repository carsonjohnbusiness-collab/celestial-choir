import {
  Body,
  Ecliptic,
  EclipticGeoMoon,
  GeoVector,
  MoonPhase,
  SunPosition
} from "astronomy-engine";
import type { PlanetName, SkyState } from "@/types/sky";
import { calculateAspects } from "@/lib/astronomy/calculateAspects";
import { getMoonPhaseName } from "@/lib/astronomy/moonPhase";
import {
  getSeasonFromDate,
  longitudeToZodiacSign,
  normalizeDegrees
} from "@/lib/astronomy/zodiac";

const planets: PlanetName[] = [
  "Mercury",
  "Venus",
  "Mars",
  "Jupiter",
  "Saturn",
  "Uranus",
  "Neptune",
  "Pluto"
];

const bodyByName: Record<PlanetName, Body> = {
  Sun: Body.Sun,
  Moon: Body.Moon,
  Mercury: Body.Mercury,
  Venus: Body.Venus,
  Mars: Body.Mars,
  Jupiter: Body.Jupiter,
  Saturn: Body.Saturn,
  Uranus: Body.Uranus,
  Neptune: Body.Neptune,
  Pluto: Body.Pluto
};

function getGeocentricEclipticLongitude(body: Body, date: Date): number {
  const vector = GeoVector(body, date, true);
  return normalizeDegrees(Ecliptic(vector).elon);
}

export async function getSkyState(input: {
  date: Date;
  latitude: number;
  longitude: number;
}): Promise<SkyState> {
  const sunLongitude = normalizeDegrees(SunPosition(input.date).elon);
  const moonLongitude = normalizeDegrees(EclipticGeoMoon(input.date).lon);
  const moonPhaseAngle = normalizeDegrees(MoonPhase(input.date));
  const planetLongitudes: Record<string, number> = {};

  for (const planet of planets) {
    try {
      planetLongitudes[planet] = Number(
        getGeocentricEclipticLongitude(bodyByName[planet], input.date).toFixed(3)
      );
    } catch (error) {
      if (planet !== "Pluto") {
        throw error;
      }
    }
  }

  const aspectLongitudes = {
    Sun: sunLongitude,
    Moon: moonLongitude,
    ...planetLongitudes
  };

  return {
    timestamp: input.date.toISOString(),
    location: {
      lat: input.latitude,
      lng: input.longitude
    },
    sunLongitude: Number(sunLongitude.toFixed(3)),
    moonLongitude: Number(moonLongitude.toFixed(3)),
    moonPhaseAngle: Number(moonPhaseAngle.toFixed(3)),
    moonPhase: getMoonPhaseName(moonPhaseAngle),
    sunSign: longitudeToZodiacSign(sunLongitude),
    moonSign: longitudeToZodiacSign(moonLongitude),
    season: getSeasonFromDate(input.date),
    planetLongitudes,
    aspects: calculateAspects(aspectLongitudes),
    // TODO: derive apparent retrograde motion by comparing geocentric longitude
    // over adjacent dates. For MVP we keep the field stable and explicit.
    retrogrades: []
  };
}
