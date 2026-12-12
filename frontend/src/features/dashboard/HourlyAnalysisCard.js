import { blockTypography } from "../../shared/typography";
import { useMemo, useState } from "react";
import { LinearGradient } from "expo-linear-gradient";
import { Clock3, Info } from "lucide-react-native";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { Txt } from "../../shared/components/UI";
import { useLanguage } from "../../shared/i18n/LanguageProvider";
import { getVietnamHourlySeries, getHourlyAxis } from "./dashboardDisplay";

const HEIGHT = 220;
const TOOLTIP_WIDTH = 190;

export default function HourlyAnalysisCard({ records = [] }) {
  const { t } = useLanguage();
  const series = useMemo(() => getVietnamHourlySeries(records), [records]);
  const maxCount = Math.max(...series.map(row => row.count));
  const peak = maxCount ? series.find(row => row.count === maxCount) : null;
  const axis = getHourlyAxis(maxCount);
  const [width, setWidth] = useState(0);
  const [hovered, setHovered] = useState(null);
  const [selected, setSelected] = useState(null);
  const [scrollX, setScrollX] = useState(0);
  const plotWidth = Math.max(528, width - 30);
  const columnWidth = plotWidth / 24;
  const activeHour = hovered ?? selected;
  const active = activeHour === null ? null : series[activeHour];
  const visibleWidth = Math.max(TOOLTIP_WIDTH + 16, width - 30);
  const tooltipLeft = active ? Math.max(scrollX + 8, Math.min(scrollX + visibleWidth - TOOLTIP_WIDTH - 8, (active.hour + 0.5) * columnWidth - TOOLTIP_WIDTH / 2)) : 0;

  return <View style={s.card}>
    <View style={s.headingRow}>
      <View style={{ flex: 1 }}>
        <Txt style={s.title}>Phân tích cảnh báo theo khung giờ</Txt>
        <Txt style={s.subtitle}>Phân bố sự kiện đã lưu theo giờ</Txt>
      </View>
      <View style={s.periodBadge}><Txt style={s.periodText}>24 giờ</Txt></View>
    </View>

    <View style={s.peakBanner}>
      <View style={s.peakIcon}><Clock3 size={21} color="#ef911c" strokeWidth={1.8} /></View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Txt style={s.peakLabel}>Khung giờ có nhiều cảnh báo nhất</Txt>
        <Txt translate={false} style={[s.peakTime, width > 0 && width < 440 && { fontSize: 19 }]}>{peak ? peak.localRange : "—"}</Txt>
        <Txt style={s.peakTimezone}>{peak ? t("Giờ Việt Nam (UTC+7)") : t("No alerts recorded yet")}</Txt>
      </View>
      <View style={s.peakCount}>
        <Txt translate={false} style={s.countValue}>{maxCount}</Txt>
        <Txt style={s.countLabel}>Sự kiện</Txt>
      </View>
    </View>

    <Txt style={s.chartTitle}>Phân bố cảnh báo trong 24 giờ</Txt>
    {/* <Txt style={s.subtitle}>Số cảnh báo theo từng giờ trong ngày</Txt> */}
    <View style={s.legend}>
      <View style={s.legendItem}><View style={[s.dot, { backgroundColor: "#6599f5" }]} /><Txt style={s.legendText}>Số cảnh báo</Txt></View>
      <View style={s.legendItem}><View style={[s.dot, { backgroundColor: "#f4ac52" }]} /><Txt style={s.legendText}>Cao điểm</Txt></View>
    </View>

    <View style={s.chart} onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}>
      <View style={s.yAxis}>
        {axis.ticks.map(tick => <Txt key={tick} translate={false} style={[s.yLabel, { top: (1 - tick / axis.max) * HEIGHT }]}>{tick}</Txt>)}
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={width > 0 && width < 558} style={{ flex: 1 }}
        onScroll={({ nativeEvent }) => setScrollX(nativeEvent.contentOffset.x)} scrollEventThrottle={16}>
        <View style={{ width: plotWidth, height: HEIGHT + 52 }}>
          <View pointerEvents="none" style={s.grid}>
            {axis.ticks.map(tick => <View key={tick} style={[s.gridLine, { top: (1 - tick / axis.max) * HEIGHT }]} />)}
          </View>
          <View style={s.columns}>
            {series.map(row => {
              const peakHour = row.count > 0 && row.count === maxCount;
              const focused = activeHour === row.hour;
              const colors = peakHour ? ["#ed9b37", "#ffd69b"] : focused ? ["#3977ea", "#78aaff"] : ["#568cf0", "#a3c9ff"];
              return <View key={row.hour} style={{ width: columnWidth }}>
                <Pressable
                  onHoverIn={() => setHovered(row.hour)} onHoverOut={() => setHovered(null)}
                  onFocus={() => setHovered(row.hour)} onBlur={() => setHovered(null)}
                  onPress={() => setSelected(value => value === row.hour ? null : row.hour)}
                  accessibilityRole="button" accessibilityState={{ selected: focused }}
                  accessibilityLabel={`${row.localRange} ${t("Giờ Việt Nam (UTC+7)")}, ${row.count} ${t("sự kiện")}`}
                  style={[s.column, focused && s.columnFocused]}>
                  {row.count ? <LinearGradient colors={colors} start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 1 }}
                    style={[s.bar, { height: row.count / axis.max * HEIGHT }]} /> : <View style={s.zero} />}
                </Pressable>
                <Txt translate={false} style={[s.xLabel, peakHour && { color: "#d68b24", fontWeight: "600" }]}>
                  {row.hour % 2 === 0 || row.hour === 23 || peakHour ? String(row.hour).padStart(2, "0") + "h" : ""}
                </Txt>
              </View>;
            })}
          </View>
          {active && <View pointerEvents="none" style={[s.tooltip, { left: tooltipLeft }]}>
            <Txt translate={false} style={s.tooltipTitle}>{active.localRange}</Txt>
            <Txt style={s.tooltipCount}>{active.count} {t("sự kiện")}</Txt>
            <Txt style={s.tooltipLocal}>{t("Giờ Việt Nam (UTC+7)")}</Txt>
          </View>}
        </View>
      </ScrollView>
    </View>
    <View style={s.hint}>
      <Info size={14} color="#5b91f7" />
      <Txt style={s.hintText}>Di chuột hoặc chạm vào cột để xem số lượng cảnh báo.</Txt>
    </View>
    {width > 0 && width < 558 && <Txt style={s.scrollHint}>Vuốt ngang để xem đủ 24 giờ.</Txt>}
  </View>;
}

const s = StyleSheet.create({
  card: { backgroundColor: "white", borderRadius: 20, padding: 16, marginBottom: 16 },
  headingRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  title: { ...blockTypography.title },
  subtitle: { ...blockTypography.muted, marginTop: 5 },
  periodBadge: { borderRadius: 20, paddingHorizontal: 8, paddingVertical: 3, backgroundColor: "#e4f0ff" },
  periodText: { ...blockTypography.caption, color: "#3f88ff" },
  peakBanner: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: "#fff7ec", borderRadius: 15, padding: 12, marginTop: 14 },
  peakIcon: { width: 42, height: 42, borderRadius: 12, backgroundColor: "#ffebcd", alignItems: "center", justifyContent: "center" },
  peakLabel: { ...blockTypography.label, color: "#cb7a16" },
  peakTime: { ...blockTypography.value, marginTop: 3 },
  peakTimezone: { ...blockTypography.caption, marginTop: 2 },
  peakCount: { alignItems: "flex-end", gap: 3 },
  countValue: { ...blockTypography.value, color: "#e78d24" },
  countLabel: { ...blockTypography.caption, color: "#ce8a3b" },
  chartTitle: { ...blockTypography.title, marginTop: 19 },
  legend: { flexDirection: "row", gap: 16, marginTop: 13, marginBottom: 20 },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { ...blockTypography.caption },
  chart: { flexDirection: "row", height: HEIGHT + 52 },
  yAxis: { width: 30, height: HEIGHT + 18 },
  yLabel: { ...blockTypography.caption, position: "absolute", left: 0, right: 8, marginTop: -1, textAlign: "right" },
  grid: { position: "absolute", top: 8, left: 0, right: 0, height: HEIGHT },
  gridLine: { position: "absolute", left: 0, right: 0, borderBottomWidth: 1, borderStyle: "dashed", borderColor: "#edf1f7" },
  columns: { flexDirection: "row", marginTop: 8 },
  column: { height: HEIGHT, alignItems: "center", justifyContent: "flex-end", borderRadius: 5 },
  columnFocused: { backgroundColor: "#f1f6ff" },
  bar: { width: "66%", borderTopLeftRadius: 6, borderTopRightRadius: 6, borderBottomLeftRadius: 2, borderBottomRightRadius: 2 },
  zero: { width: "56%", height: 2, borderRadius: 2, backgroundColor: "#e7eef9" },
  xLabel: { ...blockTypography.caption, minHeight: 16, textAlign: "center", marginTop: 7 },
  tooltip: { position: "absolute", top: 14, width: TOOLTIP_WIDTH, borderRadius: 11, paddingHorizontal: 11, paddingVertical: 9, backgroundColor: "#1a3458", zIndex: 5, shadowColor: "#243c5d", shadowOpacity: 0.12, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 4 },
  tooltipTitle: { ...blockTypography.label, color: "white" },
  tooltipCount: { ...blockTypography.caption, color: "#dbe9ff", marginTop: 2 },
  tooltipLocal: { ...blockTypography.caption, color: "#acbfdc", marginTop: 2 },
  hint: { flexDirection: "row", alignItems: "center", gap: 7, marginTop: 12 },
  hintText: { ...blockTypography.caption, flex: 1 },
  scrollHint: { ...blockTypography.caption, marginTop: 4, marginLeft: 21 },
});
