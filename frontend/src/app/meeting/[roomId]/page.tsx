
"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";

type IconName =
  | "mic" | "mic-off" | "camera" | "camera-off" | "screen"
  | "people" | "chat" | "captions" | "pin" | "leave"
  | "more" | "close" | "record";

const languages = ["English", "Telugu"] as const;

type Participant = {
  id: string;
  name: string;
  role: "host" | "participant";
};

type MeetingDetails = {
  id?: string;
  password?: string;
  connectionToken?: string;
};

type ChatMessage = {
  sender: string;
  text: string;
};

type TranslationCaption = {
  speaker: string;
  transcript: string;
  translatedText: string;
  sourceLanguage: string;
  targetLanguage: string;
};

function Icon({ name, size = 21 }: { name: IconName; size?: number }) {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true as const,
  };

  switch (name) {
    case "mic":
      return <svg {...common}><rect x="9" y="2" width="6" height="12" rx="3" /><path d="M5 10a7 7 0 0 0 14 0M12 17v5M8 22h8" /></svg>;
    case "mic-off":
      return <svg {...common}><rect x="9" y="2" width="6" height="12" rx="3" /><path d="M5 10a7 7 0 0 0 14 0M12 17v5M8 22h8M3 3l18 18" /></svg>;
    case "camera":
      return <svg {...common}><rect x="3" y="6" width="13" height="12" rx="2" /><path d="m16 10 5-3v10l-5-3" /></svg>;
    case "camera-off":
      return <svg {...common}><rect x="3" y="6" width="13" height="12" rx="2" /><path d="m16 10 5-3v10l-5-3M3 3l18 18" /></svg>;
    case "screen":
      return <svg {...common}><rect x="3" y="3" width="18" height="13" rx="2" /><path d="M12 16v5m-4 0h8" /></svg>;
    case "people":
      return <svg {...common}><path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM20 8a4 4 0 0 1-3 3.87M20 21v-2a4 4 0 0 0-3-3.87" /></svg>;
    case "chat":
      return <svg {...common}><path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5 9 9 0 0 1-4-.9L3 21l1.9-5.5a9 9 0 0 1-.9-4A8.5 8.5 0 0 1 12.5 3H13a8.5 8.5 0 0 1 8 8v.5Z" /></svg>;
    case "captions":
      return <svg {...common}><rect x="2" y="4" width="20" height="16" rx="3" /><path d="M10 10H8a2 2 0 0 0 0 4h2m6-4h-2a2 2 0 0 0 0 4h2" /></svg>;
    case "pin":
      return <svg {...common}><path d="M16 3l5 5-4 1-4 4-1 4-3-3-5 5M8 8l8 8" /></svg>;
    case "leave":
      return <svg {...common}><path d="M10 17l5-5-5-5M15 12H3M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" /></svg>;
    case "more":
      return <svg {...common}><circle cx="5" cy="12" r="1" /><circle cx="12" cy="12" r="1" /><circle cx="19" cy="12" r="1" /></svg>;
    case "close":
      return <svg {...common}><path d="m18 6-12 12M6 6l12 12" /></svg>;
    case "record":
      return <svg {...common}><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="3" fill="currentColor" stroke="none" /></svg>;
  }
}

function MeetingRoomContent() {
  const params = useParams<{ roomId: string }>();
  const router = useRouter();
  const roomId = params.roomId;

  const [micOn, setMicOn] = useState(false);
  const [cameraOn, setCameraOn] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [panel, setPanel] = useState<"people" | "chat" | "captions" | null>(null);
  const [sourceLanguage, setSourceLanguage] =
    useState<(typeof languages)[number]>("English");
  const [targetLanguage, setTargetLanguage] =
    useState<(typeof languages)[number]>("Telugu");
  const [chat, setChat] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [password, setPassword] = useState("");
  const [connectionToken, setConnectionToken] = useState("");
  const [myParticipantId, setMyParticipantId] = useState("");
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [captions, setCaptions] = useState<TranslationCaption[]>([]);
  const [liveTranslation, setLiveTranslation] = useState(false);
  const [translationBusy, setTranslationBusy] = useState(false);

  const [joinNotice, setJoinNotice] = useState("");
  const previousParticipantIdsRef = useRef<string[] | null>(null);
  const joinNoticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [pinned, setPinned] = useState("");
  const [hovered, setHovered] = useState("");
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [recording, setRecording] = useState(false);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const cameraStream = useRef<MediaStream | null>(null);
  const displayStream = useRef<MediaStream | null>(null);
  const recordingStream = useRef<MediaStream | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const recordingChunks = useRef<Blob[]>([]);
  const translationRecorderRef = useRef<MediaRecorder | null>(null);
  const translationTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const translationActiveRef = useRef(false);
  const translationBusyRef = useRef(false);

  const socketRef = useRef<WebSocket | null>(null);
  const peerConnectionRef = useRef<RTCPeerConnection | null>(null);
  const remoteParticipantIdRef = useRef("");
  const myParticipantIdRef = useRef("");
  const pendingCandidatesRef = useRef<RTCIceCandidateInit[]>([]);
  const makingOfferRef = useRef(false);
  const ignoreOfferRef = useRef(false);
  const politeRef = useRef(false);

  function sendSignal(message: Record<string, unknown>) {
    const socket = socketRef.current;
    if (socket?.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify(message));
    }
  }

  function addTrackToPeer(track: MediaStreamTrack, stream: MediaStream) {
    const pc = peerConnectionRef.current;
    if (!pc) return;

    const existingSender = pc.getSenders().find(
      (sender) => sender.track?.kind === track.kind
    );

    if (existingSender) {
      void existingSender.replaceTrack(track).catch((err) => {
        console.error("Could not replace media track:", err);
      });
    } else {
      pc.addTrack(track, stream);
    }
  }

  function createPeerConnection(remoteId: string) {
    if (
      peerConnectionRef.current &&
      remoteParticipantIdRef.current === remoteId
    ) {
      return peerConnectionRef.current;
    }

    if (peerConnectionRef.current) {
      peerConnectionRef.current.close();
      peerConnectionRef.current = null;
      pendingCandidatesRef.current = [];
    }

    const pc = new RTCPeerConnection({
      iceServers: [
        { urls: "stun:stun.l.google.com:19302" },
        { urls: "stun:stun1.l.google.com:19302" },
      ],
    });

    peerConnectionRef.current = pc;
    remoteParticipantIdRef.current = remoteId;

    politeRef.current =
      myParticipantIdRef.current.localeCompare(remoteId) > 0;

    cameraStream.current?.getTracks().forEach((track) => {
      pc.addTrack(track, cameraStream.current!);
    });

    pc.ontrack = (event) => {
      const stream =
        event.streams[0] ?? new MediaStream([event.track]);

      setRemoteStream(stream);

      if (remoteVideoRef.current) {
        remoteVideoRef.current.srcObject = stream;
      }
    };

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        sendSignal({
          type: "ice-candidate",
          candidate: event.candidate.toJSON(),
        });
      }
    };

    pc.onnegotiationneeded = async () => {
      try {
        makingOfferRef.current = true;
        await pc.setLocalDescription();

        sendSignal({
          type: "offer",
          sdp: pc.localDescription,
        });
      } catch (err) {
        console.error("WebRTC offer error:", err);
        setError("Could not start the video connection.");
      } finally {
        makingOfferRef.current = false;
      }
    };

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === "connected") {
        setStatus("Audio and video connected.");
        setError("");
      } else if (pc.connectionState === "failed") {
        setError("Video connection failed. Check your network.");
      } else if (pc.connectionState === "disconnected") {
        setStatus("The other participant's connection was interrupted.");
      } else if (pc.connectionState === "closed") {
        setRemoteStream(null);
      }
    };

    return pc;
  }

  async function handleSignalingMessage(data: Record<string, any>) {
    const senderId = data.sender_id;
    if (!senderId || senderId === myParticipantIdRef.current) return;

    const pc = createPeerConnection(senderId);

    try {
      if (data.type === "offer" || data.type === "answer") {
        const description = data.sdp as RTCSessionDescriptionInit;

        const offerCollision =
          data.type === "offer" &&
          (makingOfferRef.current || pc.signalingState !== "stable");

        ignoreOfferRef.current = !politeRef.current && offerCollision;
        if (ignoreOfferRef.current) return;

        if (offerCollision && politeRef.current) {
          await pc.setLocalDescription({ type: "rollback" });
        }

        await pc.setRemoteDescription(description);

        for (const candidate of pendingCandidatesRef.current) {
          await pc.addIceCandidate(candidate);
        }

        pendingCandidatesRef.current = [];

        if (data.type === "offer") {
          await pc.setLocalDescription();
          sendSignal({
            type: "answer",
            sdp: pc.localDescription,
          });
        }
      }

      if (data.type === "ice-candidate" && data.candidate) {
        if (pc.remoteDescription) {
          await pc.addIceCandidate(data.candidate);
        } else {
          pendingCandidatesRef.current.push(data.candidate);
        }
      }
    } catch (err) {
      if (!ignoreOfferRef.current) {
        console.error("WebRTC signaling error:", err);
        setError("A video connection message could not be processed.");
      }
    }
  }

  // Load meeting credentials saved by the dashboard.
  useEffect(() => {
    const savedMeeting =
      sessionStorage.getItem(`convo-meeting-${roomId}`) ||
      sessionStorage.getItem("convo-active-meeting");

    if (!savedMeeting) {
      setError("Meeting credentials not found. Please create or join again.");
      return;
    }

    try {
      const meeting = JSON.parse(savedMeeting) as MeetingDetails;

      if (
        meeting.id === roomId &&
        typeof meeting.password === "string" &&
        typeof meeting.connectionToken === "string"
      ) {
        setPassword(meeting.password);
        setConnectionToken(meeting.connectionToken);
      } else {
        setError("Invalid meeting session. Please create or join again.");
      }
    } catch {
      setError("Unable to load meeting credentials.");
    }
  }, [roomId]);

  // Connect this browser to the meeting WebSocket.
  useEffect(() => {
    if (!connectionToken) return;

    const protocol =
      window.location.protocol === "https:" ? "wss:" : "ws:";

    const socket = new WebSocket(
      `${protocol}//127.0.0.1:8000/ws/rooms/${encodeURIComponent(roomId)}?token=${encodeURIComponent(connectionToken)}`
    );

    socketRef.current = socket;

    socket.onopen = () => {
      setStatus("Connected to meeting.");
      setError("");
    };

    socket.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);

        if (data.type === "participants") {
          const updatedParticipants = data.participants as Participant[];
          const previousIds = previousParticipantIdsRef.current;

          if (previousIds !== null) {
            const newlyJoined = updatedParticipants.filter(
              (participant) =>
                !previousIds.includes(participant.id) &&
                participant.id !== myParticipantIdRef.current
            );

            if (newlyJoined.length > 0) {
              const notice =
                newlyJoined.length === 1
                  ? `${newlyJoined[0].name} joined the meeting`
                  : `${newlyJoined.length} participants joined the meeting`;

              setJoinNotice(notice);

              if (joinNoticeTimerRef.current) {
                clearTimeout(joinNoticeTimerRef.current);
              }

              joinNoticeTimerRef.current = setTimeout(() => {
                setJoinNotice("");
              }, 4000);
            }
          }

          previousParticipantIdsRef.current = updatedParticipants.map(
            (participant) => participant.id
          );

          setParticipants(updatedParticipants);

          setPinned((current) => {
            const stillExists = updatedParticipants.some(
              (participant) => participant.id === current
            );

            if (current && stillExists) return current;

            const host = updatedParticipants.find(
              (participant) => participant.role === "host"
            );

            return host?.id ?? updatedParticipants[0]?.id ?? "";
          });
        }

        if (data.type === "you") {
          myParticipantIdRef.current = data.participant_id;
          setMyParticipantId(data.participant_id);
        }

        // Receive chat messages from other participants.
        if (data.type === "chat") {
          if (data.sender_id !== myParticipantIdRef.current) {
            setMessages((items) => [
              ...items,
              {
                sender: data.sender_name || "Participant",
                text: data.message || "",
              },
            ]);
          }
        }

        // Receive translated captions from other participants.
        if (
          data.type === "translation" &&
          data.sender_id !== myParticipantIdRef.current
        ) {
          setCaptions((items) => [
            ...items.slice(-19),
            {
              speaker: data.sender_name || "Participant",
              transcript: data.transcript || "",
              translatedText: data.translated_text || "",
              sourceLanguage: data.source_language || "",
              targetLanguage: data.target_language || "",
            },
          ]);
        }

        // Host has muted this participant.
        if (data.type === "force-mute") {
          cameraStream.current?.getAudioTracks().forEach((track) => {
            track.enabled = false;
          });

          setMicOn(false);
          setStatus(data.message || "The host muted your microphone.");
        }

        // Host has removed this participant.
        if (data.type === "removed") {
          setError(data.message || "The host removed you from the meeting.");

          cameraStream.current?.getTracks().forEach((track) => track.stop());
          displayStream.current?.getTracks().forEach((track) => track.stop());

          peerConnectionRef.current?.close();
          socket.close();

          sessionStorage.removeItem(`convo-meeting-${roomId}`);
          sessionStorage.removeItem("convo-active-meeting");

          router.push("/dashboard");
          return;
        }

        if (data.type === "control-error") {
          setError(data.message || "Host control action failed.");
        }

        if (data.type === "control-result") {
          if (data.success) {
            setStatus(
              data.action === "mute"
                ? "Participant muted."
                : "Participant removed."
            );
          } else {
            setError("The participant action could not be completed.");
          }
        }

        // Existing WebRTC signaling.
        if (
          data.type === "offer" ||
          data.type === "answer" ||
          data.type === "ice-candidate"
        ) {
          void handleSignalingMessage(data);
        }
      } catch (err) {
        console.error("Invalid WebSocket message:", err);
      }
    };

    socket.onerror = () => {
      setError("Unable to connect to the meeting. Check the backend.");
    };

    socket.onclose = (event) => {
      if (event.code === 1008) {
        setError("Invalid meeting session. Please join again.");
      }
    };

    return () => {
      if (socketRef.current === socket) {
        socketRef.current = null;
      }

      socket.close();

      peerConnectionRef.current?.close();
      peerConnectionRef.current = null;
      remoteParticipantIdRef.current = "";
      pendingCandidatesRef.current = [];
    };
  }, [connectionToken, roomId, router]);

  // Create a peer connection when another participant appears.
  useEffect(() => {
    if (!myParticipantId || participants.length < 2) return;

    const remote = participants.find(
      (participant) => participant.id !== myParticipantId
    );

    if (!remote) return;

    createPeerConnection(remote.id);
  }, [participants, myParticipantId]);

  // Attach local and remote streams to video elements.
  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.srcObject = sharing
        ? displayStream.current
        : cameraOn
          ? cameraStream.current
          : null;
    }
  }, [sharing, cameraOn]);

  useEffect(() => {
    if (remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = remoteStream;
    }
  }, [remoteStream]);

  // Clean up media and connections when leaving the page.
  useEffect(() => {
    return () => {
      if (joinNoticeTimerRef.current) {
        clearTimeout(joinNoticeTimerRef.current);
      }

      translationActiveRef.current = false;

      if (translationTimerRef.current) {
        clearTimeout(translationTimerRef.current);
      }

      if (translationRecorderRef.current?.state !== "inactive") {
        translationRecorderRef.current?.stop();
      }

      cameraStream.current?.getTracks().forEach((track) => track.stop());
      displayStream.current?.getTracks().forEach((track) => track.stop());
      recordingStream.current?.getTracks().forEach((track) => track.stop());

      peerConnectionRef.current?.close();
      peerConnectionRef.current = null;
    };
  }, []);

  function stopLiveTranslation() {
    translationActiveRef.current = false;
    setLiveTranslation(false);

    if (translationTimerRef.current) {
      clearTimeout(translationTimerRef.current);
      translationTimerRef.current = null;
    }

    const recorder = translationRecorderRef.current;

    if (recorder && recorder.state !== "inactive") {
      recorder.stop();
    }
  }

  function recordNextTranslationChunk(
    language: (typeof languages)[number]
  ) {
    if (!translationActiveRef.current || translationBusyRef.current) return;

    const audioTrack = cameraStream.current
      ?.getAudioTracks()
      .find((track) => track.readyState === "live");

    if (!audioTrack || !audioTrack.enabled) {
      translationTimerRef.current = setTimeout(() => {
        recordNextTranslationChunk(language);
      }, 500);
      return;
    }

    try {
      const audioStream = new MediaStream([audioTrack]);

      const mimeType = [
        "audio/webm;codecs=opus",
        "audio/webm",
        "audio/mp4",
      ].find((type) => MediaRecorder.isTypeSupported(type));

      const recorder = mimeType
        ? new MediaRecorder(audioStream, { mimeType })
        : new MediaRecorder(audioStream);

      const chunks: Blob[] = [];
      translationRecorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunks.push(event.data);
      };

      recorder.onstop = async () => {
        if (translationRecorderRef.current === recorder) {
          translationRecorderRef.current = null;
        }

        if (!translationActiveRef.current) return;

        const audioBlob = new Blob(chunks, {
          type: recorder.mimeType || mimeType || "audio/webm",
        });

        if (audioBlob.size === 0) {
          recordNextTranslationChunk(language);
          return;
        }

        translationBusyRef.current = true;
        setTranslationBusy(true);

        try {
          const formData = new FormData();
          const extension = audioBlob.type.includes("mp4") ? "mp4" : "webm";

          formData.append("file", audioBlob, `audio.${extension}`);
          formData.append("source_language", language);

          const response = await fetch(
            "http://127.0.0.1:8000/api/speech/live-translate",
            {
              method: "POST",
              body: formData,
            }
          );

          if (!response.ok) {
            throw new Error(await response.text());
          }

          const result = await response.json();

          if (result.transcript && translationActiveRef.current) {
            const caption: TranslationCaption = {
              speaker: "You",
              transcript: result.transcript,
              translatedText: result.translated_text,
              sourceLanguage: result.source_language,
              targetLanguage: result.target_language,
            };

            setCaptions((items) => [...items.slice(-19), caption]);

            sendSignal({
              type: "translation",
              transcript: caption.transcript,
              translated_text: caption.translatedText,
              source_language: caption.sourceLanguage,
              target_language: caption.targetLanguage,
            });
          }
        } catch (err) {
          console.error("Live translation error:", err);
          setError(
            err instanceof Error
              ? `Live translation failed: ${err.message}`
              : "Live translation failed."
          );
        } finally {
          translationBusyRef.current = false;
          setTranslationBusy(false);

          if (translationActiveRef.current) {
            recordNextTranslationChunk(language);
          }
        }
      };

      recorder.start();

      translationTimerRef.current = setTimeout(() => {
        if (recorder.state !== "inactive") {
          recorder.stop();
        }
      }, 3000);
    } catch (err) {
      console.error("Microphone recording error:", err);
      setError("Could not capture microphone audio for translation.");
      stopLiveTranslation();
    }
  }

  function startLiveTranslation() {
    if (!micOn) {
      setError("Turn on your microphone before starting live translation.");
      return;
    }

    if (sourceLanguage === targetLanguage) {
      setError("Choose a different target language.");
      return;
    }

    setError("");
    translationActiveRef.current = true;
    setLiveTranslation(true);
    recordNextTranslationChunk(sourceLanguage);
  }

  async function toggleMic() {
    setError("");

    try {
      if (!micOn) {
        if (!cameraStream.current) {
          cameraStream.current =
            await navigator.mediaDevices.getUserMedia({ audio: true });
        } else if (
          !cameraStream.current.getAudioTracks().some(
            (track) => track.readyState === "live"
          )
        ) {
          const audio = await navigator.mediaDevices.getUserMedia({
            audio: true,
          });

          audio.getAudioTracks().forEach((track) => {
            cameraStream.current?.addTrack(track);
          });
        }

        cameraStream.current.getAudioTracks().forEach((track) => {
          track.enabled = true;
          addTrackToPeer(track, cameraStream.current!);
        });

        setMicOn(true);
      } else {
        cameraStream.current?.getAudioTracks().forEach((track) => {
          track.enabled = false;
        });

        setMicOn(false);
      }
    } catch (err) {
      console.error("Microphone error:", err);
      setError("Microphone access failed. Check your browser permissions.");
    }
  }

  async function toggleCamera() {
    setError("");

    try {
      if (!cameraOn) {
        if (
          !cameraStream.current?.getVideoTracks().some(
            (track) => track.readyState === "live"
          )
        ) {
          const video = await navigator.mediaDevices.getUserMedia({
            video: true,
          });

          if (!cameraStream.current) {
            cameraStream.current = video;
          } else {
            video.getVideoTracks().forEach((track) => {
              cameraStream.current?.addTrack(track);
            });
          }
        }

        cameraStream.current?.getVideoTracks().forEach((track) => {
          track.enabled = true;

          if (!sharing) {
            addTrackToPeer(track, cameraStream.current!);
          }
        });

        setCameraOn(true);
      } else {
        cameraStream.current?.getVideoTracks().forEach((track) => {
          track.enabled = false;
        });

        setCameraOn(false);
      }
    } catch (err) {
      console.error("Camera error:", err);
      setError("Camera access failed. Check your browser permissions.");
    }
  }

  async function toggleShare() {
    setError("");

    if (sharing) {
      displayStream.current?.getTracks().forEach((track) => track.stop());
      displayStream.current = null;
      setSharing(false);

      const cameraTrack = cameraStream.current?.getVideoTracks()[0];

      const sender = peerConnectionRef.current?.getSenders().find(
        (item) => item.track?.kind === "video"
      );

      if (sender) {
        await sender.replaceTrack(
          cameraOn ? cameraTrack ?? null : null
        );
      }

      return;
    }

    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
      });

      displayStream.current = stream;
      setSharing(true);

      const screenTrack = stream.getVideoTracks()[0];

      if (screenTrack) {
        const sender = peerConnectionRef.current?.getSenders().find(
          (item) => item.track?.kind === "video"
        );

        if (sender) {
          await sender.replaceTrack(screenTrack);
        } else {
          const pc = peerConnectionRef.current;
          if (pc) pc.addTrack(screenTrack, stream);
        }

        screenTrack.addEventListener("ended", () => {
          displayStream.current = null;
          setSharing(false);

          const cameraTrack = cameraStream.current?.getVideoTracks()[0];

          const videoSender = peerConnectionRef.current?.getSenders().find(
            (item) => item.track?.kind === "video"
          );

          if (videoSender) {
            void videoSender.replaceTrack(
              cameraOn ? cameraTrack ?? null : null
            );
          }
        });
      }
    } catch (err) {
      console.error("Screen sharing error:", err);
      setError("Screen sharing was cancelled or is unavailable.");
    }
  }

  async function toggleRecording() {
    setError("");

    if (recording && recorder.current) {
      if (recorder.current.state !== "inactive") {
        recorder.current.stop();
      }
      return;
    }

    if (
      !navigator.mediaDevices?.getDisplayMedia ||
      !window.MediaRecorder
    ) {
      setError("Recording is not supported by this browser.");
      return;
    }

    try {
      const screenStream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: true,
      });

      let microphoneStream: MediaStream | null = null;

      if (micOn) {
        try {
          microphoneStream = await navigator.mediaDevices.getUserMedia({
            audio: true,
          });
        } catch (err) {
          console.warn("Microphone audio was not added to recording:", err);
        }
      }

      const combinedStream = new MediaStream([
        ...screenStream.getVideoTracks(),
        ...screenStream.getAudioTracks(),
        ...(microphoneStream?.getAudioTracks() ?? []),
      ]);

      recordingStream.current = combinedStream;
      recordingChunks.current = [];

      const mimeType = MediaRecorder.isTypeSupported(
        "video/webm;codecs=vp9,opus"
      )
        ? "video/webm;codecs=vp9,opus"
        : "video/webm";

      const mediaRecorder = new MediaRecorder(combinedStream, {
        mimeType,
      });

      recorder.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          recordingChunks.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(recordingChunks.current, {
          type: "video/webm",
        });

        const url = URL.createObjectURL(blob);
        const download = document.createElement("a");

        download.href = url;
        download.download = `ConvoBridge-${roomId}-${Date.now()}.webm`;
        document.body.appendChild(download);
        download.click();
        download.remove();

        URL.revokeObjectURL(url);

        screenStream.getTracks().forEach((track) => track.stop());
        microphoneStream?.getTracks().forEach((track) => track.stop());

        recordingStream.current = null;
        recorder.current = null;
        setRecording(false);
        setStatus("Recording stopped. Your video has been downloaded.");
      };

      screenStream.getVideoTracks()[0]?.addEventListener("ended", () => {
        if (mediaRecorder.state !== "inactive") {
          mediaRecorder.stop();
        }
      });

      mediaRecorder.start(1000);
      setRecording(true);
      setStatus("Recording started.");
    } catch (err) {
      console.error("Recording error:", err);
      setError("Recording was cancelled or permission was not granted.");
    }
  }

  async function copy(value: string, label: string) {
    try {
      await navigator.clipboard.writeText(value);
      setStatus(`${label} copied.`);
      setError("");
    } catch {
      setError("Copy failed. Please select the text and copy it manually.");
    }
  }

  // Send mute/remove commands. The backend checks the host role.
  function sendHostAction(
    action: "mute-participant" | "remove-participant",
    targetId: string
  ) {
    const currentParticipant = participants.find(
      (participant) => participant.id === myParticipantIdRef.current
    );

    if (currentParticipant?.role !== "host") {
      setError("Only the host can control participants.");
      return;
    }

    if (targetId === myParticipantIdRef.current) {
      setError("You cannot apply this action to yourself.");
      return;
    }

    const socket = socketRef.current;

    if (!socket || socket.readyState !== WebSocket.OPEN) {
      setError("Meeting connection is not ready.");
      return;
    }

    if (action === "remove-participant") {
      const confirmed = window.confirm(
        "Are you sure you want to remove this participant?"
      );

      if (!confirmed) return;
    }

    socket.send(
      JSON.stringify({
        type: action,
        target_id: targetId,
      })
    );

    setError("");
  }

  async function leaveMeeting() {
    if (!window.confirm("Leave this meeting?")) return;

    const currentParticipant = participants.find(
      (participant) => participant.id === myParticipantIdRef.current
    );

    if (currentParticipant?.role === "host") {
      try {
        await fetch(
          `http://127.0.0.1:8000/api/rooms/${encodeURIComponent(roomId)}/end`,
          { method: "POST" }
        );
      } catch (err) {
        console.error("Could not end meeting on the server:", err);
      }
    }

    if (recorder.current && recorder.current.state !== "inactive") {
      recorder.current.stop();
    }

    cameraStream.current?.getTracks().forEach((track) => track.stop());
    displayStream.current?.getTracks().forEach((track) => track.stop());

    peerConnectionRef.current?.close();
    socketRef.current?.close();

    sessionStorage.removeItem(`convo-meeting-${roomId}`);
    sessionStorage.removeItem("convo-active-meeting");

    router.push("/dashboard");
  }

  function choosePanel(value: "people" | "chat" | "captions") {
    setPanel((current) => current === value ? null : value);
    setDetailsOpen(false);
  }

  function sendChatMessage(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const messageText = chat.trim();
    if (!messageText) return;

    const socket = socketRef.current;

    if (!socket || socket.readyState !== WebSocket.OPEN) {
      setError("Chat is not connected. Please wait for the meeting connection.");
      return;
    }

    const currentParticipant = participants.find(
      (participant) => participant.id === myParticipantIdRef.current
    );

    socket.send(
      JSON.stringify({
        type: "chat",
        message: messageText,
        sender_name: currentParticipant?.name || "Participant",
      })
    );

    setMessages((items) => [
      ...items,
      {
        sender: "You",
        text: messageText,
      },
    ]);

    setChat("");
    setError("");
  }

  const link =
    typeof window === "undefined"
      ? `/meeting/${roomId}`
      : `${window.location.origin}/meeting/${roomId}`;

  const tiles = participants.map((participant) => ({
    id: participant.id,
    name: participant.id === myParticipantId
      ? `You · ${participant.role === "host" ? "Host" : participant.name}`
      : participant.name,
    isHost: participant.role === "host",
    isMe: participant.id === myParticipantId,
  }));

  const displayTiles = tiles.length > 0
    ? tiles
    : [{
        id: "connecting",
        name: "Connecting to meeting...",
        isHost: false,
        isMe: false,
      }];

  const mainTile =
    displayTiles.find((tile) => tile.id === pinned) ?? displayTiles[0];

  const currentParticipant = participants.find(
    (participant) => participant.id === myParticipantId
  );

  const isHost = currentParticipant?.role === "host";

  return (
    <main className="flex min-h-screen flex-col bg-[#F8F6F1] text-[#122A40]">
      <header className="sticky top-0 z-30 flex h-[68px] items-center justify-between border-b border-[#E8E1D5] bg-[#F8F6F1] px-4 md:px-7">
        <Link href="/dashboard" className="text-xl font-bold tracking-tight">
          Convo<span className="text-[#B99A63]">Bridge</span>
        </Link>

        <div className="flex items-center gap-3">
          {recording && (
            <span className="flex items-center gap-2 rounded-full border border-red-200 bg-white px-3 py-2 text-xs font-semibold text-red-700">
              <span className="h-2 w-2 animate-pulse rounded-full bg-red-600" /> REC
            </span>
          )}

          <div className="relative">
            <button
              onClick={() => setDetailsOpen((value) => !value)}
              className="flex items-center gap-2 rounded-full border border-[#E1D8CA] bg-white px-4 py-2.5 text-sm hover:border-[#B99A63]"
            >
              <Icon name="more" size={18} /> Meeting details
            </button>

            {detailsOpen && (
              <div className="absolute right-0 top-12 z-50 w-[min(340px,90vw)] rounded-2xl border border-[#E8E1D5] bg-white p-5 shadow-xl">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="font-semibold">Meeting details</h2>
                  <button onClick={() => setDetailsOpen(false)} aria-label="Close details">
                    <Icon name="close" size={18} />
                  </button>
                </div>

                <label className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Meeting ID
                </label>
                <div className="mt-2 flex gap-2">
                  <input readOnly value={roomId} className="min-w-0 flex-1 rounded-lg border border-[#E8E1D5] bg-[#FCFBF8] px-3 py-2 text-sm" />
                  <button onClick={() => copy(roomId, "Meeting ID")} className="rounded-lg border px-3 text-sm">Copy</button>
                </div>

                <label className="mt-4 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Meeting password
                </label>
                <div className="mt-2 flex gap-2">
                  <input
                    readOnly
                    value={password}
                    placeholder="Password unavailable in this browser session"
                    className="min-w-0 flex-1 rounded-lg border border-[#E8E1D5] bg-[#FCFBF8] px-3 py-2 text-sm"
                  />
                  <button disabled={!password} onClick={() => copy(password, "Password")} className="rounded-lg border px-3 text-sm disabled:opacity-40">Copy</button>
                </div>

                <label className="mt-4 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Meeting link
                </label>
                <div className="mt-2 flex gap-2">
                  <input readOnly value={link} className="min-w-0 flex-1 rounded-lg border border-[#E8E1D5] bg-[#FCFBF8] px-3 py-2 text-xs" />
                  <button onClick={() => copy(link, "Meeting link")} className="rounded-lg border px-3 text-sm">Copy</button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      <section className="flex min-h-0 flex-1 flex-col p-3 md:p-5">
        {joinNotice && (
          <div
            role="status"
            className="fixed left-1/2 top-20 z-[60] -translate-x-1/2 rounded-xl border border-[#E1D8CA] bg-white px-5 py-3 text-sm font-medium text-[#122A40] shadow-lg"
          >
            <span className="mr-2 text-[#B18C4E]">●</span>
            {joinNotice}
          </div>
        )}

        {error && (
          <div role="alert" className="mb-3 flex items-center justify-between rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700">
            {error}
            <button onClick={() => setError("")} aria-label="Dismiss error">
              <Icon name="close" size={16} />
            </button>
          </div>
        )}

        {status && (
          <button onClick={() => setStatus("")} className="mb-3 self-start text-sm text-slate-500">
            {status} ×
          </button>
        )}

        <div className="flex min-h-0 flex-1 gap-3 md:gap-5">
          <section className="relative flex min-w-0 flex-1 items-center justify-center overflow-hidden rounded-2xl border border-[#E8E1D5] bg-white shadow-sm">
            {mainTile.isMe && (cameraOn || sharing) ? (
              <video
                ref={videoRef}
                autoPlay
                muted
                playsInline
                className="absolute inset-0 h-full w-full bg-[#122A40] object-contain"
              />
            ) : !mainTile.isMe && remoteStream ? (
              <video
                ref={remoteVideoRef}
                autoPlay
                playsInline
                className="absolute inset-0 h-full w-full bg-[#122A40] object-contain"
              />
            ) : (
              <div className="flex flex-col items-center px-4 text-center">
                <div className={`flex h-20 w-20 items-center justify-center rounded-full text-2xl font-semibold text-white shadow-sm sm:h-28 sm:w-28 sm:text-4xl ${mainTile.isHost ? "bg-[#122A40]" : "bg-[#B99A63]"}`}>
                  {mainTile.name.charAt(0)}
                </div>

                <h1 className="mt-5 text-lg font-semibold sm:text-2xl">
                  {mainTile.name}
                </h1>

                <p className="mt-2 text-sm text-slate-500">
                  {mainTile.isMe
                    ? (cameraOn ? "Camera enabled" : "Your camera is off")
                    : mainTile.id === "connecting"
                      ? "Establishing meeting connection"
                      : "Waiting for participant video"}
                </p>

                {mainTile.isMe && !cameraOn && (
                  <button
                    onClick={toggleCamera}
                    className="mt-5 rounded-full bg-[#122A40] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#24445E]"
                  >
                    Turn on camera
                  </button>
                )}
              </div>
            )}

            <div className="absolute bottom-3 left-3 flex items-center gap-2 rounded-lg bg-[#122A40]/90 px-3 py-2 text-xs text-white sm:bottom-5 sm:left-5 sm:text-sm">
              {mainTile.name}
              {mainTile.isHost && " · Host"}
            </div>

            <div className="absolute right-3 top-3 flex flex-wrap justify-end gap-2 sm:right-5 sm:top-5">
              {mainTile.isMe && !micOn && (
                <span className="rounded-full bg-white/95 px-3 py-2 text-xs shadow-sm">
                  Mic off
                </span>
              )}

              {sharing && (
                <span className="rounded-full bg-[#F0E7D7] px-3 py-2 text-xs text-[#8D713F]">
                  Screen sharing
                </span>
              )}
            </div>

            <button
              onClick={() => setDetailsOpen(true)}
              className="absolute right-3 bottom-3 rounded-full border border-[#E8E1D5] bg-white/95 px-3 py-2 text-xs shadow-sm hover:border-[#B99A63] sm:right-5 sm:bottom-5"
            >
              Room details
            </button>
          </section>

          <aside className="flex w-[94px] shrink-0 flex-col gap-3 overflow-y-auto pb-2 sm:w-[142px] md:w-[190px]">
            {displayTiles
              .filter((tile) => tile.id !== pinned)
              .map((tile) => (
                <button
                  key={tile.id}
                  onMouseEnter={() => setHovered(tile.id)}
                  onMouseLeave={() => setHovered("")}
                  onFocus={() => setHovered(tile.id)}
                  onBlur={() => setHovered("")}
                  onClick={() => setPinned(tile.id)}
                  className="group relative aspect-video w-full shrink-0 overflow-hidden rounded-xl border border-[#E1D8CA] bg-white text-left transition hover:border-[#B99A63] hover:shadow-md"
                  title={`Pin ${tile.name} as the main screen`}
                >
                  {!tile.isMe && remoteStream ? (
                    <video
                      autoPlay
                      playsInline
                      muted
                      ref={(element) => {
                        if (element) element.srcObject = remoteStream;
                      }}
                      className="h-full w-full bg-[#122A40] object-cover"
                    />
                  ) : (
                    <div className="flex h-full flex-col items-center justify-center bg-[#EEE8DE]">
                      <div className={`flex h-9 w-9 items-center justify-center rounded-full text-sm font-semibold text-white sm:h-12 sm:w-12 sm:text-base ${tile.isHost ? "bg-[#122A40]" : "bg-[#B99A63]"}`}>
                        {tile.name.charAt(0)}
                      </div>
                      <span className="mt-1 max-w-full truncate px-1 text-[10px] sm:text-xs">
                        {tile.name}
                      </span>
                    </div>
                  )}

                  {hovered === tile.id && (
                    <span className="absolute right-1 top-1 rounded-md bg-white/95 p-1 text-[#122A40] shadow">
                      <Icon name="pin" size={15} />
                    </span>
                  )}
                </button>
              ))}
          </aside>
        </div>

        <nav className="mx-auto mt-4 flex w-full max-w-4xl flex-wrap items-center justify-center gap-2 rounded-2xl border border-[#E8E1D5] bg-white p-3 shadow-sm sm:gap-4 sm:p-4">
          <Control
            icon={<Icon name={micOn ? "mic" : "mic-off"} />}
            label={micOn ? "Mute" : "Unmute"}
            active={micOn}
            onClick={toggleMic}
          />

          <Control
            icon={<Icon name={cameraOn ? "camera" : "camera-off"} />}
            label={cameraOn ? "Stop video" : "Camera"}
            active={cameraOn}
            onClick={toggleCamera}
          />

          <Control
            icon={<Icon name="screen" />}
            label={sharing ? "Stop share" : "Share"}
            active={sharing}
            onClick={toggleShare}
          />

          <Control
            icon={<Icon name="people" />}
            label="People"
            active={panel === "people"}
            onClick={() => choosePanel("people")}
          />

          <Control
            icon={<Icon name="chat" />}
            label="Chat"
            active={panel === "chat"}
            onClick={() => choosePanel("chat")}
          />

          <Control
            icon={<Icon name="captions" />}
            label="Translate"
            active={panel === "captions"}
            onClick={() => choosePanel("captions")}
          />

          <Control
            icon={<Icon name="record" />}
            label={recording ? "Stop recording" : "Record"}
            active={recording}
            onClick={toggleRecording}
          />

          <button
            onClick={leaveMeeting}
            className="flex min-w-[65px] flex-col items-center gap-1.5 rounded-xl bg-[#122A40] px-4 py-3 text-white transition hover:bg-[#24445E]"
          >
            <Icon name="leave" />
            <span className="text-xs">Leave</span>
          </button>
        </nav>

        {panel && (
          <section className="fixed inset-x-3 bottom-24 z-40 mx-auto max-h-[55vh] w-auto max-w-md overflow-y-auto rounded-2xl border border-[#E8E1D5] bg-white p-5 shadow-xl sm:inset-x-auto sm:right-6 sm:w-96">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">
                {panel === "people"
                  ? "Participants"
                  : panel === "chat"
                    ? "Meeting chat"
                    : "Translation"}
              </h2>

              <button onClick={() => setPanel(null)} aria-label="Close panel">
                <Icon name="close" />
              </button>
            </div>

            {panel === "people" && (
              <div className="mt-4 space-y-3">
                {participants.map((participant) => {
                  const isMe = participant.id === myParticipantId;

                  return (
                    <div
                      key={participant.id}
                      className="flex items-center justify-between gap-2 rounded-xl bg-[#FCFBF8] p-3 text-sm"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-medium">
                          {isMe
                            ? `You · ${participant.role === "host" ? "Host" : participant.name}`
                            : participant.name}
                        </p>

                        {participant.role === "host" && (
                          <span className="text-xs text-[#B99A63]">Host</span>
                        )}
                      </div>

                      {isHost && !isMe && participant.role !== "host" && (
                        <div className="flex shrink-0 gap-2">
                          <button
                            onClick={() =>
                              sendHostAction("mute-participant", participant.id)
                            }
                            className="rounded-lg border border-[#E1D8CA] bg-white px-2 py-1.5 text-xs font-medium hover:border-[#B99A63]"
                            title={`Mute ${participant.name}`}
                          >
                            Mute
                          </button>

                          <button
                            onClick={() =>
                              sendHostAction("remove-participant", participant.id)
                            }
                            className="rounded-lg bg-red-50 px-2 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100"
                            title={`Remove ${participant.name}`}
                          >
                            Remove
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}

                {participants.length === 0 && (
                  <p className="text-sm text-slate-500">
                    Waiting for participants to connect...
                  </p>
                )}

                {!isHost && (
                  <p className="text-xs text-slate-500">
                    Only the meeting host can manage participants.
                  </p>
                )}
              </div>
            )}

            {panel === "chat" && (
              <>
                <div className="mt-4 max-h-48 space-y-2 overflow-y-auto">
                  {messages.length === 0 && (
                    <p className="text-sm text-slate-500">No messages yet.</p>
                  )}

                  {messages.map((message, index) => (
                    <div
                      key={index}
                      className="break-words rounded-xl bg-[#FCFBF8] p-3 text-sm"
                    >
                      <p className="mb-1 text-xs font-semibold text-[#B18C4E]">
                        {message.sender}
                      </p>
                      <p>{message.text}</p>
                    </div>
                  ))}
                </div>

                <form
                  className="mt-4 flex gap-2"
                  onSubmit={sendChatMessage}
                >
                  <input
                    value={chat}
                    onChange={(event) => setChat(event.target.value)}
                    placeholder="Write a message..."
                    className="min-w-0 flex-1 rounded-xl border border-[#E1D8CA] px-3 py-2 text-sm outline-none focus:border-[#B99A63]"
                  />

                  <button
                    type="submit"
                    className="rounded-xl bg-[#122A40] px-4 py-2 text-sm text-white"
                  >
                    Send
                  </button>
                </form>
              </>
            )}

            {panel === "captions" && (
              <div className="mt-4 space-y-4">
                <label className="block text-sm">
                  Spoken language
                  <select
                    value={sourceLanguage}
                    onChange={(event) =>
                      setSourceLanguage(event.target.value as (typeof languages)[number])
                    }
                    className="mt-2 w-full rounded-xl border border-[#E1D8CA] bg-[#FCFBF8] px-3 py-3"
                  >
                    {languages.map((language) => (
                      <option key={language}>{language}</option>
                    ))}
                  </select>
                </label>

                <label className="block text-sm">
                  Translate into
                  <select
                    value={targetLanguage}
                    onChange={(event) =>
                      setTargetLanguage(event.target.value as (typeof languages)[number])
                    }
                    className="mt-2 w-full rounded-xl border border-[#E1D8CA] bg-[#FCFBF8] px-3 py-3"
                  >
                    {languages.map((language) => (
                      <option key={language}>{language}</option>
                    ))}
                  </select>
                </label>

                {sourceLanguage === targetLanguage && (
                  <p className="text-xs text-[#8D713F]">
                    Choose a different target language to translate.
                  </p>
                )}

                <button
                  onClick={liveTranslation ? stopLiveTranslation : startLiveTranslation}
                  disabled={sourceLanguage === targetLanguage}
                  className={`w-full rounded-xl px-4 py-3 text-sm font-semibold transition ${
                    liveTranslation
                      ? "border border-red-200 bg-red-50 text-red-700 hover:bg-red-100"
                      : "bg-[#122A40] text-white hover:bg-[#24445E]"
                  } disabled:cursor-not-allowed disabled:opacity-50`}
                >
                  {liveTranslation ? "Stop live translation" : "Start live translation"}
                </button>

                <div className="rounded-xl bg-[#FCFBF8] p-4">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#B18C4E]">
                      Live captions
                    </p>
                    {translationBusy && (
                      <span className="text-xs text-slate-500">
                        Translating...
                      </span>
                    )}
                  </div>

                  <div className="mt-3 max-h-64 space-y-3 overflow-y-auto">
                    {captions.length === 0 ? (
                      <p className="text-sm leading-6 text-slate-500">
                        Start live translation and speak into your microphone. Your transcript and translation will appear here.
                      </p>
                    ) : (
                      captions.map((caption, index) => (
                        <div
                          key={`${index}-${caption.speaker}`}
                          className="rounded-lg border border-[#E8E1D5] bg-white p-3"
                        >
                          <p className="text-xs font-semibold text-[#B18C4E]">
                            {caption.speaker} ? {caption.sourceLanguage} to {caption.targetLanguage}
                          </p>
                          <p className="mt-2 text-sm text-slate-700">
                            {caption.transcript}
                          </p>
                          <p className="mt-2 text-sm font-medium leading-6 text-[#122A40]">
                            {caption.translatedText}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <p className="text-xs text-slate-500">
                  English and Telugu only. Keep your microphone on while translating.
                </p>
              </div>
            )}
          </section>
        )}

        <footer className="pt-4 text-center text-[10px] tracking-[0.15em] text-slate-400">
          YOUR VOICE. YOUR CONNECTION. YOUR CONVERSATION.
        </footer>
      </section>
    </main>
  );
}

function Control({
  icon,
  label,
  active,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      className={`flex min-w-[61px] flex-col items-center gap-1.5 rounded-xl px-3 py-2.5 transition sm:min-w-[76px] ${
        active
          ? "bg-[#F0E7D7] text-[#8D713F]"
          : "text-[#122A40] hover:bg-[#F8F6F1]"
      }`}
    >
      {icon}
      <span className="text-[11px] font-medium sm:text-xs">{label}</span>
    </button>
  );
}

export default function MeetingRoomPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          Loading meeting...
        </div>
      }
    >
      <MeetingRoomContent />
    </Suspense>
  );
}
