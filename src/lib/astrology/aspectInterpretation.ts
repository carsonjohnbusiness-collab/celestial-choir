import type { EmotionalProfile } from "@/lib/astrology/emotionalProfile";
import type { Aspect } from "@/types/sky";

export type AspectInterpretation = {
  consonance: number;
  dissonance: number;
  stereoWidth: number;
  harmonicDensity: number;
  modulation: number;
  emotionalModifier: Partial<EmotionalProfile>;
};

const emptyInterpretation: AspectInterpretation = {
  consonance: 0,
  dissonance: 0,
  stereoWidth: 0,
  harmonicDensity: 0,
  modulation: 0,
  emotionalModifier: {}
};

function scaleModifier(
  modifier: Partial<EmotionalProfile>,
  strength: number
): Partial<EmotionalProfile> {
  return Object.fromEntries(
    Object.entries(modifier).map(([key, value]) => [key, value * strength])
  ) as Partial<EmotionalProfile>;
}

export function interpretAspect(aspect: Aspect): AspectInterpretation {
  const strength = aspect.strength;

  switch (aspect.type) {
    case "conjunction":
      return {
        consonance: 0.2 * strength,
        dissonance: 0,
        stereoWidth: 0,
        harmonicDensity: 0.15 * strength,
        modulation: 0.05 * strength,
        emotionalModifier: {}
      };
    case "sextile":
      return {
        consonance: 0.25 * strength,
        dissonance: 0,
        stereoWidth: 0,
        harmonicDensity: 0,
        modulation: 0,
        emotionalModifier: scaleModifier({ calm: 0.1, warmth: 0.1 }, strength)
      };
    case "trine":
      return {
        consonance: 0.35 * strength,
        dissonance: 0,
        stereoWidth: 0,
        harmonicDensity: 0,
        modulation: 0,
        emotionalModifier: scaleModifier({ warmth: 0.15, expansion: 0.1 }, strength)
      };
    case "square":
      return {
        consonance: 0,
        dissonance: 0.35 * strength,
        stereoWidth: 0,
        harmonicDensity: 0,
        modulation: 0.2 * strength,
        emotionalModifier: scaleModifier({ tension: 0.25 }, strength)
      };
    case "opposition":
      return {
        consonance: 0,
        dissonance: 0.2 * strength,
        stereoWidth: 0.35 * strength,
        harmonicDensity: 0,
        modulation: 0,
        emotionalModifier: scaleModifier({ tension: 0.15, mystery: 0.1 }, strength)
      };
    default:
      return emptyInterpretation;
  }
}

export function interpretAspects(aspects: Aspect[]): AspectInterpretation {
  return aspects.reduce<AspectInterpretation>(
    (summary, aspect) => {
      const interpretation = interpretAspect(aspect);

      return {
        consonance: summary.consonance + interpretation.consonance,
        dissonance: summary.dissonance + interpretation.dissonance,
        stereoWidth: summary.stereoWidth + interpretation.stereoWidth,
        harmonicDensity: summary.harmonicDensity + interpretation.harmonicDensity,
        modulation: summary.modulation + interpretation.modulation,
        emotionalModifier: {
          calm:
            (summary.emotionalModifier.calm ?? 0) +
            (interpretation.emotionalModifier.calm ?? 0),
          tension:
            (summary.emotionalModifier.tension ?? 0) +
            (interpretation.emotionalModifier.tension ?? 0),
          expansion:
            (summary.emotionalModifier.expansion ?? 0) +
            (interpretation.emotionalModifier.expansion ?? 0),
          introspection:
            (summary.emotionalModifier.introspection ?? 0) +
            (interpretation.emotionalModifier.introspection ?? 0),
          brightness:
            (summary.emotionalModifier.brightness ?? 0) +
            (interpretation.emotionalModifier.brightness ?? 0),
          mystery:
            (summary.emotionalModifier.mystery ?? 0) +
            (interpretation.emotionalModifier.mystery ?? 0),
          grounding:
            (summary.emotionalModifier.grounding ?? 0) +
            (interpretation.emotionalModifier.grounding ?? 0),
          movement:
            (summary.emotionalModifier.movement ?? 0) +
            (interpretation.emotionalModifier.movement ?? 0),
          warmth:
            (summary.emotionalModifier.warmth ?? 0) +
            (interpretation.emotionalModifier.warmth ?? 0)
        }
      };
    },
    { ...emptyInterpretation }
  );
}
