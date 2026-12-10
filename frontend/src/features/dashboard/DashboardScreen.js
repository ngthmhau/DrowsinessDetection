import { useLanguage } from "../../shared/i18n/LanguageProvider";
import { useMemo, useState } from "react";
import { LinearGradient } from "expo-linear-gradient";
import { ActivityIndicator, TouchableOpacity, View, StyleSheet } from "react-native";
import { ArrowRight, Bell, ChartColumnIncreasing, Clock3, Coffee, Info, MonitorPlay, Timer } from "lucide-react-native";
import { C } from "../../shared/theme";
import styles from "../../shared/styles";
import { Button, Card, Txt } from "../../shared/components/UI";
import SessionRows from "./SessionRows";
import DashboardHero from "./DashboardHero";
import DashboardStatCard from "./DashboardStatCard";
import WeeklyAlertsChart from "./WeeklyAlertsChart";
import { formatDuration } from "../history/formatHistory";

export default function Dashboard({
  goLive,
  setPage,
  layout,
  seconds,
  isBreakActive,
  toggleBreak,
  historySummary,
  recentSessions = [],
  historyLoading = false,
  historyError = "",
}) {
  const { t, locale } = useLanguage();
  const { wide } = layout;
  const [period, setPeriod] = useState("This week");
  const breakTime = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  const summary = historySummary || {};
  const hours = useMemo(() => {
    const byHour = new Map((summary.alerts_by_hour || []).map((row) => [row._id, row.count]));
    return Array.from({ length: 24 }, (_, hour) => ({ hour, count: byHour.get(hour) || 0 }));
  }, [summary.alerts_by_hour]);
  const maxHourCount = Math.max(1, ...hours.map((item) => item.count));
  const peak = hours.reduce((best, item) => item.count > best.count ? item : best, { hour: 0, count: 0 });
  const stats = [
    { label: "Total monitoring time", value: formatDuration(summary.total_monitoring_seconds, locale), note: "Saved sessions", icon: Clock3, tint: "#eaf2ff", iconColor: "#4a86ef" },
    { label: "Drowsiness alerts", value: String(summary.total_alerts || 0), note: "Saved events", icon: Bell, tint: "#e5f8f2", iconColor: "#2cbfae" },
    { label: "Monitoring sessions", value: String(summary.total_sessions || 0), note: "Your account", icon: MonitorPlay, tint: "#fff3e4", iconColor: "#f2a33b" },
    { label: "Avg. session duration", value: formatDuration(summary.average_session_seconds, locale), note: "Saved sessions", icon: Timer, tint: "#f0edff", iconColor: "#8a72df" },
  ];

  return (
    <View style={local.screen}>
      <View style={local.header}>
        <View>
          <Txt style={local.eyebrow}>SLEEPALERT / OVERVIEW</Txt>
          <Txt style={local.title}>Dashboard</Txt>
          <Txt style={local.subtitle}>Your real monitoring sessions and drowsiness events</Txt>
        </View>
      </View>

      {historyError ? (
        <View style={local.historyNotice}>
          <Info size={15} color="#b65d22" />
          <Txt style={local.historyNoticeText}>Không tải được lịch sử từ Backend: {historyError}</Txt>
        </View>
      ) : historyLoading ? (
        <View style={local.loadingRow}><ActivityIndicator size="small" color={C.primary} /><Txt style={local.loadingText}>Đang tải lịch sử đã lưu…</Txt></View>
      ) : null}

      <DashboardHero onStart={goLive} wide={wide} />

      <View style={local.statsGrid}>
        {stats.map((item, index) => (
          <DashboardStatCard
            key={item.label}
            {...item}
            width={wide ? "23.8%" : "48.5%"}
            featured={index === 0}
          />
        ))}
      </View>

      <WeeklyAlertsChart
        period={period}
        onPeriodChange={setPeriod}
        records={summary.alerts_by_day || []}
      />

      <Card title="Alert activity by hour" subtitle="Saved drowsiness events · UTC">
        <View style={local.peakSummary}>
          <View style={local.peakIcon}>
            <ChartColumnIncreasing size={18} color="#e89b32" strokeWidth={2.1} />
          </View>
          <View style={{ flex: 1 }}>
            <Txt style={local.peakTitle}>Highest activity</Txt>
            <Txt style={local.peakTime}>{peak.count ? `${String(peak.hour).padStart(2, "0")}:00 UTC` : "No alerts recorded yet"}</Txt>
          </View>
          <Txt style={local.countTag}>{peak.count} events</Txt>
        </View>
        <View style={local.peakBars}>
          {hours.map(({ hour, count }) => (
            <LinearGradient
              key={hour}
              colors={count === peak.count && count > 0 ? ["#f3a73e", "#ffd394"] : ["#76cdbd", "#d1f1e8"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 0, y: 1 }}
              style={[local.peakBar, { height: count ? Math.max(4, (count / maxHourCount) * 88) : 2 }]}
            />
          ))}
        </View>
        <View style={local.peakAxis}>
          <Txt style={styles.axis}>00:00</Txt><Txt style={styles.axis}>06:00</Txt><Txt style={styles.axis}>12:00</Txt><Txt style={styles.axis}>18:00</Txt><Txt style={styles.axis}>23:00</Txt>
        </View>
      </Card>

      <Card title="Recent monitoring sessions" subtitle="Saved from your account">
        <SessionRows sessions={recentSessions.slice(0, 5)} />
        <TouchableOpacity
          accessibilityRole="button"
          onPress={() => setPage("History")}
          style={local.viewAllButton}
        >
          <Txt style={local.viewAllText}>View all history</Txt>
          <ArrowRight size={15} color={C.primary} />
        </TouchableOpacity>
      </Card>

      <Card title="Smart break reminder" subtitle="A short pause can help reduce eye strain.">
        <View style={local.breakRow}>
          <View style={local.breakIcon}><Coffee size={20} color="#e89b32" strokeWidth={2} /></View>
          <View style={{ flex: 1 }}>
            <Txt style={local.breakTitle}>{isBreakActive ? "Break in progress" : "Take a five-minute break"}</Txt>
            <Txt style={styles.muted}>{isBreakActive ? `Time remaining · ${breakTime}` : "Rest your eyes and reset your focus."}</Txt>
          </View>
        </View>
        <Button secondary onPress={toggleBreak} style={{ alignSelf: "flex-start", marginTop: 14 }}>
          {isBreakActive ? `Cancel break · ${breakTime}` : "Start a microbreak"}
        </Button>
      </Card>
    </View>
  );
}

const local = StyleSheet.create({
  screen: { width: "100%" },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 16 },
  eyebrow: { color: "#7a8ca6", fontSize: 10, letterSpacing: 2, marginBottom: 5, fontWeight: "600" },
  title: { color: C.dark, fontSize: 30, lineHeight: 37, fontWeight: "800" },
  subtitle: { color: "#64748b", fontSize: 13, marginTop: 3 },
  historyNotice: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: "#fff5e8", borderWidth: 1, borderColor: "#f5dfc3", borderRadius: 13, paddingHorizontal: 13, paddingVertical: 10, marginBottom: 16 },
  historyNoticeText: { flex: 1, color: "#94612d", fontSize: 10, lineHeight: 15 },
  loadingRow: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 14 },
  loadingText: { color: "#71819a", fontSize: 10 },
  statsGrid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", marginBottom: 5 },
  peakSummary: { flexDirection: "row", alignItems: "center", gap: 12, padding: 13, backgroundColor: "#fff8ee", borderRadius: 15 },
  peakIcon: { width: 42, height: 42, borderRadius: 14, backgroundColor: "#ffefd7", alignItems: "center", justifyContent: "center" },
  peakTitle: { color: "#6d7890", fontSize: 10 },
  peakTime: { color: "#a85e14", fontSize: 18, fontWeight: "800", marginTop: 2 },
  countTag: { color: "#b77b2a", fontSize: 9, fontWeight: "700", backgroundColor: "#ffefd7", borderRadius: 10, paddingHorizontal: 9, paddingVertical: 6 },
  peakBars: { height: 96, flexDirection: "row", alignItems: "flex-end", gap: 3, marginTop: 16, paddingHorizontal: 5, paddingTop: 5, backgroundColor: "#f7f9fc", borderRadius: 13 },
  peakBar: { flex: 1, borderTopLeftRadius: 5, borderTopRightRadius: 5 },
  peakAxis: { flexDirection: "row", justifyContent: "space-between", marginTop: 7 },
  viewAllButton: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7, alignSelf: "flex-start", marginTop: 12, paddingHorizontal: 12, paddingVertical: 9, borderRadius: 11, backgroundColor: "#eaf2ff" },
  viewAllText: { color: C.primary, fontSize: 11, fontWeight: "700" },
  breakRow: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 10 },
  breakIcon: { width: 44, height: 44, borderRadius: 15, backgroundColor: "#fff3e4", alignItems: "center", justifyContent: "center" },
  breakTitle: { color: C.dark, fontSize: 13, fontWeight: "700", marginBottom: 3 },
});
