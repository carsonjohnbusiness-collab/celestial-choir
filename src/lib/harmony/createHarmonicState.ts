import type { HarmonicState } from "@/types/music";
import {
  interpretSky,
  type AstrologyInterpretation
} from "@/lib/astrology/interpretSky";
import {
  buildScale,
  createCelestialChordProgression
} from "@/lib/harmony/chordProgressions";
import {
  resolveModeFromSky,
  resolveTonicFromSky
} from "@/lib/harmony/celestialHarmony";
import { resolveCelestialTimbre } from "@/lib/harmony/celestialTimbre";
import type { LeadPatternNote } from "@/types/music";
import type { MoonPhaseName, SkyState } from "@/types/sky";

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

function octaveForRegister(register: "low" | "mid" | "high"): number {
  if (register === "low") {
    return 3;
  }

  if (register === "high") {
    return 5;
  }

  return 4;
}

function noteWithoutOctave(note: string): string {
  return note.replace(/\d/g, "");
}

function createLeadPattern(
  scaleNotes: string[],
  chordDetails: {
    currentChord: { notes: string[] };
    chordProgression: Array<{ notes: string[] }>;
  },
  timbreState: ReturnType<typeof resolveCelestialTimbre>,
  tonic: string
): LeadPatternNote[] {
  const octave = octaveForRegister(timbreState.leadRegister);
  const chordTonePool = chordDetails.chordProgression
    .flatMap((chord) => chord.notes)
    .map(noteWithoutOctave);
  const uniqueChordTones = Array.from(new Set(chordTonePool));
  const passingTone = scaleNotes[1] ?? tonic;
  const tensionTone = scaleNotes[3] ?? scaleNotes[5] ?? tonic;
  const noteCount = timbreState.leadActivity > 0.58 ? 5 : timbreState.leadActivity > 0.34 ? 4 : 3;
  const baseDelay = Math.round(scaled(1 - timbreState.leadActivity, 8, 24));
  const notes = [
    { note: tonic, role: "tonic" as const },
    { note: uniqueChordTones[1] ?? scaleNotes[2] ?? tonic, role: "chord" as const },
    { note: passingTone, role: "passing" as const },
    { note: uniqueChordTones[2] ?? scaleNotes[4] ?? tonic, role: "chord" as const },
    { note: tensionTone, role: "tension" as const }
  ].slice(0, noteCount);

  return notes.map((entry, index) => ({
    note: `${entry.note}${entry.role === "tension" && timbreState.leadRegister !== "low" ? octave + 1 : octave}`,
    durationSeconds: Math.round(scaled(timbreState.padWarmth, 8, 18)),
    delaySeconds: baseDelay + index * Math.max(2, Math.round(baseDelay * 0.35)),
    role: entry.role
  }));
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
  interpretation = interpretSky(skyState),
  options?: {
    chordChangeIntervalSeconds?: number;
  }
): HarmonicState {
  const tonicResolution = resolveTonicFromSky(skyState);
  const modeResolution = resolveModeFromSky(skyState);
  const tonic = tonicResolution.pitchClass;
  const mode = modeResolution.mode;
  const scaleNotes = buildScale(tonic, mode);
  const emotion = interpretation.emotionalProfile;
  const aspectSummary = interpretation.aspectSummary;
  const timbreState = resolveCelestialTimbre(skyState, skyState.aspects);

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
    420 + brightness * 1350 + emotion.warmth * 180 - emotion.introspection * 520 - emotion.mystery * 220
  );
  const chordDetails = createCelestialChordProgression(
    skyState,
    {
      music: {
        tonic,
        mode
      }
    },
    interpretation,
    {
      tonicLongitude: tonicResolution.weightedLongitude,
      modeResolution,
      chordChangeIntervalSeconds: options?.chordChangeIntervalSeconds
    }
  );
  const leadPattern = createLeadPattern(scaleNotes, chordDetails, timbreState, tonic);
  const timbreFilterCutoff = Math.round(scaled(timbreState.filterCutoff, 360, 1900));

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
      voicingStyle: chordDetails.voicingStyle,
      tonicResolution,
      modeResolution,
      progressionDegrees: chordDetails.progressionDegrees
      ,
      timbreState,
      leadPattern,
      leadActivity: timbreState.leadActivity,
      leadTone: timbreState.leadTone
    },
    sound: {
      synthPalette: synthPalette(interpretation),
      reverbAmount: clamp(0.34 + timbreState.reverbWet * 0.46 + emotion.mystery * 0.12),
      delayAmount: clamp(0.08 + timbreState.delayWet * 0.32 + motion * 0.035),
      filterCutoff: Math.max(360, Math.min(1900, Math.round((filterCutoff + timbreFilterCutoff) / 2))),
      modulationRate: Number(
        (
          0.006 +
          motion * 0.025 +
          timbreState.filterMovement * 0.035 +
          interpretation.soundArchetypes.modulation * 0.008
        ).toFixed(3)
      ),
      stereoWidth: clamp(0.32 + timbreState.stereoWidth * 0.44 + aspectSummary.stereoWidth * 0.22),
      droneLevel: clamp(scaled(emotion.calm, 0.42, 0.62) + emotion.grounding * 0.16),
      pulseLevel: clamp(0.012 + motion * 0.075),
      shimmerLevel: clamp(0.012 + timbreState.shimmerAmount * 0.1 + timbreState.noiseTexture * 0.04)
    }
  };
}
