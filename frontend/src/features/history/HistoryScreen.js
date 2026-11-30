import { ActivityIndicator, View } from "react-native";
import { Bell, Clock3, MonitorPlay, Timer } from "lucide-react-native";
import { Card, Txt } from "../../shared/components/UI";
import styles from "../../shared/styles";
import DashboardStatCard from "../dashboard/DashboardStatCard";
import SessionRows from "../dashboard/SessionRows";
import { formatDuration, formatTimestamp } from "./formatHistory";

export default function HistoryScreen({ summary, sessions = [], events = [], loading, error }) {
  const stats = [
    ["Monitoring time", formatDuration(summary?.total_monitoring_seconds), Clock3, "#eaf2ff", "#4a86ef"],
    ["Sessions", String(summary?.total_sessions || 0), MonitorPlay, "#fff3e4", "#f2a33b"],
    ["Drowsiness alerts", String(summary?.total_alerts || 0), Bell, "#e5f8f2", "#2cbfae"],
    ["Avg. duration", formatDuration(summary?.average_session_seconds), Timer, "#f0edff", "#8a72df"],
  ];

  return (
    <View style={{ width: "100%" }}>
      <Txt style={styles.heading}>Lịch sử giám sát</Txt>
      <Txt style={[styles.muted, { marginBottom: 16 }]}>Các phiên và sự kiện được lưu cho tài khoản của bạn.</Txt>
      {error ? <Txt style={{ color: "#c63f4b", marginBottom: 12 }}>{error}</Txt> : null}
      {loading ? <ActivityIndicator color="#3d82f6" style={{ marginBottom: 14 }} /> : null}

      <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between" }}>
        {stats.map(([label, value, icon, tint, iconColor]) => (
          <DashboardStatCard key={label} label={label} value={value} icon={icon} tint={tint} iconColor={iconColor} note="Saved" width="48.5%" />
        ))}
      </View>

      <Card title="Các phiên gần đây" subtitle="Thời lượng và số cảnh báo trong từng phiên.">
        <SessionRows sessions={sessions} />
      </Card>

      <Card title="Sự kiện phát hiện gần đây" subtitle="Mỗi lần ghi nhận là một đợt mắt nhắm liên tục đạt ngưỡng 2 giây.">
        {events.length ? events.map((event) => (
          <View key={event.id} style={styles.session}>
            <View style={{ width: 32, height: 32, borderRadius: 11, backgroundColor: "#fff3e4", alignItems: "center", justifyContent: "center" }}>
              <Bell size={16} color="#e89b32" />
            </View>
            <View style={{ flex: 1 }}>
              <Txt style={{ fontSize: 12, fontWeight: "600" }}>Mắt nhắm kéo dài</Txt>
              <Txt style={styles.muted}>{formatTimestamp(event.occurred_at)}</Txt>
            </View>
            <Txt style={{ color: "#71819a", fontSize: 10 }}>{Math.round(event.confidence * 100)}% conf.</Txt>
          </View>
        )) : <Txt style={[styles.muted, { marginTop: 12 }]}>Chưa ghi nhận sự kiện buồn ngủ nào.</Txt>}
      </Card>
    </View>
  );
}
