import { pageTypography, blockTypography } from "../../shared/typography";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { CarFront, Check, Laptop, Play } from "lucide-react-native";
import Svg, { Circle, Path, Rect } from "react-native-svg";
import { Txt } from "../../shared/components/UI";
import { useLanguage } from "../../shared/i18n/LanguageProvider";

const modes = [
  {
    id: "driving", title: "Lái xe", icon: CarFront,
    description: "Phát hiện dấu hiệu buồn ngủ và cảnh báo kịp thời để bạn chủ động dừng nghỉ an toàn.",
    color: "#4083ff", tint: "#dceaff", background: "#f5f8ff",
  },
  {
    id: "study", title: "Học tập / Làm việc", icon: Laptop,
    description: "Theo dõi sự tập trung và nhắc nhở nghỉ ngơi hợp lý trong quá trình làm việc.",
    color: "#00b99c", tint: "#d4f5ec", background: "#eaf8f3",
  },
];

function ModeIllustration({ mode }) {
  return <View pointerEvents="none" style={styles.illustration}>
    <Svg width="100%" height="100%" viewBox="0 0 350 130" preserveAspectRatio="none">
      {mode === "driving" ? <>
        <Path d="M0 56 Q78 3 148 49 T350 43 V130 H0Z" fill="#d3e4ff" />
        <Path d="M0 94 Q78 44 163 88 T350 74 V130 H0Z" fill="#bfd7f8" />
        <Path d="M80 119 Q164 46 272 72 L269 91 Q171 66 93 131Z" fill="#8daed9" stroke="white" strokeWidth="2.5" />
        <Path d="M165 91 Q205 72 240 75" fill="none" stroke="white" strokeWidth="2.5" strokeDasharray="11 10" />
        <Path d="M277 82 Q250 56 265 46 Q277 38 288 48 Q300 61 277 82Z" fill="#4083f6" />
        <Circle cx="277" cy="58" r="6" fill="white" />
      </> : <>
        <Path d="M0 68 Q66 20 143 67 T350 58 V130 H0Z" fill="#cbefe5" />
        <Path d="M0 109 Q87 78 184 108 T350 96 V130 H0Z" fill="#e4f7ed" />
        <Rect x="42" y="57" width="106" height="16" rx="5" fill="#6bcab3" />
        <Rect x="49" y="41" width="106" height="16" rx="5" fill="#8bdbca" />
        <Rect x="56" y="25" width="106" height="16" rx="5" fill="#5ac4ab" />
        <Path d="M250 65 H282 L277 95 Q264 105 252 95Z" fill="#60c6ad" />
        <Path d="M282 72 C308 65 304 99 280 88" fill="none" stroke="#60c6ad" strokeWidth="6" />
        <Path d="M261 40 Q244 27 261 13 M276 40 Q259 27 276 13" fill="none" stroke="#79d8c3" strokeWidth="4.5" strokeLinecap="round" />
      </>}
    </Svg>
  </View>;
}

export default function ModeSelectionScreen({ onStart }) {
  const { t } = useLanguage();
  const [selectedMode, setSelectedMode] = useState(null);
  const [width, setWidth] = useState(0);
  const horizontal = width >= 600;
  const selected = modes.find(mode => mode.id === selectedMode);

  return <View style={styles.screen} onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}>
    {/* <Txt style={styles.eyebrow}>GIÁM SÁT TRỰC TIẾP / CHỌN CHẾ ĐỘ</Txt> */}
    <Txt style={styles.heading}>Chọn chế độ giám sát</Txt>
    <Txt style={styles.subtitle}>Lựa chọn chế độ phù hợp với hoạt động của bạn.</Txt>

    <View style={styles.panel}>
    <View accessibilityRole="radiogroup" accessibilityLabel={t("Chế độ giám sát")}
      style={[styles.options, horizontal && styles.optionsHorizontal]}>
      {modes.map(mode => {
        const Icon = mode.icon;
        const checked = selectedMode === mode.id;
        return <Pressable key={mode.id} accessibilityRole="radio" accessibilityLabel={t(mode.title)}
          accessibilityState={{ checked }} onPress={() => setSelectedMode(mode.id)}
          style={({ pressed }) => [styles.option, horizontal && styles.optionHorizontal,
            { backgroundColor: mode.background, borderColor: checked ? mode.color : "#dbe6f7", borderWidth: checked ? 2 : 1 },
            pressed && { opacity: 0.9 }]}>
          <View style={styles.cardContent}>
            <View style={styles.choiceRow}>
              <View style={[styles.icon, { backgroundColor: mode.tint }]}>
                <Icon size={27} color={mode.color} strokeWidth={1.9} />
              </View>
              <View style={[styles.radio, checked && { backgroundColor: "transparent", borderWidth: 2.5, borderColor: mode.color }]}>
                {checked && <Check size={15} color={mode.color} strokeWidth={3} />}
              </View>
            </View>
            <Txt style={styles.optionTitle}>{mode.title}</Txt>
            <Txt style={styles.description}>{mode.description}</Txt>
            {checked ? <View style={[styles.selectedBadge, { backgroundColor: mode.id === "study" ? "#c7f0df" : "#dceaff" }]}>
              <Txt style={[styles.selectedBadgeText, { color: mode.id === "study" ? "#008551" : "#3479dc" }]}>Đang lựa chọn</Txt>
            </View> : <Txt style={styles.choiceHint}>Nhấn để lựa chọn chế độ</Txt>}
          </View>
          <ModeIllustration mode={mode.id} />
        </Pressable>;
      })}
    </View>

    <View style={styles.footer}>
      <View style={styles.selectionRow}>
        <View style={{ flex: 1 }}>
          <Txt style={styles.eyebrow}>CHẾ ĐỘ ĐÃ CHỌN</Txt>
          <Txt style={styles.selectionTitle}>{selected ? selected.title : "Chưa chọn chế độ"}</Txt>
        </View>
        {selected && <View style={styles.readyBadge}><Txt style={styles.readyText}>Sẵn sàng</Txt></View>}
      </View>
      <Pressable accessibilityRole="button" accessibilityState={{ disabled: !selected }} disabled={!selected}
        onPress={() => { if (selected) onStart(selected.id); }}
        style={({ pressed }) => [styles.start, !selected && styles.startDisabled, pressed && { opacity: 0.85 }]}>
        <View style={styles.playCircle}><Play size={10} color="white" fill="white" /></View>
        <Txt style={styles.startText}>Bắt đầu giám sát</Txt>
      </Pressable>
    </View>
    </View>
  </View>;
}

const styles = StyleSheet.create({
  screen: { width: "100%" },
  panel: { padding: 16, borderRadius: 26, backgroundColor: "#f2f6ff" },
  eyebrow: { ...blockTypography.label },
  heading: pageTypography.title,
  subtitle: { ...pageTypography.subtitle, marginBottom: 14 },
  options: { gap: 10 },
  optionsHorizontal: { flexDirection: "row", alignItems: "stretch" },
  option: { borderRadius: 20, overflow: "hidden", minHeight: 330 },
  optionHorizontal: { flex: 1, minHeight: 400 },
  cardContent: { padding: 15, paddingBottom: 145 },
  choiceRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 13 },
  icon: { width: 60, height: 60, borderRadius: 17, alignItems: "center", justifyContent: "center" },
  radio: { width: 26, height: 26, borderRadius: 15, backgroundColor: "#9bb0cc", marginRight: 3, alignItems: "center", justifyContent: "center" },
  optionTitle: { ...blockTypography.title, marginBottom: 10 },
  description: { ...blockTypography.body },
  choiceHint: { ...blockTypography.muted, marginTop: 6 },
  selectedBadge: { alignSelf: "flex-start", borderRadius: 20, paddingHorizontal: 9, paddingVertical: 2, marginTop: 8 },
  selectedBadgeText: { ...blockTypography.label },
  illustration: { position: "absolute", bottom: 0, left: 0, right: 0, height: 130 },
  footer: { backgroundColor: "white", borderRadius: 18, padding: 15, marginTop: 14 },
  selectionRow: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 10 },
  selectionTitle: { ...blockTypography.section, marginTop: 4 },
  readyBadge: { paddingHorizontal: 9, paddingVertical: 3, borderRadius: 20, backgroundColor: "#d8f5e5" },
  readyText: { ...blockTypography.label, color: "#009768" },
  start: { backgroundColor: "#101010", borderRadius: 30, minHeight: 50, paddingHorizontal: 16, paddingVertical: 13, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10 },
  startDisabled: { backgroundColor: "#a6b1c2" },
  playCircle: { width: 18, height: 18, borderRadius: 10, borderWidth: 2, borderColor: "white", alignItems: "center", justifyContent: "center" },
  startText: { ...blockTypography.button },
});
