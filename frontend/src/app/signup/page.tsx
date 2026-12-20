
"use client";

import { useState } from "react";
import Link from "next/link";
import AuthLayout from "../AuthLayout";

const API = "http://localhost:8000/api/auth";

export default function SignUpPage() {
  const [stage, setStage] = useState<"signup" | "verify">("signup");
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);

  function notify(text: string, error = false) {
    setMessage(text);
    setIsError(error);
  }

  async function sendOtp(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");

    if (fullName.trim().length < 2) {
      notify("Please enter your full name.", true);
      return;
    }

    if (!/^[a-zA-Z0-9_]{3,20}$/.test(username)) {
      notify(
        "Username must be 3–20 characters using letters, numbers, or underscores.",
        true
      );
      return;
    }

    if (password.length < 8) {
      notify("Password must contain at least 8 characters.", true);
      return;
    }

    if (password !== confirmPassword) {
      notify("Passwords do not match.", true);
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`${API}/signup/send-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: fullName.trim(),
          username: username.trim(),
          email: email.trim().toLowerCase(),
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Could not send the email OTP.");
      }

      setStage("verify");
      setOtp("");
      notify(`Verification code sent to ${email}. Check your inbox.`);
    } catch (error) {
      notify(
        error instanceof Error
          ? error.message
          : "Could not connect to the authentication server.",
        true
      );
    } finally {
      setLoading(false);
    }
  }

  async function verifyOtp(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");

    if (!/^\d{6}$/.test(otp)) {
      notify("Enter the complete six-digit OTP.", true);
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`${API}/signup/verify-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          otp,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Email verification failed.");
      }

      setStage("signup");
      setPassword("");
      setConfirmPassword("");
      setOtp("");
      setFullName("");
      setUsername("");
      setEmail("");
      notify("Email verified and account created. You can now sign in.");
    } catch (error) {
      notify(
        error instanceof Error
          ? error.message
          : "Could not verify the code. Please try again.",
        true
      );
    } finally {
      setLoading(false);
    }
  }

  async function resendOtp() {
    setMessage("");
    setLoading(true);

    try {
      const response = await fetch(`${API}/signup/resend-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Could not resend the OTP.");
      }

      notify("A new verification code has been sent to your email.");
    } catch (error) {
      notify(
        error instanceof Error ? error.message : "Could not resend the OTP.",
        true
      );
    } finally {
      setLoading(false);
    }
  }

  const cardClass =
    "rounded-3xl border border-[#102b43]/10 bg-white/90 p-6 shadow-[0_25px_80px_rgba(16,43,67,0.08)] sm:p-9";

  const inputClass =
    "h-12 w-full rounded-xl border border-slate-200 bg-[#fbfaf7] px-4 text-sm outline-none focus:border-[#b09261] focus:ring-4 focus:ring-[#b09261]/10";

  return (
    <AuthLayout>
      <section className={cardClass}>
        <p className="text-xs font-semibold tracking-[0.22em] text-[#b09261]">
          {stage === "signup" ? "JOIN CONVOBRIDGE" : "EMAIL VERIFICATION"}
        </p>

        <h2 className="mt-3 text-3xl font-semibold">
          {stage === "signup" ? "Create your account" : "Verify your email"}
        </h2>

        <p className="mt-3 text-sm leading-6 text-slate-500">
          {stage === "signup"
            ? "Create your account to start connecting through ConvoBridge."
            : `Enter the six-digit code sent to ${email}.`}
        </p>

        {stage === "signup" ? (
          <form onSubmit={sendOtp} className="mt-7 space-y-4">
            <div>
              <label htmlFor="fullName" className="mb-2 block text-sm font-medium">
                Full name
              </label>
              <input
                id="fullName"
                autoComplete="name"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Enter your full name"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="username" className="mb-2 block text-sm font-medium">
                Username
              </label>
              <input
                id="username"
                autoComplete="username"
                required
                minLength={3}
                maxLength={20}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Choose a username"
                className={inputClass}
              />
              <p className="mt-1 text-xs text-slate-400">
                3–20 letters, numbers, or underscores.
              </p>
            </div>

            <div>
              <label htmlFor="signupEmail" className="mb-2 block text-sm font-medium">
                Email address
              </label>
              <input
                id="signupEmail"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="signupPassword" className="mb-2 block text-sm font-medium">
                Password
              </label>
              <div className="relative">
                <input
                  id="signupPassword"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Create a password"
                  className={`${inputClass} pr-16`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-500"
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="confirmPassword" className="mb-2 block text-sm font-medium">
                Confirm password
              </label>
              <input
                id="confirmPassword"
                type="password"
                autoComplete="new-password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Enter your password again"
                className={inputClass}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex h-12 w-full items-center justify-center rounded-xl bg-[#102b43] text-sm font-semibold text-white transition hover:bg-[#1a405e] disabled:opacity-60"
            >
              {loading ? "Sending verification code..." : "Continue with email OTP →"}
            </button>
          </form>
        ) : (
          <form onSubmit={verifyOtp} className="mt-7 space-y-5">
            <div>
              <label htmlFor="signupOtp" className="mb-2 block text-sm font-medium">
                Six-digit email OTP
              </label>
              <input
                id="signupOtp"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{6}"
                maxLength={6}
                required
                autoFocus
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                placeholder="Enter 6-digit code"
                className={`${inputClass} h-14 text-center text-xl tracking-[0.5em]`}
              />
              <p className="mt-2 text-xs text-slate-500">
                Never share your verification code with anyone.
              </p>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="h-12 w-full rounded-xl bg-[#102b43] text-sm font-semibold text-white hover:bg-[#1a405e] disabled:opacity-60"
            >
              {loading ? "Verifying..." : "Verify email and create account"}
            </button>

            <button
              type="button"
              disabled={loading}
              onClick={() => void resendOtp()}
              className="w-full text-sm font-medium text-[#9b8158] hover:underline disabled:opacity-60"
            >
              Resend verification code
            </button>

            <button
              type="button"
              onClick={() => {
                setStage("signup");
                setOtp("");
                setMessage("");
              }}
              className="w-full text-sm text-slate-500 hover:text-[#102b43]"
            >
              Back to registration
            </button>
          </form>
        )}

        {message && (
          <p
            role="status"
            className={`mt-4 rounded-xl border p-3 text-sm ${
              isError
                ? "border-red-200 bg-red-50 text-red-700"
                : "border-[#b09261]/25 bg-[#f7f2e8] text-[#66563d]"
            }`}
          >
            {message}
          </p>
        )}

        <p className="mt-7 text-center text-sm text-slate-500">
          Already have an account?{" "}
          <Link
            href="/signin"
            className="font-semibold text-[#9b8158] hover:underline"
          >
            Sign in
          </Link>
        </p>
      </section>
    </AuthLayout>
  );
}
