import os
import sys
import torchaudio

# SpeechBrain compatibility fix
if not hasattr(torchaudio, "list_audio_backends"):
    torchaudio.list_audio_backends = lambda: ["soundfile"]

# Add Hima repository to Python path
sys.path.insert(
    0,
    r"C:\conference\models\hima-tts-nano-te"
)

from hima_tts import TTS

MODEL_PATH = r"C:\conference\models\hima-tts-nano-te"
VOICE_PATH = r"C:\conference\models\my_voice.wav"
OUTPUT_PATH = r"C:\conference\models\my_voice.safetensors"

print("Loading Hima Telugu TTS model...")

tts = TTS(MODEL_PATH)

print("Creating your custom voice profile...")

tts.make_voice(
    VOICE_PATH,
    path=OUTPUT_PATH
)

if os.path.exists(OUTPUT_PATH):
    print("SUCCESS: Custom voice profile created!")
    print("Saved at:", OUTPUT_PATH)
else:
    print("Voice profile was not created.")