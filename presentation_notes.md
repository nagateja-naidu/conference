# Speaking Notes – Real-Time Voice Cloning Conferencing (16 Slides)

**Target Time:** 10–12 minutes + 5 minutes Panel Q&A  
**College:** RGMCET (Autonomous), Nandyal | **Department:** CSE – Data Science  
**Team:**
1. Boya Nagateja Naidu (23091A3292) – Slides 1 to 6
2. Kurakula Navadeep (23091A3295) – Slides 7 to 11
3. Yelam Venu (23091A32J7) – Slides 12 to 16

---

### Slide 1 – Title Slide (~25 sec) | Boya Nagateja Naidu
Good morning respected panel members and our guide Mrs. P. V. Prasanna Kumari.  
Our final-year B.Tech project is **"Real-Time Voice Cloning Conferencing"** from the Department of CSE (Data Science) at RGMCET, Nandyal.

### Slide 2 – Abstract (~40 sec) | Boya Nagateja Naidu
- **Problem:** People speaking different languages struggle during online meetings, and switching to external translators breaks the flow.
- **Solution:** Our web app combines WebRTC video calls with Faster-Whisper Speech-to-Text and IndicTrans2 English–Telugu translation for live captions.
- **Voice Cloning:** We also tested Hima-TTS-Nano-Te standalone to clone a speaker's voice and generate Telugu speech.
- **Outcome:** Room management (SQLite), WebRTC calls, `.webm` recording, and standalone voice cloning are verified.

### Slide 3 – Why Multilingual Meetings Break Down (~40 sec) | Boya Nagateja Naidu
Three simple problems happen in multilingual meetings:
1. **Language Barrier:** Speaker A speaks English while Speaker B understands Telugu.
2. **Tool Overload:** Opening separate translator apps slows the discussion.
3. **Missing Voice Identity:** Plain text loses natural voice tone.  
Our unified platform brings these tools together in one meeting screen.

### Slide 4 – Problem Walkthrough (~30 sec) | Boya Nagateja Naidu
This visual shows the problem step by step: Speaker A says "Hello, team!" in English, hits a language barrier where users juggle a video app, translator, and manual notes, causing meeting delays and confusion for Speaker B.

### Slide 5 – Literature Survey (~45 sec) | Boya Nagateja Naidu
We studied four core papers: **Whisper (2023)** for multilingual Speech-to-Text, **IndicTrans2 (2023)** for 22 Indian languages including Telugu, **VITS (2021)** for end-to-end TTS, and **YourTTS (2022)** for zero-shot voice cloning from short samples.

### Slide 6 – Research Gaps Based on Literature Survey (~40 sec) | Boya Nagateja Naidu
From those 4 papers, we identified 4 gaps: Whisper is heavy on CPU so we use `tiny int8` Faster-Whisper; IndicTrans2 is text-only so we link it to mic audio; VITS uses fixed voices so we test Hima-TTS cloning; and conferencing lacked integration so we unite them with WebRTC.  
*Handover:* "Now Kurakula Navadeep will explain how our system works and its architecture."

### Slide 7 – How Multilingual Voice Conferencing Works (~35 sec) | Kurakula Navadeep
Our project connects three layers:
1. **Live Conferencing (WebRTC)** for direct video, audio, chat, and recording.
2. **Speech & Translation (AI)** using Faster-Whisper and IndicTrans2.
3. **Voice Cloning & TTS (Hima-TTS)** tested standalone for Telugu speech.

### Slide 8 – Speech AI & Voice Cloning (Simply Explained) (~45 sec) | Kurakula Navadeep
In simple words:
- **Live Speech & Translation:** Browser records 3-second mic clips, Faster-Whisper converts speech to text, and IndicTrans2 translates English ↔ Telugu into live captions.
- **Voice Cloning:** Hima-TTS listens to a 5–10 second `.wav` recording and saves a `.safetensors` voice profile. This is tested standalone; live meeting playback is our next step.

### Slide 9 – System Architecture & Module Design (~50 sec) | Kurakula Navadeep
Look at the architecture diagram: WebRTC sends live video and audio directly peer-to-peer—it never passes through AI models. FastAPI (port 8000) manages rooms in SQLite and runs WebSocket chat/signaling. 3-second audio goes via HTTP to Faster-Whisper and IndicTrans2 (port 8001) to produce captions. Dashed boxes show our standalone-tested Hima-TTS modules.

### Slide 10 – Proposed Flow: Voice Input to Cloned Output (~35 sec) | Kurakula Navadeep
This diagram summarizes the flow: 3-second mic audio enters our AI Speech Engine (Faster-Whisper + IndicTrans2) to produce **Live Bilingual Captions** (implemented), while the reference `.wav` voice sample feeds **Hima-TTS** to produce **Cloned Telugu Speech** (standalone tested, live playback planned).

### Slide 11 – Three Core Technology Stacks Integrated (~35 sec) | Kurakula Navadeep
Our project integrates three stacks: **Next.js & WebRTC** for frontend and media, **FastAPI, WebSocket & SQLite** for backend and database, and **Faster-Whisper, IndicTrans2 & Hima-TTS** for speech AI.  
*Handover:* "Now Yelam Venu will present the component details, results, and conclusion."

### Slide 12 – Where, What & Why We Use Each Component (~35 sec) | Yelam Venu
This table maps each stack clearly: WebRTC handles direct video/audio without AI delay; FastAPI + SQLite + WebSocket manage rooms and live events; and Whisper + IndicTrans2 + Hima-TTS power transcription, translation, and voice cloning.

### Slide 13 – Module Workflow & Real-Time Sequence (~45 sec) | Yelam Venu
The sequence diagram shows the exact step-by-step communication: Create/join room via REST API, connect WebSocket, establish WebRTC peer connection, and loop every 3 seconds when Live Translation is turned on to fetch transcripts and broadcast captions.

### Slide 14 – Experimental Results & Verification (~50 sec) | Yelam Venu
These real screenshots prove our working **Dashboard**, **Meeting UI with Live Translation**, **FastAPI Create Room API (`201`)**, and **Standalone Telugu TTS execution (`test_tts.py`)**. The table reports honest status without inventing metrics: rooms, WebRTC/recording, and standalone voice cloning are tested; live captions testing and `/api/auth` are pending/in progress; live cloned audio playback is planned.

### Slide 15 – References (~15 sec) | Yelam Venu
Here are our 5 verified IEEE references covering Whisper, IndicTrans2, VITS, YourTTS, OpenNMT/CTranslate2, and official technical docs.

### Slide 16 – Conclusion & Future Scope (~35 sec) | Yelam Venu
To conclude, we built an academic WebRTC conferencing app with SQLite, live Faster-Whisper STT + IndicTrans2 English–Telugu captions, and standalone-tested Hima-TTS voice cloning. Future work includes streaming cloned voice playback into live calls, finishing `/api/auth` & summaries, and adding more languages. Thank you!
