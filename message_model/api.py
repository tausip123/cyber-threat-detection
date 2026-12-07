"""Serves the message model. Put tfidf_vectorizer.joblib and svm_model.joblib next to this file.
Run (inside your venv):  pip install fastapi uvicorn   then   uvicorn api:app --reload
"""
from pathlib import Path

import joblib
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

HERE = Path(__file__).parent
tfidf = joblib.load(HERE / "tfidf_vectorizer.joblib")
model = joblib.load(HERE / "svm_model.joblib")

app = FastAPI(title="Message threat model")
app.add_middleware(CORSMiddleware, allow_origins=["http://localhost:5173"],
                   allow_methods=["*"], allow_headers=["*"])


class Message(BaseModel):
    text: str


@app.post("/predict/message")
def predict_message(msg: Message):
    probs = model.predict_proba(tfidf.transform([msg.text]))[0]
    best = int(probs.argmax())
    return {
        "label": str(model.classes_[best]),
        "confidence": float(probs[best]),
        "probabilities": {str(c): float(p) for c, p in zip(model.classes_, probs)},
    }
