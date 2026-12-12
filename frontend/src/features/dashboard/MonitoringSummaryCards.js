import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Bell, Clock3, MonitorPlay, Timer } from "lucide-react-native";
import { useLanguage } from "../../shared/i18n/LanguageProvider";
import DashboardStatCard from "./DashboardStatCard";
import { getMonitoringSummaryStats } from "./dashboardDisplay";

const icons = [Clock3, Bell, MonitorPlay, Timer];
const colors = ["#4a86ef", "#2cbfae", "#f2a33b", "#8a72df"];

// Both overview and reports read the same all-time summary fields and labels.
export default function MonitoringSummaryCards({ summary }) {
  const { locale } = useLanguage();
  const [columns, setColumns] = useState(2);
  const stats = getMonitoringSummaryStats(summary, locale);
  return <View style={s.grid} onLayout={({ nativeEvent }) => setColumns(nativeEvent.layout.width >= 700 ? 4 : 2)}>
    {stats.map((item, index) => <DashboardStatCard key={item.label} {...item}
      icon={icons[index]} iconColor={colors[index]} compact columns={columns} featured={index === 0} />)}
  </View>;
}

const s = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginBottom: 16 },
});
