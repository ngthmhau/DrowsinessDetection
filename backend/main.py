
from pathlib import Path

import cv2
import numpy as np
from fastapi import FastAPI, File, HTTPException, UploadFile
from ultralytics import YOLO
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(title="SleepAlert AI API")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

MODEL_PATH = Path("models/best.pt")
model = YOLO(str(MODEL_PATH))

@app.get("/health")
def health():
    return {
        "status": "ok",
        "model": "YOLOv8",
        "classes": model.names
    }

@app.post("/predict")
async def predict(file: UploadFile = File(...)):
    if file.content_type not in ["image/jpeg", "image/png"]:
        raise HTTPException(
            status_code=400,
            detail="Only JPEG and PNG images are supported"
        )

    data = await file.read()

    if len(data) > 5 * 1024 * 1024:
        raise HTTPException(
            status_code=413,
            detail="Image too large"
        )

    image = cv2.imdecode(
        np.frombuffer(data, np.uint8),
        cv2.IMREAD_COLOR
    )

    if image is None:
        raise HTTPException(
            status_code=400,
            detail="Invalid image"
        )

    results = model.predict(
        source=image,
        conf=0.25,
        imgsz=640,
        verbose=False
    )
    print("YOLO timing:", results[0].speed)

    detections = []

    for box in results[0].boxes:
        class_id = int(box.cls.item())

        detections.append({
            "class": model.names[class_id],
            "confidence": round(float(box.conf.item()), 4),
            "bbox": [
                round(float(v), 2)
                for v in box.xyxy[0].tolist()
            ]
        })

    return {
        "detections": detections
    }
