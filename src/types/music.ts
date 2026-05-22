import type { SkyState } from "@/types/sky";
import type { EmotionalProfile } from "@/lib/astrology/emotionalProfile";

export type TuningSystem = "equal" | "just" | "pythagorean";

export type CelestialChord = {
  name: string;
  notes: string[];
  degree: number;
};

export type HarmonicState = {
  timestamp: string;
  location: SkyState["location"] & {
    label?: string;
  };
  astronomy: {
    moonPhase: SkyState["moonPhase"];
    moonPhaseAngle: number;
    moonLongitude: number;
    sunLongitude: number;
    planetLongitudes: Record<string, number>;
    aspects: SkyState["aspects"];
    retrogrades: string[];
  };
  astrology: {
    moonSign: SkyState["moonSign"];
    sunSign: SkyState["sunSign"];
    season: SkyState["season"];
    chineseYearAnimal?: string;
    emotionalProfile: EmotionalProfile;
  };
  music: {
    tonic: string;
    tonicHz: number;
    mode: string;
    scaleNotes: string[];
    tuningSystem: TuningSystem;
    harmonicDensity: number;
    tension: number;
    brightness: number;
    warmth: number;
    motion: number;
    darkness: number;
    currentChord: CelestialChord;
    chordProgression: CelestialChord[];
    chordChangeIntervalSeconds: number;
    voicingStyle: string;
  };
  sound: {
    synthPalette: string[];
    reverbAmount: number;
    delayAmount: number;
    filterCutoff: number;
    modulationRate: number;
    stereoWidth: number;
    droneLevel: number;
    pulseLevel: number;
    shimmerLevel: number;
  };
};
