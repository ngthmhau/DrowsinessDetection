import { TouchableOpacity, View } from "react-native";
import {
  ChartColumnIncreasing,
  Coffee,
  Eye,
  FileText,
  LayoutDashboard,
  Settings as SettingsIcon,
  Video,
} from "lucide-react-native";
import { C } from "../../shared/theme";
import { pages } from "./navigationItems";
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

export { default as BottomNavigation } from "./BottomNavigation";
