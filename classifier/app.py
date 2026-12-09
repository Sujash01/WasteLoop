from collections import Counter
from threading import Lock

from fastapi import FastAPI, Response
from pydantic import BaseModel, Field

from model import VERSION, predict

app = FastAPI(title="WasteLoop waste classifier", version=VERSION)
counts = Counter()
lock = Lock()


class WasteDescription(BaseModel):
    description: str = Field(min_length=3, max_length=300)


@app.get("/health")
def health():
    return {"status": "ok", "modelVersion": VERSION}


@app.post("/predict")
def classify(item: WasteDescription):
    result = predict(item.description)
    with lock:
        counts["predictions"] += 1
        if result["category"] is None:
            counts["abstentions"] += 1
    return result


@app.get("/metrics")
def metrics():
    with lock:
        text = "\n".join(
            f"wasteloop_classifier_{name}_total {counts[name]}"
            for name in ("predictions", "abstentions")
        )
    return Response(text + "\n", media_type="text/plain")
