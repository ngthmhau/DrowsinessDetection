import { pageTypography, blockTypography } from "../../shared/typography";
import { useState } from "react";
import { ActivityIndicator, TouchableOpacity, View, StyleSheet } from "react-native";
import { ArrowRight, Coffee, Info } from "lucide-react-native";
import { C } from "../../shared/theme";
import styles from "../../shared/styles";
import { Card, Txt } from "../../shared/components/UI";
import SessionAccordion from "../history/SessionAccordion";
import DashboardHero from "./DashboardHero";
import MonitoringSummaryCards from "./MonitoringSummaryCards";
import WeeklyAlertsChart from "./WeeklyAlertsChart";
import HourlyAnalysisCard from "./HourlyAnalysisCard";

export default function Dashboard({
  goLive,
  setPage,
  layout,
  historySummary,
  recentSessions = [],
  historyLoading = false,
  historyError = "",
}) {
  const { wide } = layout;
  const [period, setPeriod] = useState("This week");
  const summary = historySummary || {};

  return (
    <View style={local.screen}>
      <View style={local.header}>
        <View>
          {/* <Txt style={local.eyebrow}>SLEEPALERT / OVERVIEW</Txt> */}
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

      <MonitoringSummaryCards summary={summary} />

      <WeeklyAlertsChart
        period={period}
        onPeriodChange={setPeriod}
        records={summary.alerts_by_day || []}
      />

      <HourlyAnalysisCard records={summary.alerts_by_hour || []} />

      <Card title="Các phiên gần đây" subtitle="Lịch sử giám sát hoạt động của bạn" style={{ paddingHorizontal: 12, paddingTop: 14, paddingBottom: 12, borderColor: "#e1e2e5", shadowOpacity: 0, elevation: 0 }}>
        <SessionAccordion sessions={recentSessions.slice(0, 5)} />
        <TouchableOpacity
          accessibilityRole="button"
          onPress={() => setPage("History")}
          style={local.viewAllButton}
        >
          <Txt style={local.viewAllText}>View all history</Txt>
          <ArrowRight size={15} color={C.primary} />
        </TouchableOpacity>
      </Card>

      <View style={local.breakNotice}>
        <View style={local.breakHeading}>
          <Coffee size={20} color="#4785ff" strokeWidth={1.8} />
          <Txt style={local.breakTitle}>Nhắc nghỉ ngơi</Txt>
        </View>
        <Txt style={local.breakDescription}>Hãy nghỉ ngơi khi có dấu hiệu buồn ngủ. Nếu đang lái xe, hãy dừng tại nơi an toàn.</Txt>
        <TouchableOpacity accessibilityRole="button" onPress={() => setPage("Rest")} style={local.viewAllButton}>
          <Coffee size={16} color={C.primary} />
          <Txt style={local.viewAllText}>Nghỉ ngơi</Txt>
          <ArrowRight size={15} color={C.primary} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const local = StyleSheet.create({
  screen: { width: "100%" },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 16 },
  eyebrow: { color: "#7a8ca6", fontSize: 10, letterSpacing: 2, marginBottom: 5, fontWeight: "600" },
  title: pageTypography.title,
  subtitle: pageTypography.subtitle,
  historyNotice: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: "#fff5e8", borderWidth: 1, borderColor: "#f5dfc3", borderRadius: 13, paddingHorizontal: 13, paddingVertical: 10, marginBottom: 16 },
  historyNoticeText: { ...blockTypography.caption, flex: 1, color: "#94612d" },
  loadingRow: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 14 },
  loadingText: { ...blockTypography.muted },
  viewAllButton: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7, alignSelf: "flex-start", marginTop: 12, paddingHorizontal: 12, paddingVertical: 9, borderRadius: 11, backgroundColor: "#eaf2ff" },
  viewAllText: { ...blockTypography.label, color: C.primary },
  breakNotice: { backgroundColor: "#e8f2ff", borderRadius: 18, padding: 16, marginBottom: 16 },
  breakHeading: { flexDirection: "row", alignItems: "center", gap: 10 },
  breakTitle: { ...blockTypography.title },
  breakDescription: { ...blockTypography.body, marginTop: 7 },
});
