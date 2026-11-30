import { Bell, CircleCheck } from "lucide-react-native";
import { View } from "react-native";
import { Txt } from "../../shared/components/UI";
import styles from "../../shared/styles";
import { formatDuration, formatTimestamp } from "../history/formatHistory";

export default function SessionRows({ sessions = [] }) {
  if (!sessions.length) {
    return <Txt style={[styles.muted, { marginTop: 12 }]}>Chưa có phiên giám sát nào được lưu.</Txt>;
  }

  return sessions.map((session) => {
    const hasAlerts = session.alert_count > 0;
    const Icon = hasAlerts ? Bell : CircleCheck;
    const tint = hasAlerts ? "#fff3e4" : "#e5f8f2";
    const color = hasAlerts ? "#e89b32" : "#2cbfae";
    const status = session.status === "active"
      ? "Đang giám sát"
      : session.status === "interrupted"
        ? "Bị gián đoạn"
        : "Đã hoàn tất";

    return (
      <View key={session.id} style={styles.session}>
        <View style={{ width: 32, height: 32, borderRadius: 11, backgroundColor: tint, alignItems: "center", justifyContent: "center" }}>
          <Icon size={16} color={color} strokeWidth={2.2} />
        </View>
        <View style={{ flex: 1 }}>
          <Txt style={{ fontSize: 12, fontWeight: "600" }}>Phiên giám sát · {formatTimestamp(session.started_at)}</Txt>
          <Txt style={styles.muted}>{status} · {formatDuration(session.duration_seconds)}</Txt>
        </View>
        <Txt style={{ color: hasAlerts ? "#a85e14" : "#71819a", fontSize: 11, fontWeight: "700" }}>
          {session.alert_count} cảnh báo
        </Txt>
      </View>
    );
  });
}
