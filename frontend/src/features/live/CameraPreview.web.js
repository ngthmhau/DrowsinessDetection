import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";

const CameraPreview = forwardRef(function CameraPreview({ onReady, onError }, ref) {
  const video = useRef(null);
  const stream = useRef(null);
  const callbacks = useRef({ onReady, onError });
  callbacks.current = { onReady, onError };
  const [error, setError] = useState("");

  useImperativeHandle(ref, () => ({
    async captureFrame() {
      const element = video.current;
      if (!element?.videoWidth) throw new Error("Camera chưa sẵn sàng");
      const scale = Math.min(1, 640 / element.videoWidth);
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(element.videoWidth * scale);
      canvas.height = Math.round(element.videoHeight * scale);
      canvas.getContext("2d").drawImage(element, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.8));
      if (!blob) throw new Error("Không tạo được frame từ webcam");
      return { blob, width: canvas.width, height: canvas.height };
    },
  }));

  useEffect(() => {
    let mounted = true;
    navigator.mediaDevices.getUserMedia({
      video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 } },
      audio: false,
    }).then(async (media) => {
      if (!mounted) { media.getTracks().forEach((track) => track.stop()); return; }
      stream.current = media;
      video.current.srcObject = media;
      await video.current.play();
      callbacks.current.onReady?.();
    }).catch((cause) => {
      if (!mounted) return;
      setError(cause.message || "Không mở được webcam");
      callbacks.current.onError?.(cause);
    });
    return () => {
      mounted = false;
      stream.current?.getTracks().forEach((track) => track.stop());
      stream.current = null;
    };
  }, []);

  return error ? <div style={{ color: "white" }}>{error}</div> : (
    <video ref={video} autoPlay playsInline muted style={{ width: "100%", height: "100%", objectFit: "contain", transform: "scaleX(-1)" }} />
  );
});

export default CameraPreview;
