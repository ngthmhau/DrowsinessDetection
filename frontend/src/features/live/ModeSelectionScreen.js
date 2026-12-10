import { useLanguage } from "../../shared/i18n/LanguageProvider";
import { useState } from "react";
import { Pressable, StyleSheet, View, useWindowDimensions } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { ArrowLeft, CarFront, Check, Laptop, MoonStar, Play } from "lucide-react-native";
import Svg, { Ellipse, Path, Rect } from "react-native-svg";
import { Txt } from "../../shared/components/UI";

const modes = [
  {
    id: "driving",
    title: "Lái xe",
    description: "Cảnh báo kịp thời, hỗ trợ tìm điểm dừng nghỉ gần bạn.",
    icon: CarFront,
    color: "#367ee6",
    tint: "#dceaff",
    gradient: ["#f1f6ff", "#e5efff"],
  },
  {
    id: "study",
    title: "Học tập / Làm việc",
    description: "Giúp duy trì sự tập trung, nhắc nhở nghỉ ngơi hợp lý.",
    icon: Laptop,
    color: "#09ad87",
    tint: "#d5f5eb",
    gradient: ["#f3fcf9", "#e5f7f2"],
  },
];

function ModeIllustration({ mode }) {
  return (
    <View pointerEvents="none" style={styles.illustration}>
      {mode === "driving" ? (
        <Svg width="100%" height="100%" viewBox="0 0 500 120" preserveAspectRatio="xMidYMax slice">
          <Path d="M0 68 Q75 5 158 63 Q215 28 292 70 Q400 25 500 44 L500 120 H0Z" fill="#cadfff" />
          <Path d="M0 108 Q100 55 210 96 Q360 52 500 105 V120 H0Z" fill="#dceaff" />
          <Path d="M158 120 Q263 52 405 73 Q323 87 335 120Z" fill="#a6bedf" />
          <Path d="M153 120 Q263 50 405 73 M340 120 Q326 89 405 73" fill="none" stroke="white" strokeWidth="5" />
          <Path d="M239 120 Q286 80 369 76" fill="none" stroke="white" strokeWidth="3" strokeDasharray="13 12" />
          <Ellipse cx="405" cy="82" rx="13" ry="4" fill="#a3c8fb" />
          <Path d="M405 79 Q379 51 392 39 Q405 26 418 39 Q431 51 405 79Z" fill="#6ca6ff" />
          <Ellipse cx="405" cy="47" rx="7" ry="7" fill="white" />
        </Svg>
      ) : (
        <Svg width="100%" height="100%" viewBox="0 0 500 120" preserveAspectRatio="xMidYMax slice">
          <Path d="M0 98 Q78 53 190 80 Q348 1 500 57 V120 H0Z" fill="#ccefe7" />
          <Path d="M0 112 Q250 73 500 108 V120 H0Z" fill="#fff2e2" />
          <Rect x="83" y="75" width="132" height="25" rx="7" fill="#78cbbb" />
          <Rect x="96" y="80" width="119" height="15" rx="4" fill="#fffaf1" />
          <Rect x="99" y="50" width="123" height="25" rx="7" fill="#9fddce" />
          <Rect x="112" y="55" width="110" height="15" rx="4" fill="#fffaf1" />
          <Rect x="90" y="30" width="122" height="21" rx="6" fill="#83d1bf" />
          <Rect x="104" y="35" width="108" height="12" rx="3" fill="#fffaf1" />
          <Ellipse cx="378" cy="102" rx="36" ry="5" fill="#dbd4c2" />
          <Path d="M351 62 H402 L396 95 Q379 109 358 95Z" fill="#72c7b3" />
          <Path d="M401 67 C428 62 425 91 398 89" fill="none" stroke="#72c7b3" strokeWidth="7" />
          <Path d="M376 52 C360 35 391 33 375 12 M388 51 C379 39 402 37 390 24" fill="none" stroke="#a8e3d5" strokeWidth="6" strokeLinecap="round" />
        </Svg>
      )}
    </View>
  );
}

export default function ModeSelectionScreen({ onStart, onBack }) {
  const { t } = useLanguage();
  const [selectedMode, setSelectedMode] = useState(null);
  const { width } = useWindowDimensions();
  const horizontal = width >= 1050;
  const canStart = modes.some((mode) => mode.id === selectedMode);

  return (
    <View style={styles.screen}>
      <View style={styles.top}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("Quay về trang chủ")}
          onPress={onBack}
          style={styles.back}
        >
          <ArrowLeft size={23} color="#556581" />
        </Pressable>
        <View style={styles.brand}>
          <MoonStar size={32} color="#5e97ff" fill="#d9e7ff" />
          <Txt style={styles.brandName}>SleepAlert</Txt>
        </View>
      </View>

      <Txt style={[styles.heading, !horizontal && styles.headingSmall]}>
        Chọn chế độ giám sát
      </Txt>
      <Txt style={styles.subtitle}>Lựa chọn chế độ phù hợp với nhu cầu của bạn</Txt>

      <View
        accessibilityRole="radiogroup"
        accessibilityLabel={t("Chế độ giám sát")}
        style={[styles.options, horizontal && styles.optionsHorizontal]}
      >
        {modes.map((mode) => {
          const Icon = mode.icon;
          const selected = mode.id === selectedMode;
          return (
            <Pressable
              key={mode.id}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              accessibilityLabel={t(mode.title)}
              onPress={() => setSelectedMode(mode.id)}
              style={[
                styles.option,
                horizontal && styles.optionHorizontal,
                selected && { borderColor: mode.color },
              ]}
            >
              <LinearGradient colors={mode.gradient} style={styles.cardBackground}>
                <View style={styles.choiceRow}>
                  <View style={[styles.icon, { backgroundColor: mode.tint }]}>
                    <Icon size={horizontal ? 43 : 33} color={mode.color} strokeWidth={1.8} />
                  </View>
                  <View style={[styles.radio, selected && { backgroundColor: mode.color, borderColor: mode.color }]}>
                    {selected ? <Check size={18} color="white" strokeWidth={3} /> : null}
                  </View>
                </View>
                <Txt style={styles.optionTitle}>{mode.title}</Txt>
                <Txt style={styles.description}>{mode.description}</Txt>
                <ModeIllustration mode={mode.id} />
              </LinearGradient>
            </Pressable>
          );
        })}
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: !canStart }}
        disabled={!canStart}
        onPress={() => {
          if (canStart) onStart(selectedMode);
        }}
        style={({ pressed }) => [
          styles.start,
          !canStart && styles.startDisabled,
          pressed && canStart && { opacity: 0.85 },
        ]}
      >
        <LinearGradient
          colors={canStart ? ["#6b9fff", "#2167e7"] : ["#c6d2e5", "#b0bfd6"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.startFill}
        >
          <Play size={22} color="white" fill="white" />
          <Txt style={styles.startText}>Bắt đầu giám sát</Txt>
        </LinearGradient>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { width: "100%", maxWidth: 1160, alignSelf: "center", paddingVertical: 16 },
  top: { height: 70, justifyContent: "center", alignItems: "center", marginBottom: 25 },
  back: { position: "absolute", left: 0, width: 46, height: 46, borderRadius: 23, backgroundColor: "#e2ecfc", alignItems: "center", justifyContent: "center" },
  brand: { flexDirection: "row", alignItems: "center", gap: 10 },
  brandName: { color: "#14243d", fontSize: 25, fontWeight: "800" },
  heading: { color: "#14243d", fontSize: 38, lineHeight: 49, fontWeight: "800", textAlign: "center" },
  headingSmall: { fontSize: 28, lineHeight: 37 },
  subtitle: { color: "#71819a", fontSize: 15, textAlign: "center", lineHeight: 24, marginTop: 10, marginBottom: 30, paddingHorizontal: 12 },
  options: { gap: 20 },
  optionsHorizontal: { flexDirection: "row", alignItems: "stretch" },
  option: { borderWidth: 2, borderColor: "white", borderRadius: 26, backgroundColor: "white", overflow: "hidden", shadowColor: "#6a8bbc", shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.1, shadowRadius: 14, elevation: 3 },
  optionHorizontal: { flex: 1 },
  cardBackground: { padding: 24, paddingBottom: 120, minHeight: 300, flex: 1 },
  choiceRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 18 },
  icon: { width: 78, height: 78, borderRadius: 24, justifyContent: "center", alignItems: "center" },
  radio: { width: 28, height: 28, borderRadius: 14, borderWidth: 2, borderColor: "#9aa9bf", alignItems: "center", justifyContent: "center" },
  optionTitle: { color: "#14243d", fontSize: 24, lineHeight: 32, fontWeight: "800", marginBottom: 8 },
  description: { color: "#647996", fontSize: 15, lineHeight: 24, maxWidth: 350 },
  illustration: { position: "absolute", bottom: 0, left: 0, right: 0, height: 115 },
  start: { width: "100%", maxWidth: 430, alignSelf: "center", borderRadius: 32, overflow: "hidden", marginTop: 30, shadowColor: "#4a86ef", shadowOffset: { width: 0, height: 5 }, shadowOpacity: 0.16, shadowRadius: 15, elevation: 2 },
  startDisabled: { shadowOpacity: 0, elevation: 0 },
  startFill: { minHeight: 62, paddingHorizontal: 22, paddingVertical: 16, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 14 },
  startText: { fontSize: 18, fontWeight: "700", color: "white" },
});
