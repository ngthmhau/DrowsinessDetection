import { useLanguage } from "../../shared/i18n/LanguageProvider";
import { Bell, CircleCheck } from "lucide-react-native";
import { View } from "react-native";
import { Txt } from "../../shared/components/UI";
import styles from "../../shared/styles";
import { formatPreciseDuration, formatTimestamp } from "../history/formatHistory";

export default function SessionRows({ sessions = [] }) {
  const { t, locale } = useLanguage();
  if (!sessions.length) return <Txt style={[styles.muted, { marginTop: 12 }]}>Chưa có phiên giám sát nào được lưu.</Txt>;
  return sessions.map((session) => {
    const hasAlerts = session.alert_count > 0;
    const Icon = hasAlerts ? Bell : CircleCheck;
    const status = session.status === "active" ? (session.is_paused ? "Đang nghỉ ngơi" : "Đang giám sát") : session.status === "interrupted" ? "Bị gián đoạn" : "Đã hoàn tất";
    const mode = session.monitoring_mode === "driving" ? "Lái xe" : session.monitoring_mode === "study" ? "Học tập / Làm việc" : "Chưa ghi nhận chế độ";
    const details = session.metrics_available ? [
      ["Thời gian giám sát", session.monitoring_seconds],
      ["Thời gian có dấu hiệu buồn ngủ", session.drowsy_seconds],
      ["Đợt dài nhất", session.longest_drowsy_seconds],
      ["Không đủ dữ liệu", session.unknown_seconds],
    ] : [["Thời gian giám sát", session.duration_seconds]];
    return (
      <View key={session.id} style={{ borderTopWidth: 1, borderTopColor: "#edf0f5", paddingVertical: 15, gap: 9 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <Icon size={17} color={hasAlerts ? "#e89b32" : "#2cbfae"} />
          <View style={{ flex: 1 }}>
            <Txt style={{ fontSize: 13, fontWeight: "700" }}>{mode}</Txt>
            <Txt style={styles.muted}>{status}</Txt>
          </View>
          <Txt style={{ color: "#71819a", fontSize: 12 }}>{session.metrics_available ? session.episode_count : session.alert_count} {session.metrics_available ? t("đợt") : t("cảnh báo")}</Txt>
        </View>
        <Txt style={styles.muted}>{t("Bắt đầu")}: {formatTimestamp(session.started_at, locale)}</Txt>
        <Txt style={styles.muted}>{t("Kết thúc")}: {formatTimestamp(session.ended_at, locale)}</Txt>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
          {details.map(([label, seconds]) => (
            <View key={label} style={{ width: "46%", minWidth: 110 }}>
              <Txt style={styles.muted}>{label}</Txt>
              <Txt style={{ fontSize: 13, fontWeight: "600", marginTop: 3 }}>{formatPreciseDuration(seconds, locale)}</Txt>
            </View>
          ))}
        </View>
        {!session.metrics_available && <Txt style={styles.muted}>Phiên cũ chưa có dữ liệu thời lượng dấu hiệu buồn ngủ.</Txt>}
        {session.status === "interrupted" && session.metrics_available && <Txt style={styles.muted}>Số liệu được lưu đến lần đồng bộ gần nhất.</Txt>}
      </View>
    );
  });
}
