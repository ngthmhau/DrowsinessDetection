
import cv2
import mediapipe as mp
import numpy as np

# ===== CONFIG =====
CAMERA_ID = 0
EAR_THRESHOLD = 0.20

# 6 landmark cho mỗi mắt
LEFT_EYE = [33, 160, 158, 133, 153, 144]
RIGHT_EYE = [362, 385, 387, 263, 373, 380]

# ===== MEDIAPIPE =====
BaseOptions = mp.tasks.BaseOptions
FaceLandmarker = mp.tasks.vision.FaceLandmarker
FaceLandmarkerOptions = mp.tasks.vision.FaceLandmarkerOptions
RunningMode = mp.tasks.vision.RunningMode

options = FaceLandmarkerOptions(
    base_options=BaseOptions(
        model_asset_path="models/face_landmarker.task"
    ),
    running_mode=RunningMode.IMAGE,
    num_faces=1
)

def calculate_ear(landmarks, indices, width, height):
    points = []

    for i in indices:
        x = landmarks[i].x * width
        y = landmarks[i].y * height
        points.append(np.array([x, y]))

    p1, p2, p3, p4, p5, p6 = points

    vertical1 = np.linalg.norm(p2 - p6)
    vertical2 = np.linalg.norm(p3 - p5)
    horizontal = np.linalg.norm(p1 - p4)

    if horizontal == 0:
        return 0.0

    ear = (vertical1 + vertical2) / (2.0 * horizontal)

    return ear


cap = cv2.VideoCapture(CAMERA_ID, cv2.CAP_DSHOW)

if not cap.isOpened():
    raise RuntimeError("Khong mo duoc webcam!")

with FaceLandmarker.create_from_options(options) as landmarker:

    while True:
        ret, frame = cap.read()

        if not ret:
            break

        frame = cv2.flip(frame, 1)

        height, width = frame.shape[:2]

        rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)

        mp_image = mp.Image(
            image_format=mp.ImageFormat.SRGB,
            data=np.ascontiguousarray(rgb)
        )

        result = landmarker.detect(mp_image)

        if result.face_landmarks:
            landmarks = result.face_landmarks[0]

            left_ear = calculate_ear(
                landmarks, LEFT_EYE, width, height
            )

            right_ear = calculate_ear(
                landmarks, RIGHT_EYE, width, height
            )

            avg_ear = (left_ear + right_ear) / 2

            if avg_ear < EAR_THRESHOLD:
                state = "CLOSED"
                color = (0, 0, 255)
            else:
                state = "OPEN"
                color = (0, 255, 0)

            cv2.putText(
                frame,
                f"Left EAR: {left_ear:.3f}",
                (20, 40),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.7, (255, 255, 255), 2
            )

            cv2.putText(
                frame,
                f"Right EAR: {right_ear:.3f}",
                (20, 75),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.7, (255, 255, 255), 2
            )

            cv2.putText(
                frame,
                f"Average EAR: {avg_ear:.3f}",
                (20, 110),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.7, (255, 255, 255), 2
            )

            cv2.putText(
                frame,
                state,
                (20, 160),
                cv2.FONT_HERSHEY_SIMPLEX,
                1.2, color, 3
            )

        else:
            cv2.putText(
                frame,
                "NO FACE DETECTED",
                (20, 50),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.8, (0, 0, 255), 2
            )

        cv2.imshow("SleepAlert - EAR Test", frame)

        if cv2.waitKey(1) & 0xFF == ord("q"):
            break

cap.release()
cv2.destroyAllWindows()
