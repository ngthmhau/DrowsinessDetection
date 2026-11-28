import cv2
import numpy as np
from ultralytics import YOLO

from ..config import MAX_IMAGE_BYTES
from ..schemas.detection import Detection


class InferenceService:
    """Loads YOLO once and reuses it for every prediction request."""

    def __init__(self, model_path):
        self.model_path = model_path
        self.model = YOLO(str(model_path))

    def predict(self, image_bytes: bytes) -> list[dict]:
        if len(image_bytes) > MAX_IMAGE_BYTES:
            raise ValueError("Image too large")
        image = cv2.imdecode(np.frombuffer(image_bytes, np.uint8), cv2.IMREAD_COLOR)
        if image is None:
            raise ValueError("Invalid image")

        results = self.model.predict(source=image, conf=0.25, imgsz=640, verbose=False)
        detections = []
        for box in results[0].boxes:
            class_id = int(box.cls.item())
            detections.append(Detection(
                class_name=self.model.names[class_id],
                confidence=round(float(box.conf.item()), 4),
                bbox=[round(float(value), 2) for value in box.xyxy[0].tolist()],
            ).as_api_dict())
        return detections

    def health(self) -> dict:
        return {"status": "ok", "model": "YOLOv8", "classes": self.model.names}
