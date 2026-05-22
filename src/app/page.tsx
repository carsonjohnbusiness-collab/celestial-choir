import Link from "next/link";

export default function HomePage() {
  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_50%_20%,rgba(112,224,232,0.18),transparent_34%),linear-gradient(180deg,#070816,#0c1024_52%,#070816)]">
      <section className="mx-auto flex min-h-screen w-full max-w-6xl flex-col justify-center px-6 py-12">
        <p className="mb-5 text-sm uppercase tracking-[0.32em] text-aurora-cyan">
          Celestial Harmonics
        </p>
        <h1 className="max-w-4xl text-5xl font-semibold leading-tight text-white sm:text-7xl">
          Listen to the shape of the sky.
        </h1>
        <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-300">
          A generative soundscape inspired by celestial motion, symbolic
          astrology, and slow harmonic drift.
        </p>
        <div className="mt-10">
          <Link
            href="/listen"
            className="inline-flex items-center rounded-full bg-aurora-cyan px-6 py-3 text-sm font-semibold text-space-950 transition hover:bg-white"
          >
            Start listening
          </Link>
        </div>
      </section>
    </main>
  );
}
