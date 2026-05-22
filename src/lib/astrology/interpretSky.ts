import {
  type EmotionalProfile,
  mergeProfiles,
  neutralEmotionalProfile,
  normalizeProfile
} from "@/lib/astrology/emotionalProfile";
import {
  getChineseZodiacAnimal,
  getChineseZodiacSoundProfile,
  type ChineseZodiacAnimal,
  type ChineseZodiacSoundProfile
} from "@/lib/astrology/chineseZodiac";
import { getPlanetModifier } from "@/lib/astrology/planetArchetypes";
import { getSignModifier } from "@/lib/astrology/signArchetypes";
import {
  interpretAspects,
  type AspectInterpretation
} from "@/lib/astrology/aspectInterpretation";
import type { Season, SkyState, ZodiacSign } from "@/types/sky";

export type SoundArchetypes = {
  primarySynthType: ChineseZodiacSoundProfile["synthType"];
  paletteHints: string[];
  randomness: number;
  precision: number;
  modulation: number;
};

export type AstrologyInterpretation = {
  moonSign: ZodiacSign;
  sunSign: ZodiacSign;
  season: Season;
  chineseYearAnimal: ChineseZodiacAnimal;
  emotionalProfile: EmotionalProfile;
  aspectSummary: AspectInterpretation;
  soundArchetypes: SoundArchetypes;
};

function yearFromSkyState(skyState: SkyState): number {
  return new Date(skyState.timestamp).getFullYear();
}

function activeAspectPlanets(skyState: SkyState): Set<string> {
  const planets = new Set<string>();

  for (const aspect of skyState.aspects) {
    planets.add(aspect.bodyA);
    planets.add(aspect.bodyB);
  }

  return planets;
}

function seasonModifier(season: Season): Partial<EmotionalProfile> {
  switch (season) {
    case "spring":
      return { expansion: 0.12, brightness: 0.08, movement: 0.05 };
    case "summer":
      return { warmth: 0.12, brightness: 0.12, expansion: 0.08 };
    case "autumn":
      return { introspection: 0.12, grounding: 0.08, warmth: 0.04 };
    case "winter":
      return { introspection: 0.16, calm: 0.08, brightness: -0.08 };
    default:
      return {};
  }
}

function paletteHints(
  animalProfile: ChineseZodiacSoundProfile,
  profile: EmotionalProfile
): string[] {
  const hints = ["deep drone", "warm pad"];

  if (profile.mystery > 0.58) {
    hints.push("shimmer noise");
  }

  if (profile.movement > 0.55 || animalProfile.synthType === "pluck") {
    hints.push("soft pulse");
  }

  if (animalProfile.synthType !== "pad" && animalProfile.synthType !== "drone") {
    hints.push(`${animalProfile.synthType} color`);
  }

  return Array.from(new Set(hints));
}

export function interpretSky(skyState: SkyState): AstrologyInterpretation {
  let emotionalProfile = { ...neutralEmotionalProfile };
  const aspectSummary = interpretAspects(skyState.aspects);
  const chineseYearAnimal = getChineseZodiacAnimal(yearFromSkyState(skyState));
  const animalProfile = getChineseZodiacSoundProfile(chineseYearAnimal);

  emotionalProfile = mergeProfiles(
    emotionalProfile,
    getSignModifier(skyState.sunSign),
    0.5
  );
  emotionalProfile = mergeProfiles(emotionalProfile, seasonModifier(skyState.season), 0.45);
  emotionalProfile = mergeProfiles(emotionalProfile, getSignModifier(skyState.moonSign), 1);

  for (const planet of Array.from(activeAspectPlanets(skyState))) {
    emotionalProfile = mergeProfiles(emotionalProfile, getPlanetModifier(planet), 0.3);
  }

  emotionalProfile = mergeProfiles(emotionalProfile, aspectSummary.emotionalModifier, 1);
  emotionalProfile = mergeProfiles(
    emotionalProfile,
    animalProfile.emotionalModifier,
    0.35
  );
  emotionalProfile = normalizeProfile(emotionalProfile);

  return {
    moonSign: skyState.moonSign,
    sunSign: skyState.sunSign,
    season: skyState.season,
    chineseYearAnimal,
    emotionalProfile,
    aspectSummary,
    soundArchetypes: {
      primarySynthType: animalProfile.synthType,
      paletteHints: paletteHints(animalProfile, emotionalProfile),
      randomness: animalProfile.randomness ?? 0,
      precision: animalProfile.precision ?? 0,
      modulation: (animalProfile.modulation ?? 0) + aspectSummary.modulation
    }
  };
}
