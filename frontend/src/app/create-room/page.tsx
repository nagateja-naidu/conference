
"use client";

import Link from "next/link";
import { useState } from "react";

type MeetingInvitation = {
  id: string;
  password: string;
  link: string;
};

export default function CreateRoomPage() {
  const [meeting, setMeeting] = useState<MeetingInvitation | null>(null);
  const [copied, setCopied] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function createMeeting() {
    setError("");
    setCopied("");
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

      const id = data.room_id;
      const password = data.password;
      const link = `${window.location.origin}/meeting/${id}`;

      setMeeting({ id, password, link });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not connect to the backend. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  async function copyText(value: string, label: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(label);
    } catch {
      setCopied("");
      setError("Clipboard access failed. Please copy the text manually.");
    }
  }

  const invitation = meeting
    ? `You're invited to a ConvoBridge meeting!\n\nMeeting link: ${meeting.link}\nMeeting ID: ${meeting.id}\nMeeting password: ${meeting.password}`
    : "";

  return (
    <main className="min-h-screen bg-[#F8F6F1] text-[#122A40]">
      <header className="flex items-center justify-between border-b border-[#E8E1D5] px-6 py-5 md:px-12">
        <Link href="/dashboard" className="text-2xl font-bold tracking-tight">
          Convo<span className="text-[#B99A63]">Bridge</span>
        </Link>

        <Link
          href="/dashboard"
          className="text-sm font-medium text-slate-600 transition hover:text-[#B99A63]"
        >
          Back to Dashboard
        </Link>
      </header>

      <section className="mx-auto max-w-3xl px-6 py-12 md:py-16">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#B18C4E]">
          Meeting setup
        </p>

        <h1 className="mt-4 text-3xl font-semibold md:text-4xl">
          Create a new meeting
        </h1>

        <p className="mt-4 leading-7 text-slate-600">
          Generate a meeting invitation with a unique ID, a password,
          and a link that you can share with your participants.
        </p>

        {!meeting && (
          <div className="mt-8 rounded-2xl border border-[#E8E1D5] bg-white p-7 shadow-sm md:p-9">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#122A40] text-2xl text-white">
              +
            </div>

            <h2 className="mt-5 text-xl font-semibold">
              Ready to get started?
            </h2>

            <p className="mt-2 leading-7 text-slate-600">
              Your meeting details will be generated when you select
              the button below.
            </p>

            {error && (
              <p role="alert" className="mt-4 text-sm text-red-600">
                {error}
              </p>
            )}

            <button
              onClick={createMeeting}
              disabled={loading}
              className="mt-7 w-full rounded-full bg-[#122A40] px-7 py-3 font-medium text-white transition hover:bg-[#24445E] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
            >
              {loading ? "Creating Meeting..." : "Generate Meeting Details"}
            </button>
          </div>
        )}

        {meeting && (
          <div className="mt-8 space-y-5">
            <div className="rounded-2xl border border-[#D8E9DD] bg-[#F0F7F1] p-5">
              <p className="text-sm font-semibold text-[#286641]">
                Meeting successfully created!
              </p>
              <p className="mt-1 text-sm text-slate-600">
                Your meeting is registered in the backend. Keep the password
                private and share it only with intended participants.
              </p>
            </div>

            <div className="rounded-2xl border border-[#E8E1D5] bg-white p-6 shadow-sm">
              <label className="text-sm font-semibold">Meeting link</label>
              <div className="mt-2 flex flex-col gap-3 sm:flex-row">
                <input
                  readOnly
                  value={meeting.link}
                  aria-label="Meeting link"
                  className="min-w-0 flex-1 rounded-xl border border-[#DCD5CA] bg-[#FCFBF8] px-4 py-3 text-sm"
                />
                <button
                  onClick={() => copyText(meeting.link, "link")}
                  className="rounded-full border border-[#122A40] px-5 py-3 text-sm font-medium hover:bg-[#122A40] hover:text-white"
                >
                  {copied === "link" ? "Copied!" : "Copy link"}
                </button>
              </div>

              <div className="mt-6">
                <label className="text-sm font-semibold">Meeting ID</label>
                <div className="mt-2 flex items-center gap-3">
                  <input
                    readOnly
                    value={meeting.id}
                    aria-label="Meeting ID"
                    className="min-w-0 flex-1 rounded-xl border border-[#DCD5CA] bg-[#FCFBF8] px-4 py-3 font-mono"
                  />
                  <button
                    onClick={() => copyText(meeting.id, "id")}
                    className="rounded-full border border-[#DCD5CA] px-4 py-3 text-sm hover:bg-[#F8F6F1]"
                  >
                    {copied === "id" ? "Copied!" : "Copy ID"}
                  </button>
                </div>
              </div>

              <div className="mt-6">
                <label className="text-sm font-semibold">
                  Meeting password
                </label>
                <div className="mt-2 flex items-center gap-3">
                  <input
                    readOnly
                    value={meeting.password}
                    aria-label="Meeting password"
                    className="min-w-0 flex-1 rounded-xl border border-[#DCD5CA] bg-[#FCFBF8] px-4 py-3 font-mono"
                  />
                  <button
                    onClick={() => copyText(meeting.password, "password")}
                    className="rounded-full border border-[#DCD5CA] px-4 py-3 text-sm hover:bg-[#F8F6F1]"
                  >
                    {copied === "password" ? "Copied!" : "Copy password"}
                  </button>
                </div>
              </div>

              <button
                onClick={() => copyText(invitation, "invitation")}
                className="mt-7 w-full rounded-full bg-[#122A40] px-6 py-3 font-medium text-white transition hover:bg-[#24445E]"
              >
                {copied === "invitation"
                  ? "Invitation copied!"
                  : "Copy Full Invitation"}
              </button>

              {error && (
                <p role="alert" className="mt-4 text-sm text-red-600">
                  {error}
                </p>
              )}
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <Link
                href={`/meeting/${meeting.id}`}
                className="flex-1 rounded-full bg-[#B99A63] px-6 py-3 text-center font-semibold text-white transition hover:bg-[#A48650]"
              >
                Open Meeting Room
              </Link>

              <button
                onClick={() => {
                  setMeeting(null);
                  setCopied("");
                  setError("");
                }}
                className="flex-1 rounded-full border border-[#DCD5CA] px-6 py-3 font-medium hover:bg-white"
              >
                Generate Another
              </button>
            </div>
          </div>
        )}
      </section>

      <footer className="border-t border-[#E8E1D5] px-6 py-6 text-center text-xs tracking-wide text-slate-500">
        YOUR VOICE. YOUR CONNECTION. YOUR CONVERSATION.
      </footer>
    </main>
  );
}
