import type { EmotionalProfile } from "@/lib/astrology/emotionalProfile";

export type ChineseZodiacAnimal =
  | "Rat"
  | "Ox"
  | "Tiger"
  | "Rabbit"
  | "Dragon"
  | "Snake"
  | "Horse"
  | "Goat"
  | "Monkey"
  | "Rooster"
  | "Dog"
  | "Pig";

export type ChineseZodiacSoundProfile = {
  synthType: "pluck" | "drone" | "bass" | "pad" | "shimmer" | "glide" | "bell";
  emotionalModifier: Partial<EmotionalProfile>;
  modulation?: number;
  randomness?: number;
  precision?: number;
};

const cycle: ChineseZodiacAnimal[] = [
  "Rat",
  "Ox",
  "Tiger",
  "Rabbit",
  "Dragon",
  "Snake",
  "Horse",
  "Goat",
  "Monkey",
  "Rooster",
  "Dog",
  "Pig"
];

export const animalSoundProfiles: Record<
  ChineseZodiacAnimal,
  ChineseZodiacSoundProfile
> = {
  Rat: {
    synthType: "pluck",
    emotionalModifier: { movement: 0.2 },
    randomness: 0.15
  },
  Ox: {
    synthType: "drone",
    emotionalModifier: { grounding: 0.25, movement: -0.1 }
  },
  Tiger: {
    synthType: "bass",
    emotionalModifier: { tension: 0.2, movement: 0.15 }
  },
  Rabbit: {
    synthType: "pad",
    emotionalModifier: { calm: 0.2, warmth: 0.1 }
  },
  Dragon: {
    synthType: "shimmer",
    emotionalModifier: { expansion: 0.3, brightness: 0.2 }
  },
  Snake: {
    synthType: "glide",
    emotionalModifier: { mystery: 0.2 },
    modulation: 0.2
  },
  Horse: {
    synthType: "pluck",
    emotionalModifier: { movement: 0.3, brightness: 0.1 }
  },
  Goat: {
    synthType: "pad",
    emotionalModifier: { warmth: 0.25, calm: 0.1 }
  },
  Monkey: {
    synthType: "pluck",
    emotionalModifier: { movement: 0.2 },
    randomness: 0.25
  },
  Rooster: {
    synthType: "bell",
    emotionalModifier: { brightness: 0.25 },
    precision: 0.2
  },
  Dog: {
    synthType: "drone",
    emotionalModifier: { grounding: 0.2, warmth: 0.1 }
  },
  Pig: {
    synthType: "pad",
    emotionalModifier: { warmth: 0.25, calm: 0.15 }
  }
};

export function getChineseZodiacAnimal(year: number): ChineseZodiacAnimal {
  const horseIndex = cycle.indexOf("Horse");
  const offset = year - 2026;
  return cycle[((horseIndex + offset) % cycle.length + cycle.length) % cycle.length];
}

export function getChineseZodiacSoundProfile(
  animal: ChineseZodiacAnimal
): ChineseZodiacSoundProfile {
  return animalSoundProfiles[animal];
}
