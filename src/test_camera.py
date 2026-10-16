
import cv2

for backend_name, backend in [
    ("DSHOW", cv2.CAP_DSHOW),
    ("MSMF", cv2.CAP_MSMF),
]:
    for camera_id in [0, 1, 2]:
        print(f"Thử {backend_name}, camera {camera_id}")

        cap = cv2.VideoCapture(camera_id, backend)

        if not cap.isOpened():
            cap.release()
            continue

        cap.set(
            cv2.CAP_PROP_FOURCC,
            cv2.VideoWriter_fourcc(*"MJPG")
        )
        cap.set(cv2.CAP_PROP_FRAME_WIDTH, 640)
        cap.set(cv2.CAP_PROP_FRAME_HEIGHT, 480)

        ret, frame = cap.read()

        if ret:
            print("Camera hoạt động!")
            cv2.imshow("Logitech Brio 100", frame)
            cv2.waitKey(0)
            cap.release()
            cv2.destroyAllWindows()
            raise SystemExit

        cap.release()

print("Vẫn chưa mở được Brio 100.")
