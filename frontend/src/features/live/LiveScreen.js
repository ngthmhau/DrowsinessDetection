import { FRAME_SAMPLE_INTERVAL_MS } from "./sessionMetrics";
import { useCallback, useEffect, useRef, useState } from "react";
import { Platform, View } from "react-native";
import { useCameraPermissions } from "expo-camera";
import { useAudioPlayer, setAudioModeAsync } from "expo-audio";
import { createDrowsinessDetector } from "./drowsinessDetector";
import CameraPreview from "./CameraPreview";
import DetectionOverlay from "./DetectionOverlay";
import CameraMonitoringView from "./CameraMonitoringView";
import DrowsinessAlertModal from "./DrowsinessAlertModal";
import { createLiveApi } from "./api";
import MonitoringPanel from "./MonitoringPanel";
import { getAlarmSource } from "../settings/alarmSounds";

const noop = () => {};

export default function Live({
  monitoringMode,
  apiUrl,
  alarmId,
  customAlarm,
  token,
  onHistoryChange = noop,
  cameraMode = false,
  monitoringRequested = false,
  onMonitoringRequest = noop,
  onExitCamera = noop,
  onToggleMonitoring,
  onRest = noop,
  sessionHistory,
  historyError = "",
  onRunningChange = noop,
}) {
  const camera = useRef(null);
  const detector = useRef(createDrowsinessDetector());
  const busy = useRef(false);
  const active = useRef(false);
  const ready = useRef(false);
  const retryAt = useRef(0);
  const elapsedSecondsRef = useRef(0);
  const [permission, requestPermission] = useCameraPermissions();
  const [running, setRunning] = useState(false);
  const [connection, setConnection] = useState("idle");
  const [result, setResult] = useState({ isDrowsy: false, warnings: [] });
  const [detections, setDetections] = useState([]);
  const [sourceSize, setSourceSize] = useState(null);
  const [previewSize, setPreviewSize] = useState({ width: 0, height: 0 });
  const [error, setError] = useState("");
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [alertVisible, setAlertVisible] = useState(false);
  const [alertMuted, setAlertMuted] = useState(false);
  const alertEpisode = useRef(false);
  const player = useAudioPlayer(
    alarmId === "custom" && customAlarm?.uri
      ? customAlarm.uri
      : getAlarmSource(alarmId),
  );

  useEffect(() => {
    onRunningChange(running);
    return () => onRunningChange(false);
  }, [running, onRunningChange]);

  useEffect(() => {
    if (!running) return undefined;
    const readElapsed = () => {
      elapsedSecondsRef.current = Math.floor(sessionHistory.monitoringSeconds());
      setElapsedSeconds(elapsedSecondsRef.current);
    };
    readElapsed();
    const timer = setInterval(readElapsed, 1000);
    return () => clearInterval(timer);
  }, [running]);
  useEffect(() => {
    setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
  }, []);

  useEffect(() => {
    if (!running) {
      alertEpisode.current = false;
      setAlertVisible(false);
      setAlertMuted(false);
      return;
    }
    if (result.isDrowsy && !alertEpisode.current) {
      setAlertVisible(true);
    }
    if (!result.isDrowsy) setAlertMuted(false);
    alertEpisode.current = result.isDrowsy;
  }, [running, result.isDrowsy]);

  useEffect(() => {
    if (!running || !result.isDrowsy || alertMuted) {
      player.pause();
      player.loop = false;
      return undefined;
    }
    let cancelled = false;
    player.loop = true;
    player.seekTo(0)
      .then(() => { if (!cancelled) player.play(); })
      .catch(() => { if (!cancelled) setError("Không phát được âm thanh cảnh báo."); });
    return () => {
      cancelled = true;
      player.pause();
      player.loop = false;
    };
  }, [running, result.isDrowsy, player, alertMuted]);

  useEffect(() => {
    let cancelled = false;

    if (!monitoringRequested) {

      active.current = false;
      ready.current = false;
      retryAt.current = 0;
      setRunning(false);
      setConnection("idle");
      setError("");
      setResult({ isDrowsy: false, warnings: [] });
      setDetections([]);
      setSourceSize(null);
      detector.current.reset();


      player.pause();
      return undefined;
    }

    // Permission changes restart this effect; each run cancels its own async work.
    // A shared starting lock would block the replacement run.
    if (running) return undefined;

    const start = async () => {
      setError("");
      const baseUrl = apiUrl.trim().replace(/\/+$/, "");
      if (!/^https?:\/\/[^/]+/i.test(baseUrl)) {
        setError("Chưa tìm thấy địa chỉ backend. Kiểm tra Settings hoặc kết nối Expo Go qua cùng Wi-Fi.");
        onMonitoringRequest(false);
        return;
      }

      try {
        const cameraPermission = permission?.granted
          ? permission
          : await requestPermission();
        if (cancelled) return;
        if (!cameraPermission?.granted) {
          setError("Cần cấp quyền camera để theo dõi.");
          onMonitoringRequest(false);
          return;
        }

        try {
          await createLiveApi(baseUrl).checkHealth();
          if (cancelled) return;
          retryAt.current = 0;
          setConnection("connected");
        } catch (cause) {
          if (cancelled) return;
          retryAt.current = Date.now() + 5000;
          setConnection("reconnecting");
          setError(
            `Backend chưa kết nối tại ${baseUrl} (${cause.message}). Trên điện thoại, dùng IP LAN của máy tính (không dùng localhost/127.0.0.1), cùng Wi-Fi; Backend chạy với --host 0.0.0.0 và cho phép cổng 8000 qua tường lửa. Camera vẫn mở; đang thử lại.`,
          );
        }

        if (!cancelled) {
          elapsedSecondsRef.current = 0;
          setElapsedSeconds(0);

          setRunning(true);
        }
      } catch (cause) {
        if (!cancelled) {
          setError(`Không thể khởi động camera: ${cause.message}`);
          onMonitoringRequest(false);
        }
      }
    };

    start();
    return () => {
      cancelled = true;
    };
  }, [
    monitoringRequested,
    running,
    apiUrl,
    permission?.granted,
    requestPermission,
    onMonitoringRequest,
    player,
    token,
    onHistoryChange,
  ]);

  useEffect(() => {
    active.current = running;
    if (!running) return undefined;
    const baseUrl = apiUrl.trim().replace(/\/+$/, "");
    const id = setInterval(async () => {
      if (busy.current) return;
      if (retryAt.current) {
        if (Date.now() < retryAt.current) return;
        busy.current = true;
        try {
          await createLiveApi(baseUrl).checkHealth();
          if (active.current) {
            retryAt.current = 0;
            setConnection("connected");
            setError("");
          }
        } catch (cause) {
          if (active.current) {
            retryAt.current = Date.now() + 5000;
            setError(`Đang thử kết nối lại backend: ${cause.message}`);
          }
        } finally {
          busy.current = false;
        }
        return;
      }
      if (!ready.current || !camera.current) return;
      busy.current = true;
      let picture;
      let phase = "camera";
      let capturedAt;
      try {
        picture = await camera.current.captureFrame();
        capturedAt = performance.now();
        if (!picture || !active.current) {
          picture?.cleanup?.();
          return;
        }
        setSourceSize({ width: picture.width, height: picture.height });
        phase = "api";
        const data = await createLiveApi(baseUrl).predict(picture);
        if (!active.current) return;
        const items = data.detections || [];
        setDetections(items);
        const nextResult = detector.current.update(items, capturedAt);
        setResult(nextResult);
        sessionHistory.sample(items, capturedAt);
        setConnection("connected");
        setError("");
      } catch (cause) {
        if (active.current) {
          if (phase === "api") {
            retryAt.current = Date.now() + 5000;
            setConnection("reconnecting");
            setError(
              `Mất kết nối /predict: ${cause.message}. Điện thoại cần dùng IP LAN của máy tính (không dùng localhost/127.0.0.1), cùng Wi-Fi; Backend chạy với --host 0.0.0.0. Đang thử lại sau 5 giây.`,
            );
          } else {
            sessionHistory.interrupt();
            setConnection("camera-error");
            setError(`Không lấy được khung hình camera: ${cause.message}`);
            setRunning(false);
            ready.current = false;
            onMonitoringRequest(false);
          }
          detector.current.reset();
          sessionHistory.gap();

          setResult({ isDrowsy: false, warnings: [] });
          setDetections([]);
          player.pause();
        }
      } finally {
        try {
          picture?.cleanup?.();
        } catch {}
        busy.current = false;
      }
    }, FRAME_SAMPLE_INTERVAL_MS);
    return () => {
      active.current = false;
      clearInterval(id);
    };
  }, [running, apiUrl, onMonitoringRequest, player, token, onHistoryChange]);

  useEffect(
    () => () => {
      active.current = false;
      ready.current = false;
      detector.current.reset();

    },
    [],
  );

  const handleCameraError = (cause) => {
    sessionHistory.interrupt();
    setConnection("camera-error");
    setError(`Không mở được camera: ${cause.message}`);
    setRunning(false);
    ready.current = false;
    onMonitoringRequest(false);
  };

  const alertPopup = (
    <DrowsinessAlertModal
      monitoringMode={monitoringMode}
      apiUrl={apiUrl}
      token={token}
      visible={alertVisible && running}
      onDismiss={() => setAlertVisible(false)}
      onMute={() => {
        setAlertMuted(true);
        setAlertVisible(false);
        player.pause();
      }}
      onRest={() => {
        setAlertVisible(false);
        active.current = false;
        setRunning(false);
        player.pause();
        onMonitoringRequest(false);
        onRest();
      }}
    />
  );

  if (cameraMode) {
    return (
      <>
      {alertPopup}
      <CameraMonitoringView
        running={running}
        connection={connection}
        result={result}
        detections={detections}
        sourceSize={sourceSize}
        previewSize={previewSize}
        setPreviewSize={setPreviewSize}
        error={error || historyError}
        cameraRef={camera}
        onReady={() => {
          ready.current = true;
        }}
        onError={handleCameraError}
        onExit={onExitCamera}
        onToggleMonitoring={onToggleMonitoring || (() => onMonitoringRequest(!monitoringRequested))}
        elapsedSeconds={elapsedSeconds}
      />
      </>
    );
  }

  return (
    <>
      {alertPopup}
      <MonitoringPanel
        monitoringMode={monitoringMode}
        running={running}
        monitoringRequested={monitoringRequested}
        connection={connection}
        result={result}
        detections={detections}
        error={error}
        historyError={historyError}
        onToggle={() => onMonitoringRequest(!monitoringRequested)}
      >
        <View
          onLayout={({ nativeEvent }) =>
            setPreviewSize({ width: nativeEvent.layout.width, height: nativeEvent.layout.height })
          }
          style={{ width: "100%", height: "100%", position: "relative" }}
        >
          <CameraPreview ref={camera}
            onReady={() => { ready.current = true; }}
            onError={handleCameraError}
          />
          <DetectionOverlay detections={detections} source={sourceSize} frameSize={previewSize}
            resizeMode={Platform.OS === "web" ? "contain" : "cover"} />
        </View>
      </MonitoringPanel>
    </>
  );
}
