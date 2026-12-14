import { StyleSheet, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { useLanguage } from "../../shared/i18n/LanguageProvider";
import { mobileTabs } from "./navigationItems";
import { pageIcons } from "./navigationIcons";
import { Txt } from "../../shared/components/UI";
import { C } from "../../shared/theme";

export default function BottomNavigation({ page, onNavigate }) {
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();
  const activePage = page === "Rest" ? "Live" : page;

  return (
    <View style={[styles.container, { paddingBottom: Math.max(insets.bottom, 10) }]}>
      <View accessibilityRole="tablist" accessibilityLabel={t("Điều hướng chính")} style={styles.dock}>
        {mobileTabs.map(({ page: target, label }) => {
          const selected = activePage === target;
          const live = target === "Live";
          const Icon = pageIcons[target];
          return (
            <TouchableOpacity
              key={target}
              accessibilityRole="tab"
              accessibilityLabel={t(label)}
              accessibilityState={{ selected }}
              activeOpacity={0.7}
              onPress={() => { if (page !== target) onNavigate(target); }}
              style={[styles.tab, live && styles.liveTab]}
            >
              {live ? <View style={[styles.cameraButton, selected && styles.cameraSelected]}>
                <LinearGradient colors={selected ? ["#5e9cff", "#2873e5"] : ["#74aaff", "#3981ed"]}
                  start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.cameraFill}>
                  <Icon size={25} color="white" strokeWidth={2} />
                </LinearGradient>
              </View> : <View style={[styles.iconPill, selected && styles.iconPillSelected]}>
                <Icon size={22} color={selected ? C.primary : C.muted} strokeWidth={selected ? 2.3 : 1.8} />
              </View>}
              <Txt numberOfLines={2} style={[styles.label, selected && styles.labelSelected]}>
                {live ? "Giám sát" : label}
              </Txt>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // This dock occupies its own space below content, including its raised icon.
  container: { flexShrink: 0, paddingHorizontal: 10, paddingTop: 23, backgroundColor: C.pale },
  dock: { width: "100%", maxWidth: 540, alignSelf: "center", flexDirection: "row", alignItems: "stretch", borderRadius: 27, borderWidth: 1, borderColor: "#e5ecf7", backgroundColor: "white", paddingHorizontal: 4, paddingVertical: 8,
    shadowColor: "#4a6793", shadowOffset: { width: 0, height: 5 }, shadowOpacity: 0.1, shadowRadius: 16, elevation: 5 },
  tab: { flex: 1, minWidth: 0, minHeight: 62, alignItems: "center", justifyContent: "flex-end", paddingHorizontal: 1, paddingBottom: 4, gap: 4 },
  iconPill: { width: 42, height: 32, borderRadius: 13, alignItems: "center", justifyContent: "center" },
  iconPillSelected: { backgroundColor: C.blueSoft },
  label: { width: "100%", color: C.muted, fontSize: 10, lineHeight: 15, fontWeight: "500", textAlign: "center" },
  labelSelected: { color: C.primary, fontWeight: "700" },
  liveTab: { paddingTop: 44 },
  cameraButton: { position: "absolute", top: -22, width: 64, height: 64, borderRadius: 32, borderWidth: 5, borderColor: C.pale, backgroundColor: "#3981ed",
    shadowColor: "#4584e9", shadowOffset: { width: 0, height: 5 }, shadowOpacity: 0.24, shadowRadius: 9, elevation: 7 },
  cameraSelected: { shadowOpacity: 0.34 },
  cameraFill: { flex: 1, borderRadius: 27, alignItems: "center", justifyContent: "center" },
});
