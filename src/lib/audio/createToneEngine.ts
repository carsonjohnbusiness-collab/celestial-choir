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
    new Tone.Volume(-16).connect(limiter)
  );

  const reverb = step("Creating reverb", () =>
    new Tone.JCReverb({
      roomSize: scaleLevel(initialState.sound.reverbAmount, 0.35, 0.68),
      wet: scaleLevel(initialState.sound.reverbAmount, 0.18, 0.38)
    }).connect(master)
  );

  const delay = step("Creating delay", () =>
    new Tone.FeedbackDelay({
      delayTime: 0.7,
      feedback: 0.12,
      maxDelay: 2,
      wet: scaleLevel(initialState.sound.delayAmount, 0.04, 0.14)
    }).connect(reverb)
  );

  const filter = step("Creating filter", () =>
    new Tone.Filter({
      frequency: Math.min(initialState.sound.filterCutoff, 1800),
      type: "lowpass",
      rolloff: -24
    }).connect(delay)
  );

  const drone = step("Creating drone", () =>
    new Tone.Oscillator({
      frequency: initialState.music.tonicHz,
      type: "sine"
    }).connect(filter)
  );

  const droneGain = step("Creating drone gain", () =>
    new Tone.Gain(scaleLevel(initialState.sound.droneLevel, 0.018, 0.045)).connect(filter)
  );
  drone.disconnect();
  drone.connect(droneGain);

  const padSynth = step("Creating chord pad", () =>
    new Tone.PolySynth(Tone.Synth, {
      oscillator: {
        type: "fatsine",
        count: 4,
        spread: 18
      },
      envelope: {
        attack: 6,
        decay: 3,
        sustain: 0.75,
        release: 18
      },
      volume: -15
    }).connect(filter)
  );

  const arpSynth = step("Creating shimmer arp", () =>
    new Tone.PolySynth(Tone.Synth, {
      oscillator: {
        type: "sine"
      },
      envelope: {
        attack: 2.5,
        decay: 2,
        sustain: 0.28,
        release: 8
      },
      volume: -30
    }).connect(filter)
  );

  const shimmer = step("Creating shimmer", () => new Tone.Noise("pink").connect(filter));
  const shimmerGain = step("Creating shimmer gain", () =>
    new Tone.Gain(initialState.sound.shimmerLevel * 0.018).connect(filter)
  );
  shimmer.disconnect();
  shimmer.connect(shimmerGain);

  const lfo = step("Creating modulation", () =>
    new Tone.LFO({
      frequency: initialState.sound.modulationRate,
      min: Math.min(initialState.sound.filterCutoff, 1800) * 0.76,
      max: Math.min(initialState.sound.filterCutoff, 1800) * 1.03
    }).connect(filter.frequency)
  );

  const pulse = step("Creating pulse", () => new Tone.Loop((time) => {
    const note =
      state.music.currentChord.notes[1] ??
      state.music.currentChord.notes[0] ??
      noteWithOctave(state.music.tonic, 4);
    arpSynth.triggerAttackRelease(note, "1n", time, state.sound.pulseLevel * 0.08);
  }, "2m"));

  let state = initialState;
  let isStarted = false;
  let chordIndex = 0;
  let activeChordNotes: string[] = [];

  function playCelestialChord(time?: number): void {
    const progression = state.music.chordProgression.length
      ? state.music.chordProgression
      : [state.music.currentChord];
    const chord = progression[chordIndex % progression.length];
    const releasePreviousAt = typeof time === "number" ? time + 6 : undefined;
    const velocity = 0.34 + state.music.harmonicDensity * 0.16;

    console.log("Playing chord:", chord.name, chord.notes);

    if (activeChordNotes.length) {
      padSynth.triggerRelease(activeChordNotes, releasePreviousAt);
    }

    padSynth.triggerAttack(chord.notes, time, velocity);
    activeChordNotes = chord.notes;
    chordIndex = (chordIndex + 1) % progression.length;
  }

  const padLoop = new Tone.Loop((time) => {
    playCelestialChord(time);
  }, initialState.music.chordChangeIntervalSeconds);

  function stop() {
    if (!isStarted) {
      return;
    }

    Tone.Transport.stop();
    Tone.Transport.cancel(0);
    pulse.stop();
    padLoop.stop();
    padSynth.releaseAll();
    arpSynth.releaseAll();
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
      padLoop.start(0);
      Tone.Transport.bpm.value = 42;
      Tone.Transport.start();
      playCelestialChord();
      isStarted = true;
    },

    stop,

    updateState(nextState, rampSeconds = 12) {
      state = nextState;
      const filterCutoff = Math.min(nextState.sound.filterCutoff, 1800);
      chordIndex = 0;
      padLoop.interval = nextState.music.chordChangeIntervalSeconds;

      safeRamp(drone.frequency, nextState.music.tonicHz, rampSeconds);
      safeRamp(droneGain.gain, scaleLevel(nextState.sound.droneLevel, 0.018, 0.045), rampSeconds);
      safeRamp(shimmerGain.gain, nextState.sound.shimmerLevel * 0.018, rampSeconds);
      safeRamp(filter.frequency, filterCutoff, rampSeconds);
      safeRamp(reverb.roomSize, scaleLevel(nextState.sound.reverbAmount, 0.35, 0.68), rampSeconds);
      safeRamp(reverb.wet, scaleLevel(nextState.sound.reverbAmount, 0.18, 0.38), rampSeconds);
      safeRamp(delay.wet, scaleLevel(nextState.sound.delayAmount, 0.04, 0.14), rampSeconds);
      safeRamp(lfo.frequency, nextState.sound.modulationRate, rampSeconds);

      try {
        lfo.min = filterCutoff * 0.76;
        lfo.max = filterCutoff * 1.03;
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
      padSynth.dispose();
      arpSynth.dispose();
      shimmer.dispose();
      shimmerGain.dispose();
      filter.dispose();
      delay.dispose();
      reverb.dispose();
      master.dispose();
      limiter.dispose();
      lfo.dispose();
      pulse.dispose();
      padLoop.dispose();
    }
  };

  return engine;
}
