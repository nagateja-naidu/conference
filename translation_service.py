from functools import lru_cache

import torch
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from transformers import AutoTokenizer, AutoModelForSeq2SeqLM
from IndicTransToolkit.processor import IndicProcessor

app = FastAPI(
    title="ConvoBridge Translation Service",
    version="1.0.0"
)

MODEL_CONFIG = {
    "English": {
        "model": "ai4bharat/indictrans2-en-indic-dist-200M",
        "source": "eng_Latn",
        "target": "tel_Telu"
    },
    "Telugu": {
        "model": "ai4bharat/indictrans2-indic-en-dist-200M",
        "source": "tel_Telu",
        "target": "eng_Latn"
    }
}


class TranslationRequest(BaseModel):
    text: str
    source_language: str


@lru_cache(maxsize=2)
def load_translation_model(source_language: str):
    config = MODEL_CONFIG[source_language]
    model_name = config["model"]

    print(f"Loading translation model: {model_name}")

    tokenizer = AutoTokenizer.from_pretrained(
        model_name,
        trust_remote_code=True
    )

    model = AutoModelForSeq2SeqLM.from_pretrained(
        model_name,
        trust_remote_code=True
    )

    model.to("cpu")
    model.eval()

    processor = IndicProcessor(inference=True)

    print(f"Translation model loaded: {model_name}")

    return tokenizer, model, processor


@app.get("/")
def home():
    return {
        "service": "ConvoBridge Translation Service",
        "status": "running",
        "languages": ["English", "Telugu"]
    }


@app.get("/health")
def health():
    return {"status": "healthy"}


@app.post("/translate")
def translate(request: TranslationRequest):
    text = request.text.strip()

    if not text:
        raise HTTPException(
            status_code=400,
            detail="Text cannot be empty."
        )

    source_language = request.source_language

    if source_language not in MODEL_CONFIG:
        raise HTTPException(
            status_code=400,
            detail="Supported source languages are English and Telugu."
        )

    config = MODEL_CONFIG[source_language]

    try:
        tokenizer, model, processor = load_translation_model(
            source_language
        )

        batch = processor.preprocess_batch(
            [text],
            src_lang=config["source"],
            tgt_lang=config["target"]
        )

        inputs = tokenizer(
            batch,
            truncation=True,
            padding="longest",
            return_tensors="pt",
            return_attention_mask=True
        )

        with torch.no_grad():
            generated_tokens = model.generate(
                **inputs,
                use_cache=True,
                max_length=128,
                num_beams=1,
                num_return_sequences=1
            )

        decoded = tokenizer.batch_decode(
            generated_tokens,
            skip_special_tokens=True
        )

        translations = processor.postprocess_batch(
            decoded,
            lang=config["target"]
        )

        return {
            "original_text": text,
            "translated_text": translations[0],
            "source_language": source_language,
            "target_language": (
                "Telugu" if source_language == "English" else "English"
            )
        }

    except Exception as error:
        print(f"Translation error: {error}")
        raise HTTPException(
            status_code=500,
            detail=f"Translation failed: {str(error)}"
        )
