# API AI cadangan (app.py yang sama dengan Space) untuk VM sendiri: CPU saja, tanpa LLM refleksi.
# Model diunduh saat build, jadi VM tetap jalan walau Hugging Face sedang down.
FROM python:3.11-slim
# PyPI kadang lambat atau putus dari VM: timeout lebih panjang dan ulangi unduhan
ENV PIP_DEFAULT_TIMEOUT=100 PIP_RETRIES=10
RUN pip install --no-cache-dir torch==2.9.1 --index-url https://download.pytorch.org/whl/cpu \
 && pip install --no-cache-dir transformers==4.46.3 gradio==5.9.1
ENV HF_HOME=/models LLM_ID="" GRADIO_SERVER_NAME=0.0.0.0 GRADIO_SERVER_PORT=7860
RUN python -c "from huggingface_hub import snapshot_download as d; [d(m) for m in ('mnrsu/instride', 'mnrsu/instride-emotion')]"
ENV HF_HUB_OFFLINE=1
WORKDIR /app
COPY app.py .
EXPOSE 7860
CMD ["python", "app.py"]
