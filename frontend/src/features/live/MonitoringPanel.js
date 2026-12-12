import { pageTypography, blockTypography } from "../../shared/typography";
import { StyleSheet, View } from "react-native";
import { Activity, Bell, Info, ScanEye } from "lucide-react-native";
import { Button, Card, Txt } from "../../shared/components/UI";
import sharedStyles from "../../shared/styles";
import { C } from "../../shared/theme";
import { useLanguage } from "../../shared/i18n/LanguageProvider";

export default function MonitoringPanel({ monitoringMode, running, monitoringRequested, connection,
  result, detections, error, historyError, onToggle, children }) {
  const { t } = useLanguage();
  const hasWarning = result.isDrowsy;
  const status = hasWarning ? "⚠ CẢNH BÁO BUỒN NGỦ!"
    : connection === "camera-error" ? "Lỗi camera"
    : connection === "reconnecting" ? "Mất kết nối · camera vẫn mở"
    : running ? "Đang theo dõi"
    : monitoringRequested ? "Đang khởi động…"
    : "Chưa bắt đầu";
  const statusColor = hasWarning || connection === "camera-error" ? "#d84b50"
    : connection === "reconnecting" ? "#bd7b20" : running ? "#009b77" : "#294567";
  const statusBackground = hasWarning || connection === "camera-error" ? "#fff0f0"
    : connection === "reconnecting" ? "#fff5e3" : running ? "#dcf6ed" : "#f1f3f6";

  return <View style={s.screen}>
    <View style={s.header}>
      <Txt style={s.heading}>{monitoringMode === "driving" ? "Giám sát · Lái xe" : "Giám sát · Học tập / Làm việc"}</Txt>
      <View style={s.modeBadge}><Txt style={s.modeBadgeText}>Chế độ đã chọn</Txt></View>
    </View>
    <View style={s.notice}>
      <Info size={14} color="#4085ff" />
      <Txt style={s.noticeText}>Camera lấy khung hình định kỳ để gửi YOLOv8 nhận diện. Không lưu hình ảnh vào thư viện.</Txt>
    </View>

    <Card title="Camera và YOLOv8">
      <View style={sharedStyles.cameraBox}>
        {running ? children : <Txt style={{ color: C.dark }}>Camera đang tắt</Txt>}
      </View>
      <Button onPress={onToggle} style={{ marginTop: 15 }}>
        {running ? "■ Stop Monitoring" : monitoringRequested ? "Đang khởi động… (nhấn để hủy)" : "▣ Start Monitoring"}
      </Button>
    </Card>
    <View style={[s.card, s.statusCard]}>
      <View style={s.statusHeader}>
        <Txt style={[s.cardTitle, { marginBottom: 0 }]}>Trạng thái giám sát</Txt>
        <View style={[s.statusBadge, { backgroundColor: statusBackground }]}>
          <Txt style={[s.statusText, { color: statusColor }]}>{status}</Txt>
        </View>
      </View>
      <View style={s.tiles}>
        <View style={s.tile}>
          <Activity size={19} color="#4083ff" strokeWidth={1.8} />
          <Txt style={s.tileLabel}>Hệ thống</Txt>
          <Txt numberOfLines={2} style={[s.tileValue, running && { color: statusColor }]}>
            {connection === "camera-error" ? "Lỗi camera" : connection === "reconnecting" ? "Mất kết nối"
              : running ? "Đang theo dõi" : monitoringRequested ? "Đang khởi động…" : "Chưa chạy"}
          </Txt>
        </View>
        <View style={s.tile}>
          <ScanEye size={20} color="#4083ff" strokeWidth={1.8} />
          <Txt style={s.tileLabel}>Nhận diện</Txt>
          <Txt numberOfLines={2} style={s.tileValue}>{detections.length
            ? detections.map(item => `${t(item.class)} ${Math.round(item.confidence * 100)}%`).join(" · ")
            : "Chưa có dữ liệu"}</Txt>
        </View>
        <View style={s.tile}>
          <Bell size={19} color={hasWarning ? "#d84b50" : "#f29b16"} strokeWidth={1.8} />
          <Txt style={s.tileLabel}>Cảnh báo</Txt>
          <Txt numberOfLines={2} style={[s.tileValue, hasWarning && { color: "#d84b50" }]}>
            {hasWarning ? (result.warnings.length ? result.warnings.map(label => t(label)).join(" · ") : t("⚠ CẢNH BÁO BUỒN NGỦ!"))
              : "Chưa có sự kiện"}
          </Txt>
        </View>
      </View>
      {error ? <Txt accessibilityRole="alert" style={s.error}>{error}</Txt> : null}
      {historyError ? <Txt accessibilityRole="alert" style={s.error}>{historyError}</Txt> : null}
    </View>
  </View>;
}

const s = StyleSheet.create({
  screen: { width: "100%" },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10, marginBottom: 6, flexWrap: "wrap" },
  heading: { ...pageTypography.title, flexShrink: 1 },
  modeBadge: { backgroundColor: "#cdeee4", borderRadius: 20, paddingHorizontal: 8, paddingVertical: 2 },
  modeBadgeText: { ...blockTypography.caption, color: "#028969" },
  notice: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: "#e6efff", borderRadius: 9, padding: 9, marginBottom: 11 },
  noticeText: { ...blockTypography.caption, flex: 1 },
  card: { backgroundColor: "white", padding: 11, borderRadius: 14, marginBottom: 11 },
  cardTitle: { ...blockTypography.title, marginBottom: 8 },
  statusCard: { marginBottom: 0 },
  statusHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, marginBottom: 12 },
  tiles: { flexDirection: "row", gap: 10 },
  tile: { flex: 1, minWidth: 0, backgroundColor: "#f3f6fc", padding: 11, borderRadius: 15, gap: 7 },
  tileLabel: { ...blockTypography.label },
  tileValue: { ...blockTypography.section },
  statusBadge: { borderRadius: 20, paddingHorizontal: 8, paddingVertical: 2, maxWidth: "65%" },
  statusText: { ...blockTypography.caption, textAlign: "right" },
  error: { ...blockTypography.body, color: "#d84b50", marginTop: 8 },
});
