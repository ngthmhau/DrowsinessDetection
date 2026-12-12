import { blockTypography } from "../../shared/typography";
import { useLanguage } from "../../shared/i18n/LanguageProvider";
import { LinearGradient } from "expo-linear-gradient";
import { ChartColumnIncreasing, Info } from "lucide-react-native";
import { StyleSheet, TouchableOpacity, View, useWindowDimensions } from "react-native";
import { C } from "../../shared/theme";
import { Txt } from "../../shared/components/UI";

const periodOptions = ["This week", "30 days"];

function makeSeries(records, period, locale, dateRange) {
  const selectedDays = dateRange ? Math.round((Date.parse(dateRange.end) - Date.parse(dateRange.start)) / 86400000) + 1 : 0;
  const days = dateRange ? Math.max(1, Math.min(30, selectedDays)) : period === "This week" ? 7 : 30;
  const counts = new Map(records.map((row) => [row._id, row.count]));
  const today = dateRange ? new Date(dateRange.end + "T00:00:00Z") : new Date();
  const utcToday = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
  return Array.from({ length: days }, (_, index) => {
    const date = new Date(utcToday - (days - index - 1) * 86400000);
    const key = date.toISOString().slice(0, 10);
    const label = period === "This week"
      ? date.toLocaleDateString(locale, { weekday: "short", timeZone: "UTC" })
      : String(date.getUTCDate());
    return { label, value: counts.get(key) || 0 };
  });
}

export default function WeeklyAlertsChart({ period, onPeriodChange, records = [], title = "Weekly alert analytics", subtitle = "Recorded drowsiness events · your account", periodLabels = {}, dateRange }) {
  const { t, locale } = useLanguage();
  const { width } = useWindowDimensions();
  const compact = width < 680;
  const series = makeSeries(records, period, locale, dateRange);
  const maxValue = Math.max(1, ...series.map((point) => point.value));

  return (
    <View style={styles.card}>
      <View style={[styles.header, compact && styles.headerCompact]}>
        <View style={styles.titleRow}>
          <View style={styles.titleIcon}>
            <ChartColumnIncreasing size={18} color={C.primary} strokeWidth={2.1} />
          </View>
          <View>
            <Txt style={styles.title}>{title}</Txt>
            <Txt style={styles.subtitle}>{subtitle}</Txt>
          </View>
        </View>
        <View style={[styles.periodSwitch, compact && styles.periodSwitchCompact]}>
          {periodOptions.map((option) => {
            const active = period === option;
            return (
              <TouchableOpacity
                key={option}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={() => onPeriodChange(option)}
                style={[styles.periodButton, active && styles.periodButtonActive]}
              >
                <Txt style={[styles.periodText, active && styles.periodTextActive]}>{periodLabels[option] || option}</Txt>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <View style={styles.dataNotice}>
        <Info size={13} color="#6380a5" />
        <Txt style={styles.noticeText}>
          {records.length ? dateRange ? "Số liệu cảnh báo đã lưu · Giờ Việt Nam (UTC+7)." : "Counts come from saved detection events (UTC)." : "No detection events have been recorded yet."}
        </Txt>
      </View>

      <View style={styles.chartArea}>
        <View pointerEvents="none" style={styles.gridLines}>
          {[0, 1, 2, 3].map((line) => <View key={line} style={styles.gridLine} />)}
        </View>
        <View style={styles.columns}>
          {series.map(({ label, value }, index) => {
            const height = value === 0 ? 2 : Math.max(16, (value / maxValue) * 145);
            const strongest = value > 0 && value === maxValue;
            return (
              <View key={`${label}-${index}`} style={styles.column}>
                <Txt style={styles.valueLabel}>{value}</Txt>
                <View style={styles.barTrack}>
                  <LinearGradient
                    colors={strongest ? ["#4a86ef", "#64b8f6"] : ["#5acdb7", "#b5eedf"]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 0, y: 1 }}
                    style={[styles.bar, { height }]}
                  />
                </View>
                <Txt style={styles.axisLabel}>{label}</Txt>
              </View>
            );
          })}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: "white", borderRadius: 22, borderWidth: 1, borderColor: "#e7edf5", padding: 22, marginBottom: 17, shadowColor: "#607da5", shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.07, shadowRadius: 15, elevation: 2 },
  header: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: 16 },
  headerCompact: { flexDirection: "column" },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 11 },
  titleIcon: { width: 38, height: 38, borderRadius: 14, alignItems: "center", justifyContent: "center", backgroundColor: "#eaf2ff" },
  title: { ...blockTypography.title },
  subtitle: { ...blockTypography.muted, marginTop: 3 },
  periodSwitch: { flexDirection: "row", backgroundColor: "#f0f4fa", borderRadius: 12, padding: 3 },
  periodSwitchCompact: { alignSelf: "stretch", justifyContent: "space-between" },
  periodButton: { borderRadius: 9, paddingVertical: 7, paddingHorizontal: 12 },
  periodButtonActive: { backgroundColor: "white", shadowColor: "#526b91", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4, elevation: 1 },
  periodText: { ...blockTypography.label },
  periodTextActive: { color: C.primary },
  dataNotice: { flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "flex-start", backgroundColor: "#f4f7fc", borderRadius: 10, paddingHorizontal: 9, paddingVertical: 6, marginTop: 14 },
  noticeText: { ...blockTypography.caption },
  chartArea: { height: 204, marginTop: 10, position: "relative" },
  gridLines: { position: "absolute", top: 13, bottom: 27, left: 0, right: 0, justifyContent: "space-between" },
  gridLine: { width: "100%", height: 1, backgroundColor: "#eaf0f7" },
  columns: { flex: 1, flexDirection: "row", alignItems: "flex-end", justifyContent: "space-around", paddingHorizontal: 4 },
  column: { flex: 1, alignItems: "center", justifyContent: "flex-end", height: "100%" },
  valueLabel: { ...blockTypography.caption, marginBottom: 5 },
  barTrack: { width: "54%", minWidth: 10, height: 150, alignItems: "center", justifyContent: "flex-end" },
  bar: { width: "100%", minWidth: 2, borderTopLeftRadius: 10, borderTopRightRadius: 10 },
  axisLabel: { ...blockTypography.caption, marginTop: 8 },
});
