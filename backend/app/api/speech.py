
import os
import tempfile
from functools import lru_cache
from pathlib import Path

from fastapi import APIRouter, File, Form, HTTPException, UploadFile
import httpx
from faster_whisper import WhisperModel


router = APIRouter(
    prefix="/api/speech",
    tags=["Speech Recognition"]
)


@lru_cache(maxsize=1)
def get_whisper_model():
    print("Loading Faster-Whisper tiny model...")

    return WhisperModel(
        "tiny",
        device="cpu",
        compute_type="int8"
    )


@router.post("/transcribe")
def transcribe_audio(file: UploadFile = File(...)):
    allowed_extensions = {
        ".wav", ".mp3", ".m4a", ".webm", ".ogg", ".flac"
    }

    extension = Path(file.filename or "").suffix.lower()

    if extension not in allowed_extensions:
        raise HTTPException(
            status_code=400,
            detail="Unsupported audio format."
        )

    temp_path = None

    try:
        with tempfile.NamedTemporaryFile(
            delete=False,
            suffix=extension
        ) as temp_file:
            temp_path = temp_file.name

            while chunk := file.file.read(1024 * 1024):
                temp_file.write(chunk)

        model = get_whisper_model()

        segments, info = model.transcribe(
            temp_path,
            beam_size=5
        )

        transcript = " ".join(
            segment.text.strip() for segment in segments
        ).strip()

        return {
            "transcript": transcript,
            "language": info.language,
            "language_probability": round(
                info.language_probability, 4
            )
        }

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Transcription failed: {str(error)}"
        )

    finally:
        if temp_path and os.path.exists(temp_path):
            os.remove(temp_path)


@router.post("/live-translate")
def live_translate(
    file: UploadFile = File(...),
    source_language: str = Form(...)
):
    language_codes = {
        "English": "en",
        "Telugu": "te"
    }

    if source_language not in language_codes:
        raise HTTPException(
            status_code=400,
            detail="Source language must be English or Telugu."
        )

    allowed_extensions = {
        ".wav", ".mp3", ".m4a", ".webm", ".ogg", ".flac"
    }

    extension = Path(file.filename or "audio.webm").suffix.lower()

    if extension not in allowed_extensions:
        raise HTTPException(
            status_code=400,
            detail="Unsupported audio format."
        )

    temp_path = None

    try:
        with tempfile.NamedTemporaryFile(
            delete=False,
            suffix=extension
        ) as temp_file:
            temp_path = temp_file.name

            while chunk := file.file.read(1024 * 1024):
                temp_file.write(chunk)

        model = get_whisper_model()

        segments, info = model.transcribe(
            temp_path,
            beam_size=1,
            language=language_codes[source_language],
            condition_on_previous_text=False
        )

        transcript = " ".join(
            segment.text.strip() for segment in segments
        ).strip()

        if not transcript:
            return {
                "transcript": "",
                "translated_text": "",
                "source_language": source_language,
                "target_language": (
                    "Telugu" if source_language == "English" else "English"
                )
            }

        try:
            response = httpx.post(
                "http://127.0.0.1:8001/translate",
                json={
                    "text": transcript,
                    "source_language": source_language
                },
                timeout=60.0
            )
            response.raise_for_status()
            translation = response.json()

        except httpx.RequestError as error:
            raise HTTPException(
                status_code=503,
                detail=f"Translation service unavailable: {str(error)}"
            )

        except httpx.HTTPStatusError as error:
            raise HTTPException(
                status_code=502,
                detail=f"Translation service error: {error.response.text}"
            )

        return {
            "transcript": transcript,
            "translated_text": translation["translated_text"],
            "source_language": source_language,
            "target_language": translation["target_language"],
            "language_probability": round(
                info.language_probability, 4
            )
        }

    except HTTPException:
        raise

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Live transcription failed: {str(error)}"
        )

    finally:
        if temp_path and os.path.exists(temp_path):
            os.remove(temp_path)
