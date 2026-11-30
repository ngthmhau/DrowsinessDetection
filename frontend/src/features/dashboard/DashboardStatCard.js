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
  width,
}) {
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
  note: { color: "#18a98c", fontSize: 10, fontWeight: "700" },
  noteFeatured: { color: "#e8f1ff" },
  label: { color: "#657690", fontSize: 11, fontWeight: "500" },
  labelFeatured: { color: "#e7f0ff" },
  value: { color: "#172b4d", fontSize: 25, fontWeight: "800", marginTop: 3 },
  valueFeatured: { color: "white" },
});