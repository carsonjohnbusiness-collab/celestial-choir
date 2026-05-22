import type { AstrologyInterpretation } from "@/lib/astrology/interpretSky";
import type { CelestialChord, HarmonicState } from "@/types/music";

export type VoicingStyle =
  | "suspended"
  | "add9"
  | "seventh"
  | "openFifth"
  | "softTension";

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

const modeIntervals: Record<string, number[]> = {
  ionian: [0, 2, 4, 5, 7, 9, 11],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  lydian: [0, 2, 4, 6, 7, 9, 11],
  aeolian: [0, 2, 3, 5, 7, 8, 10]
};

function noteIndex(note: string): number {
  return noteNames.indexOf(note.replace(/\d/g, ""));
}

function withOctave(note: string, octave: number): string {
  return `${note}${octave}`;
}

function noteToMidi(note: string): number {
  const pitch = note.replace(/\d/g, "");
  const octave = Number(note.match(/\d/)?.[0] ?? 4);
  return octave * 12 + noteIndex(pitch);
}

function midiToNote(midi: number): string {
  const pitch = noteNames[((midi % 12) + 12) % 12];
  const octave = Math.floor(midi / 12);
  return withOctave(pitch, octave);
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function buildScale(tonic: string, mode: string): string[] {
  const rootIndex = noteNames.indexOf(tonic);
  const intervals = modeIntervals[mode] ?? modeIntervals.ionian;

  return intervals.map((interval) => noteNames[(rootIndex + interval) % 12]);
}

export function buildDiatonicTriad(scaleNotes: string[], degree: number): string[] {
  const index = ((degree - 1) % scaleNotes.length + scaleNotes.length) % scaleNotes.length;

  return [
    scaleNotes[index],
    scaleNotes[(index + 2) % scaleNotes.length],
    scaleNotes[(index + 4) % scaleNotes.length]
  ];
}

export function buildSeventhChord(scaleNotes: string[], degree: number): string[] {
  const index = ((degree - 1) % scaleNotes.length + scaleNotes.length) % scaleNotes.length;

  return [
    scaleNotes[index],
    scaleNotes[(index + 2) % scaleNotes.length],
    scaleNotes[(index + 4) % scaleNotes.length],
    scaleNotes[(index + 6) % scaleNotes.length]
  ];
}

function add9(scaleNotes: string[], degree: number): string[] {
  const triad = buildDiatonicTriad(scaleNotes, degree);
  const index = ((degree - 1) % scaleNotes.length + scaleNotes.length) % scaleNotes.length;
  return [...triad, scaleNotes[(index + 1) % scaleNotes.length]];
}

function chordName(degree: number, style: VoicingStyle): string {
  const roman = ["i", "ii", "III", "IV", "V", "VI", "VII"][degree - 1] ?? `${degree}`;

  if (style === "suspended") {
    return `${roman} sus/add`;
  }

  if (style === "seventh") {
    return `${roman} maj7/min7`;
  }

  if (style === "openFifth") {
    return `${roman} open fifth`;
  }

  if (style === "softTension") {
    return degree === 2 ? `${roman} sus2 color` : `${roman} add9`;
  }

  return `${roman} add9`;
}

function suspended(scaleNotes: string[], degree: number): string[] {
  const index = ((degree - 1) % scaleNotes.length + scaleNotes.length) % scaleNotes.length;
  return [
    scaleNotes[index],
    scaleNotes[(index + 1) % scaleNotes.length],
    scaleNotes[(index + 4) % scaleNotes.length],
    scaleNotes[(index + 5) % scaleNotes.length]
  ];
}

function openFifth(scaleNotes: string[], degree: number): string[] {
  const triad = buildDiatonicTriad(scaleNotes, degree);
  return [triad[0], triad[2], triad[0]];
}

function chooseVoicingStyle(interpretation: AstrologyInterpretation): VoicingStyle {
  const profile = interpretation.emotionalProfile;

  if (profile.tension > 0.62) {
    return "softTension";
  }

  if (profile.mystery > 0.6 || profile.calm > 0.68) {
    return "suspended";
  }

  if (profile.expansion > 0.62) {
    return "seventh";
  }

  if (profile.grounding > 0.62) {
    return "openFifth";
  }

  return "add9";
}

function degreePlan(interpretation: AstrologyInterpretation): number[] {
  const profile = interpretation.emotionalProfile;

  if (profile.grounding > 0.66) {
    return [1, 6, 1, 3, 1, 4];
  }

  if (profile.tension > 0.62) {
    return [1, 2, 4, 1, 6, 5];
  }

  if (profile.expansion > 0.62) {
    return [1, 4, 5, 7, 4, 1];
  }

  if (profile.calm > 0.62 || profile.mystery > 0.58) {
    return [1, 3, 6, 4, 1, 6];
  }

  return [1, 4, 6, 3, 5, 1];
}

function chordForStyle(
  scaleNotes: string[],
  degree: number,
  style: VoicingStyle
): string[] {
  if (style === "suspended") {
    return suspended(scaleNotes, degree);
  }

  if (style === "seventh") {
    return buildSeventhChord(scaleNotes, degree);
  }

  if (style === "openFifth") {
    return openFifth(scaleNotes, degree);
  }

  if (style === "softTension" && degree === 2) {
    return suspended(scaleNotes, degree);
  }

  return add9(scaleNotes, degree);
}

function voiceLeadChord(chord: string[], previousChord?: string[]): string[] {
  if (!previousChord) {
    let previousMidi = 0;

    return chord.map((note, index) => {
      let midi = noteToMidi(withOctave(note, index < 3 ? 3 : 4));
      while (midi <= previousMidi) {
        midi += 12;
      }

      previousMidi = midi;
      return midiToNote(midi);
    });
  }

  return chord.map((note, index) => {
    const previous = previousChord[Math.min(index, previousChord.length - 1)];
    const previousMidi = noteToMidi(previous);
    const candidates = [3, 4, 5].map((octave) => noteToMidi(withOctave(note, octave)));
    const closest = candidates.reduce((best, candidate) =>
      Math.abs(candidate - previousMidi) < Math.abs(best - previousMidi)
        ? candidate
        : best
    );

    return midiToNote(clamp(closest, 36, 72));
  });
}

function chordIntervalSeconds(interpretation: AstrologyInterpretation): number {
  const profile = interpretation.emotionalProfile;

  if (profile.calm > 0.66 || profile.mystery > 0.64) {
    return Math.round(clamp(66 - profile.movement * 18, 45, 60));
  }

  if (profile.movement > 0.62) {
    return Math.round(clamp(38 - profile.movement * 14, 20, 35));
  }

  if (profile.tension > 0.58) {
    return Math.round(clamp(48 - profile.calm * 12, 25, 45));
  }

  return 45;
}

export function createCelestialChordProgression(
  harmonicState: { music: Pick<HarmonicState["music"], "tonic" | "mode"> },
  astrologyInterpretation: AstrologyInterpretation
): {
  currentChord: CelestialChord;
  chordProgression: CelestialChord[];
  chordChangeIntervalSeconds: number;
  voicingStyle: VoicingStyle;
} {
  const scaleNotes = buildScale(
    harmonicState.music.tonic,
    harmonicState.music.mode
  );
  const voicingStyle = chooseVoicingStyle(astrologyInterpretation);
  const degrees = degreePlan(astrologyInterpretation);
  const chordProgression: CelestialChord[] = [];
  let previousNotes: string[] | undefined;

  for (const degree of degrees) {
    const rawChord = chordForStyle(scaleNotes, degree, voicingStyle);
    const notes = voiceLeadChord(rawChord, previousNotes);

    chordProgression.push({
      name: chordName(degree, voicingStyle),
      notes,
      degree
    });
    previousNotes = notes;
  }

  return {
    currentChord: chordProgression[0],
    chordProgression,
    chordChangeIntervalSeconds: chordIntervalSeconds(astrologyInterpretation),
    voicingStyle
  };
}
