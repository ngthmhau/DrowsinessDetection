import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import styles from "../styles";
import { C } from "../theme";
import { useLanguage } from "../i18n/LanguageProvider";
import { translateContent } from "../i18n/messages";

const interFamilies = {
  400: "Inter_400Regular",
  500: "Inter_500Medium",
  600: "Inter_600SemiBold",
  700: "Inter_700Bold",
  800: "Inter_800ExtraBold",
  900: "Inter_900Black",
};

function getInterFamily(weight) {
  const value = weight === "bold" ? 700 : Number(weight || 400);
  const supportedWeight = [400, 500, 600, 700, 800, 900].find(
    (candidate) => candidate >= value,
  ) || 900;
  return interFamilies[supportedWeight];
}

export function Txt({ children, style, translate: shouldTranslate = true, ...props }) {
  const { t } = useLanguage();
  const flattenedStyle = StyleSheet.flatten(style) || {};
  const fontFamily = flattenedStyle.fontFamily || getInterFamily(flattenedStyle.fontWeight);
  return (
    <Text style={[styles.text, { fontFamily }, style]} {...props}>
      {shouldTranslate ? translateContent(children, t) : children}
    </Text>
  );
}

export function Button({ children, onPress, secondary = false, style }) {
  return (
    <TouchableOpacity
      accessibilityRole="button"
      onPress={onPress}
      style={[styles.button, secondary && styles.buttonSecondary, style]}
    >
      <Txt style={[styles.buttonText, secondary && { color: C.dark }]}>
        {children}
      </Txt>
    </TouchableOpacity>
  );
}

export function Card({ title, subtitle, children, style }) {
  return (
    <View style={[styles.card, style]}>
      <Txt style={styles.cardTitle}>{title}</Txt>
      {subtitle && <Txt style={styles.muted}>{subtitle}</Txt>}
      {children}
    </View>
  );
}