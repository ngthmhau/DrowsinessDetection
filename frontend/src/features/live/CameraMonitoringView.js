import { useLanguage } from "../../shared/i18n/LanguageProvider";
import {
  Dimensions,
  Platform,
  StatusBar,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import { C } from "../../shared/theme";
import { Txt } from "../../shared/components/UI";
import CameraPreview from "./CameraPreview";
import DetectionOverlay from "./DetectionOverlay";

const statusLabels = {
  connected: "Đang kết nối",
  reconnecting: "Mất kết nối",
  "camera-error": "Lỗi camera",
  idle: "Đã tắt",
};

function formatDuration(totalSeconds) {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const pad = (value) => String(value).padStart(2, "0");
  return hours > 0
    ? `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`
    : `${pad(minutes)}:${pad(seconds)}`;
}

export default function CameraMonitoringView({
  running,
  connection,
  result,
  detections,
  sourceSize,
  error,
  cameraRef,
  onReady,
  onError,
  onExit,
  onToggleMonitoring,
  previewSize,
  setPreviewSize,
  elapsedSeconds,
}) {
  const { t } = useLanguage();
  const statusColor =
    result.isDrowsy || connection === "reconnecting" || connection === "camera-error"
      ? C.red
      : connection === "connected"
        ? "#27845c"
        : "#8a9890";
  const duration = formatDuration(elapsedSeconds);
  const bottomInset =
    Platform.OS === "android"
      ? Math.max(
          40,
          Dimensions.get("screen").height -
            Dimensions.get("window").height -
            (StatusBar.currentHeight || 0),
        )
      : 16;

  return (
    <View style={[styles.screen, { paddingBottom: bottomInset }]}>
      <View style={styles.header}>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={t("Thoát khỏi camera")}
          onPress={onExit}
          style={styles.backButton}
        >
          <Txt style={styles.backArrow}>‹</Txt>
        </TouchableOpacity>
        <View style={styles.headerTitle}>
          <Txt style={styles.eyebrow}>SLEEPALERT</Txt>
          <Txt style={styles.title}>Giám sát</Txt>
        </View>
        <View style={[styles.statusPill, { borderColor: `${statusColor}55` }]}>
          <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
          <Txt style={[styles.statusText, { color: statusColor }]}>
            {result.isDrowsy ? "Buồn ngủ" : statusLabels[connection] || "Đang theo dõi"}
          </Txt>
        </View>
      </View>

      <View
        style={styles.preview}
        onLayout={(event) => {
          const { width, height } = event.nativeEvent.layout;
          setPreviewSize({ width, height });
        }}
      >
        {running ? (
          <>
            <CameraPreview ref={cameraRef} onReady={onReady} onError={onError} />
            <DetectionOverlay
              detections={detections}
              source={sourceSize}
              frameSize={previewSize}
            />
          </>
        ) : (
          <View style={styles.offState}>
            <View style={styles.offCameraIcon}>
              <View style={styles.offCameraLens} />
            </View>
            <Txt style={styles.offTitle}>Camera đang tắt</Txt>
          </View>
        )}
        <View pointerEvents="none" style={styles.timerBadge}>
          <Txt style={styles.timerIcon}>◷</Txt>
          <Txt style={styles.timerText}>{duration}</Txt>
        </View>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={t(running ? "Dừng giám sát" : "Tiếp tục giám sát")}
          accessibilityState={{ checked: running }}
          onPress={onToggleMonitoring}
          style={styles.controlArea}
        >
          <View style={[styles.toggleButton, running && styles.toggleButtonRunning]}>
            {running ? <View style={styles.stopIcon} /> : <View style={styles.playIcon} />}
          </View>
        </TouchableOpacity>
      </View>

      {error ? <Txt style={styles.error}>{error}</Txt> : null}


    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "transparent",
    paddingHorizontal: 14,
    paddingTop: 8,
    paddingBottom: 4,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingBottom: 10,
    gap: 10,
  },
  backButton: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 20,
    backgroundColor: "white",
    borderWidth: 1,
    borderColor: "#dce6f4",
  },
  backArrow: { color: C.dark, fontSize: 35, lineHeight: 38, marginTop: -4 },
  headerTitle: { flex: 1 },
  eyebrow: {
    color: C.muted,
    fontSize: 9,
    letterSpacing: 1.7,
    fontWeight: "700",
  },
  title: { color: C.dark, fontSize: 21, fontWeight: "800", marginTop: 2 },
  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "white",
    borderWidth: 1,
    borderRadius: 18,
    paddingHorizontal: 9,
    paddingVertical: 7,
  },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  statusText: { fontSize: 9, fontWeight: "700" },
  preview: {
    flex: 1,
    minHeight: 210,
    position: "relative",
    overflow: "hidden",
    borderRadius: 20,
    backgroundColor: "#e7edf5",
  },
  offState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  offCameraIcon: {
    width: 58,
    height: 44,
    borderRadius: 11,
    borderWidth: 3,
    borderColor: "#a3b3c9",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  offCameraLens: {
    width: 19,
    height: 19,
    borderRadius: 10,
    borderWidth: 3,
    borderColor: "#a3b3c9",
  },
  offTitle: { color: "#60738d", fontSize: 14, fontWeight: "700" },
  error: {
    color: C.red,
    fontSize: 10,
    lineHeight: 14,
    marginTop: 5,
    marginHorizontal: 2,
  },
  timerBadge: {
    position: "absolute",
    top: 14,
    right: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#101a16cc",
    borderRadius: 16,
    paddingHorizontal: 10,
    paddingVertical: 7,
    zIndex: 5,
  },
  timerIcon: { color: "white", fontSize: 13 },
  timerText: {
    color: "white",
    fontSize: 12,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
  controlArea: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 18,
    zIndex: 5,
    alignItems: "center",
  },
  toggleButton: {
    width: 58,
    height: 58,
    borderRadius: 29,
    borderWidth: 5,
    borderColor: "white",
    backgroundColor: "#8b9790",
    alignItems: "center",
    justifyContent: "center",
    elevation: 2,
  },
  toggleButtonRunning: { backgroundColor: "#d9444e" },
  stopIcon: {
    width: 18,
    height: 18,
    borderRadius: 3,
    backgroundColor: "white",
  },
  playIcon: {
    width: 0,
    height: 0,
    marginLeft: 5,
    borderTopWidth: 10,
    borderBottomWidth: 10,
    borderLeftWidth: 15,
    borderTopColor: "transparent",
    borderBottomColor: "transparent",
    borderLeftColor: "white",
  },
});