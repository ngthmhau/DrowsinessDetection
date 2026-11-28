
import cv2
from ultralytics import YOLO

# Load model đã train
model = YOLO("models/best.pt")

# Mở webcam
cap = cv2.VideoCapture(0, cv2.CAP_DSHOW)

if not cap.isOpened():
    raise RuntimeError("Khong mo duoc webcam!")

while True:
    ret, frame = cap.read()

    if not ret:
        break

    # Lật ngang giống gương
    frame = cv2.flip(frame, 1)

    # Dự đoán bằng YOLOv8
    results = model.predict(
        source=frame,
        conf=0.25,
        imgsz=640,
        verbose=False
    )

    # Vẽ bounding box + tên class + confidence
    annotated_frame = results[0].plot()

    cv2.imshow(
        "SleepAlert - YOLOv8 Webcam",
        annotated_frame
    )

    if cv2.waitKey(1) & 0xFF == ord("q"):
        break

cap.release()
cv2.destroyAllWindows()
