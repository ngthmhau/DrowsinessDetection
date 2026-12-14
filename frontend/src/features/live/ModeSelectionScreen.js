import { pageTypography, blockTypography } from "../../shared/typography";
import { useState } from "react";
import { LinearGradient } from "expo-linear-gradient";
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

export default function ModeSelectionScreen({ onStart, fitViewport = false }) {
  const { t } = useLanguage();
  const [selectedMode, setSelectedMode] = useState(null);
  const [width, setWidth] = useState(0);
  const [height, setHeight] = useState(0);
  const horizontal = width >= 600;
  const wideFooter = width >= 780;
  const selected = modes.find(mode => mode.id === selectedMode);
  const SelectedIcon = selected?.icon;

  if (fitViewport) {
    const tight = height > 0 && height < 540;
    const landscape = width >= 500;
    return <View style={styles.mobileScreen} onLayout={({ nativeEvent }) => {
      setWidth(nativeEvent.layout.width); setHeight(nativeEvent.layout.height);
    }}>
      <Txt style={styles.mobileHeading}>Chọn chế độ giám sát</Txt>
      <Txt style={styles.mobileSubtitle}>Lựa chọn chế độ phù hợp với hoạt động của bạn.</Txt>
      <View accessibilityRole="radiogroup" accessibilityLabel={t("Chế độ giám sát")}
        style={[styles.mobileOptions, landscape && styles.optionsHorizontal]}>
        {modes.map(mode => {
          const Icon = mode.icon;
          const checked = mode.id === selectedMode;
          return <Pressable key={mode.id} accessibilityRole="radio" accessibilityLabel={t(mode.title)}
            accessibilityHint={t(mode.description)} accessibilityState={{ checked }} onPress={() => setSelectedMode(mode.id)}
            style={[styles.mobileOption, { borderColor: checked ? mode.color : "#dfe8f4" }]}>
            <LinearGradient colors={mode.id === "driving" ? ["#f8faff", "#eaf2ff"] : ["#f7fcfb", "#e3f7ef"]}
              style={styles.mobileCard}>
              <View style={[styles.mobileIcon, { backgroundColor: mode.tint }]}><Icon size={27} color={mode.color}/></View>
              <View style={styles.mobileIdentity}>
                <Txt style={styles.mobileTitle}>{mode.title}</Txt>
                {!tight && <Txt style={styles.mobileDescription}>{mode.description}</Txt>}
                <View style={[styles.mobileBadge, { backgroundColor: checked ? mode.tint : "#e7edf4" }]}>
                  <Txt style={[styles.choiceText, checked && { color: mode.color }]}>{checked ? "Đang lựa chọn" : "Chưa chọn"}</Txt>
                </View>
              </View>
              <View style={[styles.mobileRadio, checked && { borderColor: mode.color, backgroundColor: mode.color }]}>
                {checked && <Check size={16} color="white" strokeWidth={3}/>}
              </View>
            </LinearGradient>
          </Pressable>;
        })}
      </View>
      <View style={[styles.mobileFooter, landscape && styles.mobileFooterLandscape]}>
        <View style={{ flex: landscape ? 1 : undefined, minWidth: 0 }}>
          <Txt style={styles.mobileEyebrow}>Chế độ đã chọn</Txt>
          <View style={styles.mobileSummary}>
            <Txt style={styles.mobileSelection}>{selected ? selected.title : "Chưa chọn chế độ"}</Txt>
            {selected && <View style={styles.mobileReady}><View style={styles.readyDot}/><Txt style={styles.readyText}>Sẵn sàng</Txt></View>}
          </View>
        </View>
        <Pressable accessibilityRole="button" accessibilityState={{ disabled: !selected }} disabled={!selected}
          onPress={() => { if (selected) onStart(selected.id); }} style={[styles.mobileStart, landscape && { width: "43%" }]}>
          <LinearGradient colors={selected ? ["#3987ff", "#2871f7"] : ["#acbed8", "#9baecb"]} style={styles.mobileStartFill}>
            <Play size={16} color="white" fill="white"/><Txt style={styles.startText}>Bắt đầu giám sát</Txt>
          </LinearGradient>
        </Pressable>
      </View>
    </View>;
  }

  return <View style={styles.screen} onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}>
    <Txt style={styles.heading}>Chọn chế độ giám sát</Txt>
    <Txt style={styles.subtitle}>Lựa chọn chế độ phù hợp với hoạt động của bạn.</Txt>

    <View accessibilityRole="radiogroup" accessibilityLabel={t("Chế độ giám sát")}
      style={[styles.options, horizontal && styles.optionsHorizontal]}>
      {modes.map(mode => {
        const Icon = mode.icon;
        const checked = selectedMode === mode.id;
        return <Pressable key={mode.id} accessibilityRole="radio" accessibilityLabel={t(mode.title)}
          accessibilityState={{ checked }} onPress={() => setSelectedMode(mode.id)}
          style={({ pressed }) => [styles.option, horizontal && { flex: 1, minHeight: Math.max(350, Math.min(430, (width - 28) * .345)) },
            { borderColor: checked ? mode.color : "#dfe8f4" }, pressed && { opacity: .92 }]}>
          <LinearGradient colors={mode.id === "driving" ? ["#f8faff", "#f1f6ff"] : ["#f7fcfb", "#eefaf6"]}
            style={styles.cardSurface}>
            <View style={styles.cardContent}>
              <View style={styles.choiceRow}>
                <View style={[styles.icon, { backgroundColor: mode.tint }]}>
                  <Icon size={34} color={mode.color} strokeWidth={2} />
                </View>
                <View style={[styles.radio, checked && { backgroundColor: mode.color, borderColor: mode.color }]}>
                  {checked && <Check size={23} color="white" strokeWidth={3} />}
                </View>
              </View>
              <Txt style={styles.optionTitle}>{mode.title}</Txt>
              <Txt style={styles.description}>{mode.description}</Txt>
              <View style={[styles.choiceBadge, { backgroundColor: checked ? mode.id === "driving" ? "#dce9ff" : "#d6f4e9" : "#e7edf4" }]}>
                <View style={[styles.badgeMark, { borderColor: checked ? mode.color : "#8c9eb7", backgroundColor: checked ? mode.color : "transparent" }]}>
                  {checked && <Check size={10} color="white" strokeWidth={3} />}
                </View>
                <Txt style={[styles.choiceText, checked && { color: mode.color }]}>{checked ? "Đang lựa chọn" : "Chưa chọn"}</Txt>
              </View>
            </View>
            <ModeIllustration mode={mode.id} />
          </LinearGradient>
        </Pressable>;
      })}
    </View>

    <View style={[styles.footer, wideFooter && styles.footerWide]}>
      <View style={styles.selectionInfo}>
        <Txt style={styles.eyebrow}>Chế độ đã chọn</Txt>
        <View style={styles.selectionRow}>
          <View style={[styles.selectionIcon, { backgroundColor: selected?.tint || "#edf2fa" }]}>
            {SelectedIcon && <SelectedIcon size={27} color={selected.color} strokeWidth={1.9} />}
          </View>
          <Txt style={styles.selectionTitle}>{selected ? selected.title : "Chưa chọn chế độ"}</Txt>
          {selected && <View style={styles.readyWrap}>
            <View style={styles.readyBadge}><View style={styles.readyDot}/><Txt style={styles.readyText}>Sẵn sàng</Txt></View>
          </View>}
        </View>
      </View>
      <Pressable accessibilityRole="button" accessibilityState={{ disabled: !selected }} disabled={!selected}
        onPress={() => { if (selected) onStart(selected.id); }}
        style={({ pressed }) => [styles.start, wideFooter && styles.startWide, pressed && { opacity: .85 }]}>
        <LinearGradient colors={selected ? ["#3987ff", "#2871f7"] : ["#acbed8", "#9baecb"]}
          start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.startFill}>
          <View style={styles.playCircle}><Play size={11} color="white" fill="white" /></View>
          <Txt style={styles.startText}>Bắt đầu giám sát</Txt>
        </LinearGradient>
      </Pressable>
    </View>
  </View>;
}

const styles = StyleSheet.create({
  mobileScreen: { flex: 1, minHeight: 0, width: "100%" },
  mobileHeading: { ...pageTypography.title, fontSize: 24, lineHeight: 30, flexShrink: 0 },
  mobileSubtitle: { ...pageTypography.subtitle, marginBottom: 12, flexShrink: 0 },
  mobileOptions: { flex: 1, minHeight: 0, gap: 10 },
  mobileOption: { flex: 1, minHeight: 0, borderWidth: 2, borderRadius: 20, overflow: "hidden" },
  mobileCard: { flex: 1, minHeight: 0, flexDirection: "row", alignItems: "center", padding: 12, gap: 10 },
  mobileIcon: { width: 46, height: 46, borderRadius: 14, alignItems: "center", justifyContent: "center", flexShrink: 0 },
  mobileIdentity: { flex: 1, minWidth: 0 }, mobileTitle: blockTypography.title,
  mobileDescription: { ...blockTypography.muted, marginTop: 4 },
  mobileBadge: { alignSelf: "flex-start", borderRadius: 16, paddingHorizontal: 8, paddingVertical: 3, marginTop: 7 },
  mobileRadio: { width: 25, height: 25, borderRadius: 14, borderWidth: 2, borderColor: "#a2b2ca", alignItems: "center", justifyContent: "center", flexShrink: 0 },
  mobileFooter: { backgroundColor: "white", borderWidth: 1, borderColor: "#e0e9f6", borderRadius: 18, padding: 12, marginTop: 12, gap: 10, flexShrink: 0 },
  mobileFooterLandscape: { flexDirection: "row", alignItems: "center" },
  mobileEyebrow: { ...blockTypography.label, marginBottom: 3 },
  mobileSummary: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  mobileSelection: { ...blockTypography.section, flex: 1 },
  mobileReady: { flexDirection: "row", alignItems: "center", gap: 5, flexShrink: 0 },
  mobileStart: { overflow: "hidden", borderRadius: 14 },
  mobileStartFill: { minHeight: 46, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 9, paddingHorizontal: 10, paddingVertical: 10 },

  screen: { width: "100%" }, heading: pageTypography.title,
  subtitle: { ...pageTypography.subtitle, marginBottom: 26 },
  options: { gap: 24 }, optionsHorizontal: { flexDirection: "row", alignItems: "stretch" },
  option: { minHeight: 330, borderWidth: 2, borderRadius: 24, overflow: "hidden", backgroundColor: "white" },
  cardSurface: { flex: 1 }, cardContent: { padding: 24, paddingBottom: 150 },
  choiceRow: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 12 },
  icon: { width: 68, height: 68, borderRadius: 19, alignItems: "center", justifyContent: "center" },
  radio: { width: 34, height: 34, borderRadius: 20, borderWidth: 2.5, borderColor: "#a2b2ca", alignItems: "center", justifyContent: "center", marginTop: 7 },
  optionTitle: { ...blockTypography.title, marginBottom: 9 }, description: blockTypography.body,
  choiceBadge: { alignSelf: "flex-start", flexDirection: "row", alignItems: "center", gap: 7, borderRadius: 22, paddingHorizontal: 12, paddingVertical: 7, marginTop: 16 },
  badgeMark: { width: 14, height: 14, borderRadius: 8, borderWidth: 1.5, alignItems: "center", justifyContent: "center" },
  choiceText: blockTypography.label,
  illustration: { position: "absolute", bottom: 0, left: 0, right: 0, height: 135 },
  footer: { marginTop: 26, borderRadius: 22, borderWidth: 1, borderColor: "#e0e9f6", backgroundColor: "white", padding: 24, gap: 22,
    shadowColor: "#6687b4", shadowOffset: { width: 0, height: 7 }, shadowOpacity: .08, shadowRadius: 18, elevation: 2 },
  footerWide: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  selectionInfo: { flex: 1, minWidth: 0 }, eyebrow: { ...blockTypography.label, marginBottom: 8 },
  selectionRow: { flexDirection: "row", alignItems: "center", gap: 14, flexWrap: "wrap" },
  selectionIcon: { width: 50, height: 50, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  selectionTitle: { ...blockTypography.title, flexShrink: 1 },
  readyWrap: { borderLeftWidth: 1, borderLeftColor: "#e1e9f4", paddingLeft: 16 },
  readyBadge: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: "#def6eb", borderRadius: 20, paddingHorizontal: 12, paddingVertical: 7 },
  readyDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: "#2cbd96" },
  readyText: { ...blockTypography.label, color: "#0c9d76" },
  start: { borderRadius: 18, overflow: "hidden" }, startWide: { width: "34%", maxWidth: 340 },
  startFill: { minHeight: 62, paddingHorizontal: 16, paddingVertical: 16, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10 },
  playCircle: { width: 24, height: 24, borderRadius: 14, borderWidth: 2, borderColor: "#ffffffb3", backgroundColor: "#ffffff24", alignItems: "center", justifyContent: "center" },
  startText: { ...blockTypography.button, flexShrink: 1, textAlign: "center" },
});
