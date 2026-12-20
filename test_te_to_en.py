
import torch
from transformers import AutoTokenizer, AutoModelForSeq2SeqLM
from IndicTransToolkit.processor import IndicProcessor

MODEL_NAME = "ai4bharat/indictrans2-indic-en-dist-200M"

print("Loading Telugu-to-English IndicTrans2 model...")

tokenizer = AutoTokenizer.from_pretrained(
    MODEL_NAME,
    trust_remote_code=True
)

model = AutoModelForSeq2SeqLM.from_pretrained(
    MODEL_NAME,
    trust_remote_code=True
)

model.to("cpu")
model.eval()

processor = IndicProcessor(inference=True)

source_language = "tel_Telu"
target_language = "eng_Latn"

sentences = [
    "నమస్కారం, మీరు ఎలా ఉన్నారు?",
    "మా AI కాన్ఫరెన్స్ అసిస్టెంట్‌కు స్వాగతం.",
    "మీరు నా మాట స్పష్టంగా వినగలరా?"
]

batch = processor.preprocess_batch(
    sentences,
    src_lang=source_language,
    tgt_lang=target_language
)

inputs = tokenizer(
    batch,
    truncation=True,
    padding="longest",
    return_tensors="pt",
    return_attention_mask=True
)

print("Translating Telugu to English...")

with torch.no_grad():
    generated_tokens = model.generate(
        **inputs,
        use_cache=True,
        max_length=128,
        num_beams=3,
        num_return_sequences=1
    )

decoded = tokenizer.batch_decode(
    generated_tokens,
    skip_special_tokens=True
)

translations = processor.postprocess_batch(
    decoded,
    lang=target_language
)

print("\n========== TRANSLATION RESULTS ==========")

for telugu, english in zip(sentences, translations):
    print("\nTelugu:", telugu)
    print("English:", english)

print("\nTelugu-to-English test completed!")
