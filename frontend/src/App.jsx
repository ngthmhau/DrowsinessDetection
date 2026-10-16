
import { useEffect, useRef, useState } from "react";
import "./App.css";

const API_URL = "http://127.0.0.1:8000/predict";

export default function App() {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const busyRef = useRef(false);

  const [running, setRunning] = useState(false);
  const [detections, setDetections] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  async function startCamera() {
    try {
      setError("");

      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: false,
      });

      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      setRunning(true);
    } catch (err) {
      setError("Không mở được webcam: " + err.message);
    }
  }

  function stopCamera() {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setRunning(false);
    setDetections([]);
  }

  useEffect(() => {
    if (!running) return;

    const interval = setInterval(async () => {
      if (busyRef.current) return;

      const video = videoRef.current;
      const canvas = canvasRef.current;

      if (!video || !canvas || !video.videoWidth) return;

      busyRef.current = true;

      try {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;

        const ctx = canvas.getContext("2d");
        ctx.drawImage(video, 0, 0);

        const blob = await new Promise((resolve) =>
          canvas.toBlob(resolve, "image/jpeg", 0.8)
        );

        if (!blob) return;

        const formData = new FormData();
        formData.append("file", blob, "frame.jpg");

        const response = await fetch(API_URL, {
          method: "POST",
          body: formData,
        });

        if (!response.ok) {
          throw new Error(`API error: ${response.status}`);
        }

        const data = await response.json();
        setDetections(data.detections || []);
        setError("");
      } catch (err) {
        setError(err.message);
      } finally {
        busyRef.current = false;
      }
    }, 500);

    return () => clearInterval(interval);
  }, [running]);

  return (
    <main style={{ padding: 24, fontFamily: "Arial" }}>
      <h1>SleepAlert - YOLOv8</h1>

      <div style={{ position: "relative", maxWidth: 720 }}>
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          style={{
            width: "100%",
            borderRadius: 12,
            transform: "scaleX(-1)",
          }}
        />
      </div>

      <canvas ref={canvasRef} style={{ display: "none" }} />

      <div style={{ marginTop: 16 }}>
        {!running ? (
          <button onClick={startCamera}>Bật webcam</button>
        ) : (
          <button onClick={stopCamera}>Tắt webcam</button>
        )}
      </div>

      {error && <p style={{ color: "red" }}>{error}</p>}

      <h2>Kết quả nhận diện</h2>

      {detections.length === 0 ? (
        <p>Chưa có kết quả.</p>
      ) : (
        <ul>
          {detections.map((item, index) => (
            <li key={index}>
              {item.class} - {(item.confidence * 100).toFixed(1)}%
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
