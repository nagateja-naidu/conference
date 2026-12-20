
from pathlib import Path
import sys

MODEL_DIR = Path(
    r"C:\conference\models\hima-tts-nano-te-ONNX"
)

sys.path.insert(0, str(MODEL_DIR))

from hima_onnx import OnnxTTS

print("Loading Hima Telugu TTS model...")

tts = OnnxTTS(
    str(MODEL_DIR),
    precision="int8"
)

print("Model loaded successfully!")

text = "అందరికీ నమస్కారం. మా AI కాన్ఫరెన్స్ అసిస్టెంట్ కన్వోబ్రిడ్జ్ కు స్వాగతం."

voices = ["Bhavana", "Srinivas"]

for voice in voices:
    print(f"\nGenerating speech using {voice}...")

    audio = tts.say(
        text,
        voice=voice,
        seed=42
    )

    output_file = MODEL_DIR / f"test_{voice.lower()}.wav"

    tts.save(audio, str(output_file))

    print(f"Audio saved: {output_file}")

print("\nTelugu TTS testing completed!")
