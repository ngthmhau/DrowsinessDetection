import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Modal, Pressable, StyleSheet, TextInput, View } from "react-native";
import { CalendarDays, RefreshCw, X } from "lucide-react-native";
import { Button, Card, Txt } from "../../shared/components/UI";
import { useLanguage } from "../../shared/i18n/LanguageProvider";
import { pageTypography, blockTypography } from "../../shared/typography";
import { C } from "../../shared/theme";
import WeeklyAlertsChart from "../dashboard/WeeklyAlertsChart";
import HourlyAnalysisCard from "../dashboard/HourlyAnalysisCard";
import { createHistoryApi } from "../history/historyApi";
import { displayReportDate, modeDistribution, parseReportDate, presetRange, vietnamToday } from "./reportPeriodData";

export default function ReportingScreen({ apiUrl, token, summary, onRefresh, onStart, onViewHistory }) {
  const { t, locale } = useLanguage();
  const [preset, setPreset] = useState("30");
  const [range, setRange] = useState(() => presetRange("30"));
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);
  const [customVisible, setCustomVisible] = useState(false);
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");
  const [dateError, setDateError] = useState("");
  const query = `${apiUrl}\n${token}\n${range.start}\n${range.end}`;
  const data = result?.query === query ? result.data : null;
  const modes = useMemo(() => modeDistribution(data?.modes), [data]);

  useEffect(() => {
    if (!token) return undefined;
    let active = true;
    setLoading(true); setError("");
    createHistoryApi(apiUrl, token).loadReport(range.start, range.end)
      .then(value => { if (active) setResult({ query, data: value }); })
      .catch(cause => { if (active) setError(cause.message || "Không tải được báo cáo"); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [query, revision, summary]);

  const choosePreset = value => { setPreset(value); setRange(presetRange(value)); };
  const openCustom = () => {
    setCustomStart(displayReportDate(range.start || data?.start_date || range.end));
    setCustomEnd(displayReportDate(range.end)); setDateError(""); setCustomVisible(true);
  };
  const applyCustom = () => {
    const start = parseReportDate(customStart), end = parseReportDate(customEnd);
    if (!start || !end || start < "1970-01-01" || start > end || end > vietnamToday()) {
      setDateError("Nhập ngày hợp lệ theo DD/MM/YYYY; ngày kết thúc không trước ngày bắt đầu hoặc sau hôm nay."); return;
    }
    setPreset("custom"); setRange({ start, end }); setCustomVisible(false);
  };
  const change = data?.change;
  const changeColor = change > 0 ? C.red : change < 0 ? C.green : C.muted;
  const days = data ? Math.round((Date.parse(data.end_date) - Date.parse(data.start_date)) / 86400000) + 1 : 0;
  const pending = loading || (!data && !error);

  return <View style={s.screen}>
    <View style={s.header}>
      <View style={{ flex: 1 }}>
        <Txt style={s.heading}>Báo cáo</Txt>
        <Txt style={s.description}>Phân tích và đánh giá hoạt động giám sát của bạn.</Txt>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel={t("Làm mới")} onPress={() => { setRevision(value => value + 1); onRefresh?.(); }} style={s.refresh}>
        <RefreshCw size={18} color={C.primary} />
      </Pressable>
    </View>

    <View style={s.card}>
      <Txt style={s.title}>Khoảng thời gian báo cáo</Txt>
      <View style={s.rangeRow}>
        <View style={s.rangeDisplay}>
          <CalendarDays size={16} color={C.primary} />
          <Txt translate={false} style={s.rangeText}>{range.start || data?.start_date
            ? `${displayReportDate(range.start || data.start_date)} – ${displayReportDate(range.end)}` : t("Tất cả")}</Txt>
        </View>
        <Pressable accessibilityRole="button" onPress={openCustom} style={[s.preset, preset === "custom" && s.selected]}>
          <Txt style={[s.presetText, { color: C.primary }]}>Tùy chỉnh</Txt>
        </Pressable>
      </View>
      <View style={s.presets}>
        {[["7", "7 ngày"], ["30", "30 ngày"], ["all", "Tất cả"]].map(([value, label]) =>
          <Pressable key={value} accessibilityRole="button" accessibilityState={{ selected: preset === value }}
            onPress={() => choosePreset(value)} style={[s.preset, preset === value && s.selected]}>
            <Txt style={[s.presetText, preset === value && { color: C.primary }]}>{label}</Txt>
          </Pressable>)}
      </View>
      {/* <Txt style={s.caption}>Giờ Việt Nam (UTC+7)</Txt> */}
    </View>

    {error ? <Card title="Không tải được báo cáo"><Txt style={{ color: C.red }}>{error}</Txt>
      <Button onPress={() => setRevision(value => value + 1)} style={{ marginTop: 12 }}>Thử lại</Button></Card> : null}
    {pending && <ActivityIndicator accessibilityLabel={t("Đang tải báo cáo")} color={C.primary} style={{ marginBottom: 16 }} />}

    <View style={s.summaryRow}>
      <View style={[s.card, s.stat]}><Txt style={s.label}>Cảnh báo kỳ này</Txt>
        <Txt translate={false} style={s.value}>{data ? data.current_alerts : "—"}</Txt>
        <Txt style={[s.caption, { color: changeColor }]}>{change == null ? "Tổng cảnh báo trong kỳ đã chọn" : change > 0 ? "Cao hơn kỳ trước" : change < 0 ? "Thấp hơn kỳ trước" : "Bằng kỳ trước"}</Txt>
      </View>
      <View style={[s.card, s.stat]}><Txt style={s.label}>Thay đổi cảnh báo</Txt>
        <Txt translate={false} style={[s.value, { color: changeColor }]}>{change == null ? "—" : change > 0 ? `+${change}` : change}</Txt>
        <Txt style={s.caption}>{change == null ? "Không so sánh khi chọn tất cả" : "So với kỳ liền trước cùng độ dài"}</Txt>
      </View>
    </View>

    {data && <>
      <WeeklyAlertsChart period={preset === "7" ? "This week" : "30 days"}
        onPeriodChange={value => choosePreset(value === "This week" ? "7" : "30")}
        title="Xu hướng cảnh báo theo ngày" records={data.alerts_by_day} dateRange={{ start: data.start_date, end: data.end_date }}
        subtitle={days > 30 ? "Cảnh báo trong 30 ngày cuối kỳ · Giờ Việt Nam" : "Cảnh báo trong kỳ đã chọn · Giờ Việt Nam"}
        periodLabels={{ "This week": "7 ngày", "30 days": "30 ngày" }} />
      <HourlyAnalysisCard records={data.alerts_by_hour} />

      <View style={s.card}>
        <Txt style={s.title}>Phân tích theo chế độ</Txt>
        <Txt style={s.caption}>Tỷ lệ phiên giám sát bắt đầu trong kỳ đã chọn.</Txt>
        {data.total_sessions ? modes.filter(row => row.id !== null || row.count > 0).map(row => {
          const name = row.id === "driving" ? "Lái xe" : row.id === "study" ? "Học tập / Làm việc" : "Chưa ghi nhận chế độ";
          const color = row.id === "driving" ? "#4785f1" : row.id === "study" ? "#2cbea0" : "#a0afc2";
          return <View key={row.id || "unknown"} style={s.modeRow}>
            <View style={s.modeLabels}><Txt style={s.label}>{name}</Txt>
              <Txt translate={false} style={s.percent}>{row.percent.toLocaleString(locale, { maximumFractionDigits: 1 })}%</Txt></View>
            <View style={s.track}><View style={{ width: `${row.percent}%`, height: "100%", backgroundColor: color, borderRadius: 4 }} /></View>
          </View>;
        }) : <Txt style={s.empty}>Chưa có phiên giám sát nào được lưu.</Txt>}
      </View>

      <View style={s.card}>
        <Txt style={s.title}>Chi tiết các phiên giám sát</Txt>
        <View style={[s.tableRow, s.tableHeader]}>
          <Txt style={[s.tableLabel, s.dateColumn]}>Ngày</Txt><Txt style={[s.tableLabel, s.modeColumn]}>Chế độ</Txt><Txt style={[s.tableLabel, s.countColumn]}>Cảnh báo</Txt>
        </View>
        {data.sessions.map(session => <View key={session.id} style={s.tableRow}>
          <Txt translate={false} style={[s.tableText, s.dateColumn]}>{new Date(session.started_at).toLocaleDateString(locale, { day: "2-digit", month: "2-digit", timeZone: "Asia/Ho_Chi_Minh" })}</Txt>
          <Txt style={[s.tableText, s.modeColumn]}>{session.monitoring_mode === "driving" ? "Lái xe" : session.monitoring_mode === "study" ? "Học tập / Làm việc" : "Chưa ghi nhận chế độ"}</Txt>
          <Txt translate={false} style={[s.tableText, s.countColumn]}>{session.alert_count}</Txt>
        </View>)}
        {!data.sessions.length && <Txt style={s.empty}>Chưa có phiên giám sát nào được lưu.</Txt>}
        <Txt style={s.caption}>Phiên tính theo ngày bắt đầu; cột cảnh báo là tổng cảnh báo của phiên.</Txt>
        <Pressable accessibilityRole="button" onPress={onViewHistory} style={s.historyLink}>
          <Txt style={s.linkText}>Xem toàn bộ dữ liệu →</Txt>
        </Pressable>
        {data.total_sessions === 0 && data.current_alerts === 0 && <Button onPress={onStart}>Bắt đầu giám sát</Button>}
      </View>
    </>}

    <Modal visible={customVisible} transparent animationType="fade" onRequestClose={() => setCustomVisible(false)}>
      <View style={s.backdrop}><View style={s.dialog}>
        <View style={s.dialogHeader}><Txt style={s.title}>Khoảng thời gian báo cáo</Txt>
          <Pressable accessibilityRole="button" accessibilityLabel={t("Đóng")} onPress={() => setCustomVisible(false)}><X size={21} color={C.muted}/></Pressable></View>
        <Txt style={s.label}>Từ ngày</Txt><TextInput accessibilityLabel={t("Từ ngày")} placeholder="DD/MM/YYYY" value={customStart} onChangeText={setCustomStart} style={s.input}/>
        <Txt style={s.label}>Đến ngày</Txt><TextInput accessibilityLabel={t("Đến ngày")} placeholder="DD/MM/YYYY" value={customEnd} onChangeText={setCustomEnd} style={s.input}/>
        {dateError ? <Txt accessibilityRole="alert" style={[s.caption, { color: C.red, marginBottom: 12 }]}>{dateError}</Txt> : null}
        <Button onPress={applyCustom}>Áp dụng</Button>
      </View></View>
    </Modal>
  </View>;
}

const s = StyleSheet.create({
  screen: { width: "100%" }, header: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 16 },
  heading: pageTypography.title, description: pageTypography.subtitle,
  refresh: { padding: 10, borderRadius: 12, backgroundColor: "#e5efff" },
  card: { padding: 16, backgroundColor: "white", borderRadius: 17, marginBottom: 14 },
  title: { ...blockTypography.title, marginBottom: 8 }, label: blockTypography.label,
  caption: { ...blockTypography.caption, marginTop: 5 },
  rangeRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  rangeDisplay: { flex: 1, flexDirection: "row", alignItems: "center", gap: 8, padding: 10, borderRadius: 9, backgroundColor: "#edf3fe" },
  rangeText: { ...blockTypography.label, color: "#547dae", flexShrink: 1 },
  presets: { flexDirection: "row", gap: 7, marginTop: 9 }, preset: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20, backgroundColor: "#f2f4f7" },
  selected: { backgroundColor: "#dfeeff" }, presetText: blockTypography.caption,
  summaryRow: { flexDirection: "row", gap: 12 }, stat: { flex: 1 }, value: { ...blockTypography.value, marginTop: 6 },
  modeRow: { marginTop: 13 }, modeLabels: { flexDirection: "row", justifyContent: "space-between", gap: 12 }, percent: blockTypography.section,
  track: { height: 7, borderRadius: 4, backgroundColor: "#e6edf7", overflow: "hidden", marginTop: 7 },
  tableRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: "#edf1f7" },
  tableHeader: { paddingTop: 4 }, tableLabel: blockTypography.label, tableText: blockTypography.body,
  dateColumn: { flex: 1 }, modeColumn: { flex: 2 }, countColumn: { width: 65, textAlign: "right" },
  empty: { ...blockTypography.muted, marginVertical: 14 }, historyLink: { paddingVertical: 12 }, linkText: { ...blockTypography.label, color: C.primary },
  backdrop: { flex: 1, backgroundColor: "#152d5066", padding: 20, alignItems: "center", justifyContent: "center" }, dialog: { width: "100%", maxWidth: 420, backgroundColor: "white", borderRadius: 20, padding: 20 },
  dialogHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  input: { ...blockTypography.body, fontFamily: "Inter_400Regular", borderWidth: 1, borderColor: C.border, padding: 12, borderRadius: 9, marginTop: 6, marginBottom: 14 },
});
