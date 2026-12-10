import { useState } from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import { BookOpen, CarFront, ChevronDown, ChevronUp, Monitor } from "lucide-react-native";
import { Txt } from "../../shared/components/UI";
import { useLanguage } from "../../shared/i18n/LanguageProvider";
import { formatPreciseDuration } from "./formatHistory";

function validDate(value) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function formatRange(session, locale, t) {
  const start = validDate(session.started_at), end = validDate(session.ended_at);
  if (!start) return "—";
  const day = start.toLocaleDateString(locale, { day: "2-digit", month: "short" });
  const time = date => date.toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit", hour12: false });
  const sameDay = end && start.getFullYear() === end.getFullYear() && start.getMonth() === end.getMonth() && start.getDate() === end.getDate();
  const endLabel = end ? (sameDay ? time(end) : `${time(end)} ${end.toLocaleDateString(locale, { day: "2-digit", month: "2-digit" })}`)
    : t(session.is_paused ? "Đang nghỉ ngơi" : session.status === "active" ? "Đang giám sát" : "Bị gián đoạn");
  return `${day} · ${time(start)} – ${endLabel}`;
}

function formatDetail(value, locale) {
  const date = validDate(value);
  if (!date) return "—";
  const time = date.toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit", hour12: false });
  const day = date.toLocaleDateString(locale, { day: "2-digit", month: "2-digit" });
  return `${time} ${day}`;
}

function SessionItem({ session, initiallyExpanded }) {
  const { locale, t } = useLanguage();
  const [expanded, setExpanded] = useState(initiallyExpanded);
  const driving = session.monitoring_mode === "driving", study = session.monitoring_mode === "study";
  const Icon = driving ? CarFront : study ? BookOpen : Monitor;
  const mode = driving ? "Lái xe" : study ? "Học tập / Làm việc" : "Chưa ghi nhận chế độ";
  const count = session.metrics_available ? session.episode_count ?? session.alert_count ?? 0 : session.alert_count ?? 0;
  const hasAlerts = count > 0;
  const details = session.metrics_available ? [
    ["Thời gian giám sát", session.monitoring_seconds],
    ["Có dấu hiệu buồn ngủ", session.drowsy_seconds],
    ["Đợt dài nhất", session.longest_drowsy_seconds],
    ["Không đủ dữ liệu", session.unknown_seconds],
  ] : [["Thời gian giám sát", session.duration_seconds]];
  return (
    <View style={s.session}>
      <TouchableOpacity onPress={() => setExpanded(value => !value)} activeOpacity={0.7}
        accessibilityRole="button" accessibilityState={{ expanded }}
        accessibilityLabel={`${t(mode)}, ${count} ${t("đợt")}, ${t(expanded ? "Thu gọn" : "Xem chi tiết")}`}
        style={s.header}>
        <View style={[s.icon, { backgroundColor: driving ? "#fff3e3" : study ? "#e4f8f4" : "#eaf1ff" }]}>
          <Icon size={18} strokeWidth={1.8} color={driving ? "#ef9419" : study ? "#00b29c" : "#5485c7"} />
        </View>
        <View style={s.identity}>
          <Txt style={s.mode}>{mode}</Txt>
          <Txt translate={false} style={s.range}>{formatRange(session, locale, t)}</Txt>
        </View>
        <View style={s.action}>
          <View style={[s.badge, { backgroundColor: hasAlerts ? "#ffeadf" : "#d9f3e5" }]}>
            <Txt style={[s.badgeText, { color: hasAlerts ? "#bd5428" : "#148963" }]}>{count} {session.metrics_available ? t("đợt") : t("cảnh báo")}</Txt>
          </View>
          <Txt style={s.actionText}>{expanded ? "Thu gọn" : "Xem chi tiết"}</Txt>
        </View>
        {expanded ? <ChevronUp size={16} color="#686e75" /> : <ChevronDown size={16} color="#686e75" />}
      </TouchableOpacity>
      {expanded && <View style={s.body}>
        <Txt style={s.section}>THÔNG TIN PHIÊN</Txt>
        <View style={s.infoRow}>
          <Txt style={s.label}>Bắt đầu</Txt>
          <Txt translate={false} style={s.date}>{formatDetail(session.started_at, locale)}</Txt>
        </View>
        <View style={s.infoRow}>
          <Txt style={s.label}>Kết thúc</Txt>
          <Txt translate={false} style={s.date}>{session.status === "active" ? t(session.is_paused ? "Đang nghỉ ngơi" : "Đang giám sát") : formatDetail(session.ended_at, locale)}</Txt>
        </View>
        <View style={s.divider} />
        <Txt style={s.section}>THỐNG KÊ GIÁM SÁT</Txt>
        <View style={s.metrics}>
          {details.map(([label, seconds], index) => <View key={label} style={s.metric}>
            <Txt style={s.label}>{label}</Txt>
            <Txt translate={false} style={[s.value, index === 1 && Number(seconds) > 0 && { color: "#eb8500" }]}>{formatPreciseDuration(seconds, locale)}</Txt>
          </View>)}
        </View>
        {!session.metrics_available && <Txt style={s.notice}>Phiên cũ chưa có dữ liệu thời lượng dấu hiệu buồn ngủ.</Txt>}
        {session.status === "interrupted" && <Txt style={s.notice}>Số liệu được lưu đến lần đồng bộ gần nhất.</Txt>}
      </View>}
    </View>
  );
}

export default function SessionAccordion({ sessions = [] }) {
  if (!sessions.length) return <Txt style={s.empty}>Chưa có phiên giám sát nào được lưu.</Txt>;
  return <View style={s.list}>{sessions.map((session, index) =>
    <SessionItem key={session.id} session={session} initiallyExpanded={false} />)}</View>;
}

const s = StyleSheet.create({
  list: { borderTopWidth: 1, borderTopColor: "#ededed", marginTop: 18, paddingTop: 20, gap: 12 },
  session: { borderWidth: 1, borderColor: "#e1e2e5", borderRadius: 13, overflow: "hidden", backgroundColor: "#fff" },
  header: { flexDirection: "row", alignItems: "center", paddingHorizontal: 13, paddingVertical: 15, gap: 12, minHeight: 77 },
  icon: { width: 40, height: 40, borderRadius: 13, justifyContent: "center", alignItems: "center" },
  identity: { flex: 1, minWidth: 0, gap: 5 },
  mode: { fontSize: 14, lineHeight: 20, fontWeight: "600", color: "#122c42" },
  range: { fontSize: 11, lineHeight: 17, color: "#53667c" },
  action: { alignItems: "flex-end", gap: 4, flexShrink: 0 },
  badge: { borderRadius: 20, paddingHorizontal: 8, paddingVertical: 2 },
  badgeText: { fontSize: 11, lineHeight: 16 },
  actionText: { fontSize: 10, lineHeight: 15, color: "#62728a" },
  body: { borderTopWidth: 1, borderTopColor: "#efefef", paddingHorizontal: 13, paddingTop: 20, paddingBottom: 22 },
  section: { color: "#415a73", fontSize: 11, lineHeight: 17, fontWeight: "500", marginBottom: 10 },
  infoRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 14, marginBottom: 18 },
  label: { fontSize: 11, lineHeight: 17, color: "#62728a" },
  date: { color: "#112c40", fontSize: 14, lineHeight: 20, fontWeight: "600", flexShrink: 1, textAlign: "right" },
  divider: { height: 1, backgroundColor: "#efefef", marginTop: 4, marginBottom: 20 },
  metrics: { flexDirection: "row", flexWrap: "wrap", rowGap: 30, marginTop: 10 },
  metric: { width: "50%", paddingHorizontal: 12, gap: 5 },
  value: { fontSize: 19, lineHeight: 26, fontWeight: "600", color: "#0c2638" },
  notice: { fontSize: 11, lineHeight: 17, color: "#71819a", marginTop: 16 },
  empty: { fontSize: 12, color: "#71819a", marginVertical: 18 },
});
