
import torch
from transformers import AutoTokenizer, AutoModelForSeq2SeqLM
from IndicTransToolkit.processor import IndicProcessor

# IndicTrans2 English-to-Indic distilled model
MODEL_NAME = "ai4bharat/indictrans2-en-indic-dist-200M"

print("Loading IndicTrans2 tokenizer...")

tokenizer = AutoTokenizer.from_pretrained(
    MODEL_NAME,
    trust_remote_code=True
)

print("Loading IndicTrans2 model...")

model = AutoModelForSeq2SeqLM.from_pretrained(
    MODEL_NAME,
    trust_remote_code=True
)

# Use CPU because this laptop does not have CUDA
model.to("cpu")
model.eval()

processor = IndicProcessor(inference=True)

# Language configuration
source_language = "eng_Latn"
target_language = "tel_Telu"

# Test sentence
sentences = [
    "Hello, how are you?",
    "Welcome to our AI conference assistant.",
    "Can you hear me clearly?"
]

print("\nPreparing translation...")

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

print("Translating English to Telugu...")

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

for english, telugu in zip(sentences, translations):
    print("\nEnglish:", english)
    print("Telugu:", telugu)

print("\nTranslation test completed successfully!")
