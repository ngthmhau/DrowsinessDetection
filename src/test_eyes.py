
import cv2
import mediapipe as mp
from pathlib import Path

MODEL_PATH = Path("models/face_landmarker.task")

if not MODEL_PATH.exists():
    raise FileNotFoundError(
        "Chưa tìm thấy models/face_landmarker.task"
    )

# Các landmark quanh hai mắt
LEFT_EYE = [33, 133, 159, 145, 160, 144, 158, 153]
RIGHT_EYE = [362, 263, 386, 374, 385, 380, 387, 373]

BaseOptions = mp.tasks.BaseOptions
FaceLandmarker = mp.tasks.vision.FaceLandmarker
FaceLandmarkerOptions = mp.tasks.vision.FaceLandmarkerOptions
VisionRunningMode = mp.tasks.vision.RunningMode

options = FaceLandmarkerOptions(
    base_options=BaseOptions(
        model_asset_path=str(MODEL_PATH)
    ),
    running_mode=VisionRunningMode.IMAGE,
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
    eye_height = y_max - y_min

    # Padding theo chiều rộng để vẫn crop được
    # khi mắt nhắm và chiều cao vùng mắt rất nhỏ
    pad_x = int(eye_width * padding)
    pad_y = int(eye_width * 0.3)

    x1 = max(0, x_min - pad_x)
    y1 = max(0, y_min - pad_y)
    x2 = min(width, x_max + pad_x)
    y2 = min(height, y_max + pad_y)

    if x2 <= x1 or y2 <= y1:
        return None, None

    crop = frame[y1:y2, x1:x2]

    return crop, (x1, y1, x2, y2)


cap = cv2.VideoCapture(0, cv2.CAP_DSHOW)

if not cap.isOpened():
    raise RuntimeError("Không mở được webcam!")

with FaceLandmarker.create_from_options(options) as landmarker:

    while True:
        ret, frame = cap.read()

        if not ret:
            break

        frame = cv2.flip(frame, 1)

        rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)

        mp_image = mp.Image(
            image_format=mp.ImageFormat.SRGB,
            data=rgb
        )

        result = landmarker.detect(mp_image)

        if result.face_landmarks:
            landmarks = result.face_landmarks[0]

            for name, indices in [
                ("Left Eye", LEFT_EYE),
                ("Right Eye", RIGHT_EYE)
            ]:
                crop, box = crop_eye(
                    frame, landmarks, indices
                )

                if crop is None:
                    continue

                x1, y1, x2, y2 = box

                cv2.rectangle(
                    frame,
                    (x1, y1),
                    (x2, y2),
                    (0, 255, 0),
                    2
                )

                cv2.putText(
                    frame,
                    name,
                    (x1, max(20, y1 - 10)),
                    cv2.FONT_HERSHEY_SIMPLEX,
                    0.6,
                    (0, 255, 0),
                    2
                )

                cv2.imshow(name, crop)

        cv2.imshow("SleepAlert - MediaPipe", frame)

        if cv2.waitKey(1) & 0xFF == ord("q"):
            break

cap.release()
cv2.destroyAllWindows()
