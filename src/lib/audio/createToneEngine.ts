import type { HarmonicState } from "@/types/music";
import * as Tone from "tone/build/esm/index.js";

export type CelestialToneEngine = {
  start: () => Promise<void>;
  stop: () => void;
  updateState: (nextState: HarmonicState, rampSeconds?: number) => void;
  dispose: () => void;
};

function noteWithOctave(note: string, octave: number): string {
  return `${note}${octave}`;
}

function scaleLevel(value: number, min: number, max: number): number {
  return min + value * (max - min);
}

type RampableParam = {
  rampTo: (value: number, rampSeconds: number) => unknown;
  value?: number | string;
};

function safeRamp(param: RampableParam, value: number, rampSeconds: number): void {
  try {
    param.rampTo(value, rampSeconds);
  } catch (error) {
    console.warn("Tone parameter ramp failed; applying value directly.", error);

    try {
      param.value = value;
    } catch (directSetError) {
      console.warn("Tone parameter direct set failed; skipping update.", directSetError);
    }
  }
}

type LeadOscillatorType = "sine" | "triangle";

function oscillatorTypeForLead(
  leadTone: HarmonicState["music"]["leadTone"]
): LeadOscillatorType {
  if (leadTone === "bell") {
    return "triangle";
  }

  if (leadTone === "dark") {
    return "triangle";
  }

  if (leadTone === "thin") {
    return "sine";
  }

  if (leadTone === "breathy") {
    return "sine";
  }

  return "sine";
}

function envelopeForLead(timbreState: HarmonicState["music"]["timbreState"]) {
  return {
    attack: scaleLevel(1 - timbreState.leadActivity, 1.5, 6),
    decay: 2,
    sustain: 0.4,
    release: scaleLevel(timbreState.reverbDecay, 8, 18)
  };
}

export async function createToneEngine(
  initialState: HarmonicState,
  onProgress?: (step: string) => void
): Promise<CelestialToneEngine> {
  function step<T>(label: string, create: () => T): T {
    onProgress?.(label);

    try {
      return create();
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      throw new Error(`${label}: ${message}`);
    }
  }

  const limiter = step("Creating output limiter", () =>
    new Tone.Limiter(-10).toDestination()
  );

  const master = step("Creating master volume", () =>
    new Tone.Volume(-15).connect(limiter)
  );

  const reverb = step("Creating reverb", () =>
    new Tone.JCReverb({
      roomSize: scaleLevel(initialState.music.timbreState.reverbDecay, 0.62, 0.94),
      wet: scaleLevel(initialState.music.timbreState.reverbWet, 0.28, 0.62)
    }).connect(master)
  );

  const delay = step("Creating delay", () =>
    new Tone.FeedbackDelay({
      delayTime: 1.1,
      feedback: 0.22,
      maxDelay: 2,
      wet: scaleLevel(initialState.music.timbreState.delayWet, 0.06, 0.22)
    }).connect(reverb)
  );

  const distortion = step("Creating tension color", () =>
    new Tone.Distortion({
      distortion: 0.03,
      wet: scaleLevel(initialState.music.timbreState.distortionAmount, 0, 0.018)
    }).connect(delay)
  );

  const filter = step("Creating filter", () =>
    new Tone.Filter({
      frequency: Math.min(initialState.sound.filterCutoff, 1350),
      type: "lowpass",
      rolloff: -12
    }).connect(distortion)
  );

  const drone = step("Creating drone", () =>
    new Tone.Oscillator({
      frequency: initialState.music.tonicHz,
      type: "sine"
    }).connect(filter)
  );

  const droneGain = step("Creating drone gain", () =>
    new Tone.Gain(scaleLevel(initialState.sound.droneLevel, 0.012, 0.032)).connect(filter)
  );
  drone.disconnect();
  drone.connect(droneGain);

  const padAGain = step("Creating chord pad A gain", () =>
    new Tone.Gain(1).connect(filter)
  );

  const padBGain = step("Creating chord pad B gain", () =>
    new Tone.Gain(0).connect(filter)
  );

  function createPadSynth(destination: Tone.Gain): Tone.PolySynth<Tone.Synth> {
    return new Tone.PolySynth(Tone.Synth, {
      oscillator: {
        type: "fattriangle",
        count: 5,
        spread: scaleLevel(initialState.music.timbreState.padDetune, 14, 34)
      },
      envelope: {
        attack: 10,
        decay: 5,
        sustain: 0.82,
        release: 28
      },
      volume: -11
    }).connect(destination);
  }

  const padSynthA = step("Creating chord pad A", () => createPadSynth(padAGain));
  const padSynthB = step("Creating chord pad B", () => createPadSynth(padBGain));

  const arpSynth = step("Creating shimmer arp", () =>
    new Tone.PolySynth(Tone.Synth, {
      oscillator: {
        type: "triangle"
      },
      envelope: {
        attack: 4,
        decay: 3,
        sustain: 0.18,
        release: 12
      },
      volume: -36
    }).connect(filter)
  );

  const leadSynth = step("Creating celestial lead", () =>
    new Tone.Synth({
      oscillator: {
        type: oscillatorTypeForLead(initialState.music.leadTone)
      },
      envelope: envelopeForLead(initialState.music.timbreState),
      volume: -29
    }).connect(filter)
  );

  const shimmer = step("Creating shimmer", () => new Tone.Noise("pink").connect(filter));
  const shimmerGain = step("Creating shimmer gain", () =>
    new Tone.Gain(
      initialState.sound.shimmerLevel *
        scaleLevel(initialState.music.timbreState.noiseTexture, 0.004, 0.012)
    ).connect(filter)
  );
  shimmer.disconnect();
  shimmer.connect(shimmerGain);

  const lfo = step("Creating modulation", () =>
    new Tone.LFO({
      frequency: initialState.sound.modulationRate,
      min: Math.min(initialState.sound.filterCutoff, 1350) * scaleLevel(initialState.music.timbreState.filterMovement, 0.82, 0.92),
      max: Math.min(initialState.sound.filterCutoff, 1350) * scaleLevel(initialState.music.timbreState.filterMovement, 0.98, 1.08)
    }).connect(filter.frequency)
  );

  const pulse = step("Creating pulse", () => new Tone.Loop((time) => {
    const note =
      state.music.currentChord.notes[1] ??
      state.music.currentChord.notes[0] ??
      noteWithOctave(state.music.tonic, 4);
    arpSynth.triggerAttackRelease(note, "1n", time, state.sound.pulseLevel * 0.035);
  }, "4m"));

  let state = initialState;
  let isStarted = false;
  let chordIndex = 0;
  let leadIndex = 0;
  let activeChordNotes: string[] = [];
  let activePadSide: "A" | "B" = "A";

  function leadIntervalSeconds(): number {
    const note = state.music.leadPattern[leadIndex % state.music.leadPattern.length];

    if (!note) {
      return 24;
    }

    return note.delaySeconds;
  }

  function playCelestialChord(time?: number): void {
    const progression = state.music.chordProgression.length
      ? state.music.chordProgression
      : [state.music.currentChord];
    const chord = progression[chordIndex % progression.length];
    const eventTime = typeof time === "number" ? time : Tone.now();
    const crossfadeSeconds = Math.min(12, Math.max(7, state.music.chordChangeIntervalSeconds * 0.32));
    const velocity = 0.4 + state.music.harmonicDensity * 0.15;
    const nextSide = activePadSide === "A" ? "B" : "A";
    const nextPad = nextSide === "A" ? padSynthA : padSynthB;
    const previousPad = activePadSide === "A" ? padSynthA : padSynthB;
    const nextGain = nextSide === "A" ? padAGain : padBGain;
    const previousGain = activePadSide === "A" ? padAGain : padBGain;

    console.log("Playing chord:", chord.name, chord.notes);

    if (activeChordNotes.length) {
      safeRamp(previousGain.gain, 0, crossfadeSeconds);
      previousPad.triggerRelease(activeChordNotes, eventTime + crossfadeSeconds);
    }

    nextGain.gain.value = 0;
    nextPad.triggerAttack(chord.notes, eventTime, velocity);
    safeRamp(nextGain.gain, 1, crossfadeSeconds);
    activeChordNotes = chord.notes;
    activePadSide = nextSide;
    chordIndex = (chordIndex + 1) % progression.length;
  }

  const padLoop = new Tone.Loop((time) => {
    playCelestialChord(time);
  }, initialState.music.chordChangeIntervalSeconds);

  function playLeadNote(time?: number): void {
    const pattern = state.music.leadPattern;

    if (!pattern.length || state.music.leadActivity < 0.08) {
      return;
    }

    const note = pattern[leadIndex % pattern.length];
    const velocity = 0.06 + state.music.leadActivity * 0.1;

    leadSynth.triggerAttackRelease(note.note, note.durationSeconds, time, velocity);
    leadIndex = (leadIndex + 1) % pattern.length;
    leadLoop.interval = leadIntervalSeconds();
  }

  const leadLoop = new Tone.Loop((time) => {
    playLeadNote(time);
  }, Math.max(8, initialState.music.leadPattern[0]?.delaySeconds ?? 24));

  function updateLeadTone(nextState: HarmonicState): void {
    try {
      leadSynth.set({
        oscillator: {
          type: oscillatorTypeForLead(nextState.music.leadTone)
        },
        envelope: envelopeForLead(nextState.music.timbreState)
      });
      leadSynth.volume.rampTo(
        scaleLevel(nextState.music.leadActivity, -34, -27),
        8
      );
    } catch (error) {
      console.warn("Lead timbre update failed; keeping previous lead tone.", error);
    }
  }

  function updatePadTimbre(nextState: HarmonicState): void {
    try {
      const padVolume = scaleLevel(nextState.music.timbreState.padWarmth, -13, -9);
      padSynthA.set({
        oscillator: {
          type: "fattriangle",
          count: 5,
          spread: scaleLevel(nextState.music.timbreState.padDetune, 14, 34)
        },
        envelope: {
          attack: scaleLevel(1 - nextState.music.timbreState.filterMovement, 9, 15),
          decay: 5,
          sustain: scaleLevel(nextState.music.timbreState.padWarmth, 0.76, 0.9),
          release: scaleLevel(nextState.music.timbreState.reverbDecay, 24, 38)
        }
      });
      padSynthB.set({
        oscillator: {
          type: "fattriangle",
          count: 5,
          spread: scaleLevel(nextState.music.timbreState.padDetune, 14, 34)
        },
        envelope: {
          attack: scaleLevel(1 - nextState.music.timbreState.filterMovement, 9, 15),
          decay: 5,
          sustain: scaleLevel(nextState.music.timbreState.padWarmth, 0.76, 0.9),
          release: scaleLevel(nextState.music.timbreState.reverbDecay, 24, 38)
        }
      });
      padSynthA.volume.rampTo(padVolume, 10);
      padSynthB.volume.rampTo(padVolume, 10);
    } catch (error) {
      console.warn("Pad timbre update failed; keeping previous pad tone.", error);
    }
  }

  function stop() {
    if (!isStarted) {
      return;
    }

    Tone.Transport.stop();
    Tone.Transport.cancel(0);
    pulse.stop();
    padLoop.stop();
    leadLoop.stop();
    padSynthA.releaseAll();
    padSynthB.releaseAll();
    arpSynth.releaseAll();
    leadSynth.triggerRelease();
    activeChordNotes = [];

    try {
      drone.stop();
      shimmer.stop();
      lfo.stop();
    } catch {
      // Tone source nodes may already be stopped during rapid page lifecycle events.
    }

    isStarted = false;
  }

  const engine: CelestialToneEngine = {
    async start() {
      await Tone.start();

      if (isStarted) {
        return;
      }

      drone.start();
      shimmer.start();
      lfo.start();
      pulse.start(0);
      padLoop.start(state.music.chordChangeIntervalSeconds);
      leadLoop.start(Math.max(8, state.music.leadPattern[0]?.delaySeconds ?? 24));
      Tone.Transport.bpm.value = 42;
      Tone.Transport.start();
      playCelestialChord();
      isStarted = true;
    },

    stop,

    updateState(nextState, rampSeconds = 12) {
      state = nextState;
      const filterCutoff = Math.min(nextState.sound.filterCutoff, 1350);
      chordIndex = 0;
      leadIndex = 0;
      padLoop.interval = nextState.music.chordChangeIntervalSeconds;
      leadLoop.interval = Math.max(8, nextState.music.leadPattern[0]?.delaySeconds ?? 24);

      safeRamp(drone.frequency, nextState.music.tonicHz, rampSeconds);
      safeRamp(droneGain.gain, scaleLevel(nextState.sound.droneLevel, 0.012, 0.032), rampSeconds);
      safeRamp(
        shimmerGain.gain,
        nextState.sound.shimmerLevel * scaleLevel(nextState.music.timbreState.noiseTexture, 0.004, 0.012),
        rampSeconds
      );
      safeRamp(filter.frequency, filterCutoff, rampSeconds);
      safeRamp(reverb.roomSize, scaleLevel(nextState.music.timbreState.reverbDecay, 0.62, 0.94), rampSeconds);
      safeRamp(reverb.wet, scaleLevel(nextState.music.timbreState.reverbWet, 0.28, 0.62), rampSeconds);
      safeRamp(delay.wet, scaleLevel(nextState.sound.delayAmount, 0.06, 0.22), rampSeconds);
      safeRamp(distortion.wet, scaleLevel(nextState.music.timbreState.distortionAmount, 0, 0.018), rampSeconds);
      safeRamp(lfo.frequency, nextState.sound.modulationRate, rampSeconds);
      updateLeadTone(nextState);
      updatePadTimbre(nextState);

      try {
        lfo.min = filterCutoff * 0.86;
        lfo.max = filterCutoff * 1.04;
      } catch (error) {
        console.warn("Tone LFO range update failed; skipping modulation range update.", error);
      }

      if (isStarted) {
        playCelestialChord();
      }
    },

    dispose() {
      stop();
      drone.dispose();
      droneGain.dispose();
      padSynthA.dispose();
      padSynthB.dispose();
      padAGain.dispose();
      padBGain.dispose();
      arpSynth.dispose();
      leadSynth.dispose();
      shimmer.dispose();
      shimmerGain.dispose();
      filter.dispose();
      distortion.dispose();
      delay.dispose();
      reverb.dispose();
      master.dispose();
      limiter.dispose();
      lfo.dispose();
      pulse.dispose();
      padLoop.dispose();
      leadLoop.dispose();
    }
  };

  return engine;
}
