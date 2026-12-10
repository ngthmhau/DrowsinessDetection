import { useLanguage } from "../../shared/i18n/LanguageProvider";
import { ActivityIndicator, View } from "react-native";
import { Bell, Clock3, MonitorPlay, Timer } from "lucide-react-native";
import { Button, Card, Txt } from "../../shared/components/UI";
import styles from "../../shared/styles";
import DashboardStatCard from "../dashboard/DashboardStatCard";
import SessionAccordion from "./SessionAccordion";
import HistoryPagination from "./HistoryPagination";
import { useSessionPage } from "./useSessionPage";
import { formatDuration, formatPreciseDuration, formatTimestamp } from "./formatHistory";

export default function HistoryScreen({ summary, apiUrl, token, loading, error }) {
  const { t, locale } = useLanguage();
  const pagination = useSessionPage(apiUrl, token, summary);
  const stats = [
    ["Monitoring time", formatDuration(summary?.total_monitoring_seconds, locale), Clock3, "#eaf2ff", "#4a86ef"],
    ["Sessions", String(summary?.total_sessions || 0), MonitorPlay, "#fff3e4", "#f2a33b"],
    ["Drowsiness alerts", String(summary?.total_alerts || 0), Bell, "#e5f8f2", "#2cbfae"],
    ["Avg. duration", formatDuration(summary?.average_session_seconds, locale), Timer, "#f0edff", "#8a72df"],
  ];

  return (
    <View style={{ width: "100%" }}>
      <Txt style={styles.heading}>Lịch sử giám sát</Txt>
      <Txt style={[styles.muted, { marginBottom: 16 }]}></Txt>
      {error ? <Txt style={{ color: "#c63f4b", marginBottom: 12 }}>{error}</Txt> : null}
      {loading ? <ActivityIndicator color="#3d82f6" style={{ marginBottom: 14 }} /> : null}

      {/* <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between" }}>
        {stats.map(([label, value, icon, tint, iconColor]) => (
          <DashboardStatCard key={label} label={label} value={value} icon={icon} tint={tint} iconColor={iconColor} note="Saved" width="48.5%" />
        ))}
      </View> */}

      <Card title="Các phiên gần đây" subtitle="Lịch sử giám sát hoạt động của bạn" style={{ paddingHorizontal: 12, paddingTop: 14, paddingBottom: 6, borderColor: "#e1e2e5", shadowOpacity: 0, elevation: 0 }}>
        {pagination.loading ? <ActivityIndicator color="#3d82f6" style={{ marginVertical: 24 }} /> : pagination.error ? <View style={{ paddingVertical: 16, gap: 12 }}>
          <Txt style={{ color: "#c63f4b" }}>{pagination.error}</Txt>
          <Button secondary onPress={pagination.retry}>Thử lại</Button>
        </View> : <SessionAccordion key={pagination.page + "-" + pagination.pageSize} sessions={pagination.sessions} />}
        <HistoryPagination {...pagination} />
      </Card>
    </View>
  );
}
