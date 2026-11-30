import { Dimensions, Platform, StatusBar, TouchableOpacity, View } from "react-native";
import {
  ChartColumnIncreasing,
  Clock3,
  Coffee,
  Eye,
  FileText,
  LayoutDashboard,
  Settings as SettingsIcon,
  Video,
} from "lucide-react-native";
import { C } from "../../shared/theme";
import { mobileTabs, pages } from "./navigationItems";
import styles from "../../shared/styles";
import { Txt } from "../../shared/components/UI";
import SidebarDriveIllustration from "./SidebarDriveIllustration";

const pageIcons = {
  Dashboard: LayoutDashboard,
  Live: Video,
  History: ChartColumnIncreasing,
  Reporting: FileText,
  Settings: SettingsIcon,
  Rest: Coffee,
};

export function SidebarNavigation({ page, onNavigate }) {
  return (
    <View style={styles.sidebar}>
      <View style={styles.sidebarBrandRow}>
        <View style={styles.sidebarLogo}>
          <Eye size={23} color={C.primary} strokeWidth={2.2} />
        </View>
        <View>
          <Txt style={styles.brand}>SleepAlert</Txt>
          <Txt style={styles.sidebarSubtitle}>Drowsiness detection</Txt>
        </View>
      </View>

      <View style={styles.sidebarMenu}>
        {pages.map(([name]) => {
          const Icon = pageIcons[name];
          const active = page === name;
          return (
            <TouchableOpacity
              key={name}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              onPress={() => onNavigate(name)}
              style={[styles.sideItem, active && styles.sideActive]}
            >
              <Icon
                size={19}
                color={active ? C.primary : C.muted}
                strokeWidth={2}
              />
              <Txt style={[styles.sideLabel, active && styles.sideLabelActive]}>
                {name === "Live" ? "Live Monitoring" : name}
              </Txt>
            </TouchableOpacity>
          );
        })}
      </View>

      <View style={{ flex: 1 }} />
      <SidebarDriveIllustration />
    </View>
  );
}

export function BottomNavigation({
  page,
  onNavigate,
  monitoring = false,
  onToggleCamera,
}) {
  const bottomInset =
    Platform.OS === "android"
      ? Math.max(
          32,
          Dimensions.get("screen").height -
            Dimensions.get("window").height -
            (StatusBar.currentHeight || 0),
        )
      : 0;
  const renderTab = ({ page: target, label }) => {
    const active = page === target;
    const Icon = pageIcons[target] || Clock3;
    const color = active ? C.primary : C.muted;
    return (
      <TouchableOpacity
        key={target}
        accessibilityRole="tab"
        accessibilityLabel={label}
        accessibilityState={{ selected: active }}
        onPress={() => onNavigate(target)}
        style={styles.bottomItem}
      >
        <Icon size={21} color={color} strokeWidth={2} />
        <Txt style={[styles.bottomLabel, active && styles.bottomActive]}>
          {label}
        </Txt>
      </TouchableOpacity>
    );
  };
  const toggleCamera = onToggleCamera || (() => onNavigate("Live"));

  return (
    <View style={styles.bottomWrap}>
      <View
        style={[styles.bottom, { paddingBottom: bottomInset, minHeight: 72 + bottomInset }]}
        accessibilityRole="tablist"
      >
        {mobileTabs.slice(0, 2).map(renderTab)}
        <View style={styles.bottomGap} />
        {mobileTabs.slice(2).map(renderTab)}
      </View>
      <View style={styles.fabHalo}>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={monitoring ? "Tắt giám sát camera" : "Bật giám sát camera"}
          accessibilityState={{ checked: monitoring, selected: page === "Live" }}
          onPress={toggleCamera}
          style={[styles.cameraFab, monitoring && styles.cameraFabRecording]}
        >
          {monitoring ? (
            <View style={styles.cameraStopIcon} />
          ) : (
            <View style={styles.cameraIconBody}>
              <View style={styles.cameraIconLens} />
            </View>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}