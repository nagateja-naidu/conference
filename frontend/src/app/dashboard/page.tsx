
"use client";

import Link from "next/link";
import { useState } from "react";

type MeetingDetails = {
  id: string;
  password: string;
  link: string;
  isHost: boolean;
  connectionToken: string;
};

export default function DashboardPage() {
  const [roomId, setRoomId] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Create a meeting using the backend API
  async function createMeeting() {
    setError("");
    setLoading(true);

    try {
      const response = await fetch("http://127.0.0.1:8000/api/rooms", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title: "ConvoBridge Meeting",
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Unable to create meeting.");
      }

      if (!data.connection_token) {
        throw new Error("Backend did not return a connection token.");
      }

      const id = data.room_id;
      const meetingPassword = data.password;
      const link = `${window.location.origin}/meeting/${encodeURIComponent(id)}`;

      const meeting: MeetingDetails = {
        id,
        password: meetingPassword,
        link,
        isHost: true,
        connectionToken: data.connection_token,
      };

      sessionStorage.setItem(
        `convo-meeting-${id}`,
        JSON.stringify(meeting)
      );

      sessionStorage.setItem(
        "convo-active-meeting",
        JSON.stringify(meeting)
      );

      window.location.href = `/meeting/${encodeURIComponent(id)}`;
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to connect to the backend."
      );
    } finally {
      setLoading(false);
    }
  }

  // Verify meeting credentials using the backend API
  async function joinMeeting(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const id = roomId.trim();
    const meetingPassword = password.trim();

    if (!id || !meetingPassword) {
      setError("Enter both the meeting ID and password.");
      return;
    }

    setError("");
    setLoading(true);

    try {
      const response = await fetch(
        `http://127.0.0.1:8000/api/rooms/${encodeURIComponent(id)}/join`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            password: meetingPassword,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Invalid meeting ID or password."
        );
      }

      if (!data.connection_token) {
        throw new Error("Backend did not return a connection token.");
      }

      const meeting: MeetingDetails = {
        id: data.room_id,
        password: meetingPassword,
        link: `${window.location.origin}/meeting/${encodeURIComponent(data.room_id)}`,
        isHost: false,
        connectionToken: data.connection_token,
      };

      sessionStorage.setItem(
        "convo-active-meeting",
        JSON.stringify(meeting)
      );

      window.location.href = `/meeting/${encodeURIComponent(data.room_id)}`;
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to connect to the backend."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#F8F6F1] text-[#122A40]">
      <header className="flex items-center justify-between border-b border-[#E8E1D5] px-6 py-5 md:px-12">
        <Link href="/" className="text-2xl font-bold tracking-tight">
          Convo<span className="text-[#B99A63]">Bridge</span>
        </Link>

        <nav className="flex items-center gap-5 text-sm">
          <Link
            href="/profile"
            className="hidden hover:text-[#B99A63] sm:block"
          >
            Profile
          </Link>

          <Link
            href="/settings"
            className="hidden hover:text-[#B99A63] sm:block"
          >
            Settings
          </Link>

          <div
            aria-label="User profile"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-[#122A40] font-semibold text-white"
          >
            G
          </div>
        </nav>
      </header>

      <section className="mx-auto max-w-7xl px-6 py-12 md:px-12 md:py-16">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#B18C4E]">
          Your communication space
        </p>

        <h1 className="mt-4 text-3xl font-semibold md:text-5xl">
          Welcome to ConvoBridge.
        </h1>

        <p className="mt-4 max-w-2xl leading-7 text-slate-600">
          Create secure meetings, invite participants, and revisit your
          conversations with AI-powered summaries.
        </p>

        {error && (
          <p
            role="alert"
            className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          >
            {error}
          </p>
        )}

        <div className="mt-10 grid gap-6 lg:grid-cols-2">
          {/* Create meeting */}
          <article className="rounded-2xl border border-[#E8E1D5] bg-white p-7 shadow-sm md:p-9">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#122A40] text-2xl text-white">
              +
            </div>

            <h2 className="mt-6 text-2xl font-semibold">
              Create a meeting
            </h2>

            <p className="mt-3 leading-7 text-slate-600">
              Start a new conference. Your meeting ID, password, and
              invitation link will be generated automatically.
            </p>

            <button
              type="button"
              onClick={createMeeting}
              disabled={loading}
              className="mt-7 rounded-full bg-[#122A40] px-7 py-3 font-medium text-white transition hover:bg-[#24445E] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Please wait..." : "Create Meeting"}
            </button>
          </article>

          {/* Join meeting */}
          <article className="rounded-2xl border border-[#E8E1D5] bg-white p-7 shadow-sm md:p-9">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#F0E7D7] text-xl text-[#8D713F]">
              ↗
            </div>

            <h2 className="mt-6 text-2xl font-semibold">
              Join a meeting
            </h2>

            <p className="mt-3 leading-7 text-slate-600">
              Enter the meeting ID and password shared by the host.
            </p>

            <form onSubmit={joinMeeting} className="mt-6 space-y-4">
              <input
                value={roomId}
                onChange={(event) => setRoomId(event.target.value)}
                placeholder="Meeting ID"
                aria-label="Meeting ID"
                autoComplete="off"
                required
                className="w-full rounded-xl border border-[#DCD5CA] bg-[#FCFBF8] px-5 py-3 outline-none focus:border-[#B99A63]"
              />

              <input
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Meeting password"
                aria-label="Meeting password"
                type="password"
                autoComplete="off"
                required
                className="w-full rounded-xl border border-[#DCD5CA] bg-[#FCFBF8] px-5 py-3 outline-none focus:border-[#B99A63]"
              />

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-full border border-[#122A40] px-6 py-3 font-medium transition hover:bg-[#122A40] hover:text-white disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? "Verifying..." : "Join Meeting"}
              </button>
            </form>
          </article>
        </div>

        {/* Previous meetings and RAG summaries */}
        <section className="mt-12">
          <h2 className="text-xl font-semibold">Previous meetings</h2>

          <div className="mt-5 rounded-2xl border border-dashed border-[#DCD5CA] bg-white/60 px-6 py-12 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#F0E7D7] text-xl">
              ◷
            </div>

            <h3 className="mt-4 font-semibold">
              Your meeting summaries will appear here
            </h3>

            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
              Revisit discussions, review decisions, and ask the RAG
              meeting assistant questions about previous conversations.
            </p>
          </div>
        </section>
      </section>

      <footer className="border-t border-[#E8E1D5] px-6 py-6 text-center text-xs tracking-wide text-slate-500">
        YOUR VOICE. YOUR CONNECTION. YOUR CONVERSATION.
      </footer>
    </main>
  );
}
