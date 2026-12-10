import { useMemo, useState } from "react";
import { ActivityIndicator, StyleSheet, View, useWindowDimensions } from "react-native";
import { Bell, Clock3, MonitorPlay, Timer } from "lucide-react-native";
import { Button, Card, Txt } from "../../shared/components/UI";
import { useLanguage } from "../../shared/i18n/LanguageProvider";
import { C } from "../../shared/theme";
import styles from "../../shared/styles";
import DashboardStatCard from "../dashboard/DashboardStatCard";
import WeeklyAlertsChart from "../dashboard/WeeklyAlertsChart";
import { formatPreciseDuration } from "../history/formatHistory";
import { buildReport } from "./reportData";

export default function ReportingScreen({ summary, loading = false, error = "", onRefresh, onStart }) {
  const { locale, t } = useLanguage();
  const { width } = useWindowDimensions();
  const [period, setPeriod] = useState("This week");
  const report = useMemo(() => buildReport(summary), [summary]);
  const stats = [
    ["Tổng số phiên", report.totalSessions, MonitorPlay, "#fff3e4", "#f2a33b", "Gồm phiên đang mở"],
    ["Thời gian giám sát", formatPreciseDuration(summary?.total_monitoring_seconds, locale), Clock3, "#eaf2ff", "#4a86ef", "Phiên đã kết thúc"],
    ["Số đợt cảnh báo", report.totalAlerts, Bell, "#e5f8f2", "#2cbfae", "Sự kiện đã lưu"],
    ["Thời lượng trung bình", formatPreciseDuration(summary?.average_session_seconds, locale), Timer, "#f0edff", "#8a72df", "Phiên đã kết thúc"],
  ];
  const maxHour = Math.max(1, ...report.hours.map(row => row.count));
  const peakHours = report.peakHours.map(hour => `${String(hour).padStart(2, "0")}:00`).join(", ");

  return (
    <View style={{ width: "100%" }}>
      <View style={local.header}>
        <View style={{ flex: 1 }}>
          <Txt style={styles.heading}>Báo cáo</Txt>
          <Txt style={styles.muted}>Tổng hợp các phiên và cảnh báo đã lưu của tài khoản bạn.</Txt>
        </View>
        <Button secondary onPress={onRefresh}>Làm mới</Button>
      </View>
      {loading && <ActivityIndicator accessibilityLabel={t("Đang tải báo cáo")} color={C.primary} style={{ marginBottom: 14 }} />}
      {error ? <Card title="Không tải được báo cáo">
        <Txt style={{ color: C.red }}>{error}</Txt>
        <Txt style={styles.muted}>Bấm Làm mới để thử lại. Dữ liệu đang hiển thị có thể chưa cập nhật.</Txt>
      </Card> : null}
      {!loading && !error && report.empty ? <Card title="Chưa có dữ liệu báo cáo">
        <Txt style={[styles.muted, { marginVertical: 12 }]}>Hoàn thành một phiên giám sát để xem thống kê tại đây.</Txt>
        <Button onPress={onStart}>Bắt đầu giám sát</Button>
      </Card> : null}
      {!report.empty && <>
        <Txt style={local.section}>Tổng quan từ trước đến nay</Txt>
        <View style={local.grid}>
          {stats.map(([label, value, icon, tint, iconColor, note]) => <DashboardStatCard
            key={label} label={label} value={String(value)} icon={icon} tint={tint} iconColor={iconColor}
            note={note} width={width >= 1100 ? "23.8%" : "48.5%"} />)}
        </View>
        <WeeklyAlertsChart period={period} onPeriodChange={setPeriodChange} records={summary?.alerts_by_day || []}
          title="Cảnh báo theo ngày" subtitle="Số đợt đã lưu trong khoảng thời gian được chọn · UTC"
          periodLabels={{ "This week": "7 ngày gần đây", "30 days": "30 ngày gần đây" }} />
        <Card title="So sánh 7 ngày gần đây" subtitle="So với 7 ngày liền trước · UTC">
          <View style={local.comparison}>
            <View><Txt style={styles.muted}>7 ngày gần đây</Txt><Txt style={local.number}>{report.currentWeek}</Txt></View>
            <View><Txt style={styles.muted}>7 ngày trước đó</Txt><Txt style={local.number}>{report.previousWeek}</Txt></View>
            <View><Txt style={styles.muted}>Chênh lệch số đợt</Txt><Txt style={local.number}>{report.change > 0 ? "+" : ""}{report.change}</Txt></View>
          </View>
          <Txt style={styles.muted}>Số đợt cảnh báo phụ thuộc thời gian giám sát; giảm số đợt chưa đủ để kết luận ít buồn ngủ hơn.</Txt>
        </Card>
        <Card title="Phân bố cảnh báo theo giờ" subtitle="Tất cả sự kiện đã lưu · UTC">
          {report.peakHours.length ? <>
            <Txt style={{ marginVertical: 12 }}>{t("Giờ có nhiều cảnh báo nhất")}: {peakHours} UTC</Txt>
            <View style={local.hourChart}>
              {report.hours.map(({ hour, count }) => <View key={hour} style={local.hourColumn}
                accessible accessibilityLabel={`${String(hour).padStart(2, "0")}:00 UTC: ${count} ${t("đợt")}`}>
                <Txt style={local.count}>{count || ""}</Txt>
                <View style={local.track}><View style={{ width: "80%", height: count ? Math.max(3, count / maxHour * 110) : 2,
                  borderRadius: 4, backgroundColor: report.peakHours.includes(hour) ? C.primary : "#9ad8cb" }} /></View>
                <Txt style={local.hourLabel}>{hour % 3 === 0 ? String(hour).padStart(2, "0") : ""}</Txt>
              </View>)}
            </View>
          </> : <Txt style={[styles.muted, { marginVertical: 12 }]}>Chưa ghi nhận cảnh báo; biểu đồ sẽ xuất hiện khi có sự kiện.</Txt>}
          <Txt style={styles.muted}>UTC+7: cộng 7 giờ vào giờ trên biểu đồ.</Txt>
        </Card>
      </>}
    </View>
  );

  function setPeriodChange(next) { setPeriod(next); }
}

const local = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", gap: 14, marginBottom: 20 },
  section: { fontSize: 15, fontWeight: "700", marginBottom: 12 },
  grid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", marginBottom: 5 },
  comparison: { flexDirection: "row", flexWrap: "wrap", gap: 25, marginVertical: 16 },
  number: { fontSize: 25, fontWeight: "700", color: C.dark, marginTop: 6 },
  hourChart: { flexDirection: "row", marginBottom: 12 },
  hourColumn: { flex: 1, alignItems: "center", minWidth: 0 },
  track: { height: 115, width: "100%", alignItems: "center", justifyContent: "flex-end" },
  count: { fontSize: 8, color: C.muted, height: 15 },
  hourLabel: { fontSize: 9, color: C.muted, marginTop: 7, minHeight: 15 },
});
