import type { AstrologyInterpretation } from "@/lib/astrology/interpretSky";
import type { CelestialChord, HarmonicState } from "@/types/music";
import type { ModeResolutionDetails } from "@/lib/harmony/celestialHarmony";
import { aspectToScaleDegrees } from "@/lib/harmony/celestialHarmony";
import type { SkyState } from "@/types/sky";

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
  major: [0, 2, 4, 5, 7, 9, 11],
  naturalMinor: [0, 2, 3, 5, 7, 8, 10],
  harmonicMinor: [0, 2, 3, 5, 7, 8, 11],
  ionian: [0, 2, 4, 5, 7, 9, 11],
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

function chordName(degree: number, style: VoicingStyle, mode: string): string {
  const isMajor = mode === "major" || mode === "ionian";
  const romanByMode = isMajor
    ? ["I", "ii", "iii", "IV", "V", "vi", "vii"]
    : ["i", "ii", "III", "iv", "V", "VI", "VII"];
  const roman = romanByMode[degree - 1] ?? `${degree}`;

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

function styleFromModality(
  interpretation: AstrologyInterpretation,
  modeResolution?: ModeResolutionDetails
): VoicingStyle {
  if (modeResolution?.sunModality === "fixed") {
    return "openFifth";
  }

  if (modeResolution?.sunModality === "mutable") {
    return interpretation.emotionalProfile.expansion > 0.55 ? "seventh" : "add9";
  }

  return chooseVoicingStyle(interpretation);
}

function degreePlan(
  skyState: SkyState,
  tonicLongitude: number,
  mode: string,
  interpretation: AstrologyInterpretation
): number[] {
  const emotion = interpretation.emotionalProfile;
  const isMajor = mode === "major" || mode === "ionian";
  const basePlan = isMajor
    ? emotion.expansion > 0.58
      ? [1, 5, 6, 4, 2, 5, 1]
      : [1, 6, 4, 5, 2, 5, 1]
    : emotion.mystery > 0.56 || emotion.calm > 0.62
      ? [1, 6, 3, 7, 4, 5, 1]
      : [1, 4, 6, 3, 7, 5, 1];
  const degrees: number[] = [...basePlan];
  const strongestAspects = [...skyState.aspects]
    .sort((a, b) => b.strength - a.strength)
    .slice(0, 2);

  for (const aspect of strongestAspects) {
    for (const degree of aspectToScaleDegrees(aspect, tonicLongitude, skyState)) {
      if (degrees.length >= 10) {
        break;
      }

      if (degree !== 1 && !degrees.slice(-2).includes(degree)) {
        degrees.push(degree);
      }
    }
  }

  const cadence = isMajor ? [4, 5, 1] : [6, 5, 1];
  const colorDegrees = emotion.tension > 0.55 ? [2, 5] : emotion.grounding > 0.58 ? [4, 1] : [6, 3];

  for (const degree of [...colorDegrees, ...cadence]) {
    if (degrees.length >= 10) {
      break;
    }

    if (degrees[degrees.length - 1] !== degree) {
      degrees.push(degree);
    }
  }

  if (degrees[degrees.length - 1] !== 1) {
    degrees.push(1);
  }

  return degrees.slice(0, 10);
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
    let previousMidi = 38;

    return chord.map((note, index) => {
      let midi = noteToMidi(withOctave(note, index === 0 ? 3 : 4));
      while (midi <= previousMidi + (index === 0 ? 0 : 2)) {
        midi += 12;
      }

      previousMidi = midi;
      return midiToNote(midi);
    });
  }

  return chord.map((note, index) => {
    const previous = previousChord[Math.min(index, previousChord.length - 1)];
    const previousMidi = noteToMidi(previous);
    const candidates = [2, 3, 4, 5].map((octave) => noteToMidi(withOctave(note, octave)));
    const closest = candidates.reduce((best, candidate) =>
      Math.abs(candidate - previousMidi) < Math.abs(best - previousMidi)
        ? candidate
        : best
    );

    return midiToNote(clamp(closest, 36, 72));
  });
}

function noteWithoutOctave(note: string): string {
  return note.replace(/\d/g, "");
}

function uniqueSortedNotes(notes: string[]): string[] {
  const byMidi = new Map<number, string>();

  for (const note of notes) {
    byMidi.set(noteToMidi(note), note);
  }

  return Array.from(byMidi.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([, note]) => note);
}

function anchoredRoot(rootPitch: string): string {
  let midi = noteToMidi(withOctave(rootPitch, 2));

  while (midi < 24) {
    midi += 12;
  }

  while (midi > 44) {
    midi -= 12;
  }

  return midiToNote(midi);
}

function widenSymphonicVoicing(
  notes: string[],
  degree: number,
  mode: string,
  rootPitch: string
): string[] {
  const voiced = [...notes];
  const root = anchoredRoot(rootPitch);

  if (!root) {
    return uniqueSortedNotes(voiced);
  }

  const rootMidi = noteToMidi(root);
  const lowRoot = root;
  const hasLowRoot = voiced.some((note) => noteToMidi(note) === noteToMidi(lowRoot));

  if (!hasLowRoot) {
    voiced.unshift(lowRoot);
  }

  if ((mode === "harmonicMinor" || mode === "naturalMinor") && degree === 5) {
    const topRoot = midiToNote(rootMidi + 24);
    if (!voiced.includes(topRoot)) {
      voiced.push(topRoot);
    }
  }

  return uniqueSortedNotes(voiced).slice(0, 5);
}

function chordIntervalSeconds(interpretation: AstrologyInterpretation): number {
  const profile = interpretation.emotionalProfile;

  if (profile.calm > 0.66 || profile.mystery > 0.64) {
    return Math.round(clamp(58 - profile.movement * 18, 38, 54));
  }

  if (profile.movement > 0.62) {
    return Math.round(clamp(34 - profile.movement * 12, 20, 32));
  }

  if (profile.tension > 0.58) {
    return Math.round(clamp(42 - profile.calm * 10, 25, 40));
  }

  return 34;
}

export function createCelestialChordProgression(
  skyState: SkyState,
  harmonicState: { music: Pick<HarmonicState["music"], "tonic" | "mode"> },
  astrologyInterpretation: AstrologyInterpretation,
  options?: {
    tonicLongitude?: number;
    modeResolution?: ModeResolutionDetails;
    chordChangeIntervalSeconds?: number;
  }
): {
  currentChord: CelestialChord;
  chordProgression: CelestialChord[];
  chordChangeIntervalSeconds: number;
  voicingStyle: VoicingStyle;
  progressionDegrees: number[];
} {
  const scaleNotes = buildScale(
    harmonicState.music.tonic,
    harmonicState.music.mode
  );
  const voicingStyle = styleFromModality(astrologyInterpretation, options?.modeResolution);
  const degrees = degreePlan(
    skyState,
    options?.tonicLongitude ?? skyState.moonLongitude,
    harmonicState.music.mode,
    astrologyInterpretation
  );
  const chordProgression: CelestialChord[] = [];
  let previousNotes: string[] | undefined;

  for (const degree of degrees) {
    const rawChord = chordForStyle(scaleNotes, degree, voicingStyle);
    const notes = widenSymphonicVoicing(
      voiceLeadChord(rawChord, previousNotes),
      degree,
      harmonicState.music.mode,
      noteWithoutOctave(rawChord[0] ?? harmonicState.music.tonic)
    );

    chordProgression.push({
      name: chordName(degree, voicingStyle, harmonicState.music.mode),
      notes,
      degree
    });
    previousNotes = notes;
  }

  return {
    currentChord: chordProgression[0],
    chordProgression,
    chordChangeIntervalSeconds: options?.chordChangeIntervalSeconds ?? chordIntervalSeconds(astrologyInterpretation),
    voicingStyle,
    progressionDegrees: degrees
  };
}
