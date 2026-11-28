import { Dimensions, Platform, StatusBar, TouchableOpacity, View } from "react-native";
import { C } from "../../shared/theme";
import { mobileTabs, pages } from "./navigationItems";
import styles from "../../shared/styles";
import { Txt } from "../../shared/components/UI";

export function SidebarNavigation({ page, onNavigate }) {
  return (
    <View style={styles.sidebar}>
      <Txt style={styles.brand}>◉ SleepAlert</Txt>
      <Txt style={{ color: "#abd9bf", marginBottom: 35 }}>
        Your wellbeing, in focus.
      </Txt>
      {pages.map(([name, icon]) => (
        <TouchableOpacity
          key={name}
          accessibilityRole="button"
          accessibilityState={{ selected: page === name }}
          onPress={() => onNavigate(name)}
          style={[styles.sideItem, page === name && styles.sideActive]}
        >
          <Txt style={{ color: page === name ? C.dark : "white" }}>
            {icon} {name}
          </Txt>
        </TouchableOpacity>
      ))}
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
  const renderTab = ({ page: target, label, icon }) => {
    const active = page === target;
    return (
      <TouchableOpacity
        key={target}
        accessibilityRole="tab"
        accessibilityLabel={label}
        accessibilityState={{ selected: active }}
        onPress={() => onNavigate(target)}
        style={styles.bottomItem}
      >
        <Txt style={[styles.bottomIcon, active && styles.bottomActive]}>{icon}</Txt>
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