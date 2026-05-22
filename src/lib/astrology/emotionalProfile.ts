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

export const neutralEmotionalProfile: EmotionalProfile = {
  calm: 0.5,
  tension: 0.2,
  expansion: 0.3,
  introspection: 0.3,
  brightness: 0.4,
  mystery: 0.3,
  grounding: 0.4,
  movement: 0.3,
  warmth: 0.4
};

const profileKeys: Array<keyof EmotionalProfile> = [
  "calm",
  "tension",
  "expansion",
  "introspection",
  "brightness",
  "mystery",
  "grounding",
  "movement",
  "warmth"
];

export function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

export function mergeProfiles(
  base: EmotionalProfile,
  modifier: Partial<EmotionalProfile>,
  weight = 1
): EmotionalProfile {
  const next = { ...base };

  for (const key of profileKeys) {
    next[key] = next[key] + (modifier[key] ?? 0) * weight;
  }

  return normalizeProfile(next);
}

export function normalizeProfile(profile: EmotionalProfile): EmotionalProfile {
  return {
    calm: clamp01(profile.calm),
    tension: clamp01(profile.tension),
    expansion: clamp01(profile.expansion),
    introspection: clamp01(profile.introspection),
    brightness: clamp01(profile.brightness),
    mystery: clamp01(profile.mystery),
    grounding: clamp01(profile.grounding),
    movement: clamp01(profile.movement),
    warmth: clamp01(profile.warmth)
  };
}
