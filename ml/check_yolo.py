
from ultralytics import YOLO

model = YOLO("models/best.pt")

print("Task:", model.task)
print("Classes:", model.names)
