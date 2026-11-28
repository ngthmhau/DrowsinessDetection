
from pathlib import Path

import cv2
import mediapipe as mp
import numpy as np
import torch
import torch.nn as nn
from PIL import Image
from torchvision import models, transforms

# ===== 1. CONFIG =====
EYE_MODEL_PATH = Path("models/mobilenetv3_eye.pth")
FACE_MODEL_PATH = Path("models/face_landmarker.task")

CAMERA_ID = 0
CAMERA_BACKEND = cv2.CAP_DSHOW

device = torch.device(
    "cuda" if torch.cuda.is_available() else "cpu"
)

# ===== 2. LOAD EYE MODEL =====
model = models.mobilenet_v3_small(weights=None)
model.classifier[3] = nn.Linear(
    model.classifier[3].in_features, 2
)

checkpoint = torch.load(
    EYE_MODEL_PATH,
    map_location=device,
    weights_only=True
)

model.load_state_dict(checkpoint["model_state_dict"])
model = model.to(device)
model.eval()

class_to_idx = checkpoint["class_to_idx"]
idx_to_class = {v: k for k, v in class_to_idx.items()}

transform = transforms.Compose([
    transforms.Resize((224, 224)),
    transforms.ToTensor(),
    transforms.Normalize(
        mean=[0.485, 0.456, 0.406],
        std=[0.229, 0.224, 0.225]
    )
])

# ===== 3. MEDIAPIPE =====
LEFT_EYE = [33, 133, 159, 145, 160, 144, 158, 153]
RIGHT_EYE = [362, 263, 386, 374, 385, 380, 387, 373]

BaseOptions = mp.tasks.BaseOptions
FaceLandmarker = mp.tasks.vision.FaceLandmarker
FaceLandmarkerOptions = mp.tasks.vision.FaceLandmarkerOptions
RunningMode = mp.tasks.vision.RunningMode

options = FaceLandmarkerOptions(
    base_options=BaseOptions(
        model_asset_path=str(FACE_MODEL_PATH)
    ),
    running_mode=RunningMode.IMAGE,
    num_faces=1
)

def crop_eye(frame, landmarks, indices, padding=0.5):
    height, width = frame.shape[:2]

    points = [
        (
            int(landmarks[i].x * width),
            int(landmarks[i].y * height)
        )
        for i in indices
    ]

    xs = [p[0] for p in points]
    ys = [p[1] for p in points]

    x_min, x_max = min(xs), max(xs)
    y_min, y_max = min(ys), max(ys)

    eye_width = x_max - x_min

    pad_x = int(eye_width * padding)
    pad_y = int(eye_width * 0.3)

    x1 = max(0, x_min - pad_x)
    y1 = max(0, y_min - pad_y)
    x2 = min(width, x_max + pad_x)
    y2 = min(height, y_max + pad_y)

    if x2 <= x1 or y2 <= y1:
        return None, None

    return frame[y1:y2, x1:x2], (x1, y1, x2, y2)


def predict_eye(eye_crop):
    rgb = cv2.cvtColor(eye_crop, cv2.COLOR_BGR2RGB)
    image = Image.fromarray(rgb)

    tensor = transform(image).unsqueeze(0).to(device)

    with torch.inference_mode():
        logits = model(tensor)
        probabilities = torch.softmax(logits, dim=1)[0]
        class_id = probabilities.argmax().item()
        confidence = probabilities[class_id].item()

    label = idx_to_class[class_id]
    state = "CLOSED" if label == "Closed_Eyes" else "OPEN"

    return state, confidence


# ===== 4. WEBCAM =====
cap = cv2.VideoCapture(CAMERA_ID, CAMERA_BACKEND)

if not cap.isOpened():
    raise RuntimeError("Khong mo duoc webcam!")

with FaceLandmarker.create_from_options(options) as landmarker:
    while True:
        ret, frame = cap.read()

        if not ret:
            break

        # Hiển thị giống gương
        frame = cv2.flip(frame, 1)

        rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        mp_image = mp.Image(
            image_format=mp.ImageFormat.SRGB,
            data=np.ascontiguousarray(rgb)
        )

        result = landmarker.detect(mp_image)

        if result.face_landmarks:
            landmarks = result.face_landmarks[0]

            for eye_name, indices in [
                ("Left", LEFT_EYE),
                ("Right", RIGHT_EYE)
            ]:
                crop, box = crop_eye(frame, landmarks, indices)

                if crop is None:
                    continue

                # Phóng to ảnh crop để kiểm tra
                preview = cv2.resize(
                    crop,
                    (320, 160),
                    interpolation=cv2.INTER_NEAREST
                )

                cv2.imshow(f"{eye_name} Eye Crop", preview)

                state, confidence = predict_eye(crop)

                x1, y1, x2, y2 = box
                color = (
                    (0, 0, 255) if state == "CLOSED"
                    else (0, 255, 0)
                )

                cv2.rectangle(
                    frame, (x1, y1), (x2, y2), color, 2
                )

                cv2.putText(
                    frame,
                    f"{eye_name}: {state} {confidence:.0%}",
                    (x1, max(25, y1 - 10)),
                    cv2.FONT_HERSHEY_SIMPLEX,
                    0.55,
                    color,
                    2
                )
        else:
            cv2.putText(
                frame, "NO FACE DETECTED",
                (20, 40),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.8, (0, 0, 255), 2
            )

        cv2.imshow("SleepAlert - Eye Detection", frame)

        if cv2.waitKey(1) & 0xFF == ord("q"):
            break

cap.release()
cv2.destroyAllWindows()
