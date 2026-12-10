import { useLanguage } from "../../shared/i18n/LanguageProvider";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Camera, ChartColumnIncreasing, Coffee, House, Settings, Square } from "lucide-react-native";
import { mobileTabs } from "./navigationItems";
import { Txt } from "../../shared/components/UI";
import { C } from "../../shared/theme";

const icons = { Dashboard: House, History: ChartColumnIncreasing, Rest: Coffee, Settings };

export default function BottomNavigation({
  page,
  onNavigate,
  monitoring = false,
  onToggleCamera,
}) {
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();
  const renderTab = ({ page: target, label }) => {
    const selected = page === target;
    const Icon = icons[target];
    return (
      <TouchableOpacity
        key={target}
        accessibilityRole="tab"
        accessibilityLabel={t(label)}
        accessibilityState={{ selected }}
        activeOpacity={0.7}
        onPress={() => onNavigate(target)}
        style={styles.tab}
      >
        <View style={[styles.iconPill, selected && styles.iconPillSelected]}>
          <Icon size={22} color={selected ? "#347be8" : "#8796ae"} strokeWidth={selected ? 2.3 : 1.8} />
        </View>
        <Txt
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.85}
          style={[styles.label, selected && styles.labelSelected]}
        >
          {label}
        </Txt>
      </TouchableOpacity>
    );
  };
  const liveSelected = page === "Live";
  const toggleCamera = onToggleCamera || (() => onNavigate("Live"));

  return (
    <View style={[styles.container, { paddingBottom: Math.max(insets.bottom, 10) }]}>
      <View accessibilityRole="tablist" accessibilityLabel={t("Điều hướng chính")} style={styles.dock}>
        {mobileTabs.slice(0, 2).map(renderTab)}
        <View style={styles.cameraSlot}>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={t(monitoring ? "Dừng giám sát camera" : "Mở giám sát camera")}
            accessibilityState={{ selected: liveSelected }}
            activeOpacity={0.85}
            onPress={toggleCamera}
            style={[styles.cameraButton, monitoring && styles.cameraButtonRecording]}
          >
            <LinearGradient
              colors={monitoring ? ["#f2767c", "#dc4a57"] : ["#74aaff", "#3981ed"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.cameraFill}
            >
              {monitoring ? (
                <Square size={21} color="white" fill="white" strokeWidth={1} />
              ) : (
                <Camera size={25} color="white" strokeWidth={2} />
              )}
            </LinearGradient>
          </TouchableOpacity>
          <Txt numberOfLines={1} style={[styles.label, liveSelected && styles.labelSelected, monitoring && styles.labelRecording]}>
            {monitoring ? "Đang bật" : "Giám sát"}
          </Txt>
        </View>
        {mobileTabs.slice(2).map(renderTab)}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 14,
    paddingTop: 23,
    backgroundColor: C.pale,
  },
  dock: {
    width: "100%",
    maxWidth: 540,
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 27,
    borderWidth: 1,
    borderColor: "#e5ecf7",
    backgroundColor: "#ffffff",
    paddingHorizontal: 5,
    paddingVertical: 8,
    shadowColor: "#4a6793",
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.1,
    shadowRadius: 16,
    elevation: 5,
  },
  tab: {
    flex: 1,
    minWidth: 0,
    minHeight: 62,
    alignItems: "center",
    justifyContent: "flex-end",
    paddingBottom: 4,
    gap: 4,
  },
  iconPill: {
    width: 43,
    height: 32,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
  },
  iconPillSelected: { backgroundColor: "#e9f2ff" },
  label: {
    color: "#8996aa",
    fontSize: 10,
    lineHeight: 15,
    fontWeight: "500",
    textAlign: "center",
  },
  labelSelected: { color: "#347be8", fontWeight: "700" },
  labelRecording: { color: "#dc4a57" },
  cameraSlot: {
    flex: 1,
    minWidth: 0,
    height: 62,
    alignItems: "center",
    justifyContent: "flex-end",
    paddingBottom: 4,
  },
  cameraButton: {
    position: "absolute",
    top: -22,
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 5,
    borderColor: C.pale,
    backgroundColor: "#3981ed",
    shadowColor: "#4584e9",
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.24,
    shadowRadius: 9,
    elevation: 7,
  },
  cameraButtonRecording: { backgroundColor: "#dc4a57", shadowColor: "#dc4a57" },
  cameraFill: {
    flex: 1,
    borderRadius: 27,
    alignItems: "center",
    justifyContent: "center",
  },
});
