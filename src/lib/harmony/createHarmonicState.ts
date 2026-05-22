import type { HarmonicState } from "@/types/music";
import {
  interpretSky,
  type AstrologyInterpretation
} from "@/lib/astrology/interpretSky";
import {
  buildScale,
  createCelestialChordProgression
} from "@/lib/harmony/chordProgressions";
import type { MoonPhaseName, Season, SkyState } from "@/types/sky";

const moonPhaseRoots: Record<MoonPhaseName, string> = {
  new: "D",
  waxingCrescent: "E",
  firstQuarter: "F#",
  waxingGibbous: "G",
  full: "A",
  waningGibbous: "G",
  lastQuarter: "F",
  waningCrescent: "D"
};

const seasonModes: Record<Season, string> = {
  winter: "aeolian",
  spring: "lydian",
  summer: "ionian",
  autumn: "dorian"
};

const noteNames = [
  "C",
  "C#",
  "D",
  "D#",
  "E",
  "F",
  "F#",
  "G",
  "G#",
  "A",
  "A#",
  "B"
];

const moonDensity: Record<MoonPhaseName, number> = {
  new: 0.18,
  waxingCrescent: 0.32,
  firstQuarter: 0.48,
  waxingGibbous: 0.68,
  full: 0.9,
  waningGibbous: 0.64,
  lastQuarter: 0.42,
  waningCrescent: 0.22
};

function clamp(value: number): number {
  return Math.min(1, Math.max(0, value));
}

function noteToHz(note: string, octave = 3): number {
  const noteIndex = noteNames.indexOf(note);
  const a4Index = noteNames.indexOf("A") + 4 * 12;
  const targetIndex = noteIndex + octave * 12;
  return Number((440 * 2 ** ((targetIndex - a4Index) / 12)).toFixed(2));
}

function scaled(value: number, min: number, max: number): number {
  return min + clamp(value) * (max - min);
}

function synthPalette(interpretation: AstrologyInterpretation): string[] {
  const profile = interpretation.emotionalProfile;
  const palette = [...interpretation.soundArchetypes.paletteHints];

  if (profile.grounding > 0.6 && !palette.includes("low earth drone")) {
    palette.push("low earth drone");
  }

  if (profile.warmth > 0.6 && !palette.includes("warm body pad")) {
    palette.push("warm body pad");
  }

  if (profile.brightness > 0.65 && !palette.includes("soft bell overtone")) {
    palette.push("soft bell overtone");
  }

  return palette.slice(0, 5);
}

export function createHarmonicState(
  skyState: SkyState,
  interpretation = interpretSky(skyState)
): HarmonicState {
  const tonic = moonPhaseRoots[skyState.moonPhase];
  const mode = seasonModes[skyState.season];
  const scaleNotes = buildScale(tonic, mode);
  const emotion = interpretation.emotionalProfile;
  const aspectSummary = interpretation.aspectSummary;

  const tension = clamp(
    emotion.tension * 0.72 + aspectSummary.dissonance * 0.42 - aspectSummary.consonance * 0.16
  );
  const brightness = clamp(
    emotion.brightness + emotion.expansion * 0.12 - emotion.introspection * 0.08
  );
  const warmth = clamp(emotion.warmth * 0.62 + emotion.calm * 0.22 + 0.12);
  const motion = clamp(
    emotion.movement + aspectSummary.modulation * 0.24 + interpretation.soundArchetypes.randomness * 0.12
  );
  const darkness = clamp(emotion.mystery * 0.35 + emotion.introspection * 0.22);
  const harmonicDensity = clamp(
    moonDensity[skyState.moonPhase] +
      emotion.expansion * 0.14 +
      aspectSummary.harmonicDensity * 0.32 +
      aspectSummary.consonance * 0.16 -
      tension * 0.08
  );
  const filterCutoff = Math.round(
    520 + brightness * 2100 + emotion.warmth * 260 - emotion.introspection * 520
  );
  const chordDetails = createCelestialChordProgression(
    {
      music: {
        tonic,
        mode
      }
    },
    interpretation
  );

  return {
    timestamp: skyState.timestamp,
    location: skyState.location,
    astronomy: {
      moonPhase: skyState.moonPhase,
      moonPhaseAngle: skyState.moonPhaseAngle,
      moonLongitude: skyState.moonLongitude,
      sunLongitude: skyState.sunLongitude,
      planetLongitudes: skyState.planetLongitudes,
      aspects: skyState.aspects,
      retrogrades: skyState.retrogrades
    },
    astrology: {
      moonSign: skyState.moonSign,
      sunSign: skyState.sunSign,
      season: skyState.season,
      chineseYearAnimal: interpretation.chineseYearAnimal,
      emotionalProfile: emotion
    },
    music: {
      tonic,
      tonicHz: noteToHz(tonic, 3),
      mode,
      scaleNotes,
      tuningSystem: "equal",
      harmonicDensity,
      tension,
      brightness,
      warmth,
      motion,
      darkness,
      currentChord: chordDetails.currentChord,
      chordProgression: chordDetails.chordProgression,
      chordChangeIntervalSeconds: chordDetails.chordChangeIntervalSeconds,
      voicingStyle: chordDetails.voicingStyle
    },
    sound: {
      synthPalette: synthPalette(interpretation),
      reverbAmount: clamp(0.26 + emotion.mystery * 0.28 + warmth * 0.14),
      delayAmount: clamp(0.08 + motion * 0.16 + tension * 0.04),
      filterCutoff: Math.max(420, Math.min(2600, filterCutoff)),
      modulationRate: Number(
        (0.025 + motion * 0.12 + interpretation.soundArchetypes.modulation * 0.04).toFixed(3)
      ),
      stereoWidth: clamp(0.38 + emotion.expansion * 0.28 + aspectSummary.stereoWidth * 0.42),
      droneLevel: clamp(scaled(emotion.calm, 0.42, 0.62) + emotion.grounding * 0.16),
      pulseLevel: clamp(0.03 + motion * 0.16),
      shimmerLevel: clamp(0.08 + emotion.mystery * 0.22 + brightness * 0.08)
    }
  };
}
