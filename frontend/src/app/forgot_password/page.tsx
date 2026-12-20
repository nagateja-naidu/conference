
"use client";

import { useState } from "react";
import Link from "next/link";
import AuthLayout from "../AuthLayout";

const API = "http://localhost:8000/api/auth";

type Stage = "email" | "verify" | "reset";

export default function ForgotPasswordPage() {
  const [stage, setStage] = useState<Stage>("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [resetToken, setResetToken] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);

  function notify(text: string, error = false) {
    setMessage(text);
    setIsError(error);
  }

  async function requestOtp(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setLoading(true);

    try {
      const response = await fetch(`${API}/forgot-password/send-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Could not request a password reset.");
      }

      setStage("verify");
      notify(
        "If the account exists, a verification code will be sent to its email."
      );
    } catch (error) {
      notify(
        error instanceof Error
          ? error.message
          : "Unable to connect to the authentication server.",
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
      const response = await fetch(`${API}/forgot-password/verify-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          otp,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "OTP verification failed.");
      }

      if (!data.reset_token) {
        throw new Error("The server did not return a password-reset token.");
      }

      setResetToken(data.reset_token);
      setStage("reset");
      notify("Email verified. Choose a new password.");
    } catch (error) {
      notify(
        error instanceof Error ? error.message : "Could not verify the OTP.",
        true
      );
    } finally {
      setLoading(false);
    }
  }

  async function resetPassword(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");

    if (newPassword.length < 8) {
      notify("Your new password must contain at least 8 characters.", true);
      return;
    }

    if (newPassword !== confirmPassword) {
      notify("The passwords do not match.", true);
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`${API}/forgot-password/reset`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reset_token: resetToken,
          new_password: newPassword,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Could not update the password.");
      }

      setNewPassword("");
      setConfirmPassword("");
      setOtp("");
      setResetToken("");
      setStage("email");
      notify("Password updated successfully. You can now sign in.");
    } catch (error) {
      notify(
        error instanceof Error
          ? error.message
          : "Unable to reset your password. Please try again.",
        true
      );
    } finally {
      setLoading(false);
    }
  }

  const headings: Record<Stage, string> = {
    email: "Forgot your password?",
    verify: "Check your email",
    reset: "Create a new password",
  };

  const descriptions: Record<Stage, string> = {
    email: "Enter the email address associated with your ConvoBridge account.",
    verify: `Enter the six-digit verification code sent to ${email}.`,
    reset: "Your email has been verified. Choose a strong password.",
  };

  const inputClass =
    "h-12 w-full rounded-xl border border-slate-200 bg-[#fbfaf7] px-4 text-sm outline-none focus:border-[#b09261] focus:ring-4 focus:ring-[#b09261]/10";

  return (
    <AuthLayout>
      <section className="rounded-3xl border border-[#102b43]/10 bg-white/90 p-6 shadow-[0_25px_80px_rgba(16,43,67,0.08)] sm:p-9">
        <p className="text-xs font-semibold tracking-[0.22em] text-[#b09261]">
          ACCOUNT RECOVERY
        </p>

        <h2 className="mt-3 text-3xl font-semibold">{headings[stage]}</h2>

        <p className="mt-3 text-sm leading-6 text-slate-500">
          {descriptions[stage]}
        </p>

        {stage === "email" && (
          <form onSubmit={requestOtp} className="mt-7 space-y-5">
            <div>
              <label htmlFor="recoveryEmail" className="mb-2 block text-sm font-medium">
                Email address
              </label>
              <input
                id="recoveryEmail"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className={inputClass}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="h-12 w-full rounded-xl bg-[#102b43] text-sm font-semibold text-white hover:bg-[#1a405e] disabled:opacity-60"
            >
              {loading ? "Requesting code..." : "Send email OTP"}
            </button>
          </form>
        )}

        {stage === "verify" && (
          <form onSubmit={verifyOtp} className="mt-7 space-y-5">
            <div>
              <label htmlFor="recoveryOtp" className="mb-2 block text-sm font-medium">
                Six-digit OTP
              </label>
              <input
                id="recoveryOtp"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{6}"
                maxLength={6}
                required
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                placeholder="Enter 6-digit code"
                className={`${inputClass} h-14 text-center text-xl tracking-[0.5em]`}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="h-12 w-full rounded-xl bg-[#102b43] text-sm font-semibold text-white hover:bg-[#1a405e] disabled:opacity-60"
            >
              {loading ? "Verifying..." : "Verify OTP"}
            </button>

            <button
              type="button"
              disabled={loading}
              onClick={() => {
                setStage("email");
                setOtp("");
                setMessage("");
              }}
              className="w-full text-sm text-slate-500 hover:text-[#102b43]"
            >
              Use a different email
            </button>
          </form>
        )}

        {stage === "reset" && (
          <form onSubmit={resetPassword} className="mt-7 space-y-5">
            <div>
              <label htmlFor="newPassword" className="mb-2 block text-sm font-medium">
                New password
              </label>
              <div className="relative">
                <input
                  id="newPassword"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  minLength={8}
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Enter a new password"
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
              <label htmlFor="confirmNewPassword" className="mb-2 block text-sm font-medium">
                Confirm new password
              </label>
              <input
                id="confirmNewPassword"
                type="password"
                autoComplete="new-password"
                minLength={8}
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Enter the password again"
                className={inputClass}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="h-12 w-full rounded-xl bg-[#102b43] text-sm font-semibold text-white hover:bg-[#1a405e] disabled:opacity-60"
            >
              {loading ? "Updating password..." : "Reset password"}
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
          Remember your password?{" "}
          <Link
            href="/signin"
            className="font-semibold text-[#9b8158] hover:underline"
          >
            Return to sign in
          </Link>
        </p>
      </section>
    </AuthLayout>
  );
}
