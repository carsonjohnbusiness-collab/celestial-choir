import type { EmotionalProfile } from "@/lib/astrology/emotionalProfile";

export const planetEmotionalModifiers: Record<string, Partial<EmotionalProfile>> = {
  Sun: {
    brightness: 0.25,
    expansion: 0.15,
    warmth: 0.1
  },
  Moon: {
    calm: 0.15,
    introspection: 0.2,
    mystery: 0.1
  },
  Mercury: {
    movement: 0.25,
    brightness: 0.1
  },
  Venus: {
    warmth: 0.3,
    calm: 0.2,
    tension: -0.15
  },
  Mars: {
    tension: 0.35,
    movement: 0.25,
    calm: -0.2
  },
  Jupiter: {
    expansion: 0.35,
    brightness: 0.15,
    warmth: 0.1
  },
  Saturn: {
    grounding: 0.35,
    introspection: 0.25,
    brightness: -0.15,
    movement: -0.15
  },
  Uranus: {
    movement: 0.25,
    mystery: 0.2,
    tension: 0.15
  },
  Neptune: {
    mystery: 0.35,
    calm: 0.15,
    grounding: -0.15
  },
  Pluto: {
    mystery: 0.3,
    tension: 0.2,
    introspection: 0.25
  }
};

export function getPlanetModifier(planetName: string): Partial<EmotionalProfile> {
  return planetEmotionalModifiers[planetName] ?? {};
}
