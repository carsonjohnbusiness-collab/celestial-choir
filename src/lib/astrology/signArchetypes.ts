import type { EmotionalProfile } from "@/lib/astrology/emotionalProfile";
import type { ZodiacSign } from "@/types/sky";

export const signEmotionalModifiers: Record<ZodiacSign, Partial<EmotionalProfile>> = {
  Aries: {
    movement: 0.25,
    tension: 0.15,
    brightness: 0.1
  },
  Taurus: {
    grounding: 0.3,
    warmth: 0.2,
    calm: 0.1
  },
  Gemini: {
    movement: 0.25,
    brightness: 0.15,
    mystery: 0.05
  },
  Cancer: {
    introspection: 0.25,
    warmth: 0.15,
    calm: 0.15
  },
  Leo: {
    brightness: 0.3,
    expansion: 0.2,
    warmth: 0.15
  },
  Virgo: {
    grounding: 0.25,
    calm: 0.1,
    movement: -0.05
  },
  Libra: {
    calm: 0.2,
    warmth: 0.2,
    tension: -0.1
  },
  Scorpio: {
    mystery: 0.3,
    tension: 0.15,
    introspection: 0.2
  },
  Sagittarius: {
    expansion: 0.3,
    movement: 0.15,
    brightness: 0.15
  },
  Capricorn: {
    grounding: 0.35,
    introspection: 0.15,
    brightness: -0.1
  },
  Aquarius: {
    mystery: 0.2,
    movement: 0.2,
    brightness: 0.1
  },
  Pisces: {
    mystery: 0.3,
    calm: 0.2,
    introspection: 0.15
  }
};

export function getSignModifier(sign: ZodiacSign): Partial<EmotionalProfile> {
  return signEmotionalModifiers[sign] ?? {};
}
