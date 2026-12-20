
import Link from "next/link";
import type { ReactNode } from "react";

type AuthLayoutProps = {
  children: ReactNode;
};

export default function AuthLayout({ children }: AuthLayoutProps) {
  return (
    <main className="relative min-h-screen overflow-hidden bg-[#f7f5f0] text-[#102b43]">
      <div className="pointer-events-none absolute -right-24 -top-32 h-80 w-80 rounded-full border border-[#c4a879]/30" />
      <div className="pointer-events-none absolute -right-12 -top-20 h-56 w-56 rounded-full border border-[#c4a879]/20" />
      <div className="pointer-events-none absolute -bottom-24 -left-20 h-72 w-72 rounded-full bg-[#e7dfd1]/40 blur-3xl" />

      <div className="relative mx-auto flex min-h-screen max-w-[1440px] flex-col px-5 sm:px-10 lg:px-16">
        <header className="flex min-h-20 items-center justify-between border-b border-[#102b43]/10">
          <Link href="/" className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#102b43] text-[#e2c69b]">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                className="h-6 w-6"
                aria-hidden="true"
              >
                <path d="M2 12h3l2-6 4 12 3-9 2 5h6" />
              </svg>
            </div>

            <span className="text-lg font-semibold tracking-wide">
              Convo<span className="text-[#b09261]">Bridge</span>
            </span>
          </Link>

          <p className="hidden text-xs tracking-[0.2em] text-[#64748b] sm:block">
            INTELLIGENT VOICE EXPERIENCES
          </p>
        </header>

        <section className="grid flex-1 items-center gap-12 py-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-20 lg:py-14">
          <div className="relative">
            <div className="mb-8 flex items-center gap-3">
              <div className="h-14 w-[2px] bg-[#b09261]" />
              <div>
                <p className="text-xs font-medium tracking-[0.2em] text-[#9b8158]">
                  THE NEXT GENERATION OF COMMUNICATION
                </p>
                <p className="mt-2 text-sm text-[#64748b]">
                  Voice technology. Human connection.
                </p>
              </div>
            </div>

            <h1 className="max-w-2xl text-4xl font-semibold leading-tight tracking-[0.07em] sm:text-5xl xl:text-6xl">
              INTELLIGENT
              <br />
              VOICE
              <br />
              <span className="text-[#b09261]">EXPERIENCES.</span>
            </h1>

            <div className="mt-7 h-px w-20 bg-[#b09261]" />

            <p className="mt-6 max-w-lg text-base leading-8 text-[#526477] sm:text-lg">
              The future is spoken. We build what understands.
            </p>

            <p className="mt-3 text-xs tracking-[0.2em] text-[#9b8158]">
              SPEECH AI · LANGUAGE · CONNECTION
            </p>

            <div className="relative mt-10 flex min-h-52 items-center justify-center overflow-hidden rounded-2xl border border-[#c4a879]/25 bg-white/40 px-4 sm:min-h-64">
              <div className="absolute h-40 w-40 rounded-full border border-[#b09261]/20 sm:h-48 sm:w-48" />
              <div className="absolute h-28 w-28 rounded-full border border-[#b09261]/30 sm:h-36 sm:w-36" />

              <svg
                viewBox="0 0 440 190"
                className="relative z-10 w-full max-w-xl"
                fill="none"
                role="img"
                aria-label="Decorative voice waveform"
              >
                <defs>
                  <linearGradient
                    id="waveGradient"
                    x1="0"
                    y1="0"
                    x2="1"
                    y2="0"
                  >
                    <stop offset="0%" stopColor="#c6ae87" />
                    <stop offset="50%" stopColor="#102b43" />
                    <stop offset="100%" stopColor="#c6ae87" />
                  </linearGradient>
                </defs>

                {Array.from({ length: 35 }, (_, index) => {
                  const height =
                    12 + Math.abs(Math.sin(index * 0.55)) * 68;

                  return (
                    <line
                      key={index}
                      x1={18 + index * 12}
                      y1={95 - height / 2}
                      x2={18 + index * 12}
                      y2={95 + height / 2}
                      stroke="url(#waveGradient)"
                      strokeWidth={index % 3 === 0 ? 3 : 2}
                      strokeLinecap="round"
                    />
                  );
                })}
              </svg>

              <span className="absolute bottom-4 text-[9px] tracking-[0.3em] text-[#8a795e]">
                VOICE IN MOTION
              </span>
            </div>

            <div className="mt-7 hidden grid-cols-3 gap-5 sm:grid">
              <div>
                <p className="text-sm font-semibold">Speech AI</p>
                <p className="mt-1 text-xs text-slate-500">
                  Voice intelligence
                </p>
              </div>
              <div>
                <p className="text-sm font-semibold">Translation</p>
                <p className="mt-1 text-xs text-slate-500">
                  Language bridging
                </p>
              </div>
              <div>
                <p className="text-sm font-semibold">Conferencing</p>
                <p className="mt-1 text-xs text-slate-500">
                  Connected teams
                </p>
              </div>
            </div>
          </div>

          <div className="mx-auto w-full max-w-md">
            {children}

            <p className="mt-5 text-center text-[10px] tracking-wider text-slate-500">
              YOUR VOICE. YOUR CONNECTION. YOUR CONVERSATION.
            </p>
          </div>
        </section>

        <footer className="border-t border-[#102b43]/10 py-5 text-center text-[10px] tracking-wider text-slate-500">
          © 2026 CONVOBRIDGE · BUILDING INTELLIGENT VOICE EXPERIENCES
        </footer>
      </div>
    </main>
  );
}
