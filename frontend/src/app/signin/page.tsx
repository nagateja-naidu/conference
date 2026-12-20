
"use client";

import { useState } from "react";
import Link from "next/link";
import AuthLayout from "../AuthLayout";

const API = "http://localhost:8000/api/auth";

export default function SignInPage() {
  const [identity, setIdentity] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);

  async function handleSignIn(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();
    setMessage("");

    if (!identity.trim() || !password) {
      setIsError(true);
      setMessage("Please enter your username/email and password.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`${API}/signin`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          identity: identity.trim(),
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Sign-in failed.");
      }

      setIsError(false);
      setMessage(
        "Sign-in successful. Dashboard navigation and session handling will be connected with the backend."
      );
    } catch (error) {
      setIsError(true);
      setMessage(
        error instanceof Error
          ? error.message
          : "Unable to connect to the authentication server."
      );
    } finally {
      setLoading(false);
    }
  }

  function handleGoogleSignIn() {
    setIsError(false);
    setMessage("Google sign-in will be enabled after OAuth setup.");
  }

  return (
    <AuthLayout>
      <section className="rounded-3xl border border-[#102b43]/10 bg-white/85 p-6 shadow-[0_25px_80px_rgba(16,43,67,0.08)] backdrop-blur sm:p-9">
        <div className="mb-8">
          <p className="text-xs font-semibold tracking-[0.22em] text-[#b09261]">
            YOUR SPACE AWAITS
          </p>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight">
            Welcome back
          </h2>
          <p className="mt-3 text-sm leading-6 text-slate-500">
            Sign in to continue your conversations with ConvoBridge.
          </p>
        </div>

        <form onSubmit={handleSignIn} className="space-y-5">
          <div>
            <label htmlFor="identity" className="mb-2 block text-sm font-medium">
              Username or email
            </label>
            <input
              id="identity"
              name="identity"
              autoComplete="username"
              required
              value={identity}
              onChange={(event) => setIdentity(event.target.value)}
              placeholder="Enter your username or email"
              className="h-12 w-full rounded-xl border border-slate-200 bg-[#fbfaf7] px-4 text-sm outline-none transition placeholder:text-slate-400 focus:border-[#b09261] focus:ring-4 focus:ring-[#b09261]/10"
            />
          </div>

          <div>
            <label htmlFor="password" className="mb-2 block text-sm font-medium">
              Password
            </label>
            <div className="relative">
              <input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter your password"
                className="h-12 w-full rounded-xl border border-slate-200 bg-[#fbfaf7] px-4 pr-16 text-sm outline-none transition placeholder:text-slate-400 focus:border-[#b09261] focus:ring-4 focus:ring-[#b09261]/10"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-slate-500 hover:text-[#102b43]"
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
          </div>

          <div className="text-right">
            <Link
              href="/forgot-password"
              className="text-xs font-medium text-[#9b8158] hover:text-[#102b43]"
            >
              Forgot password?
            </Link>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#102b43] text-sm font-semibold text-white transition hover:bg-[#1a405e] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Signing in..." : "Sign in"}
            {!loading && <span aria-hidden="true">→</span>}
          </button>
        </form>

        {message && (
          <p
            role="status"
            className={`mt-4 rounded-xl border p-3 text-xs leading-5 ${
              isError
                ? "border-red-200 bg-red-50 text-red-700"
                : "border-[#b09261]/25 bg-[#f7f2e8] text-[#66563d]"
            }`}
          >
            {message}
          </p>
        )}

        <div className="my-6 flex items-center gap-3">
          <div className="h-px flex-1 bg-slate-200" />
          <span className="text-[10px] tracking-[0.18em] text-slate-400">
            OR CONTINUE WITH
          </span>
          <div className="h-px flex-1 bg-slate-200" />
        </div>

        <button
          type="button"
          onClick={handleGoogleSignIn}
          className="flex h-12 w-full items-center justify-center gap-3 rounded-xl border border-slate-200 bg-white text-sm font-medium text-[#102b43] transition hover:bg-[#f7f5f0]"
        >
          <svg viewBox="0 0 48 48" className="h-5 w-5" aria-hidden="true">
            <path fill="#4285F4" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11c-.5 2.5-1.9 4.6-4.1 6v5h6.6c3.9-3.6 6.1-8.7 6.1-14.7Z" />
            <path fill="#34A853" d="M24 44c5.5 0 10.1-1.8 13.5-4.8l-6.6-5c-1.8 1.2-4.1 2-6.9 2-5.3 0-9.8-3.6-11.4-8.4H5.8v5.2C9.2 39.5 16 44 24 44Z" />
            <path fill="#FBBC05" d="M12.6 27.8a12 12 0 0 1 0-7.6V15H5.8a20 20 0 0 0 0 17.9l6.8-5.1Z" />
            <path fill="#EA4335" d="M24 11.8c3 0 5.7 1 7.8 3.1l5.9-5.9C34.1 5.7 29.5 4 24 4 16 4 9.2 8.5 5.8 15l6.8 5.2c1.6-4.9 6.1-8.4 11.4-8.4Z" />
          </svg>
          Sign in with Google
        </button>

        <p className="mt-7 text-center text-sm text-slate-500">
          New to ConvoBridge?{" "}
          <Link
            href="/signup"
            className="font-semibold text-[#9b8158] hover:text-[#102b43]"
          >
            Create account
          </Link>
        </p>
      </section>
    </AuthLayout>
  );
}
