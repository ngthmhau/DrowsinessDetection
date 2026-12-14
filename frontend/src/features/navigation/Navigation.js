import { TouchableOpacity, View } from "react-native";
import { Eye } from "lucide-react-native";
import { C } from "../../shared/theme";
import { navigationItems } from "./navigationItems";
import { pageIcons } from "./navigationIcons";
import styles from "../../shared/styles";
import { Txt } from "../../shared/components/UI";
import SidebarDriveIllustration from "./SidebarDriveIllustration";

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
        {navigationItems.map(({ page: name, label }) => {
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
                {label}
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
