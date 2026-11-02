
import { useEffect, useRef, useState } from "react";
import { createDrowsinessDetector } from "./utils/drowsinessDetector";
import "./App.css";

const API_URL = import.meta.env.VITE_PREDICT_URL || "http://127.0.0.1:8000/predict";

export default function LiveDetection() {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const overlayRef = useRef(null);
  const streamRef = useRef(null);
  const busyRef = useRef(false);
  const audioContextRef = useRef(null);
  const alarmTimerRef = useRef(null);
  const [running, setRunning] = useState(false);
  const [detections, setDetections] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    return () => {
      //Tắt webcam
      streamRef.current?.getTracks().forEach((track) => track.stop());
      //Dừng bộ hẹn giờ phát âm thanh
      if (alarmTimerRef.current !== null) {
        clearInterval(alarmTimerRef.current);
        alarmTimerRef.current = null;
      }
      // Giải phóng AudioContext
      if (audioContextRef.current) {
        audioContextRef.current.close();
        audioContextRef.current = null;
      }

    };
  }, []);

  function playBeep() {
    const audioCtx = audioContextRef.current;
    if (!audioCtx || audioCtx.state !== "running") return;

    const oscillator = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    oscillator.type = "sine";
    oscillator.frequency.value = 880;

    gain.gain.setValueAtTime(0.15, audioCtx.currentTime);

    oscillator.connect(gain);
    gain.connect(audioCtx.destination);

    oscillator.start();
    oscillator.stop(audioCtx.currentTime + 0.25);
  }

  async function startCamera() {
    try {
      setError("");
      if (!audioContextRef.current) {
        audioContextRef.current = new AudioContext();
      }

      await audioContextRef.current.resume();

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 640 },
          height: { ideal: 480 },
          frameRate: { ideal: 30 },
        },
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

  const detectorRef = useRef(null);

  if (detectorRef.current === null) {
    detectorRef.current = createDrowsinessDetector();
  }

  const [drowsiness, setDrowsiness] = useState({
    isDrowsy: false,
    warnings: [],
    durations: {},
  });
  function stopCamera() {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setRunning(false);
    setDetections([]);

    detectorRef.current.reset();

    setDrowsiness({
      isDrowsy: false,
      warnings: [],
      durations: {},
    });

    const overlay = overlayRef.current;
    if (overlay) {
      overlay.getContext("2d")?.clearRect(
        0, 0, overlay.width, overlay.height
      );
    }
  }

  useEffect(() => {
    if (!running) return;

    let active = true;

    const interval = setInterval(async () => {
      if (busyRef.current) return;

      const video = videoRef.current;
      const canvas = canvasRef.current;
      const overlay = overlayRef.current;

      if (!video || !canvas || !video.videoWidth) return;

      busyRef.current = true;

      try {
        const videoWidth = video.videoWidth;
        const videoHeight = video.videoHeight;

        // Giảm kích thước ảnh gửi đến backend
        const scale = Math.min(1, 640 / videoWidth);

        canvas.width = Math.round(videoWidth * scale);
        canvas.height = Math.round(videoHeight * scale);

        const ctx = canvas.getContext("2d");
        ctx.drawImage(
          video,
          0,
          0,
          canvas.width,
          canvas.height
        );

        const blob = await new Promise((resolve) =>
          canvas.toBlob(resolve, "image/jpeg", 0.8)
        );

        if (!blob || !active) return;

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

        if (!active) return;

        const items = data.detections || [];
        setDetections(items);

        const result = detectorRef.current.update(items);
        setDrowsiness(result);
        
        if (overlay) {
          overlay.width = videoWidth;
          overlay.height = videoHeight;

          const overlayCtx = overlay.getContext("2d");
          overlayCtx.clearRect(
            0,
            0,
            overlay.width,
            overlay.height
          );

          items.forEach((item) => {
            // Chuyển bbox từ kích thước ảnh gửi
            // về kích thước webcam gốc
            const [x1, y1, x2, y2] = item.bbox.map(
              (value) => value / scale
            );

            // Lật tọa độ X vì webcam hiển thị như gương
            const boxX = overlay.width - x2;
            const boxY = y1;
            const boxWidth = x2 - x1;
            const boxHeight = y2 - y1;

            const color = [
              "eye_closed",
              "yawn",
              "head_dropped",
            ].includes(item.class)
              ? "#ef4444"
              : "#22c55e";

            // Vẽ bounding box
            overlayCtx.strokeStyle = color;
            overlayCtx.lineWidth = 3;
            overlayCtx.strokeRect(
              boxX,
              boxY,
              boxWidth,
              boxHeight
            );

            // Vẽ nhãn không bị lật
            const label =
              `${item.class} ${(item.confidence * 100).toFixed(0)}%`;

            overlayCtx.font = "16px Arial";

            const labelWidth =
              overlayCtx.measureText(label).width + 12;

            const labelX = Math.max(
              0,
              Math.min(boxX, overlay.width - labelWidth)
            );

            const labelY = Math.max(24, boxY);

            overlayCtx.fillStyle = color;
            overlayCtx.fillRect(
              labelX,
              labelY - 24,
              labelWidth,
              24
            );

            overlayCtx.fillStyle = "#ffffff";
            overlayCtx.fillText(
              label,
              labelX + 6,
              labelY - 7
            );
          });
        }

        setError("");
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        busyRef.current = false;
      }
    }, 100);

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [running]);

  useEffect(() => {
    if (running && drowsiness.isDrowsy) {
      if (alarmTimerRef.current === null) {
        playBeep();

        alarmTimerRef.current = setInterval(() => {
          playBeep();
        }, 700);
      }
    } else {
      if (alarmTimerRef.current !== null) {
        clearInterval(alarmTimerRef.current);
        alarmTimerRef.current = null;
      }
    }

    return () => {
      if (alarmTimerRef.current !== null) {
        clearInterval(alarmTimerRef.current);
        alarmTimerRef.current = null;
      }
    };
  }, [running, drowsiness.isDrowsy]);

  return (
    <main style={{ padding: 24, fontFamily: "Arial" }}>
      <h1>SleepAlert - YOLOv8</h1>

      <div
        style={{
          position: "relative",
          maxWidth: 720,
          lineHeight: 0,
        }}
      >
        {/* Webcam hiển thị như gương */}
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

        {/* Bounding box và nhãn không bị lật chữ */}
        <canvas
          ref={overlayRef}
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width: "100%",
            height: "100%",
            pointerEvents: "none",
          }}
        />
      </div>

      {/* Canvas ẩn để gửi ảnh cho YOLO */}
      <canvas
        ref={canvasRef}
        style={{ display: "none" }}
      />

      <div style={{ marginTop: 16 }}>
        {!running ? (
          <button onClick={startCamera}>
            Bật webcam
          </button>
        ) : (
          <button onClick={stopCamera}>
            Tắt webcam
          </button>
        )}
      </div>
      <div style={{ marginTop: 20 }}>
        <h2>Trạng thái SleepAlert</h2>

        <h3
          style={{
            color: drowsiness.isDrowsy ? "#ef4444" : "#22c55e",
          }}
        >
          {drowsiness.isDrowsy
            ? "⚠️ CẢNH BÁO BUỒN NGỦ!"
            : running
              ? "Đang theo dõi"
              : "Chưa bắt đầu"}
        </h3>

        {drowsiness.warnings.map((warning) => (
          <p key={warning}>
            Phát hiện: {warning}
          </p>
        ))}
      </div>

      {error && (
        <p style={{ color: "red" }}>{error}</p>
      )}

      <h2>Kết quả nhận diện</h2>

      {detections.length === 0 ? (
        <p>Chưa có kết quả.</p>
      ) : (
        <ul>
          {detections.map((item, index) => (
            <li key={index}>
              {item.class} -{" "}
              {(item.confidence * 100).toFixed(1)}%
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}

