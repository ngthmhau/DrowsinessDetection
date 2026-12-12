import { blockTypography } from "../../shared/typography";
import { StyleSheet, View } from "react-native";
import { Txt } from "../../shared/components/UI";

export default function DashboardStatCard({
  icon: Icon,
  label,
  value,
  note,
  tint,
  iconColor,
  featured = false,
  compact = false,
  columns = 2,
  width,
}) {
  if (compact) return (
    <View style={[styles.compactCard, { flexBasis: columns === 4 ? "20%" : "45%" }, featured && styles.compactFeatured]}>
      <Icon size={20} color={featured ? "white" : iconColor} strokeWidth={1.8} />
      <Txt style={[styles.compactLabel, featured && { color: "white" }]}>{label}</Txt>
      <Txt translate={false} style={[styles.compactValue, featured && { color: "white" }]}>{value}</Txt>
      <Txt style={[styles.compactNote, featured && { color: "white" }]}>{note}</Txt>
    </View>
  );
  return (
    <View style={[styles.card, { width }, featured && styles.featured]}>
      <View style={styles.topRow}>
        <View style={[styles.iconWrap, { backgroundColor: featured ? "#ffffff2a" : tint }]}>
          <Icon size={20} color={featured ? "white" : iconColor} strokeWidth={2.1} />
        </View>
        <Txt style={[styles.note, featured && styles.noteFeatured]}>{note}</Txt>
      </View>
      <Txt style={[styles.label, featured && styles.labelFeatured]}>{label}</Txt>
      <Txt style={[styles.value, featured && styles.valueFeatured]}>{value}</Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  compactCard: { flexBasis: "45%", flexGrow: 1, minWidth: 0, minHeight: 143, padding: 12, borderRadius: 17, backgroundColor: "white", alignItems: "flex-start" },
  compactFeatured: { backgroundColor: "#4785f1" },
  compactValue: { ...blockTypography.value, marginTop: 10 },
  compactLabel: { ...blockTypography.label, marginTop: 7 },
  compactNote: { ...blockTypography.caption, marginTop: 8 },
  card: {
    minHeight: 139,
    padding: 17,
    borderRadius: 21,
    backgroundColor: "white",
    borderWidth: 1,
    borderColor: "#e7edf5",
    shadowColor: "#607da5",
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.075,
    shadowRadius: 13,
    elevation: 2,
    marginBottom: 12,
  },
  featured: { backgroundColor: "#4a86ef", borderColor: "#4a86ef" },
  topRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  iconWrap: { width: 42, height: 42, borderRadius: 15, alignItems: "center", justifyContent: "center" },
  note: { ...blockTypography.caption, color: "#18a98c" },
  noteFeatured: { color: "#e8f1ff" },
  label: { ...blockTypography.label },
  labelFeatured: { color: "#e7f0ff" },
  value: { ...blockTypography.value, marginTop: 3 },
  valueFeatured: { color: "white" },
});