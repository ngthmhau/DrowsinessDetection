import { useLanguage } from "../../shared/i18n/LanguageProvider";
import { useEffect, useState } from "react";
import { Modal, Pressable, StyleSheet, View, useWindowDimensions } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useAudioPlayer } from "expo-audio";
import { BedDouble, Check, ChevronRight, Clock3, Coffee, Eye, Leaf, Music2, Pause, Play, StretchHorizontal, X } from "lucide-react-native";
import Svg, { Circle } from "react-native-svg";
import { Txt } from "../../shared/components/UI";

const activities = [
  {
    id: "nap", title: "Chợp mắt ngắn", icon: BedDouble, color: "#4286f5", tint: "#e5efff",
    description: "Nghỉ ngắn để nạp lại năng lượng.",
    instructions: "Tìm một chỗ ngồi hoặc nằm thoải mái, đặt điện thoại xuống và nhắm mắt. Chọn thời lượng phù hợp trước khi bắt đầu nghỉ.",
  },
  {
    id: "stretch", title: "Giãn cơ", icon: StretchHorizontal, color: "#18ac88", tint: "#e1f7ee",
    description: "Vận động nhẹ để thư giãn cơ thể.",
    instructions: "Rời màn hình, đứng dậy và thả lỏng vai. Vươn hai tay lên, xoay vai nhẹ nhàng rồi đi lại một chút. Dừng nếu cảm thấy đau hoặc khó chịu.",
  },
  {
    id: "eyes", title: "Thư giãn mắt", icon: Eye, color: "#9266dd", tint: "#efe8ff",
    description: "Cho mắt nghỉ ngơi sau thời gian nhìn màn hình.",
    instructions: "Nhìn ra xa khỏi màn hình và chớp mắt tự nhiên. Bạn có thể nhắm mắt một lát, thả lỏng khuôn mặt và giữ tư thế thoải mái.",
  },
];

export default function RestScreen({
  seconds, totalSeconds, durationMinutes, status,
  selectDuration, startBreak, pauseBreak, resumeBreak, extendBreak, onContinue,
  completionAlarmError, onReplayCompletionAlarm,
}) {
  const { t } = useLanguage();
  const { width } = useWindowDimensions();
  const wide = width >= 1150;
  const compact = width < 500;
  const twoActivities = width >= 700;
  const [activity, setActivity] = useState(null);
  const [relaxing, setRelaxing] = useState(false);
  const [audioError, setAudioError] = useState("");
  const player = useAudioPlayer(require("../../../assets/rest-ambient.wav"));
  const running = status === "running";
  const paused = status === "paused";
  const completed = status === "completed";
  const time = `${Math.floor(seconds / 60).toString().padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
  const circumference = 2 * Math.PI * 69;
  const progress = Math.max(0, Math.min(1, seconds / Math.max(1, totalSeconds)));

  useEffect(() => {
    if (relaxing) {
      try {
        player.loop = true;
        player.volume = 0.3;
        player.play();
      } catch {
        setAudioError("Không phát được âm thanh. Hãy thử lại.");
        setRelaxing(false);
      }
    } else {
      player.pause();
    }
    return () => player.pause();
  }, [relaxing, player]);

  useEffect(() => {
    if (completed) setRelaxing(false);
  }, [completed]);

  const toggleTimer = () => {
    if (running) pauseBreak();
    else if (paused) resumeBreak();
    else startBreak();
  };
  const TimerIcon = running ? Pause : Play;

  return (
    <View style={styles.screen}>
      <Txt style={styles.heading}>Nghỉ ngơi</Txt>
      <Txt style={styles.subtitle}>Thư giãn một chút để lấy lại sự tập trung.</Txt>

      <LinearGradient
        colors={["#eefbf5", "#eaf5fc", "#e1ecff"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.hero, wide && styles.heroHorizontal]}
      >
        <View style={[styles.timerPanel, wide && styles.timerPanelWide, compact && styles.timerPanelCompact]}>
          <View style={[styles.timerText, compact && styles.timerTextCompact]}>
            <View style={styles.badge}>
              <Leaf size={17} color="#13a37c" />
              <Txt style={styles.badgeText}>Chế độ tập trung</Txt>
            </View>
            <Txt accessibilityRole="timer" style={styles.time}>{time}</Txt>
            <Txt accessibilityLiveRegion="polite" style={styles.timeCaption}>
              {completed ? "Đã hoàn thành thời gian nghỉ" : paused ? "Đã tạm dừng" : running ? "Đang nghỉ ngơi" : "Thời gian nghỉ ngơi"}
            </Txt>
          </View>
          <View style={styles.ring} accessible={false}>
            <Svg width={152} height={152} viewBox="0 0 160 160">
              <Circle cx="80" cy="80" r="69" fill="none" stroke="#c9eee3" strokeWidth="15" />
              <Circle
                cx="80" cy="80" r="69" fill="none"
                stroke={completed ? "#4a86ef" : "#39d6a0"}
                strokeWidth="15" strokeLinecap="round"
                strokeDasharray={`${circumference} ${circumference}`}
                strokeDashoffset={circumference * (1 - progress)}
                rotation="-90" origin="80,80"
              />
            </Svg>
            <View style={styles.ringIcon}>
              {completed ? <Check size={50} color="#4a86ef" /> : <Coffee size={50} color="#25b69d" strokeWidth={1.6} />}
            </View>
          </View>
        </View>
        <View style={[styles.controls, wide && styles.controlsWide]}>
          <Txt style={styles.controlsTitle}>Chọn thời gian nghỉ</Txt>
          <View accessibilityRole="radiogroup" accessibilityLabel={t("Thời gian nghỉ")} style={styles.durations}>
            {[5, 10, 15, 20].map((minutes) => (
              <Pressable
                key={minutes}
                accessibilityRole="radio"
                accessibilityState={{ checked: minutes === durationMinutes, disabled: running || paused }}
                disabled={running || paused}
                onPress={() => selectDuration(minutes)}
                style={[
                  styles.duration,
                  minutes === durationMinutes && styles.durationSelected,
                  (running || paused) && styles.durationLocked,
                ]}
              >
                <Txt style={[styles.durationText, minutes === durationMinutes && styles.durationTextSelected]}>{minutes} phút</Txt>
              </Pressable>
            ))}
          </View>
          <Pressable onPress={toggleTimer} accessibilityRole="button" style={styles.mainButton}>
            <LinearGradient colors={["#67a9fb", "#347af1"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.buttonFill}>
              <TimerIcon size={22} color="white" fill={running ? "none" : "white"} />
              <Txt style={styles.mainButtonText}>{running ? "Tạm dừng nghỉ" : paused ? "Tiếp tục nghỉ" : completed ? "Bắt đầu lượt nghỉ mới" : "Bắt đầu nghỉ ngơi"}</Txt>
            </LinearGradient>
          </Pressable>
        </View>
      </LinearGradient>

      {completed && completionAlarmError ? (
        <View style={styles.completionError}>
          <Txt style={styles.error}>{completionAlarmError}</Txt>
          <Pressable accessibilityRole="button" onPress={onReplayCompletionAlarm} style={styles.extend}>
            <Txt style={styles.extendText}>Phát lại âm báo</Txt>
          </Pressable>
        </View>
      ) : null}

      <View style={[styles.bottom, wide && styles.bottomHorizontal]}>
        <View style={[styles.card, wide && styles.activitiesPanel]}>
          <Txt style={styles.cardTitle}>Hoạt động gợi ý</Txt>
          <Txt style={styles.cardSubtitle}>Những hoạt động đơn giản giúp bạn thư giãn.</Txt>
          <View style={styles.activities}>
            {activities.map((item) => {
              const Icon = item.icon;
              return (
                <Pressable key={item.id} onPress={() => setActivity(item)} accessibilityRole="button" style={[styles.activity, twoActivities && styles.halfActivity]}>
                  <View style={[styles.activityIcon, { backgroundColor: item.tint }]}><Icon size={30} color={item.color} strokeWidth={1.7} /></View>
                  <View style={styles.activityText}>
                    <Txt style={styles.activityTitle}>{item.title}</Txt>
                    <Txt style={styles.activityDescription}>{item.description}</Txt>
                  </View>
                  <ChevronRight size={18} color="#71819a" />
                </Pressable>
              );
            })}
            <Pressable
              onPress={() => { setAudioError(""); setRelaxing((value) => !value); }}
              accessibilityRole="button"
              accessibilityState={{ selected: relaxing }}
              accessibilityLabel={t(relaxing ? "Tắt âm thanh thư giãn" : "Bật âm thanh thư giãn")}
              style={[styles.activity, twoActivities && styles.halfActivity, relaxing && styles.playing]}
            >
              <View style={[styles.activityIcon, { backgroundColor: "#fff0e0" }]}><Music2 size={30} color="#f6a035" /></View>
              <View style={styles.activityText}>
                <Txt style={styles.activityTitle}>Âm thanh thư giãn</Txt>
                <Txt style={styles.activityDescription}>{relaxing ? "Đang phát · Chạm để tắt" : "Âm thanh nền nhẹ nhàng."}</Txt>
              </View>
              {relaxing ? <Pause size={18} color="#f6a035" /> : <ChevronRight size={18} color="#71819a" />}
            </Pressable>
          </View>
          {audioError ? <Txt style={styles.error}>{audioError}</Txt> : null}
        </View>

        <View style={[styles.card, wide && styles.afterPanel]}>
          <Txt style={styles.cardTitle}>Sau khi nghỉ</Txt>
          <Txt style={styles.cardSubtitle}>Bạn muốn làm gì tiếp theo?</Txt>
          <Pressable
            accessibilityRole="button"
            onPress={() => { setRelaxing(false); player.pause(); onContinue(); }}
            style={[styles.mainButton, styles.continueButton]}
          >
            <LinearGradient colors={["#5c9efb", "#2b76f2"]} style={styles.buttonFill}>
              <Play size={22} color="white" fill="white" />
              <Txt style={styles.mainButtonText}>Tiếp tục học tập</Txt>
            </LinearGradient>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={extendBreak} style={styles.extend}>
            <Clock3 size={23} color="#13a78f" />
            <Txt style={styles.extendText}>Nghỉ thêm 5 phút</Txt>
          </Pressable>
        </View>
      </View>

      <Modal visible={Boolean(activity)} transparent animationType="fade" onRequestClose={() => setActivity(null)}>
        <View style={styles.backdrop}>
          <View style={styles.detailCard}>
            <Pressable accessibilityRole="button" accessibilityLabel={t("Đóng hướng dẫn")} onPress={() => setActivity(null)} style={styles.close}><X size={22} color="#71819a" /></Pressable>
            <Txt style={styles.cardTitle}>{activity?.title}</Txt>
            <Txt style={styles.instructions}>{activity?.instructions}</Txt>
            <Pressable accessibilityRole="button" onPress={() => setActivity(null)} style={styles.extend}>
              <Txt style={styles.extendText}>Đã hiểu</Txt>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { width: "100%", maxWidth: 1400, alignSelf: "center" },
  heading: { color: "#14243d", fontSize: 32, lineHeight: 42, fontWeight: "800" },
  subtitle: { color: "#64748b", fontSize: 15, lineHeight: 24, marginTop: 3, marginBottom: 24 },
  hero: { borderRadius: 26, borderWidth: 4, borderColor: "white", padding: 24, gap: 24, marginBottom: 24 },
  heroHorizontal: { flexDirection: "row", alignItems: "center", paddingVertical: 30 },
  timerPanel: { flexDirection: "row", alignItems: "center", justifyContent: "space-around", gap: 8 },
  timerPanelWide: { flex: 1 },
  timerPanelCompact: { flexDirection: "column", gap: 18 },
  timerTextCompact: { alignItems: "center" },
  timerText: { flexShrink: 1 },
  badge: { flexDirection: "row", alignItems: "center", gap: 7, backgroundColor: "#daf8e9", alignSelf: "flex-start", borderRadius: 22, paddingHorizontal: 12, paddingVertical: 8 },
  badgeText: { color: "#17785f", fontSize: 12, fontWeight: "700", flexShrink: 1 },
  time: { color: "#10223d", fontSize: 60, lineHeight: 79, fontWeight: "800", marginTop: 12, fontVariant: ["tabular-nums"] },
  timeCaption: { color: "#60758c", fontSize: 13, lineHeight: 20 },
  ring: { width: 152, height: 152, alignItems: "center", justifyContent: "center", flexShrink: 1 },
  ringIcon: { position: "absolute" },
  controls: { gap: 20 },
  controlsWide: { flex: 1, borderLeftWidth: 1, borderLeftColor: "#b9d5e1", paddingLeft: 26 },
  controlsTitle: { fontSize: 18, fontWeight: "700", color: "#14243d" },
  durations: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  duration: { flexGrow: 1, minWidth: 62, paddingHorizontal: 10, paddingVertical: 13, alignItems: "center", borderRadius: 15, borderWidth: 1, borderColor: "white", backgroundColor: "#ffffff88" },
  durationSelected: { backgroundColor: "#438afa", borderColor: "#438afa" },
  durationLocked: { opacity: 0.7 },
  durationText: { fontSize: 14, color: "#63758f", fontWeight: "600" },
  durationTextSelected: { color: "white" },
  mainButton: { borderRadius: 16, overflow: "hidden" },
  buttonFill: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 13, paddingHorizontal: 14, paddingVertical: 17, minHeight: 58 },
  mainButtonText: { color: "white", fontSize: 16, fontWeight: "700", flexShrink: 1, textAlign: "center" },
  bottom: { gap: 22 },
  bottomHorizontal: { flexDirection: "row", alignItems: "stretch" },
  card: { backgroundColor: "#ffffff", borderRadius: 23, borderWidth: 1, borderColor: "#e8eef8", padding: 22, shadowColor: "#6180ae", shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.06, shadowRadius: 13, elevation: 2 },
  activitiesPanel: { flex: 2 },
  afterPanel: { flex: 1 },
  cardTitle: { fontSize: 23, fontWeight: "800", color: "#14243d", lineHeight: 31 },
  cardSubtitle: { fontSize: 13, color: "#71819a", lineHeight: 21, marginTop: 4, marginBottom: 22 },
  activities: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", gap: 12 },
  activity: { width: "100%", flexDirection: "row", alignItems: "center", gap: 12, borderWidth: 1, borderColor: "#e2eaf6", borderRadius: 18, padding: 14, minHeight: 112 },
  halfActivity: { width: "48.5%" },
  activityIcon: { width: 54, height: 62, borderRadius: 17, alignItems: "center", justifyContent: "center" },
  activityText: { flex: 1 },
  activityTitle: { color: "#14243d", fontSize: 15, lineHeight: 22, fontWeight: "700" },
  activityDescription: { color: "#71819a", fontSize: 12, lineHeight: 19, marginTop: 4 },
  playing: { borderColor: "#f6c88c", backgroundColor: "#fffaf3" },
  continueButton: { marginTop: 12 },
  extend: { minHeight: 56, padding: 14, borderRadius: 16, backgroundColor: "#e2f7ef", marginTop: 16, flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 12 },
  extendText: { color: "#138e78", fontSize: 16, fontWeight: "700" },
  completionError: { marginBottom: 20 },
  error: { color: "#df5158", fontSize: 13, marginTop: 10 },
  backdrop: { flex: 1, backgroundColor: "#14243d66", justifyContent: "center", alignItems: "center", padding: 24 },
  detailCard: { backgroundColor: "white", borderRadius: 24, padding: 26, paddingTop: 48, width: "100%", maxWidth: 460 },
  close: { position: "absolute", top: 14, right: 14, padding: 6 },
  instructions: { color: "#64748b", fontSize: 15, lineHeight: 25, marginTop: 14 },
});
