
import AuthLayout from "./AuthLayout";

export const instant = false;

export default function HomePage() {
  return (
    <AuthLayout>
      <div className="flex min-h-[400px] flex-col items-center justify-center text-center -translate-y-36">
        <p className="mb-3 text-sm font-semibold uppercase tracking-[0.25em] text-amber-600">
  Welcome to ConvoBridge
</p>
        <h1 className="text-4xl font-semibold text-slate-900">
          Your voice.
          <br />
          Your connection.
        </h1>

        <p className="mt-5 max-w-md text-slate-600">
          Create or join a conference and experience intelligent voice
          communication.
        </p>

        <div className="mt-8 flex flex-wrap justify-center gap-4">
          <a
            href="/signup"
            className="rounded-full bg-slate-900 px-7 py-3 text-white transition hover:bg-slate-700"
          >
            Get Started
          </a>

          <a
            href="/signin"
            className="rounded-full border border-slate-300 px-7 py-3 text-slate-900 transition hover:bg-slate-100"
          >
            Sign In
          </a>
        </div>
      </div>
    </AuthLayout>
  );
}
