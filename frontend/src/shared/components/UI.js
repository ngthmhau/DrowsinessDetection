import { Text, TouchableOpacity, View } from "react-native";
import styles from "../styles";
import { C } from "../theme";

export function Txt({ children, style, ...props }) {
  return (
    <Text style={[styles.text, style]} {...props}>
      {children}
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

