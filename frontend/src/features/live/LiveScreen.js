import { useCallback, useEffect, useRef, useState } from "react";
import { View } from "react-native";
import { useCameraPermissions } from "expo-camera";
import { useAudioPlayer, setAudioModeAsync } from "expo-audio";
import { createDrowsinessDetector } from "./drowsinessDetector";
import CameraPreview from "./CameraPreview";
import DetectionOverlay from "./DetectionOverlay";
import CameraMonitoringView from "./CameraMonitoringView";
import DrowsinessAlertModal from "./DrowsinessAlertModal";
import { createLiveApi } from "./api";
import { createHistoryApi } from "../history/historyApi";
import { C } from "../../shared/theme";
import styles from "../../shared/styles";
import { Button, Card, Txt } from "../../shared/components/UI";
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
}) {
  const camera = useRef(null);
  const detector = useRef(createDrowsinessDetector());
  const busy = useRef(false);
  const active = useRef(false);
  const ready = useRef(false);
  const retryAt = useRef(0);
  const elapsedSecondsRef = useRef(0);
  const sessionIdRef = useRef(null);
  const wasDrowsyRef = useRef(false);
  const pendingAlertsRef = useRef([]);
  const finishSessionRef = useRef(noop);
  const [permission, requestPermission] = useCameraPermissions();
  const [running, setRunning] = useState(false);
  const [connection, setConnection] = useState("idle");
  const [result, setResult] = useState({ isDrowsy: false, warnings: [] });
  const [detections, setDetections] = useState([]);
  const [sourceSize, setSourceSize] = useState(null);
  const [previewSize, setPreviewSize] = useState({ width: 0, height: 0 });
  const [error, setError] = useState("");
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [historyError, setHistoryError] = useState("");
  const [alertVisible, setAlertVisible] = useState(false);
  const [alertMuted, setAlertMuted] = useState(false);
  const alertEpisode = useRef(false);
  const player = useAudioPlayer(
    alarmId === "custom" && customAlarm?.uri
      ? customAlarm.uri
      : getAlarmSource(alarmId),
  );

  const saveDrowsinessEvent = useCallback((sessionId, payload) => {
    createHistoryApi(apiUrl, token)
      .recordEvent(sessionId, payload)
      .then(() => onHistoryChange())
      .catch((cause) => setHistoryError(`Không lưu được sự kiện buồn ngủ: ${cause.message}`));
  }, [apiUrl, token, onHistoryChange]);

  const finishSession = useCallback(async () => {
    const sessionId = sessionIdRef.current;
    if (!sessionId || !token) return;
    sessionIdRef.current = null;
    try {
      await createHistoryApi(apiUrl, token).stopSession(sessionId);
      setHistoryError("");
      onHistoryChange();
    } catch (cause) {
      setHistoryError(`Phiên đã dừng nhưng chưa lưu được thời điểm kết thúc: ${cause.message}`);
    }
  }, [apiUrl, token, onHistoryChange]);
  finishSessionRef.current = finishSession;

  useEffect(() => {
    if (!running) return undefined;
    const timer = setInterval(() => {
      elapsedSecondsRef.current += 1;
      const elapsed = elapsedSecondsRef.current;
      setElapsedSeconds(elapsed);
    }, 1000);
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
      return undefined;
    }
    const beep = () =>
      player
        .seekTo(0)
        .then(() => player.play())
        .catch(() => setError("Không phát được âm thanh cảnh báo."));
    beep();
    const id = setInterval(beep, 700);
    return () => {
      clearInterval(id);
      player.pause();
    };
  }, [running, result.isDrowsy, player, alertMuted]);

  useEffect(() => {
    let cancelled = false;

    if (!monitoringRequested) {
      void finishSession();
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
      wasDrowsyRef.current = false;
      pendingAlertsRef.current = [];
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
          pendingAlertsRef.current = [];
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
    finishSession,
    saveDrowsinessEvent,
  ]);

  useEffect(() => {
    if (!running || !token || sessionIdRef.current) return undefined;
    let cancelled = false;
    const historyApi = createHistoryApi(apiUrl, token);
    historyApi.startSession()
      .then(async (session) => {
        if (cancelled) {
          await historyApi.stopSession(session.id);
          return;
        }
        sessionIdRef.current = session.id;
        setHistoryError("");
        onHistoryChange();
        const queuedAlerts = pendingAlertsRef.current.splice(0);
        queuedAlerts.forEach((payload) => saveDrowsinessEvent(session.id, payload));
      })
      .catch((cause) => {
        if (!cancelled) {
          pendingAlertsRef.current = [];
          setHistoryError(`Camera vẫn chạy, nhưng lịch sử chưa lưu được: ${cause.message}`);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [running, apiUrl, token, onHistoryChange, saveDrowsinessEvent]);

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
      try {
        picture = await camera.current.captureFrame();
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
        const nextResult = detector.current.update(items);
        setResult(nextResult);
        if (nextResult.isDrowsy && !wasDrowsyRef.current && token) {
          const confidence = Math.max(
            0,
            ...items
              .filter((item) => (item.class === "close_eye" || item.class === "eye_closed") && item.confidence >= 0.5)
              .map((item) => item.confidence),
          );
          const payload = { event_type: "eye_closed", confidence };
          if (sessionIdRef.current) saveDrowsinessEvent(sessionIdRef.current, payload);
          else pendingAlertsRef.current.push(payload);
        }
        wasDrowsyRef.current = nextResult.isDrowsy;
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
            setConnection("camera-error");
            setError(`Không lấy được khung hình camera: ${cause.message}`);
            setRunning(false);
            ready.current = false;
            onMonitoringRequest(false);
          }
          detector.current.reset();
          wasDrowsyRef.current = false;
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
    }, 1000);
    return () => {
      active.current = false;
      clearInterval(id);
    };
  }, [running, apiUrl, onMonitoringRequest, player, token, onHistoryChange, saveDrowsinessEvent]);

  useEffect(
    () => () => {
      active.current = false;
      ready.current = false;
      detector.current.reset();
      void finishSessionRef.current();
    },
    [],
  );

  const handleCameraError = (cause) => {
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
      <Txt style={styles.heading}>{monitoringMode === "driving" ? "Giám sát · Lái xe" : "Giám sát · Học tập / Làm việc"}</Txt>
      <Txt style={styles.demo}>
        Camera lấy khung hình tạm khoảng mỗi giây để gửi YOLO nhận diện, không
        lưu vào thư viện ảnh. Hãy giữ trang này ở phía trước khi theo dõi.
      </Txt>
      <Card title="Camera & YOLOv8" subtitle={`API: ${apiUrl}`}>
        <View style={styles.cameraBox}>
          {running ? (
            <View
              onLayout={({ nativeEvent }) =>
                setPreviewSize({
                  width: nativeEvent.layout.width,
                  height: nativeEvent.layout.height,
                })
              }
              style={{ width: "100%", height: "100%", position: "relative" }}
            >
              <CameraPreview
                ref={camera}
                onReady={() => {
                  ready.current = true;
                }}
                onError={handleCameraError}
              />
              <DetectionOverlay
                detections={detections}
                source={sourceSize}
                frameSize={previewSize}
              />
            </View>
          ) : (
            <Txt style={{ color: C.dark }}>Camera đang tắt</Txt>
          )}
        </View>
        <Button
          onPress={() => onMonitoringRequest(!monitoringRequested)}
          style={{ marginTop: 15 }}
        >
          {running
            ? "■ Stop Monitoring"
            : monitoringRequested
              ? "Đang khởi động… (nhấn để hủy)"
              : "▣ Start Monitoring"}
        </Button>
      </Card>
      <Card title="SleepAlert Status">
        <Txt
          style={{
            fontSize: 19,
            fontWeight: "700",
            color: result.isDrowsy || connection === "reconnecting" ? C.red : C.green,
          }}
        >
          {result.isDrowsy
            ? "⚠ CẢNH BÁO BUỒN NGỦ!"
            : connection === "reconnecting"
              ? "Mất kết nối · camera vẫn mở"
              : running
                ? "Đang theo dõi"
                : "Chưa bắt đầu"}
        </Txt>
        <Txt style={[styles.muted, { marginTop: 8 }]}>
          Mắt nhắm liên tục ≥ 2 giây sẽ phát cảnh báo âm thanh.
        </Txt>
        {error ? <Txt style={{ color: C.red, marginTop: 10 }}>{error}</Txt> : null}
        {historyError ? <Txt style={{ color: C.red, marginTop: 8 }}>{historyError}</Txt> : null}
      </Card>
      <Card title="Kết quả nhận diện">
        <Txt style={styles.muted}>
          {detections.length
            ? detections
                .map((item) => `${item.class} ${Math.round(item.confidence * 100)}%`)
                .join(" · ")
            : "Chưa có kết quả."}
        </Txt>
      </Card>
    </>
  );
}
