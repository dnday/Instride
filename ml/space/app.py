"""API AI Instride di Hugging Face Space (SDK Gradio, hardware ZeroGPU). Semua model berjalan di Space ini sendiri,
tanpa API pihak ketiga, sehingga jurnal tidak keluar dari infrastruktur Instride.

Endpoint untuk Supabase Edge Function (API bawaan Gradio, semua berkunci API_KEY):
  POST /gradio_api/call/predict  {"data": ["<teks>", "<API_KEY>"]}  sentimen 3 kelas (IndoBERT, SmSA)
  POST /gradio_api/call/emotion  {"data": ["<teks>", "<API_KEY>"]}  emosi 5 kelas (IndoBERT, EmoT)
  POST /gradio_api/call/reflect  {"data": ["<teks>", "<API_KEY>"]}  refleksi singkat (Qwen2.5-1.5B-Instruct)
  lalu GET /gradio_api/call/<nama>/<event_id> -> SSE "event: complete" + "data: [...]"

Klasifikasi berjalan di CPU (BERT-base cukup cepat) agar tidak menghabiskan kuota ZeroGPU; hanya refleksi yang memakai GPU.
"""
import os
import secrets

import gradio as gr
import torch
from transformers import AutoModelForCausalLM, AutoModelForSequenceClassification, AutoTokenizer

try:
    from spaces import GPU
except ImportError:  # di VM cadangan (deploy/ai): CPU saja, tanpa ZeroGPU
    def GPU(**_):
        return lambda f: f

API_KEY = os.environ.get("API_KEY", "")


def _classifier(model_id: str):
    tok = AutoTokenizer.from_pretrained(model_id)
    model = AutoModelForSequenceClassification.from_pretrained(model_id).eval()
    return tok, model, [model.config.id2label[i] for i in range(model.config.num_labels)]


SENTIMENT = _classifier(os.environ.get("MODEL_ID", "mnrsu/instride"))
EMOTION = _classifier(os.environ.get("EMOTION_MODEL_ID", "mnrsu/instride-emotion"))

# Model bahasa terbuka (Apache 2.0). LLM_ID kosong = tanpa refleksi (VM cadangan CPU; refleksi utama lewat Gemini)
LLM_ID = os.environ.get("LLM_ID", "Qwen/Qwen2.5-1.5B-Instruct")
llm_tok = llm = None
if LLM_ID:
    llm_tok = AutoTokenizer.from_pretrained(LLM_ID)
    llm = AutoModelForCausalLM.from_pretrained(LLM_ID, torch_dtype=torch.bfloat16)
    if torch.cuda.is_available():
        llm = llm.to("cuda")

SYSTEM = (
    "Kamu pendamping refleksi di aplikasi jurnal mahasiswa bernama Instride. Balas dalam bahasa Indonesia yang hangat, "
    "santai, dan sederhana, paling banyak dua kalimat. Kalimat pertama mengakui perasaan penulis dengan menyebut satu hal "
    "spesifik dari jurnalnya. Kalimat kedua berisi satu pertanyaan reflektif yang terbuka. Jangan mendiagnosis, jangan "
    "memberi saran medis atau obat, jangan menghakimi, jangan menggurui, dan jangan menyebut dirimu AI. "
    "Gaya bahasa: seperti teman sekampus yang baik dan sopan, memakai \"kamu\", kalimat pendek, kata sehari-hari, tanpa slang berlebihan dan tanpa emoji. Hindari frasa klise seperti \"perasaanmu valid\", \"wajar jika\", \"kedengarannya\", \"tidak apa-apa untuk merasa\", \"kamu tidak sendirian\", \"ingatlah\", dan \"semangat ya\". Jangan memulai dengan memuji atau berterima kasih. Contoh nada yang diinginkan: \"Tugas kelompok yang molor sampai malam memang bikin capek. Bagian mana yang paling menguras tenagamu hari ini?\""
)


def _check(text: str, key: str) -> str:
    # Tanpa API_KEY semua request ditolak, supaya Space publik tidak dipakai bebas
    if not API_KEY or not secrets.compare_digest(key or "", API_KEY):
        raise gr.Error("unauthorized")
    if not (text or "").strip():
        raise gr.Error("inputs kosong")
    return text.strip()


def _scores(clf, text: str, device: str = "cpu") -> list[dict]:
    tok, model, labels = clf
    # 128 token, sama dengan saat training (ml/train_sentiment.py)
    enc = tok(text, truncation=True, max_length=128, return_tensors="pt").to(device)
    with torch.no_grad():
        probs = model.to(device)(**enc).logits.softmax(-1)[0].tolist()
    return [{"label": label, "score": round(p, 6)} for label, p in zip(labels, probs)]


def predict(text: str, key: str) -> list[dict]:
    return _scores(SENTIMENT, _check(text, key))


def emotion(text: str, key: str) -> list[dict]:
    return _scores(EMOTION, _check(text, key))


@GPU(duration=30)
def _generate(text: str) -> str:
    messages = [{"role": "system", "content": SYSTEM}, {"role": "user", "content": text[:2000]}]
    ids = llm_tok.apply_chat_template(messages, add_generation_prompt=True, return_tensors="pt").to(llm.device)
    out = llm.generate(ids, max_new_tokens=100, do_sample=True, temperature=0.7, top_p=0.9, repetition_penalty=1.1)
    return llm_tok.decode(out[0][ids.shape[1]:], skip_special_tokens=True).strip()[:500]


def reflect(text: str, key: str) -> str:
    text = _check(text, key)
    if llm is None:
        raise gr.Error("refleksi tidak tersedia")
    return _generate(text)


@GPU(duration=20)
def try_on_gpu(text: str) -> dict:
    if not (text or "").strip():
        return {}
    return {r["label"]: r["score"] for r in _scores(SENTIMENT, text.strip(), "cuda" if torch.cuda.is_available() else "cpu")}


with gr.Blocks(title="Instride AI") as demo:
    gr.Markdown(
        "# Instride AI\nSentimen [mnrsu/instride](https://huggingface.co/mnrsu/instride), "
        "emosi [mnrsu/instride-emotion](https://huggingface.co/mnrsu/instride-emotion), refleksi Qwen2.5-1.5B-Instruct."
    )
    text = gr.Textbox(label="Jurnal", lines=4, placeholder="hari ini aku capek banget dan stres sama tugas")
    run = gr.Button("Analisis sentimen", variant="primary")
    result = gr.Label(label="Sentimen")
    run.click(try_on_gpu, text, result, api_name=False)

    # Endpoint API berkunci untuk Edge Function (komponen tersembunyi)
    api_text = gr.Textbox(visible=False)
    api_key = gr.Textbox(visible=False)
    api_json = gr.JSON(visible=False)
    api_str = gr.Textbox(visible=False)
    gr.Button(visible=False).click(predict, [api_text, api_key], api_json, api_name="predict")
    gr.Button(visible=False).click(emotion, [api_text, api_key], api_json, api_name="emotion")
    gr.Button(visible=False).click(reflect, [api_text, api_key], api_str, api_name="reflect")

if __name__ == "__main__":
    demo.queue(default_concurrency_limit=4).launch()
