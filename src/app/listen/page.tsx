"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createToneEngine, type CelestialToneEngine } from "@/lib/audio/createToneEngine";
import { getSkyState } from "@/lib/astronomy/getSkyState";
import { mockSkyState } from "@/lib/astronomy/mockSkyState";
import { interpretSky } from "@/lib/astrology/interpretSky";
import { createHarmonicState } from "@/lib/harmony/createHarmonicState";
import type { SkyState } from "@/types/sky";

const modes = [
  "Lunar Meditation",
  "Western Astrology",
  "Music of the Spheres",
  "Deep Sleep",
  "Ritual / Ceremony",
  "Experimental"
];

const defaultLocation = {
  latitude: 38.73,
  longitude: -120.8
};

const chordIntervalPresets: Record<string, number> = {
  "Lunar Meditation": 38,
  "Western Astrology": 34,
  "Music of the Spheres": 32,
  "Deep Sleep": 54,
  "Ritual / Ceremony": 42,
  Experimental: 28
};

function toDateTimeLocalValue(date: Date): string {
  const offsetMs = date.getTimezoneOffset() * 60 * 1000;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
}

export default function ListenPage() {
  const [skyState, setSkyState] = useState<SkyState | null>(null);
  const [targetDateValue, setTargetDateValue] = useState(() =>
    toDateTimeLocalValue(new Date())
  );
  const [location, setLocation] = useState(defaultLocation);
  const [selectedMode, setSelectedMode] = useState(modes[0]);
  const [chordIntervalSeconds, setChordIntervalSeconds] = useState(
    chordIntervalPresets[modes[0]]
  );
  const activeSkyState = skyState ?? mockSkyState;
  const astrologyInterpretation = useMemo(
    () => interpretSky(activeSkyState),
    [activeSkyState]
  );
  const harmonicState = useMemo(
    () =>
      createHarmonicState(activeSkyState, astrologyInterpretation, {
        chordChangeIntervalSeconds: chordIntervalSeconds
      }),
    [activeSkyState, astrologyInterpretation, chordIntervalSeconds]
  );
  const engineRef = useRef<CelestialToneEngine | null>(null);
  const lastAppliedSkyTimestampRef = useRef<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioStatus, setAudioStatus] = useState("Ready");
  const [skyStatus, setSkyStatus] = useState("Calculating sky");

  useEffect(() => {
    function disposeAudio() {
      engineRef.current?.dispose();
      engineRef.current = null;
      lastAppliedSkyTimestampRef.current = null;
      setIsPlaying(false);
    }

    function handleVisibilityChange() {
      if (document.visibilityState === "hidden") {
        disposeAudio();
      }
    }

    window.addEventListener("pagehide", disposeAudio);
    window.addEventListener("beforeunload", disposeAudio);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      window.removeEventListener("pagehide", disposeAudio);
      window.removeEventListener("beforeunload", disposeAudio);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      disposeAudio();
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadSkyState() {
      const date = new Date(targetDateValue);

      if (Number.isNaN(date.getTime())) {
        return;
      }

      try {
        setSkyStatus("Calculating sky");
        const nextSkyState = await getSkyState({
          date,
          latitude: location.latitude,
          longitude: location.longitude
        });

        if (!cancelled) {
          setSkyState(nextSkyState);
          setSkyStatus("Real sky data");
        }
      } catch (error) {
        console.warn("Falling back to mock sky state.", error);

        if (!cancelled) {
          setSkyState(mockSkyState);
          setSkyStatus("Mock fallback");
        }
      }
    }

    loadSkyState();

    return () => {
      cancelled = true;
    };
  }, [location.latitude, location.longitude, targetDateValue]);

  useEffect(() => {
    if (
      engineRef.current &&
      isPlaying &&
      lastAppliedSkyTimestampRef.current &&
      lastAppliedSkyTimestampRef.current !== harmonicState.timestamp
    ) {
      engineRef.current.updateState(harmonicState, 10);
      lastAppliedSkyTimestampRef.current = harmonicState.timestamp;
    }
  }, [harmonicState, isPlaying]);

  function useCurrentLocation() {
    if (!navigator.geolocation) {
      setSkyStatus("Geolocation unavailable");
      return;
    }

    setSkyStatus("Requesting location");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocation({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude
        });
      },
      (error) => {
        console.warn("Using default location after geolocation failed.", error);
        setSkyStatus("Using default location");
      },
      {
        enableHighAccuracy: false,
        maximumAge: 1000 * 60 * 15,
        timeout: 8000
      }
    );
  }

  function selectMode(mode: string) {
    setSelectedMode(mode);
    setChordIntervalSeconds(chordIntervalPresets[mode] ?? 45);
  }

  async function togglePlayback() {
    try {
      if (!engineRef.current) {
        setAudioStatus("Loading audio engine");
        engineRef.current = await createToneEngine(harmonicState, (step) =>
          setAudioStatus(step)
        );
      }

      if (isPlaying) {
        engineRef.current.dispose();
        engineRef.current = null;
        lastAppliedSkyTimestampRef.current = null;
        setIsPlaying(false);
        setAudioStatus("Paused");
        return;
      }

      setAudioStatus("Starting audio");
      await engineRef.current.start();
      lastAppliedSkyTimestampRef.current = harmonicState.timestamp;
      setIsPlaying(true);
      setAudioStatus("Playing live sky");
    } catch (error) {
      setAudioStatus(error instanceof Error ? error.message : "Audio failed to start");
    }
  }

  return (
    <main className="min-h-screen overflow-hidden bg-[radial-gradient(circle_at_20%_20%,rgba(255,138,168,0.14),transparent_24%),radial-gradient(circle_at_82%_12%,rgba(112,224,232,0.16),transparent_28%),linear-gradient(145deg,#070816,#0c1024_48%,#10172d)] px-4 py-6 text-white sm:px-8">
      <div className="mx-auto grid min-h-[calc(100vh-3rem)] max-w-7xl gap-6 lg:grid-cols-[1fr_400px]">
        <section className="flex flex-col justify-between rounded-[8px] border border-white/10 bg-white/[0.04] p-5 shadow-glow backdrop-blur md:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-[0.3em] text-aurora-cyan">
                Celestial Harmonics
              </p>
              <h1 className="mt-3 text-3xl font-semibold leading-tight sm:text-5xl">
                Live Sky Mode
              </h1>
            </div>
            <div className="rounded-full border border-white/10 px-4 py-2 text-sm text-slate-300">
              {audioStatus}
            </div>
          </div>

          <div className="grid flex-1 items-center gap-8 py-8 lg:grid-cols-[minmax(280px,1fr)_320px]">
            <SkyWheel />
            <div className="space-y-5">
              <div>
                <label
                  htmlFor="mode"
                  className="mb-2 block text-sm font-medium text-slate-300"
                >
                  Mode
                </label>
                <select
                  id="mode"
                  value={selectedMode}
                  onChange={(event) => selectMode(event.target.value)}
                  className="w-full rounded-[8px] border border-white/10 bg-space-900 px-4 py-3 text-white outline-none ring-aurora-cyan/30 transition focus:ring-4"
                >
                  {modes.map((mode) => (
                    <option key={mode}>{mode}</option>
                  ))}
                </select>
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between gap-3">
                  <label
                    htmlFor="chord-interval"
                    className="block text-sm font-medium text-slate-300"
                  >
                    Chord Speed
                  </label>
                  <span className="text-sm text-slate-300">
                    {chordIntervalSeconds}s
                  </span>
                </div>
                <input
                  id="chord-interval"
                  type="range"
                  min="20"
                  max="90"
                  step="5"
                  value={chordIntervalSeconds}
                  onChange={(event) =>
                    setChordIntervalSeconds(Number(event.target.value))
                  }
                  onInput={(event) =>
                    setChordIntervalSeconds(
                      Number((event.target as HTMLInputElement).value)
                    )
                  }
                  className="w-full accent-aurora-cyan"
                />
              </div>

              <div>
                <label
                  htmlFor="sky-time"
                  className="mb-2 block text-sm font-medium text-slate-300"
                >
                  Sky Time
                </label>
                <input
                  id="sky-time"
                  type="datetime-local"
                  value={targetDateValue}
                  onChange={(event) => setTargetDateValue(event.target.value)}
                  onInput={(event) =>
                    setTargetDateValue((event.target as HTMLInputElement).value)
                  }
                  className="w-full rounded-[8px] border border-white/10 bg-space-900 px-4 py-3 text-white outline-none ring-aurora-cyan/30 transition focus:ring-4"
                />
              </div>

              <button
                type="button"
                onClick={useCurrentLocation}
                className="w-full rounded-[8px] border border-white/10 bg-white/[0.04] px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
              >
                Use My Location
              </button>

              <button
                type="button"
                onClick={togglePlayback}
                className="w-full rounded-[8px] bg-aurora-cyan px-5 py-4 text-base font-semibold text-space-950 transition hover:bg-white"
              >
                {isPlaying ? "Stop" : "Play"}
              </button>

              <CurrentSkySummary
                phase={harmonicState.astronomy.moonPhase}
                sign={harmonicState.astrology.moonSign}
                tonic={harmonicState.music.tonic}
                mode={harmonicState.music.mode}
                density={harmonicState.music.harmonicDensity}
                sunSign={harmonicState.astrology.sunSign}
                skyStatus={skyStatus}
                season={astrologyInterpretation.season}
                chineseYearAnimal={astrologyInterpretation.chineseYearAnimal}
                calm={astrologyInterpretation.emotionalProfile.calm}
                mystery={astrologyInterpretation.emotionalProfile.mystery}
                tension={astrologyInterpretation.emotionalProfile.tension}
              />
            </div>
          </div>
        </section>

        <aside className="rounded-[8px] border border-white/10 bg-space-950/80 p-5 backdrop-blur">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold">Harmonic State</h2>
            <span className="rounded-full bg-white/10 px-3 py-1 text-xs text-slate-300">
              Debug
            </span>
          </div>
          <pre className="max-h-[calc(100vh-9rem)] overflow-auto rounded-[8px] bg-black/30 p-4 text-xs leading-5 text-slate-300">
            {JSON.stringify(
              {
                selectedMode,
                skyStatus,
                rawSkyState: activeSkyState,
                astrologyInterpretation,
                harmonicState
              },
              null,
              2
            )}
          </pre>
        </aside>
      </div>
    </main>
  );
}

function SkyWheel() {
  const markers = [
    { label: "Moon", top: "13%", left: "49%" },
    { label: "Venus", top: "28%", left: "78%" },
    { label: "Mars", top: "67%", left: "19%" },
    { label: "Saturn", top: "79%", left: "62%" },
    { label: "Neptune", top: "35%", left: "22%" }
  ];

  return (
    <div className="mx-auto aspect-square w-full max-w-[520px] rounded-full border border-aurora-cyan/20 bg-[radial-gradient(circle,rgba(245,216,137,0.18),transparent_12%),radial-gradient(circle,rgba(112,224,232,0.08),transparent_58%)] p-6">
      <div className="relative h-full rounded-full border border-white/10">
        <div className="sky-orbit absolute inset-[9%] rounded-full border border-dashed border-aurora-cyan/30" />
        <div className="aspect-web absolute inset-[23%] rounded-full border border-dashed border-aurora-rose/25" />
        <div className="absolute left-1/2 top-1/2 h-20 w-20 -translate-x-1/2 -translate-y-1/2 rounded-full bg-aurora-gold/20 shadow-[0_0_50px_rgba(245,216,137,0.24)]" />
        {markers.map((marker) => (
          <div
            key={marker.label}
            className="absolute flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-white/10 bg-white/10 text-[10px] font-semibold uppercase tracking-wide text-slate-100"
            style={{ top: marker.top, left: marker.left }}
          >
            {marker.label.slice(0, 2)}
          </div>
        ))}
      </div>
    </div>
  );
}

type SummaryProps = {
  phase: string;
  sign: string;
  sunSign: string;
  tonic: string;
  mode: string;
  density: number;
  skyStatus: string;
  season: string;
  chineseYearAnimal: string;
  calm: number;
  mystery: number;
  tension: number;
};

function CurrentSkySummary({
  phase,
  sign,
  sunSign,
  tonic,
  mode,
  density,
  skyStatus,
  season,
  chineseYearAnimal,
  calm,
  mystery,
  tension
}: SummaryProps) {
  return (
    <div className="rounded-[8px] border border-white/10 bg-white/[0.04] p-4">
      <p className="mb-4 text-sm font-medium text-slate-200">
        Moon in {sign} · {season.charAt(0).toUpperCase() + season.slice(1)} ·{" "}
        {chineseYearAnimal} Year
      </p>
      <p className="mb-4 text-xs leading-5 text-slate-400">
        Mood: calm {calm.toFixed(2)} / mystery {mystery.toFixed(2)} / tension{" "}
        {tension.toFixed(2)}
      </p>
      <dl className="grid grid-cols-2 gap-4 text-sm">
        <div>
          <dt className="text-slate-400">Moon</dt>
          <dd className="mt-1 font-medium capitalize text-white">
            {phase.replace(/([A-Z])/g, " $1")} in {sign}
          </dd>
        </div>
        <div>
          <dt className="text-slate-400">Tonic</dt>
          <dd className="mt-1 font-medium text-white">{tonic}</dd>
        </div>
        <div>
          <dt className="text-slate-400">Sun</dt>
          <dd className="mt-1 font-medium text-white">{sunSign}</dd>
        </div>
        <div>
          <dt className="text-slate-400">Mode</dt>
          <dd className="mt-1 font-medium capitalize text-white">{mode}</dd>
        </div>
        <div>
          <dt className="text-slate-400">Density</dt>
          <dd className="mt-1 font-medium text-white">{Math.round(density * 100)}%</dd>
        </div>
        <div>
          <dt className="text-slate-400">Sky Data</dt>
          <dd className="mt-1 font-medium text-white">{skyStatus}</dd>
        </div>
      </dl>
    </div>
  );
}
