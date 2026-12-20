import sys
import os

MODEL_PATH = r"C:\conference\models\hima-tts-nano-te-ONNX"
VOICE_PATH = r"C:\conference\models\my_voice.safetensors"
OUTPUT_PATH = r"C:\conference\models\my_cloned_voice.wav"

# Load ONNX package
sys.path.insert(0, MODEL_PATH)

from hima_onnx import OnnxTTS

print("Loading ONNX Telugu TTS...")

tts = OnnxTTS(MODEL_PATH, precision="int8")

print("Generating speech using your cloned voice...")

text = "నమస్కారం! ఇది నా స్వంత గొంతుతో మాట్లాడుతున్న తెలుగు వాయిస్ అసిస్టెంట్."

audio = tts.say(
    text,
    voice_file=VOICE_PATH
)

tts.save(audio, OUTPUT_PATH)

print("SUCCESS!")
print("Audio saved:", OUTPUT_PATH)
print("File exists:", os.path.exists(OUTPUT_PATH))